// HQ rules shared by the /web/v1/hq addresses.
// - syncChatMembership: the ONE place that makes the team chat's members match the team. Every add, accept,
//   leave and remove calls it; someone removed is taken out of the chat and their open tabs are told at once.
// - who may do what (owner / admin / member), the Build Week number, the numbers on the HQ card, the report.
import { Chat } from "../models/Chat.js";
import { WebUser } from "../models/WebUser.js";
import { Membership } from "../models/Membership.js";
import { ActionItem } from "../models/ActionItem.js";
import { Notification } from "../models/Notification.js";
import { addMessage, pushChat } from "../routes/chats.js";
import { emitTo } from "./live.js";

export const LIMITS = { membersPerHq: 15, hqsPerBuilder: 3 };
export const canManage = (m) => m?.status === "active" && (m.permission === "owner" || m.permission === "admin");
export const displayName = (u) => u?.name || u?.username || "Someone";

// Build Week 1 starts the day the HQ was made; a new week every 7 days.
export const weekNumber = (startup, now = new Date()) => Math.floor((now - new Date(startup.createdAt)) / (7 * 864e5)) + 1;

export async function syncChatMembership(startup) {
  if (!startup.chatId) return;
  const active = (await Membership.find({ startupId: startup._id, status: "active" }).select("userId").lean()).map((m) => String(m.userId));
  await matchChat(startup.chatId, active, startup.ownerId);
}
// active: ids (as text) of everyone who belongs in the chat. Also used by startsy world (services/world/team.js).
export async function matchChat(chatId, active, ownerId) {
  const chat = await Chat.findById(chatId).lean();
  if (!chat) return;
  const current = chat.members.map((m) => String(m.userId));
  const removed = current.filter((id) => !active.includes(id));
  const added = active.filter((id) => !current.includes(id));
  if (!removed.length && !added.length) return;
  const keep = chat.members.filter((m) => active.includes(String(m.userId)));
  const members = [...keep, ...added.map((id) => ({ userId: id, joinedAt: new Date(), lastReadAt: new Date() }))];
  await Chat.updateOne({ _id: chat._id }, { $set: { members, ownerId } });
  if (removed.length) emitTo(removed, "chat:removed", { chatId: String(chat._id) }); // their tabs drop the chat now
  await pushChat({ ...chat, members });
}

// A line from startsy in the team chat ("Asha shipped Landing page v1"). card: a job or a result from startsy world.
export async function systemMessage(startup, text, card = null) {
  const chat = startup.chatId && (await Chat.findById(startup.chatId).lean());
  if (!chat) return;
  const m = await addMessage(chat, { kind: "system", body: text, card });
  await pushChat(chat, m);
}

export const notify = (userIds, doc) =>
  Promise.all(userIds.map(String).filter((id) => id !== String(doc.actorId || "")).map((userId) => Notification.create({ ...doc, userId }).catch(() => {})));

// The managers (owner and admins) of an HQ, for "submitted for review" notifications.
export const managerIds = async (startupId) =>
  (await Membership.find({ startupId, status: "active", permission: { $in: ["owner", "admin"] } }).select("userId").lean()).map((m) => m.userId);

// Numbers for the HQ card and Overview: open / in review / shipped, and this week's progress.
export async function hqStats(startup) {
  const week = weekNumber(startup);
  const [byStatus, weekRows] = await Promise.all([
    ActionItem.aggregate([{ $match: { startupId: startup._id } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    ActionItem.aggregate([{ $match: { startupId: startup._id, week } }, { $group: { _id: { $eq: ["$status", "shipped"] }, n: { $sum: 1 } } }]),
  ]);
  const n = Object.fromEntries(byStatus.map((x) => [x._id, x.n]));
  const weekShipped = weekRows.find((x) => x._id === true)?.n || 0;
  const weekTotal = weekRows.reduce((s, x) => s + x.n, 0);
  return { open: (n.todo || 0) + (n.doing || 0), inReview: n.in_review || 0, shipped: n.shipped || 0, week, weekShipped, weekTotal };
}

// The weekly report, as data (saved as a snapshot by the caller). Covers the last 7 days.
export async function buildReport(startup, now = new Date()) {
  const since = new Date(now - 7 * 864e5);
  const [items, members] = await Promise.all([
    ActionItem.find({ startupId: startup._id }).lean(),
    Membership.find({ startupId: startup._id, status: "active" }).lean(),
  ]);
  const users = new Map((await WebUser.find({ _id: { $in: members.map((m) => m.userId) } }).select("name username lastActiveAt").lean()).map((u) => [String(u._id), u]));
  const who = (ids) => ids.map((id) => displayName(users.get(String(id)))).join(", ") || "Unassigned";
  const overdue = (i) => i.dueAt && new Date(i.dueAt).getTime() > 0 && new Date(i.dueAt) < now && i.status !== "shipped"; // 1970 = saved without a date before the 2026-12-15 fix
  const stats = await hqStats(startup);
  return {
    week: stats.week,
    goal: startup.currentWeek?.goal || "",
    progress: { shipped: stats.weekShipped, total: stats.weekTotal },
    goalMet: stats.weekTotal > 0 && stats.weekShipped === stats.weekTotal,
    shipped: items.filter((i) => i.shippedAt && new Date(i.shippedAt) >= since).map((i) => ({ title: i.title, who: who(i.assigneeIds) })),
    overdue: items.filter(overdue).map((i) => ({ title: i.title, who: who(i.assigneeIds), days: Math.ceil((now - new Date(i.dueAt)) / 864e5) })),
    waitingReview: items.filter((i) => i.status === "in_review").map((i) => ({ title: i.title, who: who(i.assigneeIds) })),
    members: members.map((m) => {
      const mine = items.filter((i) => i.assigneeIds.some((a) => String(a) === String(m.userId)));
      const u = users.get(String(m.userId));
      return { name: displayName(u), username: u?.username, title: m.title, assigned: mine.length, shipped: mine.filter((i) => i.status === "shipped").length, overdue: mine.filter(overdue).length, lastActiveAt: u?.lastActiveAt || null };
    }),
    stage: startup.stage,
  };
}

// "Due tomorrow" notifications: checked every hour (items due in the next 24 hours, once per item).
export async function notifyDueSoon(now = new Date()) {
  const items = await ActionItem.find({ status: { $in: ["todo", "doing"] }, dueAt: { $gte: now, $lte: new Date(+now + 864e5) }, dueNotifiedAt: null }).limit(500).lean();
  for (const i of items) {
    await notify(i.assigneeIds, { type: "hq_due", startupId: i.startupId, itemId: i._id, text: `"${i.title}" is due tomorrow.` });
    await ActionItem.updateOne({ _id: i._id }, { dueNotifiedAt: now });
  }
  return items.length;
}
export const startDueChecks = () => setInterval(() => notifyDueSoon().catch((e) => console.error("Due checks:", e.message)), 60 * 60_000).unref();
