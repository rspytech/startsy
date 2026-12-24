// /web/v1/chats and /web/v1/messages: one-to-one and group chats.
// Rules (founder, 2026-12-03): one-to-one only between people who follow each other and have not blocked each
// other; any member can create a group with people they follow mutually; the group's owner renames it and adds
// or removes members; anyone can leave; you can delete your own messages. Every change is also pushed live to
// the members' open tabs (services/live.js).
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Chat } from "../models/Chat.js";
import { Message } from "../models/Message.js";
import { WebUser } from "../models/WebUser.js";
import { requireUser } from "../middleware/auth.js";
import { body, h, isId } from "../middleware/validate.js";
import { messageLimit, chatLimit } from "../middleware/limits.js";
import { clean } from "../services/text.js";
import { authorCard, cardsById } from "../services/shape.js";
import { canMessage, mutualIds } from "../services/social.js";
import { emitTo } from "../services/live.js";
import { pushForMessage } from "../services/push.js";

const r = Router();
const MAX_MEMBERS = 50;
const PAGE = 40;
const NOT_MUTUAL = "You can message each other once you both follow each other.";

const memberIds = (chat) => chat.members.map((m) => String(m.userId));
const isMember = (chat, userId) => memberIds(chat).includes(String(userId));
const displayName = (u) => u?.name || u?.username || "Someone";

// What the website receives for a chat. cards: Map of user id -> user (members and last senders).
function shapeChat(chat, viewer, cards) {
  const me = chat.members.find((m) => String(m.userId) === String(viewer._id));
  const others = chat.members.filter((m) => String(m.userId) !== String(viewer._id));
  const other = chat.type === "direct" ? cards.get(String(others[0]?.userId)) : null;
  const lm = chat.lastMessage || {};
  const lastSender = lm.senderId ? cards.get(String(lm.senderId)) : null;
  return {
    id: String(chat._id),
    type: chat.type,
    name: chat.type === "group" ? chat.name : displayName(other),
    other: other ? authorCard(other) : null,
    members: chat.members.map((m) => cards.get(String(m.userId))).filter(Boolean).map(authorCard),
    ownerId: chat.ownerId ? String(chat.ownerId) : null,
    startupId: chat.startupId ? String(chat.startupId) : null, // an HQ team chat
    worldId: chat.worldId ? String(chat.worldId) : null, // the team chat of a startup in startsy world
    isOwner: !!chat.ownerId && String(chat.ownerId) === String(viewer._id),
    lastMessage: lm.kind
      ? { body: lm.body, kind: lm.kind, senderName: lastSender ? (String(lastSender._id) === String(viewer._id) ? "You" : displayName(lastSender)) : "", isMine: String(lm.senderId) === String(viewer._id) }
      : null,
    lastMessageAt: chat.lastMessageAt,
    unread: !!me && !!lm.kind && new Date(chat.lastMessageAt) > new Date(me.lastReadAt) && String(lm.senderId) !== String(viewer._id),
  };
}

async function shapeChats(chats, viewer) {
  const ids = chats.flatMap((c) => [...memberIds(c), c.lastMessage?.senderId].filter(Boolean));
  const cards = await cardsById(ids);
  return chats.map((c) => shapeChat(c, viewer, cards));
}

const shapeMessage = (m, viewerId, sender) => ({
  id: String(m._id),
  chatId: String(m.chatId),
  kind: m.kind,
  sender: sender ? authorCard(sender) : null,
  body: m.status === "visible" ? m.body : "",
  status: m.status,
  ...(m.card?.id ? { card: { type: m.card.type, id: m.card.id } } : {}),
  isMine: !!m.senderId && String(m.senderId) === String(viewerId),
  createdAt: m.createdAt,
});

// Sends one message (shaped per member, since isMine differs) to every member's open tabs.
function pushMessage(chat, m, sender, event = "message") {
  for (const id of memberIds(chat)) emitTo([id], event, { chatId: String(chat._id), message: shapeMessage(m, id, sender) });
}

// Tells members that the chat itself changed (new chat, renamed, members added or removed), then sends the
// site's own line about it ("Asha added Ravi") as a message. Returns the chat as it is now.
export async function pushChat(chat, systemMessage) {
  const fresh = await Chat.findById(chat._id).lean();
  if (!fresh) return null;
  const cards = await cardsById([...memberIds(fresh), fresh.lastMessage?.senderId].filter(Boolean));
  for (const id of memberIds(fresh)) emitTo([id], "chat", { chat: shapeChat(fresh, { _id: id }, cards) });
  if (systemMessage) pushMessage(fresh, systemMessage, null);
  return fresh;
}

export async function addMessage(chat, { senderId = null, kind = "text", body: text, card = null }) {
  const m = await Message.create({ chatId: chat._id, senderId, kind, body: text, ...(card ? { card } : {}) });
  const set = { lastMessageAt: m.createdAt, lastMessage: { id: m._id, body: text.slice(0, 140), senderId, kind } };
  const update = { $set: set };
  // Sending a message means you have read everything before it.
  if (senderId) update.$set["members.$[me].lastReadAt"] = m.createdAt;
  await Chat.updateOne({ _id: chat._id }, update, senderId ? { arrayFilters: [{ "me.userId": senderId }] } : {});
  return m;
}

// The chat, if the caller is a member; otherwise answers 404 itself.
async function myChat(req, res) {
  const chat = isId(req.params.id) ? await Chat.findById(req.params.id).lean() : null;
  if (!chat || !isMember(chat, req.user._id)) {
    res.status(404).json({ error: "Chat not found." });
    return null;
  }
  return chat;
}

// People by username who may be added by `adder`: active and mutual follows of the adder.
async function addable(adder, usernames) {
  const users = await WebUser.find({ username: { $in: usernames.map((u) => u.toLowerCase()) }, status: "active" }).lean();
  if (users.length !== new Set(usernames.map((u) => u.toLowerCase())).size) return { error: "One of those people could not be found." };
  // mutualIds = the people canMessage allows (mutual follows, nobody blocked), in one query set instead of one per person
  const allowed = new Set((await mutualIds(adder._id)).map(String));
  for (const u of users) {
    if (String(u._id) === String(adder._id)) continue;
    if (!allowed.has(String(u._id))) return { error: `You can add ${displayName(u)} once you both follow each other.` };
  }
  return { users: users.filter((u) => String(u._id) !== String(adder._id)) };
}

// ---------- list, unread, one chat ----------
r.get("/chats", requireUser, h(async (req, res) => {
  const chats = await Chat.find({ "members.userId": req.user._id }).sort({ lastMessageAt: -1 }).limit(100).lean();
  const shaped = await shapeChats(chats, req.user);
  res.json({ chats: shaped, unread: shaped.filter((c) => c.unread).length });
}));

// How many chats have something new. Only your own line of each member list is fetched; the count needs no more.
export async function unreadChats(userId) {
  const chats = await Chat.find({ "members.userId": userId }).select({ members: { $elemMatch: { userId } }, type: 1, ownerId: 1, lastMessageAt: 1, "lastMessage.senderId": 1, "lastMessage.kind": 1 }).limit(500).lean();
  return chats.filter((c) => shapeChat(c, { _id: userId }, new Map()).unread).length;
}
r.get("/chats/unread", requireUser, h(async (req, res) => res.json({ unread: await unreadChats(req.user._id) })));

r.get("/chats/:id", requireUser, h(async (req, res) => {
  const chat = await myChat(req, res);
  if (!chat) return;
  const [shaped] = await shapeChats([chat], req.user);
  if (chat.type === "direct") shaped.canSend = !!shaped.other && (await canMessage(req.user._id, shaped.other.id));
  else shaped.canSend = true;
  res.json({ chat: shaped });
}));

// Messages, newest last. ?before=<message id> pages back; ?after=<message id> catches up after a reconnect.
r.get("/chats/:id/messages", requireUser, h(async (req, res) => {
  const chat = await myChat(req, res);
  if (!chat) return;
  const filter = { chatId: chat._id };
  const me = chat.members.find((m) => String(m.userId) === String(req.user._id));
  filter.createdAt = { $gte: me.joinedAt }; // group members see messages from when they joined
  const { before, after } = req.query;
  let rows;
  if (isId(after)) {
    filter._id = { $gt: new mongoose.Types.ObjectId(String(after)) };
    rows = await Message.find(filter).sort({ _id: 1 }).limit(200).lean();
  } else {
    if (isId(before)) filter._id = { $lt: new mongoose.Types.ObjectId(String(before)) };
    rows = (await Message.find(filter).sort({ _id: -1 }).limit(PAGE + 1).lean()).reverse();
  }
  const hasMore = !isId(after) && rows.length > PAGE;
  if (hasMore) rows = rows.slice(1);
  const cards = await cardsById(rows.map((m) => m.senderId).filter(Boolean));
  res.json({ messages: rows.map((m) => shapeMessage(m, req.user._id, cards.get(String(m.senderId)))), hasMore });
}));

// ---------- start chats ----------
r.post("/chats/direct", requireUser, chatLimit, body(z.object({ username: z.string().trim().min(1).max(30) }).strict()), h(async (req, res) => {
  const other = await WebUser.findOne({ username: req.body.username.toLowerCase(), status: "active" }).lean();
  if (!other) return res.status(404).json({ error: "No one with that username." });
  if (!(await canMessage(req.user._id, other._id))) return res.status(403).json({ error: NOT_MUTUAL });
  const directKey = [String(req.user._id), String(other._id)].sort().join(":");
  let chat = await Chat.findOne({ directKey }).lean();
  if (!chat) {
    try {
      chat = (await Chat.create({ type: "direct", directKey, members: [{ userId: req.user._id }, { userId: other._id }] })).toObject();
    } catch (e) {
      if (e.code !== 11000) throw e; // both opened the chat at the same moment
      chat = await Chat.findOne({ directKey }).lean();
    }
  }
  res.json({ chat: (await shapeChats([chat], req.user))[0] });
}));

const groupName = z.string().max(60, "Keep the name under 60 characters.").transform(clean).refine((s) => s.length >= 1, "Give the group a name.");
const usernames = z.array(z.string().trim().min(1).max(30)).max(MAX_MEMBERS - 1);

r.post("/chats/groups", requireUser, chatLimit, body(z.object({ name: groupName, usernames: usernames.min(1, "Add at least one person.") }).strict()), h(async (req, res) => {
  if (!req.user.username) return res.status(403).json({ error: "Finish your profile first." });
  const { users, error } = await addable(req.user, req.body.usernames);
  if (error) return res.status(400).json({ error });
  if (!users.length) return res.status(400).json({ error: "Add at least one person." });
  const chat = await Chat.create({
    type: "group",
    name: req.body.name,
    ownerId: req.user._id,
    members: [{ userId: req.user._id }, ...users.map((u) => ({ userId: u._id }))],
  });
  const m = await addMessage(chat, { kind: "system", body: `${displayName(req.user)} created the group "${req.body.name}"` });
  const fresh = await pushChat(chat, m);
  res.status(201).json({ chat: (await shapeChats([fresh], req.user))[0] });
}));

// ---------- send, read, delete ----------
r.post("/chats/:id/messages", requireUser, messageLimit, body(z.object({ body: z.string().max(2000, "Keep it under 2,000 characters.").transform(clean) }).strict()), h(async (req, res) => {
  if (!req.body.body) return res.status(400).json({ error: "Write a message." });
  const chat = await myChat(req, res);
  if (!chat) return;
  if (chat.type === "direct") {
    const other = chat.members.find((m) => String(m.userId) !== String(req.user._id));
    if (!other || !(await canMessage(req.user._id, other.userId))) return res.status(403).json({ error: NOT_MUTUAL });
  }
  const m = await addMessage(chat, { senderId: req.user._id, body: req.body.body });
  pushMessage(chat, m, req.user);
  pushForMessage(chat, m, req.user); // phone notifications; never waits
  res.status(201).json({ message: shapeMessage(m, req.user._id, req.user) });
}));

r.post("/chats/:id/read", requireUser, h(async (req, res) => {
  const chat = await myChat(req, res);
  if (!chat) return;
  await Chat.updateOne({ _id: chat._id, "members.userId": req.user._id }, { $set: { "members.$.lastReadAt": new Date() } });
  emitTo([req.user._id], "read", { chatId: String(chat._id) }); // clears the badge in your other tabs
  res.json({ ok: true });
}));

r.delete("/messages/:id", requireUser, h(async (req, res) => {
  const m = isId(req.params.id) ? await Message.findById(req.params.id) : null;
  if (!m || m.status !== "visible" || m.kind !== "text") return res.status(404).json({ error: "Message not found." });
  if (String(m.senderId) !== String(req.user._id)) return res.status(403).json({ error: "You can only delete your own messages." });
  const chat = await Chat.findById(m.chatId).lean();
  if (!chat || !isMember(chat, req.user._id)) return res.status(404).json({ error: "Message not found." });
  m.status = "deleted";
  m.body = "";
  await m.save();
  await Chat.updateOne({ _id: chat._id, "lastMessage.id": m._id }, { $set: { "lastMessage.body": "", "lastMessage.kind": "deleted" } });
  pushMessage(chat, m, req.user, "message:update");
  res.json({ ok: true });
}));

// ---------- groups: rename, add, remove / leave ----------
async function ownedGroup(req, res) {
  const chat = await myChat(req, res);
  if (!chat) return null;
  if (chat.type !== "group") {
    res.status(400).json({ error: "Only groups have this." });
    return null;
  }
  if (String(chat.ownerId) !== String(req.user._id)) {
    res.status(403).json({ error: "Only the group's owner can do this." });
    return null;
  }
  return chat;
}

const HQ_CHAT = "This is your startup's team chat. People join and leave it through HQ → Team.";
const WORLD_CHAT = "This is a team chat from startsy world. People join and leave it on the startup's page.";

r.patch("/chats/:id", requireUser, chatLimit, body(z.object({ name: groupName }).strict()), h(async (req, res) => {
  const chat = await ownedGroup(req, res);
  if (!chat) return;
  await Chat.updateOne({ _id: chat._id }, { name: req.body.name });
  const m = await addMessage(chat, { kind: "system", body: `${displayName(req.user)} renamed the group to "${req.body.name}"` });
  const fresh = await pushChat(chat, m);
  res.json({ chat: (await shapeChats([fresh], req.user))[0] });
}));

r.post("/chats/:id/members", requireUser, chatLimit, body(z.object({ usernames: usernames.min(1, "Pick someone to add.") }).strict()), h(async (req, res) => {
  const chat = await ownedGroup(req, res);
  if (!chat) return;
  if (chat.startupId || chat.worldId) return res.status(403).json({ error: chat.worldId ? WORLD_CHAT : HQ_CHAT });
  const { users, error } = await addable(req.user, req.body.usernames);
  if (error) return res.status(400).json({ error });
  const fresh = users.filter((u) => !isMember(chat, u._id));
  if (!fresh.length) return res.status(400).json({ error: "They are already in the group." });
  if (chat.members.length + fresh.length > MAX_MEMBERS) return res.status(400).json({ error: `A group can have ${MAX_MEMBERS} people at most.` });
  await Chat.updateOne({ _id: chat._id }, { $push: { members: { $each: fresh.map((u) => ({ userId: u._id })) } } });
  const m = await addMessage(chat, { kind: "system", body: `${displayName(req.user)} added ${fresh.map(displayName).join(", ")}` });
  const now = await pushChat(chat, m);
  res.json({ chat: (await shapeChats([now], req.user))[0] });
}));

// Your own username = leave. Someone else's = remove them (owner only).
r.delete("/chats/:id/members/:username", requireUser, h(async (req, res) => {
  const chat = await myChat(req, res);
  if (!chat) return;
  if (chat.type !== "group") return res.status(400).json({ error: "Only groups have this." });
  if (chat.startupId || chat.worldId) return res.status(403).json({ error: chat.worldId ? WORLD_CHAT : HQ_CHAT });
  const leaving = String(req.params.username).toLowerCase() === req.user.username;
  if (!leaving && String(chat.ownerId) !== String(req.user._id)) return res.status(403).json({ error: "Only the group's owner can do this." });
  const who = leaving ? req.user : await WebUser.findOne({ username: String(req.params.username).toLowerCase() }).lean();
  if (!who || !isMember(chat, who._id)) return res.status(404).json({ error: "They are not in this group." });
  const rest = chat.members.filter((m) => String(m.userId) !== String(who._id));
  const set = {};
  // The owner leaving hands the group to whoever has been in it longest.
  if (String(chat.ownerId) === String(who._id)) set.ownerId = rest[0]?.userId || null;
  await Chat.updateOne({ _id: chat._id }, { $pull: { members: { userId: who._id } }, ...(Object.keys(set).length ? { $set: set } : {}) });
  emitTo([who._id], "chat:removed", { chatId: String(chat._id) });
  if (rest.length) {
    const after = { ...chat, members: rest };
    const line = leaving ? `${displayName(who)} left` : `${displayName(req.user)} removed ${displayName(who)}`;
    const m = await addMessage(after, { kind: "system", body: line });
    await pushChat(after, m);
  }
  res.json({ ok: true });
}));

export default r;
