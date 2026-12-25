// Phone notifications for the startsy app, sent through Expo's free push service (https://exp.host).
// The app registers each phone's Expo push token (POST /me/push-token, routes/push.js). Then:
//   - every in-app notification also goes to the person's phones (hook in models/Notification.js), except
//     upvotes (the website only emails those as a daily summary) and the welcome note;
//   - every chat message goes to the other members' phones (routes/chats.js).
// Sending never blocks or breaks a request: failures are logged and dropped. Expo answers "DeviceNotRegistered"
// for a token whose app was uninstalled; that token is removed.
// PUSH_DRIVER: "expo" sends for real (default outside tests); "memory" keeps them in sentPushes (tests).
import { WebUser } from "../models/WebUser.js";
import { Post } from "../models/Post.js";
import { Startup } from "../models/Startup.js";
import { WorldStartup } from "../models/WorldStartup.js";

const EXPO_URL = "https://exp.host/--/api/v2/push/send";
const driver = () => process.env.PUSH_DRIVER || (process.env.NODE_ENV === "test" ? "memory" : "expo");
export const sentPushes = []; // the "memory" driver's record, read by the test server's side door
export const TOKEN = /^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,80}\]$/;
export const MAX_TOKENS = 5;

const who = (u) => u?.name || u?.username || "Someone";
const short = (s, n = 140) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

async function deliver(messages) {
  if (!messages.length) return;
  if (driver() === "memory") {
    sentPushes.push(...messages);
    return;
  }
  for (let i = 0; i < messages.length; i += 100) {
    const batch = messages.slice(i, i + 100);
    try {
      const res = await fetch(EXPO_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(batch),
      });
      const out = await res.json().catch(() => null);
      const gone = (out?.data || []).map((t, j) => (t?.details?.error === "DeviceNotRegistered" ? batch[j].to : null)).filter(Boolean);
      if (gone.length) await WebUser.updateMany({ "pushTokens.token": { $in: gone } }, { $pull: { pushTokens: { token: { $in: gone } } } });
    } catch (e) {
      console.warn("push: could not reach Expo:", e.message);
    }
  }
}

// Sends one notification to every phone of these people. data says what to open when it is tapped.
// text: { title, body, data }, or a function that puts it together, asked only when somebody has the app.
export async function sendPush(userIds, text) {
  try {
    const ids = [...new Set(userIds.map(String))];
    if (!ids.length) return;
    const users = await WebUser.find({ _id: { $in: ids }, status: "active", "pushTokens.0": { $exists: true } }).select("+pushTokens").lean();
    if (!users.length) return;
    const { title, body, data } = typeof text === "function" ? await text() : text;
    const messages = users.flatMap((u) =>
      (u.pushTokens || []).map((t) => ({ to: t.token, title: short(title, 80), body: short(body), data, sound: "default", channelId: "default", priority: "high" })),
    );
    await deliver(messages);
  } catch (e) {
    console.warn("push: not sent:", e.message);
  }
}

// What a notification says on the phone. Same sentences as the app's Notifications screen.
export async function pushForNotification(n) {
  if (n.type === "upvote" || n.type === "welcome") return;
  await sendPush([n.userId], () => textFor(n));
}
async function textFor(n) {
  const [actor, post, startup] = await Promise.all([
    n.actorId ? WebUser.findById(n.actorId).select("name username").lean() : null,
    n.postId ? Post.findById(n.postId).select("title body").lean() : null,
    n.startupId ? Startup.findById(n.startupId).select("name").lean() : n.worldId ? WorldStartup.findById(n.worldId).select("name").lean() : null,
  ]);
  const about = post ? short(post.title || post.body || "", 80) : "";
  const title = {
    comment: `${who(actor)} commented on your post`,
    reply: `${who(actor)} replied to your comment`,
    follow: `${who(actor)} started following you`,
    moderation: "startsy",
  }[n.type] || startup?.name || "startsy";
  const body = n.type === "follow" ? "See their profile" : n.text || about || "Open startsy to see it";
  return {
    title,
    body,
    data: {
      kind: "notification",
      type: n.type,
      id: String(n._id),
      postId: n.postId ? String(n.postId) : null,
      username: n.type === "follow" ? actor?.username || null : null,
      hqId: n.startupId ? String(n.startupId) : null,
      worldId: n.worldId ? String(n.worldId) : null,
      itemId: n.itemId ? String(n.itemId) : null,
    },
  };
}

// A new chat message, to everyone in the chat except the sender.
export async function pushForMessage(chat, m, sender) {
  const to = chat.members.map((x) => String(x.userId)).filter((id) => id !== String(sender._id));
  const group = chat.type === "group";
  await sendPush(to, {
    title: group ? chat.name || "Group chat" : who(sender),
    body: group ? `${who(sender)}: ${m.body}` : m.body,
    data: { kind: "message", chatId: String(chat._id) },
  });
}
