// /web/v1/notifications: your in-app notifications.
import { Router } from "express";
import { z } from "zod";
import { Notification } from "../models/Notification.js";
import { WebUser } from "../models/WebUser.js";
import { Post } from "../models/Post.js";
import { requireUser } from "../middleware/auth.js";
import { body, h, isId } from "../middleware/validate.js";
import { authorCard } from "../services/shape.js";

const r = Router();

r.get("/notifications", requireUser, h(async (req, res) => {
  const rows = await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
  const actors = new Map(
    (await WebUser.find({ _id: { $in: rows.map((n) => n.actorId).filter(Boolean) } }).select("username name avatarUrl roles").lean()).map((u) => [String(u._id), u])
  );
  const posts = new Map(
    (await Post.find({ _id: { $in: rows.map((n) => n.postId).filter(Boolean) } }).select("title body type").lean()).map((p) => [String(p._id), p])
  );
  const unread = await Notification.countDocuments({ userId: req.user._id, read: false });
  res.json({
    unread,
    notifications: rows.map((n) => {
      const p = n.postId && posts.get(String(n.postId));
      return {
        id: String(n._id),
        type: n.type,
        actor: n.actorId ? authorCard(actors.get(String(n.actorId))) : null,
        postId: n.postId ? String(n.postId) : null,
        hqId: n.startupId ? String(n.startupId) : null,
        itemId: n.itemId ? String(n.itemId) : null,
        postTitle: p ? (p.title || p.body).slice(0, 80) : "",
        text: n.text,
        read: n.read,
        createdAt: n.createdAt,
      };
    }),
  });
}));

r.post("/notifications/read", requireUser, body(z.object({ ids: z.array(z.string().refine(isId)).max(100).optional() }).strict()), h(async (req, res) => {
  const filter = { userId: req.user._id, read: false };
  if (req.body.ids) filter._id = { $in: req.body.ids };
  await Notification.updateMany(filter, { read: true });
  res.json({ ok: true });
}));

export default r;
