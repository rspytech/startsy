// /web/v1/users/:username/follow, /followers, /following, /block and /me/contacts: following and blocking.
import { Router } from "express";
import { WebUser } from "../models/WebUser.js";
import { Follow } from "../models/Follow.js";
import { Block } from "../models/Block.js";
import { Notification } from "../models/Notification.js";
import { requireUser } from "../middleware/auth.js";
import { h } from "../middleware/validate.js";
import { followLimit } from "../middleware/limits.js";
import { authorCard } from "../services/shape.js";
import { blockedEitherWay, mutualIds, socialFor } from "../services/social.js";
import { apart } from "../services/world/crew.js";

const r = Router();
const PAGE = 30;

// The other person, by username; answers 404 itself when there is no such active member.
async function target(req, res) {
  const user = await WebUser.findOne({ username: String(req.params.username).toLowerCase(), status: "active" }).lean();
  if (!user) res.status(404).json({ error: "No one with that username." });
  return user;
}

r.post("/users/:username/follow", requireUser, followLimit, h(async (req, res) => {
  const u = await target(req, res);
  if (!u) return;
  if (String(u._id) === String(req.user._id)) return res.status(400).json({ error: "You can't follow yourself." });
  if (!req.user.username) return res.status(403).json({ error: "Finish your profile first." });
  if (await blockedEitherWay(req.user._id, u._id)) return res.status(403).json({ error: "You can't follow this person." });
  try {
    await Follow.create({ followerId: req.user._id, followingId: u._id });
    // One "started following you" per pair and day at most, so follow/unfollow clicking can't spam.
    const recent = await Notification.exists({ userId: u._id, actorId: req.user._id, type: "follow", createdAt: { $gte: new Date(Date.now() - 864e5) } });
    if (!recent) await Notification.create({ userId: u._id, actorId: req.user._id, type: "follow" }).catch(() => {});
  } catch (e) {
    if (e.code !== 11000) throw e; // already following (double click)
  }
  res.json({ social: await socialFor(req.user, u) });
}));

r.delete("/users/:username/follow", requireUser, h(async (req, res) => {
  const u = await target(req, res);
  if (!u) return;
  await Follow.deleteOne({ followerId: req.user._id, followingId: u._id });
  res.json({ social: await socialFor(req.user, u) });
}));

// Lists of followers / following, newest first. cursor = how many were already shown.
for (const [path, mine, theirs] of [["followers", "followingId", "followerId"], ["following", "followerId", "followingId"]]) {
  r.get(`/users/:username/${path}`, requireUser, h(async (req, res) => {
    const u = await target(req, res);
    if (!u) return;
    const skip = Math.max(0, Number(req.query.cursor) || 0);
    const rows = await Follow.find({ [mine]: u._id }).sort({ createdAt: -1 }).skip(skip).limit(PAGE + 1).lean();
    const users = await WebUser.find({ _id: { $in: rows.slice(0, PAGE).map((x) => x[theirs]) }, status: "active" }).select("username name avatarUrl roles levels").lean();
    const byId = new Map(users.map((x) => [String(x._id), x]));
    res.json({
      users: rows.slice(0, PAGE).map((x) => byId.get(String(x[theirs]))).filter(Boolean).map(authorCard),
      nextCursor: rows.length > PAGE ? String(skip + PAGE) : null,
    });
  }));
}

// Blocking also removes any follow between the two, which ends one-to-one messaging between them.
r.post("/users/:username/block", requireUser, h(async (req, res) => {
  const u = await target(req, res);
  if (!u) return;
  if (String(u._id) === String(req.user._id)) return res.status(400).json({ error: "You can't block yourself." });
  await Block.updateOne({ blockerId: req.user._id, blockedId: u._id }, { $setOnInsert: { blockerId: req.user._id, blockedId: u._id } }, { upsert: true });
  await Follow.deleteMany({ $or: [{ followerId: req.user._id, followingId: u._id }, { followerId: u._id, followingId: req.user._id }] });
  await apart(req.user._id, u._id); // in startsy world too
  res.json({ social: await socialFor(req.user, u) });
}));

r.delete("/users/:username/block", requireUser, h(async (req, res) => {
  const u = await target(req, res);
  if (!u) return;
  await Block.deleteOne({ blockerId: req.user._id, blockedId: u._id });
  res.json({ social: await socialFor(req.user, u) });
}));

// People you can message: everyone you follow who follows you back (for "New message" and "New group").
r.get("/me/contacts", requireUser, h(async (req, res) => {
  const ids = await mutualIds(req.user._id);
  const users = await WebUser.find({ _id: { $in: ids }, status: "active" }).select("username name avatarUrl roles levels").sort({ name: 1 }).limit(500).lean();
  res.json({ users: users.map(authorCard) });
}));

export default r;
