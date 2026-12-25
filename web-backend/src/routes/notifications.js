// /web/v1/notifications: your in-app notifications.
import { Router } from "express";
import { emitTo } from "../services/live.js";
import { z } from "zod";
import { Notification } from "../models/Notification.js";
import { Post } from "../models/Post.js";
import { requireUser } from "../middleware/auth.js";
import { body, h, isId } from "../middleware/validate.js";
import { authorCard, cardsById } from "../services/shape.js";

const r = Router();

export const unreadNotifications = (userId) => Notification.countDocuments({ userId, read: false });

// Only the number, for the badge.
r.get("/notifications/unread", requireUser, h(async (req, res) => res.json({ unread: await unreadNotifications(req.user._id) })));

r.get("/notifications", requireUser, h(async (req, res) => {
  const [rows, unread] = await Promise.all([Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50).lean(), unreadNotifications(req.user._id)]);
  const [actors, found] = await Promise.all([
    cardsById(rows.map((n) => n.actorId)),
    Post.find({ _id: { $in: rows.map((n) => n.postId).filter(Boolean) } }).select("title body type").lean(),
  ]);
  const posts = new Map(found.map((p) => [String(p._id), p]));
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
        worldId: n.worldId ? String(n.worldId) : null,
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
  emitTo([req.user._id], "notification", {}); // the number goes away in every open tab
  res.json({ ok: true });
}));

export default r;
