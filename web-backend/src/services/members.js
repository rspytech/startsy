// Deleting a member (Admin -> Users, owner only). Can't be undone. Their personal details, posts, comments, upvotes,
// follows and message texts go; the empty account row stays as "Deleted member", so other people's chats and team
// records still make sense. Their HQ passes to the longest-standing teammate who has no HQ of their own; with no
// such person it is deleted too.
import crypto from "node:crypto";
import { WebUser } from "../models/WebUser.js";
import { Post } from "../models/Post.js";
import { Comment } from "../models/Comment.js";
import { Vote } from "../models/Vote.js";
import { Follow } from "../models/Follow.js";
import { Block } from "../models/Block.js";
import { Chat } from "../models/Chat.js";
import { Message } from "../models/Message.js";
import { Notification } from "../models/Notification.js";
import { Feedback } from "../models/Feedback.js";
import { GamePlay } from "../models/GamePlay.js";
import { LevelPlay } from "../models/LevelPlay.js";
import { Event } from "../models/Event.js";
import { Startup } from "../models/Startup.js";
import { Membership } from "../models/Membership.js";
import { ActionItem } from "../models/ActionItem.js";
import { Submission } from "../models/Submission.js";
import { Invite } from "../models/Invite.js";
import { WeeklyReport } from "../models/WeeklyReport.js";
import { revokeAll } from "./tokens.js";
import { disconnectUser } from "./live.js";
import { syncChatMembership } from "./hq.js";
import mongoose from "mongoose";
import { hide } from "./world/board.js";
import { apart } from "./world/crew.js";
import { over } from "./world/play.js";
import { branches, close } from "./world/garage.js";
import { forgetGame, gameOf } from "./world/games.js";
import { WorldGame } from "../models/WorldGame.js";

async function passOnHq(startup, userId) {
  const team = await Membership.find({ startupId: startup._id, status: "active", userId: { $ne: userId } }).sort({ joinedAt: 1 }).lean();
  const busy = new Set((await Startup.find({ ownerId: { $in: team.map((m) => m.userId) } }).select("ownerId").lean()).map((s) => String(s.ownerId)));
  const next = team.find((m) => !busy.has(String(m.userId)));
  if (next) {
    await Startup.updateOne({ _id: startup._id }, { ownerId: next.userId });
    await Membership.updateOne({ _id: next._id }, { permission: "owner" });
    return;
  }
  await Membership.updateMany({ startupId: startup._id }, { status: "removed", removedAt: new Date() });
  await syncChatMembership(startup); // closes the team chat in their open tabs
  if (startup.chatId) await Promise.all([Chat.deleteOne({ _id: startup.chatId }), Message.deleteMany({ chatId: startup.chatId })]);
  await Promise.all([ActionItem, Submission, Invite, WeeklyReport, Membership].map((M) => M.deleteMany({ startupId: startup._id })));
  await Startup.deleteOne({ _id: startup._id });
}

export async function deleteMember(user) {
  const id = user._id;
  // First lock the account, so nothing new is added while the rest is cleaned up.
  await WebUser.updateOne({ _id: id }, { status: "banned", adminRole: false });
  await revokeAll(id);
  disconnectUser(id);

  const own = await Startup.findOne({ ownerId: id }).lean();
  if (own) await passOnHq(own, id);
  const teams = (await Membership.find({ userId: id, status: { $in: ["active", "invited"] } }).select("startupId").lean()).map((m) => m.startupId);
  await Membership.updateMany({ userId: id }, { status: "removed", permission: "member", removedAt: new Date() });
  await ActionItem.updateMany({ assigneeIds: id }, { $pull: { assigneeIds: id } });
  for (const s of await Startup.find({ _id: { $in: teams } }).lean()) await syncChatMembership(s);

  // startsy world: their game goes, and what the first version of the game (until December 2026) kept about them.
  await over(id, "erase").catch((e) => { if (!e.say) throw e; }); // a company that runs is sold, so that its co-founders get their part. Whoever works for somebody else has none
  await apart(id);
  const world = await gameOf(id);
  if (world) for (const x of await branches(world)) close(x); // left when they worked for somebody else
  hide(id);
  forgetGame(id);
  const old = (name, match) => mongoose.connection.collection(name).deleteMany(match);
  await Promise.all([WorldGame.deleteOne({ _id: id }), WorldGame.updateMany({ friends: id }, { $pull: { friends: id } }), old("worldplayers", { _id: id }), old("worldstartups", { founderId: id }), old("worldtalks", { userId: id }), old("worldoffers", { $or: [{ fromId: id }, { toId: id }] })]);

  // Other groups: leave them; an owner hands over to whoever has been there longest.
  for (const c of await Chat.find({ type: "group", startupId: null, "members.userId": id }).lean()) {
    const rest = c.members.filter((m) => String(m.userId) !== String(id));
    await Chat.updateOne({ _id: c._id }, { $set: { members: rest, ...(String(c.ownerId) === String(id) ? { ownerId: rest[0]?.userId || null } : {}) } });
  }
  await Message.updateMany({ senderId: id }, { status: "deleted", body: "" });
  await Chat.updateMany({ "lastMessage.senderId": id }, { $set: { "lastMessage.body": "", "lastMessage.kind": "deleted" } });

  // Keep the counts on other people's posts right.
  const votes = (await Vote.find({ userId: id }).select("targetId").lean()).map((v) => v.targetId);
  await Post.updateMany({ _id: { $in: votes }, upvoteCount: { $gt: 0 } }, { $inc: { upvoteCount: -1 } });
  const comments = await Comment.aggregate([{ $match: { authorId: id, status: { $ne: "removed" } } }, { $group: { _id: "$postId", n: { $sum: 1 } } }]);
  for (const c of comments) await Post.updateOne({ _id: c._id }, { $inc: { commentCount: -c.n } });

  await Promise.all([
    Post.updateMany({ authorId: id }, { $set: { status: "removed", title: "", body: "", images: [], link: "", pinned: false } }),
    Comment.updateMany({ authorId: id }, { status: "removed", body: "(deleted)" }),
    Vote.deleteMany({ userId: id }),
    Follow.deleteMany({ $or: [{ followerId: id }, { followingId: id }] }),
    Block.deleteMany({ $or: [{ blockerId: id }, { blockedId: id }] }),
    Notification.deleteMany({ $or: [{ userId: id }, { actorId: id }] }),
    Feedback.deleteMany({ userId: id }),
    Event.updateMany({ userId: id }, { userId: null }),
    GamePlay.updateMany({ userId: id }, { userId: null, name: "" }),
    LevelPlay.deleteMany({ userId: id }),
  ]);

  // Last: empty the account. The email is freed, so they can join again.
  await WebUser.replaceOne({ _id: id }, {
    email: `deleted-${id}@deleted.invalid`,
    passwordHash: crypto.randomBytes(32).toString("hex"), // matches no password
    username: `deleted-${id}`,
    name: "Deleted member",
    status: "deleted",
    createdAt: user.createdAt,
    lastActiveAt: user.lastActiveAt,
  });
}
