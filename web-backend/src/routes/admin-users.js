// /web/v1/admin/users: find members, see what they do, edit their profile, suspend, sign out, make them an admin,
// delete. Any admin can manage ordinary members; only the owner can manage other admins, change who is an admin
// and delete accounts. Nobody can do any of that to the owner.
import { Router } from "express";
import { z } from "zod";
import { WebUser } from "../models/WebUser.js";
import { Post } from "../models/Post.js";
import { Comment } from "../models/Comment.js";
import { Vote } from "../models/Vote.js";
import { Follow } from "../models/Follow.js";
import { Message } from "../models/Message.js";
import { Membership } from "../models/Membership.js";
import { Startup } from "../models/Startup.js";
import { Event } from "../models/Event.js";
import { Feedback } from "../models/Feedback.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { requireOwner } from "../middleware/auth.js";
import { body, h, isId } from "../middleware/validate.js";
import { ADMIN_FILTER, isAdminUser, isOwnerEmail } from "../config/admins.js";
import { publicUser } from "../services/shape.js";
import { prefsOf } from "../services/email/plan.js";
import { revokeAll } from "../services/tokens.js";
import { disconnectUser } from "../services/live.js";
import { deleteMember } from "../services/members.js";
import { apart } from "../services/world/crew.js";
import { profile, saveProfile } from "./users.js";

const r = Router();
const PAGE = 50;
const DAY = 864e5;
const row = (u) => ({ ...publicUser(u), email: u.email, status: u.status, lastActiveAt: u.lastActiveAt, isAdmin: isAdminUser(u), isOwner: isOwnerEmail(u.email) });

const FILTERS = {
  all: () => ({}),
  founder: () => ({ roles: "founder" }),
  builder: () => ({ roles: "builder" }),
  admin: () => ADMIN_FILTER,
  suspended: () => ({ status: "banned" }),
  quiet: () => ({ status: "active", lastActiveAt: { $lt: new Date(Date.now() - 14 * DAY) } }), // no visit for 2 weeks
  unfinished: () => ({ "roles.0": { $exists: false } }),
};

r.get("/users", h(async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 60);
  const re = q ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null;
  const filter = { $and: [
    { status: { $ne: "deleted" } },
    (Object.hasOwn(FILTERS, String(req.query.filter)) ? FILTERS[req.query.filter] : FILTERS.all)(),
    re ? { $or: [{ username: re }, { name: re }, { email: re }] } : {},
  ] };
  const page = Math.max(0, Math.min(1000, Number.parseInt(req.query.page, 10) || 0));
  const [users, total] = await Promise.all([
    WebUser.find(filter).sort({ createdAt: -1, _id: -1 }).skip(page * PAGE).limit(PAGE).lean(),
    WebUser.countDocuments(filter),
  ]);
  res.json({ users: users.map(row), total, more: (page + 1) * PAGE < total });
}));

// Loads the member in the address into req.member.
const member = h(async (req, res, next) => {
  req.member = isId(req.params.id) ? await WebUser.findOne({ _id: req.params.id, status: { $ne: "deleted" } }).lean() : null;
  return req.member ? next() : res.status(404).json({ error: "Not found." });
});
// For changes: not yourself, never the owner, and other admins only by the owner.
const mayChange = (req, res, next) => {
  const u = req.member;
  if (String(u._id) === String(req.user._id)) return res.status(400).json({ error: "You can't do this to your own account." });
  if (isOwnerEmail(u.email)) return res.status(403).json({ error: "The owner's account can't be changed here." });
  if (isAdminUser(u) && !req.user.isOwner) return res.status(403).json({ error: "Only the owner can change another admin." });
  next();
};

r.get("/users/:id", member, h(async (req, res) => {
  const u = req.member;
  const id = u._id;
  const since = new Date(Date.now() - 30 * DAY);
  const [posts, comments, upvotes, followers, following, messages, feedback, devices, recent, visits, memberships] = await Promise.all([
    Post.countDocuments({ authorId: id, status: { $ne: "removed" } }),
    Comment.countDocuments({ authorId: id, status: { $ne: "removed" } }),
    Vote.countDocuments({ userId: id }),
    Follow.countDocuments({ followingId: id }),
    Follow.countDocuments({ followerId: id }),
    Message.countDocuments({ senderId: id, kind: "text" }),
    Feedback.countDocuments({ userId: id }),
    RefreshToken.distinct("family", { userId: id, usedAt: null, expiresAt: { $gt: new Date() } }),
    Post.find({ authorId: id, status: { $ne: "removed" } }).sort({ createdAt: -1 }).limit(5).select("type title body status anonymous upvoteCount commentCount createdAt").lean(),
    Event.aggregate([{ $match: { userId: id, at: { $gte: since } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$at", timezone: "Asia/Kolkata" } } } }, { $count: "n" }]),
    Membership.find({ userId: id, status: "active" }).select("startupId").lean(),
  ]);
  const hqs = await Startup.find({ _id: { $in: memberships.map((m) => m.startupId) } }).select("name ownerId").lean();
  res.json({
    user: row(u),
    stats: { posts, comments, upvotes, followers, following, messages, feedback, signIns: devices.length, daysVisited: visits[0]?.n || 0 },
    hqs: hqs.map((s) => ({ id: String(s._id), name: s.name, owner: String(s.ownerId) === String(id) })),
    awayEmails: prefsOf(u).away,
    // Anonymous questions are marked, so an admin doesn't name the author by accident.
    recent: recent.map((p) => ({ id: String(p._id), type: p.type, text: String(p.title || p.body || "A photo").slice(0, 140), status: p.status, anonymous: p.anonymous, upvotes: p.upvoteCount, comments: p.commentCount, createdAt: p.createdAt })),
  });
}));

r.patch("/users/:id", member, mayChange, body(profile), h(async (req, res) => {
  const user = await saveProfile(req.member._id, req.body);
  if (!user) return res.status(409).json({ error: "That username is taken." });
  res.json({ user: row(user) });
}));

const signOut = async (userId) => {
  await revokeAll(userId);
  disconnectUser(userId);
};

r.post("/users/:id/ban", member, mayChange, body(z.object({ banned: z.boolean() }).strict()), h(async (req, res) => {
  const status = req.body.banned ? "banned" : "active";
  await WebUser.updateOne({ _id: req.member._id }, { status });
  if (req.body.banned) { await signOut(req.member._id); await apart(req.member._id); }
  res.json({ ok: true, status });
}));

r.post("/users/:id/signout", member, mayChange, h(async (req, res) => {
  await signOut(req.member._id);
  res.json({ ok: true });
}));

r.post("/users/:id/admin", requireOwner, member, mayChange, body(z.object({ admin: z.boolean() }).strict()), h(async (req, res) => {
  if (req.body.admin && (req.member.status !== "active" || !req.member.username)) return res.status(400).json({ error: "They need an active account with a finished profile first." });
  await WebUser.updateOne({ _id: req.member._id }, { adminRole: req.body.admin });
  res.json({ ok: true, isAdmin: req.body.admin });
}));

// confirm = their email, typed by the owner, so a wrong press can't delete anyone.
r.delete("/users/:id", requireOwner, member, mayChange, body(z.object({ confirm: z.string().max(200) }).strict()), h(async (req, res) => {
  if (req.body.confirm.trim().toLowerCase() !== req.member.email) return res.status(400).json({ error: "Type their email exactly to delete the account." });
  await deleteMember(req.member);
  res.json({ ok: true });
}));

export default r;
