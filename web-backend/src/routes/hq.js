// /web/v1/hq: a founder's HQ (team, action items, submitted work, Ship Log, reports) and the HQ cards on profiles.
// Every address checks on the server that the caller is an ACTIVE member (managers: owner or admin). Someone
// removed gets 403 everywhere at once and is taken out of the team chat (services/hq.js, syncChatMembership).
import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import env from "../config/env.js";
import { Startup } from "../models/Startup.js";
import { Membership } from "../models/Membership.js";
import { Invite } from "../models/Invite.js";
import { ActionItem } from "../models/ActionItem.js";
import { Submission } from "../models/Submission.js";
import { WeeklyReport } from "../models/WeeklyReport.js";
import { WebUser } from "../models/WebUser.js";
import { Chat } from "../models/Chat.js";
import { requireUser, optionalUser } from "../middleware/auth.js";
import { body, query, h, isId } from "../middleware/validate.js";
import { chatLimit, uploadLimit, postLimit } from "../middleware/limits.js";
import { clean, slugify } from "../services/text.js";
import { authorCard } from "../services/shape.js";
import { emitTo } from "../services/live.js";
import { imageUpload, sniffImage, storeImage, fileUpload, sniffFile, storeFile } from "../services/upload.js";
import { previewLink } from "../services/linkPreview.js";
import { LIMITS, canManage, displayName, weekNumber, syncChatMembership, systemMessage, notify, managerIds, hqStats, buildReport } from "../services/hq.js";
import { sha256 } from "../services/tokens.js";

const r = Router();
const NOT_MEMBER = "You're not on this team.";
const text = (min, max, msg) => z.string().trim().min(min, msg).max(max, `Keep it under ${max} characters.`).transform(clean);

// ---------- loading and shaping ----------
// The HQ and the caller's membership, or answers 404/403 itself. manage: owner or admin only.
async function loadHq(req, res, { manage = false } = {}) {
  const [startup, me] = isId(req.params.id)
    ? await Promise.all([Startup.findById(req.params.id).lean(), Membership.findOne({ startupId: req.params.id, userId: req.user._id }).lean()])
    : [];
  if (!startup) return res.status(404).json({ error: "HQ not found." }), null;
  if (me?.status !== "active") return res.status(403).json({ error: NOT_MEMBER }), null;
  if (manage && !canManage(me)) return res.status(403).json({ error: "Only the founder can do this." }), null;
  return { startup, me };
}

async function usersById(ids) {
  const users = await WebUser.find({ _id: { $in: [...new Set(ids.map(String))] } }).select("username name avatarUrl roles levels lastActiveAt").lean();
  return new Map(users.map((u) => [String(u._id), u]));
}

const shapeStartup = (s) => ({
  id: String(s._id), name: s.name, slug: s.slug, logoUrl: s.logoUrl, oneLiner: s.oneLiner, stage: s.stage,
  week: weekNumber(s), goal: s.currentWeek?.goal || "", chatId: s.chatId ? String(s.chatId) : null, createdAt: s.createdAt,
});

async function teamOf(startupId, statuses = ["active"]) {
  const rows = await Membership.find({ startupId, status: { $in: statuses } }).sort({ joinedAt: 1, createdAt: 1 }).lean();
  const users = await usersById(rows.map((m) => m.userId));
  const rank = { owner: 0, admin: 1, member: 2 };
  return rows
    .filter((m) => users.has(String(m.userId)))
    .sort((a, b) => rank[a.permission] - rank[b.permission])
    .map((m) => ({ ...authorCard(users.get(String(m.userId))), title: m.title, permission: m.permission, status: m.status, joinedAt: m.joinedAt, lastActiveAt: users.get(String(m.userId)).lastActiveAt }));
}

// Items saved without a date before the 2026-12-15 fix hold 1 January 1970; treat that as no date.
export const realDue = (d) => (d && new Date(d).getTime() > 0 ? d : null);

function shapeItem(i, users, viewerId) {
  return {
    id: String(i._id), title: i.title, brief: i.brief, priority: i.priority, status: i.status, week: i.week,
    dueAt: realDue(i.dueAt), shippedAt: i.shippedAt, createdAt: i.createdAt, updatedAt: i.updatedAt,
    assignees: i.assigneeIds.map((a) => users.get(String(a))).filter(Boolean).map(authorCard),
    isMine: i.assigneeIds.some((a) => String(a) === String(viewerId)),
  };
}
const shapeItems = async (items, viewerId) => {
  const users = await usersById(items.flatMap((i) => i.assigneeIds));
  return items.map((i) => shapeItem(i, users, viewerId));
};

// How many HQs a person is on as a team member (their own HQ doesn't count).
const builderHqCount = (userId) => Membership.countDocuments({ userId, status: "active", permission: { $ne: "owner" } });
const teamSize = (startupId) => Membership.countDocuments({ startupId, status: { $in: ["active", "invited"] } });

// ---------- create and read ----------
const hqFields = {
  name: text(2, 60, "Give your startup a name."),
  oneLiner: text(0, 140).optional(),
  stage: z.enum(["", "idea", "prototype", "launched"]).optional(),
  logoUrl: z.union([z.string().url().max(400).refine((u) => u.startsWith("https://")), z.literal("")]).optional(),
};

r.post("/hq", requireUser, chatLimit, body(z.object(hqFields).strict()), h(async (req, res) => {
  if (!req.user.username || !req.user.roles?.includes("founder")) return res.status(403).json({ error: "Only founders can set up an HQ. Add the Founder role in Settings first." });
  if (await Startup.exists({ ownerId: req.user._id })) return res.status(409).json({ error: "You already have an HQ." });
  let slug = slugify(req.body.name) || "startup";
  if (await Startup.exists({ slug })) slug = `${slug}-${Date.now().toString(36)}`;
  const startup = await Startup.create({ ...req.body, ownerId: req.user._id, slug, currentWeek: { goal: "", number: 1, startsAt: new Date() } });
  await Membership.create({ startupId: startup._id, userId: req.user._id, title: "Founder", permission: "owner", status: "active", joinedAt: new Date() });
  const chat = await Chat.create({ type: "group", name: startup.name, ownerId: req.user._id, startupId: startup._id, members: [{ userId: req.user._id }] });
  startup.chatId = chat._id;
  await startup.save();
  await systemMessage(startup, `${displayName(req.user)} set up the ${startup.name} HQ`);
  res.status(201).json({ hq: shapeStartup(startup) });
}));

// HQs I'm on, and invitations waiting for me.
r.get("/hq/mine", requireUser, h(async (req, res) => {
  const rows = await Membership.find({ userId: req.user._id, status: { $in: ["active", "invited"] } }).lean();
  const startups = new Map((await Startup.find({ _id: { $in: rows.map((m) => m.startupId) } }).lean()).map((s) => [String(s._id), s]));
  const out = rows.filter((m) => startups.has(String(m.startupId))).map((m) => ({ hq: shapeStartup(startups.get(String(m.startupId))), title: m.title, permission: m.permission, status: m.status }));
  res.json({ hqs: out.filter((x) => x.status === "active"), invites: out.filter((x) => x.status === "invited") });
}));

// The HQ cards on someone's profile. Visitors see the public part only; team members also see the numbers.
r.get("/users/:username/hq", optionalUser, h(async (req, res) => {
  const user = await WebUser.findOne({ username: String(req.params.username).toLowerCase(), status: "active" }).select("_id").lean();
  if (!user) return res.status(404).json({ error: "No one with that username." });
  const rows = await Membership.find({ userId: user._id, status: "active" }).lean();
  // All cards at once (was one after another): startups and the viewer's memberships in one query each.
  const ids = rows.map((m) => m.startupId);
  const [startups, mine] = await Promise.all([
    Startup.find({ _id: { $in: ids } }).lean(),
    req.user ? Membership.find({ startupId: { $in: ids }, userId: req.user._id, status: "active" }).select("startupId").lean() : [],
  ]);
  const byId = new Map(startups.map((s) => [String(s._id), s]));
  const viewerOnIds = new Set(mine.map((m) => String(m.startupId)));
  const cards = await Promise.all(
    rows.filter((m) => byId.has(String(m.startupId))).map(async (m) => {
      const s = byId.get(String(m.startupId));
      const viewerOn = viewerOnIds.has(String(s._id));
      const [stats, team] = await Promise.all([hqStats(s), teamOf(s._id)]);
      return {
        hq: { ...shapeStartup(s), chatId: undefined },
        title: m.title,
        isOwner: m.permission === "owner",
        team: team.map(({ id, username, name, avatarUrl, title }) => ({ id, username, name, avatarUrl, title })),
        shippedCount: stats.shipped,
        viewer: viewerOn ? "member" : "visitor",
        ...(viewerOn ? { stats } : {}),
      };
    })
  );
  cards.sort((a, b) => Number(b.isOwner) - Number(a.isOwner));
  res.json({ cards });
}));

r.get("/hq/:id", requireUser, h(async (req, res) => {
  const hq = await loadHq(req, res);
  if (!hq) return;
  const { startup, me } = hq;
  const [team, stats, dueSoon, review, latest] = await Promise.all([
    teamOf(startup._id, canManage(me) ? ["active", "invited"] : ["active"]),
    hqStats(startup),
    ActionItem.find({ startupId: startup._id, status: { $in: ["todo", "doing"] }, dueAt: { $gt: new Date(0) } }).sort({ dueAt: 1 }).limit(5).lean(),
    ActionItem.find({ startupId: startup._id, status: "in_review" }).sort({ updatedAt: -1 }).limit(5).lean(),
    ActionItem.find({ startupId: startup._id, status: "shipped" }).sort({ shippedAt: -1 }).limit(5).lean(),
  ]);
  const [soon, waiting, shipped] = await Promise.all([dueSoon, review, latest].map((items) => shapeItems(items, req.user._id)));
  res.json({
    hq: shapeStartup(startup),
    me: { title: me.title, permission: me.permission, canManage: canManage(me) },
    team, stats, dueSoon: soon, waitingReview: waiting, latestShipped: shipped,
  });
}));

r.patch("/hq/:id", requireUser, body(z.object({ ...hqFields, name: hqFields.name.optional(), goal: text(0, 140).optional() }).strict()), h(async (req, res) => {
  const hq = await loadHq(req, res, { manage: true });
  if (!hq) return;
  const { goal, ...fields } = req.body;
  const set = { ...fields };
  const week = weekNumber(hq.startup);
  if (goal !== undefined && goal !== hq.startup.currentWeek?.goal) set.currentWeek = { goal, number: week, startsAt: new Date() };
  const startup = await Startup.findByIdAndUpdate(hq.startup._id, { $set: set }, { new: true }).lean();
  if (fields.name && fields.name !== hq.startup.name) await Chat.updateOne({ _id: startup.chatId }, { name: fields.name });
  if (set.currentWeek && goal) await systemMessage(startup, `Build Week ${week} goal: ${goal}`);
  res.json({ hq: shapeStartup(startup) });
}));

r.post("/hq/:id/logo", requireUser, uploadLimit, imageUpload.single("image"), h(async (req, res) => {
  const hq = await loadHq(req, res, { manage: true });
  if (!hq) return;
  if (!sniffImage(req.file?.buffer)) return res.status(400).json({ error: "Choose a JPEG, PNG, WebP or GIF under 5 MB." });
  const logoUrl = await storeImage(req.file.buffer, "logos");
  await Startup.updateOne({ _id: hq.startup._id }, { logoUrl });
  res.json({ logoUrl });
}));

// ---------- team ----------
const title = text(0, 40);

// Add by username: they get an invitation and join when they accept.
r.post("/hq/:id/members", requireUser, chatLimit, body(z.object({ username: z.string().trim().toLowerCase().min(1).max(30), title: title.default("") }).strict()), h(async (req, res) => {
  const hq = await loadHq(req, res, { manage: true });
  if (!hq) return;
  const user = await WebUser.findOne({ username: req.body.username, status: "active" }).lean();
  if (!user) return res.status(404).json({ error: "No one with that username." });
  const existing = await Membership.findOne({ startupId: hq.startup._id, userId: user._id }).lean();
  if (existing?.status === "active") return res.status(400).json({ error: `${displayName(user)} is already on the team.` });
  if (existing?.status === "invited") return res.status(400).json({ error: `${displayName(user)} is already invited.` });
  if ((await teamSize(hq.startup._id)) >= LIMITS.membersPerHq) return res.status(400).json({ error: `A team can have ${LIMITS.membersPerHq} people at most.` });
  await Membership.findOneAndUpdate(
    { startupId: hq.startup._id, userId: user._id },
    { $set: { title: req.body.title, permission: "member", status: "invited", invitedBy: req.user._id, removedAt: null } },
    { upsert: true }
  );
  await notify([user._id], { type: "hq_invite", actorId: req.user._id, startupId: hq.startup._id, text: `${displayName(req.user)} invited you to join ${hq.startup.name}${req.body.title ? ` as ${req.body.title}` : ""}.` });
  res.status(201).json({ team: await teamOf(hq.startup._id, ["active", "invited"]) });
}));

async function join(startup, user, title, actor) {
  await Membership.updateOne({ startupId: startup._id, userId: user._id }, { $set: { status: "active", joinedAt: new Date(), removedAt: null, ...(title !== undefined ? { title } : {}) }, $setOnInsert: { permission: "member", invitedBy: actor } }, { upsert: true });
  const m = await Membership.findOne({ startupId: startup._id, userId: user._id }).lean();
  await syncChatMembership(startup);
  await systemMessage(startup, `${displayName(user)} joined${m.title ? ` as ${m.title}` : ""}`);
  await notify([startup.ownerId], { type: "hq_added", actorId: user._id, startupId: startup._id, text: `${displayName(user)} joined ${startup.name}.` });
}

async function joinChecks(startup, userId) {
  if ((await builderHqCount(userId)) >= LIMITS.hqsPerBuilder) return `You can be on ${LIMITS.hqsPerBuilder} teams at most. Leave one first.`;
  const active = await Membership.countDocuments({ startupId: startup._id, status: "active" });
  if (active >= LIMITS.membersPerHq) return `This team is full (${LIMITS.membersPerHq} people).`;
  return null;
}

r.post("/hq/:id/accept", requireUser, h(async (req, res) => {
  const startup = isId(req.params.id) ? await Startup.findById(req.params.id).lean() : null;
  const m = startup && (await Membership.findOne({ startupId: startup._id, userId: req.user._id, status: "invited" }).lean());
  if (!m) return res.status(404).json({ error: "This invitation is no longer open." });
  const problem = await joinChecks(startup, req.user._id);
  if (problem) return res.status(400).json({ error: problem });
  await join(startup, req.user, undefined, m.invitedBy);
  res.json({ hq: shapeStartup(startup) });
}));

r.post("/hq/:id/decline", requireUser, h(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "This invitation is no longer open." });
  const out = await Membership.updateOne({ startupId: req.params.id, userId: req.user._id, status: "invited" }, { status: "removed", removedAt: new Date() });
  if (!out.modifiedCount) return res.status(404).json({ error: "This invitation is no longer open." });
  res.json({ ok: true });
}));

// A link to share on WhatsApp: anyone signed in who opens it can join (7 days, 10 people).
r.post("/hq/:id/invites", requireUser, chatLimit, h(async (req, res) => {
  const hq = await loadHq(req, res, { manage: true });
  if (!hq) return;
  const token = crypto.randomBytes(24).toString("base64url");
  await Invite.create({ startupId: hq.startup._id, tokenHash: sha256(token), createdBy: req.user._id, expiresAt: new Date(Date.now() + 7 * 864e5), usesLeft: 10 });
  res.status(201).json({ url: `${env.siteUrl}/hq/join/${token}`, expiresInDays: 7 });
}));

r.get("/hq/invites/:token", requireUser, h(async (req, res) => {
  const inv = await Invite.findOne({ tokenHash: sha256(String(req.params.token)), expiresAt: { $gt: new Date() }, usesLeft: { $gt: 0 } }).lean();
  const s = inv && (await Startup.findById(inv.startupId).lean());
  if (!s) return res.status(404).json({ error: "This invite link has expired. Ask for a new one." });
  const owner = await WebUser.findById(s.ownerId).select("username name avatarUrl roles levels").lean();
  const member = await Membership.exists({ startupId: s._id, userId: req.user._id, status: "active" });
  res.json({ hq: { id: String(s._id), name: s.name, logoUrl: s.logoUrl, oneLiner: s.oneLiner, stage: s.stage }, owner: authorCard(owner), alreadyMember: !!member });
}));

r.post("/hq/join", requireUser, body(z.object({ token: z.string().min(10).max(100) }).strict()), h(async (req, res) => {
  if (!req.user.username) return res.status(403).json({ error: "Finish your profile first." });
  const inv = await Invite.findOne({ tokenHash: sha256(req.body.token), expiresAt: { $gt: new Date() }, usesLeft: { $gt: 0 } }).lean();
  const startup = inv && (await Startup.findById(inv.startupId).lean());
  if (!startup) return res.status(404).json({ error: "This invite link has expired. Ask for a new one." });
  if (await Membership.exists({ startupId: startup._id, userId: req.user._id, status: "active" })) return res.json({ hq: shapeStartup(startup) });
  const problem = await joinChecks(startup, req.user._id);
  if (problem) return res.status(400).json({ error: problem });
  const used = await Invite.updateOne({ _id: inv._id, usesLeft: { $gt: 0 } }, { $inc: { usesLeft: -1 } });
  if (!used.modifiedCount) return res.status(404).json({ error: "This invite link has been used up. Ask for a new one." });
  await join(startup, req.user, undefined, inv.createdBy);
  res.json({ hq: shapeStartup(startup) });
}));

r.patch("/hq/:id/members/:userId", requireUser, body(z.object({ title }).strict()), h(async (req, res) => {
  const hq = await loadHq(req, res, { manage: true });
  if (!hq) return;
  const out = isId(req.params.userId) && (await Membership.updateOne({ startupId: hq.startup._id, userId: req.params.userId, status: { $in: ["active", "invited"] } }, { title: req.body.title }));
  if (!out?.matchedCount) return res.status(404).json({ error: "They are not on the team." });
  res.json({ team: await teamOf(hq.startup._id, ["active", "invited"]) });
}));

// Remove someone (founder), or leave (your own id). The owner can't be removed and can't leave.
r.delete("/hq/:id/members/:userId", requireUser, h(async (req, res) => {
  const hq = await loadHq(req, res);
  if (!hq) return;
  const leaving = String(req.params.userId) === String(req.user._id);
  if (!leaving && !canManage(hq.me)) return res.status(403).json({ error: "Only the founder can do this." });
  const m = isId(req.params.userId) && (await Membership.findOne({ startupId: hq.startup._id, userId: req.params.userId, status: { $in: ["active", "invited"] } }).lean());
  if (!m) return res.status(404).json({ error: "They are not on the team." });
  if (m.permission === "owner") return res.status(400).json({ error: leaving ? "The founder can't leave their own HQ." : "The founder can't be removed." });
  await Membership.updateOne({ _id: m._id }, { status: "removed", removedAt: new Date() });
  if (m.status === "active") {
    await syncChatMembership(hq.startup);
    emitTo([m.userId], "hq:removed", { hqId: String(hq.startup._id) });
    const who = await WebUser.findById(m.userId).select("name username").lean();
    await systemMessage(hq.startup, leaving ? `${displayName(who)} left the team` : `${displayName(req.user)} removed ${displayName(who)}`);
    if (!leaving) await notify([m.userId], { type: "hq_removed", startupId: hq.startup._id, text: `You were removed from the ${hq.startup.name} team.` });
  }
  res.json({ ok: true });
}));

// ---------- action items ----------
// No date (null or "") must be checked first: z.coerce.date() turns null into 1 January 1970, which showed
// undated items as "Overdue · 1 Jan" (found 2026-12-15).
const due = z.union([z.null(), z.literal("").transform(() => null), z.coerce.date()]);
const itemFields = {
  title: text(2, 140, "Give it a title."),
  brief: text(0, 2000).default(""),
  assigneeIds: z.array(z.string().refine(isId)).max(15).default([]),
  dueAt: due.default(null),
  priority: z.enum(["normal", "high"]).default("normal"),
};

async function activeIds(startupId, ids) {
  const rows = await Membership.find({ startupId, userId: { $in: ids }, status: "active" }).select("userId").lean();
  return rows.length === new Set(ids).size ? rows.map((m) => m.userId) : null;
}

r.get("/hq/:id/items", requireUser, query(z.object({ mine: z.enum(["1"]).optional(), status: z.enum(["todo", "doing", "in_review", "shipped"]).optional() })), h(async (req, res) => {
  const hq = await loadHq(req, res);
  if (!hq) return;
  const filter = { startupId: hq.startup._id };
  if (req.q.mine) filter.assigneeIds = req.user._id;
  if (req.q.status) filter.status = req.q.status;
  const items = await ActionItem.find(filter).sort({ updatedAt: -1 }).limit(300).lean();
  res.json({ items: await shapeItems(items, req.user._id) });
}));

r.post("/hq/:id/items", requireUser, postLimit, body(z.object(itemFields).strict()), h(async (req, res) => {
  const hq = await loadHq(req, res, { manage: true });
  if (!hq) return;
  const assignees = await activeIds(hq.startup._id, req.body.assigneeIds);
  if (!assignees) return res.status(400).json({ error: "Assign it to people on the team." });
  const item = await ActionItem.create({ ...req.body, assigneeIds: assignees, startupId: hq.startup._id, createdBy: req.user._id, week: weekNumber(hq.startup) });
  await notify(assignees, { type: "hq_assigned", actorId: req.user._id, startupId: hq.startup._id, itemId: item._id, text: `${displayName(req.user)} assigned you "${item.title}".` });
  res.status(201).json({ item: (await shapeItems([item.toObject()], req.user._id))[0] });
}));

async function loadItem(req, res, hq) {
  const item = isId(req.params.itemId) ? await ActionItem.findOne({ _id: req.params.itemId, startupId: hq.startup._id }).lean() : null;
  if (!item) res.status(404).json({ error: "Action item not found." });
  return item;
}

r.get("/hq/:id/items/:itemId", requireUser, h(async (req, res) => {
  const hq = await loadHq(req, res);
  if (!hq) return;
  const item = await loadItem(req, res, hq);
  if (!item) return;
  const subs = await Submission.find({ actionItemId: item._id }).sort({ createdAt: -1 }).limit(20).lean();
  const users = await usersById([...subs.map((s) => s.authorId), ...subs.map((s) => s.reviewedBy).filter(Boolean)]);
  res.json({
    item: (await shapeItems([item], req.user._id))[0],
    submissions: subs.map((s) => ({
      id: String(s._id), body: s.body, attachments: s.attachments, status: s.status, reviewComment: s.reviewComment, createdAt: s.createdAt,
      author: authorCard(users.get(String(s.authorId))), reviewer: s.reviewedBy ? authorCard(users.get(String(s.reviewedBy))) : null,
    })),
  });
}));

// Same fields as creating, all optional and without defaults (a missing field stays as it is).
const itemPatch = z.object({
  title: text(2, 140, "Give it a title.").optional(),
  brief: text(0, 2000).optional(),
  assigneeIds: z.array(z.string().refine(isId)).max(15).optional(),
  dueAt: due.optional(),
  priority: z.enum(["normal", "high"]).optional(),
  status: z.enum(["todo", "doing"]).optional(),
}).strict();

r.patch("/hq/:id/items/:itemId", requireUser, body(itemPatch), h(async (req, res) => {
  const hq = await loadHq(req, res);
  if (!hq) return;
  const item = await loadItem(req, res, hq);
  if (!item) return;
  const mine = item.assigneeIds.some((a) => String(a) === String(req.user._id));
  const manage = canManage(hq.me);
  const keys = Object.keys(req.body);
  // Assignees move their own item between To do and Doing; everything else is the founder's.
  if (!manage && !(mine && keys.every((k) => k === "status"))) return res.status(403).json({ error: "Only the founder can change this." });
  if (req.body.status && ["in_review", "shipped"].includes(item.status) && !manage) return res.status(400).json({ error: "It's waiting for review." });
  const set = { ...req.body };
  let added = [];
  if (set.assigneeIds) {
    const ids = await activeIds(hq.startup._id, set.assigneeIds);
    if (!ids) return res.status(400).json({ error: "Assign it to people on the team." });
    added = ids.filter((id) => !item.assigneeIds.some((a) => String(a) === String(id)));
    set.assigneeIds = ids;
  }
  const after = await ActionItem.findByIdAndUpdate(item._id, { $set: set }, { new: true }).lean();
  if (added.length) await notify(added, { type: "hq_assigned", actorId: req.user._id, startupId: hq.startup._id, itemId: item._id, text: `${displayName(req.user)} assigned you "${after.title}".` });
  res.json({ item: (await shapeItems([after], req.user._id))[0] });
}));

r.delete("/hq/:id/items/:itemId", requireUser, h(async (req, res) => {
  const hq = await loadHq(req, res, { manage: true });
  if (!hq) return;
  const item = await loadItem(req, res, hq);
  if (!item) return;
  await Promise.all([ActionItem.deleteOne({ _id: item._id }), Submission.deleteMany({ actionItemId: item._id })]);
  res.json({ ok: true });
}));

// ---------- submitting work and review ----------
r.post("/hq/link-preview", requireUser, chatLimit, body(z.object({ url: z.string().max(500) }).strict()), h(async (req, res) => {
  const p = await previewLink(req.body.url);
  if (!p) return res.status(400).json({ error: "Use a full https:// link to a public site." });
  res.json(p);
}));

r.post("/hq/:id/upload", requireUser, uploadLimit, fileUpload.single("file"), h(async (req, res) => {
  const hq = await loadHq(req, res);
  if (!hq) return;
  const kind = sniffFile(req.file?.buffer);
  if (!kind) return res.status(400).json({ error: "Choose an image or a PDF under 10 MB." });
  const url = await storeFile(req.file.buffer, "hq", kind);
  const name = String(req.file.originalname || (kind === "pdf" ? "File.pdf" : "Image")).slice(0, 100);
  res.status(201).json({ provider: "upload", url, preview: { title: clean(name), image: kind === "pdf" ? "" : url, meta: kind === "pdf" ? "PDF" : "Image" } });
}));

const UPLOADED = /^https:\/\/res\.cloudinary\.com\//;
const submitBody = z.object({
  body: z.string().max(5000, "Keep it under 5,000 characters.").transform(clean).default(""),
  links: z.array(z.string().max(500)).max(10).default([]),
  files: z.array(z.object({ url: z.string().max(400).regex(UPLOADED), title: z.string().max(100).transform(clean), kind: z.enum(["image", "pdf"]) }).strict()).max(5).default([]),
}).strict();

r.post("/hq/:id/items/:itemId/submit", requireUser, postLimit, body(submitBody), h(async (req, res) => {
  const hq = await loadHq(req, res);
  if (!hq) return;
  const item = await loadItem(req, res, hq);
  if (!item) return;
  if (!item.assigneeIds.some((a) => String(a) === String(req.user._id)) && !canManage(hq.me)) return res.status(403).json({ error: "Only the people it's assigned to can hand in work." });
  if (item.status === "shipped") return res.status(400).json({ error: "This is shipped already." });
  if (!req.body.body.trim() && !req.body.links.length && !req.body.files.length) return res.status(400).json({ error: "Write what you did, or add a link or file." });
  const links = [];
  for (const l of req.body.links) {
    const p = await previewLink(l); // previews are made here, never taken from the browser
    if (!p) return res.status(400).json({ error: `Can't use this link: ${l.slice(0, 80)}` });
    links.push(p);
  }
  const files = req.body.files.map((f) => ({ provider: "upload", url: f.url, preview: { title: f.title, image: f.kind === "image" ? f.url : "", meta: f.kind === "pdf" ? "PDF" : "Image" } }));
  const sub = await Submission.create({ actionItemId: item._id, startupId: hq.startup._id, authorId: req.user._id, body: req.body.body, attachments: [...links, ...files] });
  await ActionItem.updateOne({ _id: item._id }, { status: "in_review" });
  await notify(await managerIds(hq.startup._id), { type: "hq_review", actorId: req.user._id, startupId: hq.startup._id, itemId: item._id, text: `${displayName(req.user)} handed in "${item.title}" for review.` });
  res.status(201).json({ submissionId: String(sub._id) });
}));

r.post("/hq/:id/items/:itemId/review", requireUser, body(z.object({ action: z.enum(["ship", "changes"]), comment: z.string().max(1000).transform(clean).default("") }).strict()), h(async (req, res) => {
  const hq = await loadHq(req, res, { manage: true });
  if (!hq) return;
  const item = await loadItem(req, res, hq);
  if (!item) return;
  if (item.status !== "in_review") return res.status(400).json({ error: "Nothing is waiting for review here." });
  const sub = await Submission.findOne({ actionItemId: item._id }).sort({ createdAt: -1 });
  const ship = req.body.action === "ship";
  if (!ship && !req.body.comment.trim()) return res.status(400).json({ error: "Say what needs to change." });
  if (sub) Object.assign(sub, { status: ship ? "approved" : "changes_requested", reviewComment: req.body.comment, reviewedBy: req.user._id }), await sub.save();
  await ActionItem.updateOne({ _id: item._id }, ship ? { status: "shipped", shippedAt: new Date() } : { status: "doing" });
  const people = item.assigneeIds.length ? item.assigneeIds : [sub?.authorId].filter(Boolean);
  if (ship) {
    const names = (await WebUser.find({ _id: { $in: people } }).select("name username").lean()).map(displayName).join(" and ");
    await systemMessage(hq.startup, `${names || "The team"} shipped "${item.title}"`);
    await notify(people, { type: "hq_shipped", actorId: req.user._id, startupId: hq.startup._id, itemId: item._id, text: `"${item.title}" is shipped.` });
  } else {
    await notify(people, { type: "hq_changes", actorId: req.user._id, startupId: hq.startup._id, itemId: item._id, text: `${displayName(req.user)} asked for changes on "${item.title}": ${req.body.comment.slice(0, 120)}` });
  }
  res.json({ status: ship ? "shipped" : "doing" });
}));

// ---------- Ship Log and reports ----------
r.get("/hq/:id/shipped", requireUser, h(async (req, res) => {
  const hq = await loadHq(req, res);
  if (!hq) return;
  const items = await ActionItem.find({ startupId: hq.startup._id, status: "shipped" }).sort({ shippedAt: -1 }).limit(200).lean();
  res.json({ items: await shapeItems(items, req.user._id) });
}));

r.get("/hq/:id/reports", requireUser, h(async (req, res) => {
  const hq = await loadHq(req, res, { manage: true });
  if (!hq) return;
  const rows = await WeeklyReport.find({ startupId: hq.startup._id }).sort({ generatedAt: -1 }).limit(10).lean();
  res.json({ reports: rows.map((x) => ({ id: String(x._id), week: x.week, data: x.data, generatedAt: x.generatedAt })) });
}));

r.post("/hq/:id/reports", requireUser, chatLimit, h(async (req, res) => {
  const hq = await loadHq(req, res, { manage: true });
  if (!hq) return;
  const data = await buildReport(hq.startup);
  const row = await WeeklyReport.create({ startupId: hq.startup._id, week: data.week, data });
  res.status(201).json({ report: { id: String(row._id), week: row.week, data, generatedAt: row.generatedAt } });
}));

export default r;
