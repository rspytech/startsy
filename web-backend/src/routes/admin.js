// /web/v1/admin: moderation queue, users (ban), hide/restore content, official articles, topics, numbers.
// Every route checks the admin list (config/admins.js) on the server.
import { Router } from "express";
import { z } from "zod";
import { WebUser } from "../models/WebUser.js";
import { Post } from "../models/Post.js";
import { Comment } from "../models/Comment.js";
import { Report } from "../models/Report.js";
import { Topic } from "../models/Topic.js";
import { Notification } from "../models/Notification.js";
import { Message } from "../models/Message.js";
import { Chat } from "../models/Chat.js";
import { requireAdmin } from "../middleware/auth.js";
import { body, h, isId } from "../middleware/validate.js";
import { clean, slugify } from "../services/text.js";
import { shapePosts, shapeComments, publicUser, authorCard } from "../services/shape.js";
import { revokeAll } from "../services/tokens.js";
import { disconnectUser } from "../services/live.js";
import { buildInsights } from "../services/insights.js";

const r = Router();
r.use(requireAdmin);

// The Insights page: visitors, the sign-up funnel, sources, first steps, features, retention, problems.
r.get("/insights", h(async (req, res) => {
  const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
  res.json(await buildInsights({ days }));
}));

r.get("/metrics", h(async (req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 864e5);
  const [byRole, total, wau, newThisWeek, byType, openReports, hidden] = await Promise.all([
    WebUser.aggregate([{ $unwind: "$roles" }, { $group: { _id: "$roles", n: { $sum: 1 } } }]),
    WebUser.countDocuments(),
    WebUser.countDocuments({ lastActiveAt: { $gte: weekAgo } }),
    WebUser.countDocuments({ createdAt: { $gte: weekAgo } }),
    Post.aggregate([{ $match: { status: { $ne: "removed" } } }, { $group: { _id: "$type", n: { $sum: 1 } } }]),
    Report.countDocuments({ status: "open" }),
    Post.countDocuments({ status: "hidden" }),
  ]);
  const toObj = (rows) => Object.fromEntries(rows.map((x) => [x._id, x.n]));
  res.json({ users: { total, newThisWeek, weeklyActive: wau, byRole: toObj(byRole) }, posts: toObj(byType), reports: { open: openReports }, hiddenPosts: hidden });
}));

// Moderation queue: everything with open reports, plus anything auto-hidden.
r.get("/queue", h(async (req, res) => {
  const reports = await Report.find({ status: "open" }).sort({ createdAt: -1 }).limit(300).lean();
  const ids = (t) => [...new Set(reports.filter((x) => x.targetType === t).map((x) => String(x.targetId)))];
  const [posts, comments, hiddenPosts, messages] = await Promise.all([
    Post.find({ _id: { $in: ids("post") } }).lean(),
    Comment.find({ _id: { $in: ids("comment") } }).lean(),
    Post.find({ status: "hidden" }).lean(),
    Message.find({ _id: { $in: ids("message") } }).lean(),
  ]);
  // Reported chat messages: the admin sees the message, who sent it and which chat (not the whole chat).
  const chats = new Map((await Chat.find({ _id: { $in: messages.map((m) => m.chatId) } }).select("type name").lean()).map((c) => [String(c._id), c]));
  const senders = new Map((await WebUser.find({ _id: { $in: messages.map((m) => m.senderId) } }).select("username name avatarUrl roles").lean()).map((u) => [String(u._id), u]));
  const allPosts = [...new Map([...posts, ...hiddenPosts].map((p) => [String(p._id), p])).values()];
  const reasons = (id) => reports.filter((x) => String(x.targetId) === id).map((x) => x.reason).filter(Boolean);
  const viewer = { ...req.user, isAdmin: true };
  res.json({
    posts: (await shapePosts(allPosts, viewer, { full: true })).map((p) => ({ ...p, reports: reasons(p.id) })),
    comments: (await shapeComments(comments, viewer)).map((c, i) => ({ ...c, body: comments[i].body, reports: reasons(c.id) })),
    messages: messages.map((m) => {
      const c = chats.get(String(m.chatId));
      return {
        id: String(m._id),
        body: m.body,
        status: m.status,
        author: authorCard(senders.get(String(m.senderId))),
        chat: c ? (c.type === "group" ? `group "${c.name}"` : "a one-to-one chat") : "a deleted chat",
        createdAt: m.createdAt,
        reports: reasons(String(m._id)),
      };
    }),
  });
}));

const status = body(z.object({ status: z.enum(["visible", "hidden", "removed"]) }).strict());
for (const [path, Model, kind] of [["posts", Post, "post"], ["comments", Comment, "comment"]]) {
  r.post(`/${path}/:id/status`, status, h(async (req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: "Not found." });
    const doc = await Model.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!doc) return res.status(404).json({ error: "Not found." });
    // Deciding closes the reports for it.
    await Report.updateMany({ targetId: doc._id, status: "open" }, { status: "resolved" });
    if (req.body.status === "removed")
      await Notification.create({ userId: doc.authorId, type: "moderation", postId: kind === "post" ? doc._id : doc.postId, text: `Your ${kind} was removed for breaking the community rules.` });
    res.json({ ok: true, status: doc.status });
  }));
}

// Chat messages: "visible" keeps it, "removed" hides it from the chat ("Removed by startsy").
r.post("/messages/:id/status", body(z.object({ status: z.enum(["visible", "removed"]) }).strict()), h(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Not found." });
  const m = await Message.findOneAndUpdate({ _id: req.params.id, kind: "text", status: { $ne: "deleted" } }, { status: req.body.status }, { new: true });
  if (!m) return res.status(404).json({ error: "Not found." });
  await Report.updateMany({ targetId: m._id, status: "open" }, { status: "resolved" });
  if (req.body.status === "removed") {
    await Chat.updateOne({ _id: m.chatId, "lastMessage.id": m._id }, { $set: { "lastMessage.body": "", "lastMessage.kind": "deleted" } });
    await Notification.create({ userId: m.senderId, type: "moderation", text: "A chat message of yours was removed for breaking the community rules." });
  }
  res.json({ ok: true, status: m.status });
}));

r.post("/posts/:id/official", body(z.object({ isOfficial: z.boolean() }).strict()), h(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Not found." });
  const p = await Post.findOneAndUpdate({ _id: req.params.id, type: "article" }, { isOfficial: req.body.isOfficial }, { new: true });
  if (!p) return res.status(404).json({ error: "Only articles can be official." });
  res.json({ ok: true, isOfficial: p.isOfficial });
}));

// Pin a post above everyone's feed (the weekly prompt threads). At most 3 are pinned at a time.
r.post("/posts/:id/pin", body(z.object({ pinned: z.boolean() }).strict()), h(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Not found." });
  if (req.body.pinned && (await Post.countDocuments({ pinned: true, _id: { $ne: req.params.id } })) >= 3)
    return res.status(400).json({ error: "Three posts are pinned already. Unpin one first." });
  const p = await Post.findOneAndUpdate({ _id: req.params.id, status: "visible" }, { pinned: req.body.pinned }, { new: true });
  if (!p) return res.status(404).json({ error: "Not found." });
  res.json({ ok: true, pinned: p.pinned });
}));

r.get("/users", h(async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 60);
  const re = q ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null;
  const filter = re ? { $or: [{ username: re }, { name: re }, { email: re }] } : {};
  const users = await WebUser.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ users: users.map((u) => ({ ...publicUser(u), email: u.email, status: u.status, lastActiveAt: u.lastActiveAt })) });
}));

r.post("/users/:id/ban", body(z.object({ banned: z.boolean() }).strict()), h(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Not found." });
  if (String(req.params.id) === String(req.user._id)) return res.status(400).json({ error: "You can't ban yourself." });
  const u = await WebUser.findByIdAndUpdate(req.params.id, { status: req.body.banned ? "banned" : "active" }, { new: true });
  if (!u) return res.status(404).json({ error: "Not found." });
  if (req.body.banned) {
    await revokeAll(u._id);
    disconnectUser(u._id);
  }
  res.json({ ok: true, status: u.status });
}));

r.get("/topics", h(async (req, res) => res.json({ topics: await Topic.find().sort({ order: 1 }).lean() })));

const topic = z.object({ name: z.string().min(2).max(30).transform(clean), order: z.number().int().min(0).max(999).optional(), active: z.boolean().optional() }).strict();
r.post("/topics", body(topic), h(async (req, res) => {
  const slug = slugify(req.body.name);
  if (await Topic.exists({ slug })) return res.status(409).json({ error: "That topic exists." });
  res.status(201).json({ topic: await Topic.create({ ...req.body, slug }) });
}));
r.patch("/topics/:slug", body(topic.partial()), h(async (req, res) => {
  const t = await Topic.findOneAndUpdate({ slug: req.params.slug }, req.body, { new: true });
  if (!t) return res.status(404).json({ error: "Not found." });
  res.json({ topic: t });
}));

export default r;
