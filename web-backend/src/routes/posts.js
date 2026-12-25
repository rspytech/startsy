// /web/v1/posts, comments, votes, reports, topics and public articles: the Community.
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Post } from "../models/Post.js";
import { Comment } from "../models/Comment.js";
import { Vote } from "../models/Vote.js";
import { Report } from "../models/Report.js";
import { WorldGame } from "../models/WorldGame.js";
import { Topic } from "../models/Topic.js";
import { WebUser } from "../models/WebUser.js";
import { Notification } from "../models/Notification.js";
import { Message } from "../models/Message.js";
import { Chat } from "../models/Chat.js";
import { requireUser, optionalUser } from "../middleware/auth.js";
import { body, query, h, isId } from "../middleware/validate.js";
import { postLimit, commentLimit, uploadLimit } from "../middleware/limits.js";
import { imageUpload, sniffImage, storeImage } from "../services/upload.js";
import { clean, slugify } from "../services/text.js";
import { firstPage } from "../services/arrive.js";
import { feedCache, topicCache } from "../services/cache.js";
import { followedIds } from "../services/social.js";
import { shapePosts, shapeComments } from "../services/shape.js";

const r = Router();
const PAGE = 20;
const AUTO_HIDE_AT = 3;

const notify = (doc) => (String(doc.userId) === String(doc.actorId) ? null : Notification.create(doc).catch(() => {}));

// ---------- topics ----------
export async function activeTopics() {
  const topics = await topicCache.get("active", () => Topic.find({ active: true }).sort({ order: 1, name: 1 }).lean());
  return { topics: topics.map((t) => ({ slug: t.slug, name: t.name })) };
}
r.get("/topics", h(async (req, res) => res.json(await activeTopics())));

// ---------- feed ----------
export const listQuery = z.object({
  type: z.enum(["post", "question", "article"]).optional(),
  topic: z.string().max(40).optional(),
  sort: z.enum(["latest", "top"]).default("latest"),
  author: z.string().max(30).optional(),
  following: z.enum(["1"]).optional(), // only people the viewer follows
  cursor: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(PAGE).default(PAGE),
});

export async function listPosts(q, viewer) {
  const filter = { status: "visible" };
  if (q.type) filter.type = q.type;
  if (q.topic) filter.topic = q.topic;
  if (q.author) {
    const a = await WebUser.findOne({ username: q.author.toLowerCase() }).select("_id").lean();
    if (!a) return { posts: [], nextCursor: null };
    filter.authorId = a._id;
    // Someone else's profile never lists their anonymous questions.
    if (!viewer || String(viewer._id) !== String(a._id)) filter.anonymous = { $ne: true };
  }
  if (q.following && viewer) {
    const ids = await followedIds(viewer._id);
    filter.authorId = q.author ? (ids.includes(String(filter.authorId)) ? filter.authorId : null) : { $in: ids };
    filter.anonymous = { $ne: true };
  }
  // The first page is the same for everyone (only the upvoted marks differ), so it is loaded once for all.
  const shared = !q.cursor && !q.author && !q.following;
  const load = (find) => (shared ? feedCache.get(`feed|${JSON.stringify([q.type, q.topic, q.sort, q.limit])}`, find) : find());
  let rows;
  let nextCursor = null;
  if (q.sort === "top") {
    // Top this week: most upvoted in the last 7 days. Cursor = how many were already shown.
    const skip = Math.max(0, Number(q.cursor) || 0);
    filter.createdAt = { $gte: new Date(Date.now() - 7 * 864e5) };
    rows = await load(() => Post.find(filter).sort({ upvoteCount: -1, createdAt: -1 }).skip(skip).limit(q.limit + 1).lean());
    if (rows.length > q.limit) nextCursor = String(skip + q.limit);
  } else {
    // Latest: cursor = "<time>_<id>" of the last post shown.
    if (q.cursor) {
      const [t, id] = q.cursor.split("_");
      if (isId(id) && !isNaN(Number(t)))
        filter.$or = [{ createdAt: { $lt: new Date(Number(t)) } }, { createdAt: new Date(Number(t)), _id: { $lt: new mongoose.Types.ObjectId(id) } }];
    }
    rows = await load(() => Post.find(filter).sort({ createdAt: -1, _id: -1 }).limit(q.limit + 1).lean());
    if (rows.length > q.limit) {
      const last = rows[q.limit - 1];
      nextCursor = `${new Date(last.createdAt).getTime()}_${last._id}`;
    }
  }
  rows = rows.slice(0, q.limit);
  if (shared && !q.type && !q.topic && q.sort === "latest") firstPage.ids = rows.map((p) => p._id);
  return { posts: await shapePosts(rows, viewer), nextCursor };
}

r.get("/posts", requireUser, query(listQuery), h(async (req, res) => res.json(await listPosts(req.q, req.user))));

// Public articles (the /blog pages; no sign-in needed).
r.get("/articles", optionalUser, query(listQuery.omit({ type: true })), h(async (req, res) =>
  res.json(await listPosts({ ...req.q, type: "article" }, req.user))
));

r.get("/articles/:slug", optionalUser, h(async (req, res) => {
  const p = await Post.findOne({ slug: String(req.params.slug), type: "article", status: "visible" }).lean();
  if (!p) return res.status(404).json({ error: "Article not found." });
  res.json({ post: (await shapePosts([p], req.user, { full: true }))[0] });
}));

// ---------- one post ----------
r.get("/posts/:id", requireUser, h(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Post not found." });
  const p = await Post.findById(req.params.id).lean();
  const canSee = p && (p.status === "visible" || req.user.isAdmin || (p.status === "hidden" && String(p.authorId) === String(req.user._id)));
  if (!canSee) return res.status(404).json({ error: "Post not found." });
  res.json({ post: (await shapePosts([p], req.user, { full: true }))[0] });
}));

const newPost = z
  .object({
    type: z.enum(["post", "question", "article"]),
    title: z.string().max(140, "Keep the title under 140 characters.").transform(clean).default(""),
    body: z.string().max(20000, "That is too long (20,000 characters at most).").transform(clean).default(""),
    images: z.array(z.string().url().max(400).refine((u) => u.startsWith("https://"))).max(4).default([]),
    link: z.union([z.string().trim().url("Use a full link starting with https://").max(300).refine((u) => /^https?:\/\//.test(u)), z.literal("")]).default(""),
    topic: z.string().max(40).default(""),
    anonymous: z.boolean().default(false),
    isOfficial: z.boolean().default(false),
  })
  .strict()
  .superRefine((p, ctx) => {
    if (p.type === "article" && p.title.length < 5) ctx.addIssue({ code: "custom", message: "Give your article a title (5+ characters)." });
    if (p.type === "article" && p.body.length < 100) ctx.addIssue({ code: "custom", message: "An article needs at least 100 characters." });
    if (p.type === "question" && p.title.length < 5 && p.body.length < 5) ctx.addIssue({ code: "custom", message: "Write your question." });
    if (p.type === "post" && !p.body && !p.images.length && !p.link) ctx.addIssue({ code: "custom", message: "Write something, or add an image or link." });
  });

r.post("/posts", requireUser, postLimit, body(newPost), h(async (req, res) => {
  const b = req.body;
  if (!req.user.username) return res.status(403).json({ error: "Finish your profile before posting." });
  if (b.topic && !(await Topic.exists({ slug: b.topic, active: true }))) return res.status(400).json({ error: "Pick a topic from the list." });
  const doc = {
    authorId: req.user._id,
    type: b.type,
    title: b.title,
    body: b.body,
    images: b.type === "article" ? b.images.slice(0, 1) : b.images,
    link: b.link,
    topic: b.topic,
    anonymous: b.type === "question" && b.anonymous,
    isOfficial: b.type === "article" && b.isOfficial && req.user.isAdmin,
  };
  if (b.type === "article") {
    let slug = slugify(b.title);
    if (await Post.exists({ slug })) slug = `${slug}-${Date.now().toString(36)}`;
    doc.slug = slug;
  }
  const post = await Post.create(doc);
  res.status(201).json({ post: (await shapePosts([post.toObject()], req.user, { full: true }))[0] });
}));

r.delete("/posts/:id", requireUser, h(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Post not found." });
  const p = await Post.findById(req.params.id);
  if (!p || p.status === "removed") return res.status(404).json({ error: "Post not found." });
  if (String(p.authorId) !== String(req.user._id) && !req.user.isAdmin) return res.status(403).json({ error: "You can only delete your own posts." });
  p.status = "removed";
  await p.save();
  res.json({ ok: true });
}));

r.post("/uploads/image", requireUser, uploadLimit, imageUpload.single("image"), h(async (req, res) => {
  if (!sniffImage(req.file?.buffer)) return res.status(400).json({ error: "Choose a JPEG, PNG, WebP or GIF under 5 MB." });
  res.status(201).json({ url: await storeImage(req.file.buffer, "posts") });
}));

// ---------- votes ----------
r.post("/posts/:id/vote", requireUser, h(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Post not found." });
  const p = await Post.findOne({ _id: req.params.id, status: "visible" }).select("authorId").lean();
  if (!p) return res.status(404).json({ error: "Post not found." });
  const removed = await Vote.findOneAndDelete({ targetId: p._id, userId: req.user._id });
  if (removed) {
    const after = await Post.findByIdAndUpdate(p._id, { $inc: { upvoteCount: -1 } }, { new: true }).lean();
    return res.json({ voted: false, upvoteCount: after.upvoteCount });
  }
  try {
    await Vote.create({ targetId: p._id, userId: req.user._id });
  } catch (e) {
    if (e.code !== 11000) throw e; // a double click: already voted
    const now = await Post.findById(p._id).lean();
    return res.json({ voted: true, upvoteCount: now.upvoteCount });
  }
  const after = await Post.findByIdAndUpdate(p._id, { $inc: { upvoteCount: 1 } }, { new: true }).lean();
  notify({ userId: p.authorId, actorId: req.user._id, type: "upvote", postId: p._id });
  res.json({ voted: true, upvoteCount: after.upvoteCount });
}));

// ---------- comments ----------
r.get("/posts/:id/comments", requireUser, h(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Post not found." });
  const rows = await Comment.find({ postId: req.params.id, status: { $ne: "removed" } }).sort({ createdAt: 1 }).limit(500).lean();
  const visible = req.user.isAdmin ? rows : rows.filter((c) => c.status === "visible" || String(c.authorId) === String(req.user._id));
  res.json({ comments: await shapeComments(visible, req.user) });
}));

const newComment = z
  .object({
    body: z.string().min(1, "Write a comment.").max(2000, "Keep it under 2,000 characters.").transform(clean),
    parentId: z.string().refine(isId).nullable().default(null),
    anonymous: z.boolean().default(false),
  })
  .strict();

r.post("/posts/:id/comments", requireUser, commentLimit, body(newComment), h(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Post not found." });
  if (!req.user.username) return res.status(403).json({ error: "Finish your profile before commenting." });
  if (!req.body.body) return res.status(400).json({ error: "Write a comment." });
  const p = await Post.findOne({ _id: req.params.id, status: "visible" }).lean();
  if (!p) return res.status(404).json({ error: "Post not found." });
  let parent = null;
  if (req.body.parentId) {
    parent = await Comment.findOne({ _id: req.body.parentId, postId: p._id }).lean();
    if (!parent) return res.status(400).json({ error: "That comment no longer exists." });
    if (parent.parentId) req.body.parentId = String(parent.parentId); // keep replies one level deep
  }
  // Anonymous comments only under questions (like anonymous questions).
  const anonymous = p.type === "question" && req.body.anonymous;
  const c = await Comment.create({ postId: p._id, authorId: req.user._id, parentId: req.body.parentId, body: req.body.body, anonymous });
  await Post.updateOne({ _id: p._id }, { $inc: { commentCount: 1 } });
  const actorId = anonymous ? null : req.user._id;
  if (String(p.authorId) !== String(req.user._id)) notify({ userId: p.authorId, actorId, type: "comment", postId: p._id, commentId: c._id });
  if (parent && String(parent.authorId) !== String(req.user._id) && String(parent.authorId) !== String(p.authorId))
    notify({ userId: parent.authorId, actorId, type: "reply", postId: p._id, commentId: c._id });
  res.status(201).json({ comment: (await shapeComments([c.toObject()], req.user))[0] });
}));

r.delete("/comments/:id", requireUser, h(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Comment not found." });
  const c = await Comment.findById(req.params.id);
  if (!c || c.status === "removed") return res.status(404).json({ error: "Comment not found." });
  if (String(c.authorId) !== String(req.user._id) && !req.user.isAdmin) return res.status(403).json({ error: "You can only delete your own comments." });
  c.status = "removed";
  await c.save();
  await Post.updateOne({ _id: c.postId, commentCount: { $gt: 0 } }, { $inc: { commentCount: -1 } });
  res.json({ ok: true });
}));

// ---------- reports ----------
const newReport = z
  .object({
    targetType: z.enum(["post", "comment", "message", "world"]),
    targetId: z.string().refine(isId, "Bad id."),
    reason: z.string().max(300).transform(clean).default(""),
  })
  .strict();

// false = this person has reported it before.
const file = (req) => Report.create({ ...req.body, reporterId: req.user._id }).then(() => true, (e) => { if (e.code === 11000) return false; throw e; });

r.post("/reports", requireUser, body(newReport), h(async (req, res) => {
  if (req.body.targetType === "message") return reportMessage(req, res);
  if (req.body.targetType === "world") return reportStartup(req, res);
  const Model = req.body.targetType === "post" ? Post : Comment;
  const target = await Model.findOne({ _id: req.body.targetId, status: { $ne: "removed" } });
  if (!target) return res.status(404).json({ error: "Not found." });
  if (String(target.authorId) === String(req.user._id)) return res.status(400).json({ error: "You can't report your own content." });
  if (!(await file(req))) return res.json({ ok: true, alreadyReported: true });
  const distinct = await Report.countDocuments({ targetId: target._id, status: "open" });
  target.reportCount = distinct;
  if (distinct >= AUTO_HIDE_AT && target.status === "visible") target.status = "hidden"; // waits for an admin
  await target.save();
  res.status(201).json({ ok: true });
}));

// A chat message can be reported only by someone in that chat. It is never hidden automatically (only the
// chat's members see it anyway); it goes to the admin's moderation queue.
async function reportMessage(req, res) {
  const m = await Message.findOne({ _id: req.body.targetId, status: "visible", kind: "text" }).lean();
  const chat = m && (await Chat.findById(m.chatId).select("members").lean());
  if (!chat || !chat.members.some((x) => String(x.userId) === String(req.user._id))) return res.status(404).json({ error: "Not found." });
  if (String(m.senderId) === String(req.user._id)) return res.status(400).json({ error: "You can't report your own message." });
  if (!(await file(req))) return res.json({ ok: true, alreadyReported: true });
  await Message.updateOne({ _id: m._id }, { reportCount: await Report.countDocuments({ targetId: m._id, status: "open" }) });
  res.status(201).json({ ok: true });
}

// The name of somebody's startup in startsy world (the id is its founder's). It goes to the admin's moderation queue too.
async function reportStartup(req, res) {
  if (!(await WorldGame.exists({ _id: req.body.targetId, card: { $ne: null } }))) return res.status(404).json({ error: "Not found." });
  if (req.body.targetId === String(req.user._id)) return res.status(400).json({ error: "You can't report your own startup." });
  res.status(201).json({ ok: true, alreadyReported: !(await file(req)) });
}

export default r;
