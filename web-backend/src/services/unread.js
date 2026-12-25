// The numbers on the Messages and Notifications tabs.
import { Chat } from "../models/Chat.js";
import { Notification } from "../models/Notification.js";
import { unreadCache } from "./cache.js";

// The newest message is somebody else's and came after this person last looked.
export function isUnread(chat, userId) {
  const me = chat.members.find((m) => String(m.userId) === String(userId)), lm = chat.lastMessage || {};
  return !!me && !!lm.kind && new Date(chat.lastMessageAt) > new Date(me.lastReadAt) && String(lm.senderId) !== String(userId);
}
export const unreadNotifications = (userId) => Notification.countDocuments({ userId, read: false });
export async function unreadChats(userId) {
  const chats = await Chat.find({ "members.userId": userId }).select({ members: { $elemMatch: { userId } }, lastMessageAt: 1, "lastMessage.senderId": 1, "lastMessage.kind": 1 }).limit(500).lean();
  return chats.filter((c) => isUnread(c, userId)).length;
}
export const unreadFor = (userId) => unreadCache.get(String(userId), async () => {
  const [notifications, chats] = await Promise.all([unreadNotifications(userId), unreadChats(userId)]);
  return { notifications, chats };
});
