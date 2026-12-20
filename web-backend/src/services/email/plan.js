// Decides which notification emails to send. Pure functions only (no database, no clock of their own), so
// tests/email-plan.test.mjs can check every rule. The worker (worker.js) feeds them data and sends the result.
//
// Rules (from the 2026-12-06 audit):
// - New follower, comment, reply: "instant", grouped (all new followers in one email; comments and replies
//   in one email, grouped by post). At most one instant email of each kind per 10 minutes.
// - Unread chat messages: one email if still unread 15 minutes after the newest message, and only once until
//   the person reads that chat.
// - Upvotes: never one email per upvote; daily digest only (or off).
// - Weekly digest: Monday 9:00 India time.
// - At most 5 notification emails a day per person. Anything older than 2 days is dropped, not sent late.

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;
export const LIMITS = { gapPerKind: 10 * MIN, perUserPerDay: 5, stale: 2 * DAY, messageDelay: 15 * MIN };

// Which setting controls each in-app notification type. Types not listed (welcome, moderation) never email.
export const CATEGORY = { follow: "follow", comment: "activity", reply: "activity", upvote: "upvotes" };

// Each setting's allowed values; the first is the default.
export const PREF_CHOICES = {
  follow: ["instant", "off"],
  activity: ["instant", "daily", "off"],
  messages: ["instant", "off"],
  upvotes: ["daily", "off"],
  weekly: ["on", "off"],
  away: ["on", "off"], // the activity summary (away.js); "off" only through its unsubscribe link
};
export const DEFAULT_PREFS = Object.fromEntries(Object.entries(PREF_CHOICES).map(([k, v]) => [k, v[0]]));

export function prefsOf(user) {
  const saved = user?.emailPrefs || {};
  const out = { ...DEFAULT_PREFS };
  for (const k of Object.keys(PREF_CHOICES)) if (PREF_CHOICES[k].includes(saved[k])) out[k] = saved[k];
  return out;
}

const t = (d) => new Date(d).getTime();
const id = (x) => String(x);

// May `userId` get an email of `kind` now? log: recent EmailLog rows ({ userId, kind, sentAt }).
export function allowance(log, userId, kind, now) {
  const mine = log.filter((l) => id(l.userId) === id(userId) && t(now) - t(l.sentAt) < DAY);
  if (mine.length >= LIMITS.perUserPerDay) return { ok: false, reason: "daily-cap" };
  if (mine.some((l) => l.kind === kind && t(now) - t(l.sentAt) < LIMITS.gapPerKind)) return { ok: false, reason: "too-soon" };
  return { ok: true };
}

// notifications: pending in-app notifications (oldest first). users: Map id -> user (with emailPrefs, status).
// Returns emails to send now, ids to mark "skipped" (never email), and leaves the rest pending (waiting for
// the 10-minute gap, the daily digest, or the daily cap to clear).
export function planInstant({ notifications, users, log, now }) {
  const skip = [];
  const groups = new Map();
  for (const n of notifications) {
    const user = users.get(id(n.userId));
    const category = CATEGORY[n.type];
    if (!user || user.status !== "active" || !category || t(now) - t(n.createdAt) > LIMITS.stale) {
      skip.push(id(n._id));
      continue;
    }
    const pref = prefsOf(user)[category];
    if (pref === "off") {
      skip.push(id(n._id));
      continue;
    }
    if (pref !== "instant") continue; // daily: the daily digest picks it up
    const kind = category; // "follow" or "activity"
    const key = `${id(n.userId)}|${kind}`;
    if (!groups.has(key)) groups.set(key, { userId: id(n.userId), kind, items: [] });
    groups.get(key).items.push(n);
  }
  const running = [...log];
  const emails = [];
  for (const g of groups.values()) {
    if (!allowance(running, g.userId, g.kind, now).ok) continue; // stays pending
    emails.push({ ...g, notificationIds: g.items.map((n) => id(n._id)), byPost: g.kind === "activity" ? byPost(g.items) : undefined });
    running.push({ userId: g.userId, kind: g.kind, sentAt: now });
  }
  return { emails, skip };
}

// Comments and replies grouped per post, newest post activity first: [{ postId, count, actorIds }]
export function byPost(items) {
  const m = new Map();
  for (const n of items) {
    const k = id(n.postId);
    if (!m.has(k)) m.set(k, { postId: k, count: 0, actorIds: [], last: 0 });
    const g = m.get(k);
    g.count += 1;
    if (n.actorId && !g.actorIds.includes(id(n.actorId))) g.actorIds.push(id(n.actorId));
    g.last = Math.max(g.last, t(n.createdAt));
  }
  return [...m.values()].sort((a, b) => b.last - a.last).map(({ last: _last, ...g }) => g);
}

// unread: [{ userId, chatId, lastMessageAt, lastReadAt, senderId }] one row per person per chat with news.
// One email per person, listing their chats with messages still unread 15 minutes later that they have not
// been emailed about since they last opened the chat.
export function planMessages({ unread, users, log, now }) {
  const per = new Map();
  for (const u of unread) {
    const user = users.get(id(u.userId));
    if (!user || user.status !== "active" || prefsOf(user).messages !== "instant") continue;
    if (t(u.lastReadAt) >= t(u.lastMessageAt)) continue; // read already
    const age = t(now) - t(u.lastMessageAt);
    if (age < LIMITS.messageDelay || age > LIMITS.stale) continue;
    const told = log.some((l) => l.kind === "message" && id(l.userId) === id(u.userId) && (l.refs || []).map(id).includes(id(u.chatId)) && t(l.sentAt) > t(u.lastReadAt));
    if (told) continue;
    if (!per.has(id(u.userId))) per.set(id(u.userId), []);
    per.get(id(u.userId)).push(u);
  }
  const running = [...log];
  const emails = [];
  for (const [userId, chats] of per) {
    if (!allowance(running, userId, "message", now).ok) continue;
    emails.push({ userId, kind: "message", chats, refs: chats.map((c) => id(c.chatId)) });
    running.push({ userId, kind: "message", sentAt: now });
  }
  return { emails };
}

// Digest times, India time (UTC+5:30): daily at 9:00, weekly on Mondays at 9:00. 9:00 IST = 03:30 UTC.
export function lastDailySlot(now) {
  const d = new Date(now);
  const slot = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 3, 30);
  return new Date(slot <= t(now) ? slot : slot - DAY);
}
export function lastWeeklySlot(now) {
  let s = lastDailySlot(now);
  while (s.getUTCDay() !== 1) s = new Date(t(s) - DAY); // 03:30 UTC is still the same day in India
  return s;
}
// Due = the slot has passed and this person has not had this digest since it.
export const isDue = (lastSentAt, slot) => !lastSentAt || t(lastSentAt) < t(slot);

// notifications: pending notifications whose setting is "daily" (activity on daily, upvotes on daily).
// Returns one digest per person: { userId, upvotes: [{postId, count}], activity: [{postId, count, actorIds}] }.
export function planDaily({ notifications, users, log, now, slot }) {
  const per = new Map();
  for (const n of notifications) {
    const user = users.get(id(n.userId));
    const category = CATEGORY[n.type];
    if (!user || user.status !== "active" || !category || prefsOf(user)[category] !== "daily") continue;
    if (!isDue(user.lastDailyDigestAt, slot)) continue;
    if (!per.has(id(n.userId))) per.set(id(n.userId), []);
    per.get(id(n.userId)).push(n);
  }
  const running = [...log];
  const emails = [];
  for (const [userId, items] of per) {
    if (!allowance(running, userId, "daily", now).ok) continue;
    const upvotes = byPost(items.filter((n) => n.type === "upvote")).map(({ postId, count }) => ({ postId, count }));
    const activity = byPost(items.filter((n) => n.type !== "upvote"));
    emails.push({ userId, kind: "daily", upvotes, activity, notificationIds: items.map((n) => id(n._id)) });
    running.push({ userId, kind: "daily", sentAt: now });
  }
  return { emails };
}
