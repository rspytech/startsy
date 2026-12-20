// The notification email worker. Every 5 minutes (only while EMAIL_NOTIFICATIONS=on) it:
// 1. sends instant emails (new followers; comments and replies, grouped by post),
// 2. emails about chat messages still unread after 15 minutes,
// 3. after 9:00 India time, sends the daily digest (upvotes, and comments for people who chose "daily"),
// 4. after Monday 9:00 India time, sends the weekly digest (top posts, new people from your college or city).
// Emails are never sent inside a request. Note: on Render's free plan the server sleeps when nobody uses the
// site, and the worker sleeps with it; emails then go out when the server next wakes (stale ones are dropped).
import jwt from "jsonwebtoken";
import env from "../../config/env.js";
import { Notification } from "../../models/Notification.js";
import { WebUser } from "../../models/WebUser.js";
import { Post } from "../../models/Post.js";
import { Chat } from "../../models/Chat.js";
import { EmailLog } from "../../models/EmailLog.js";
import { planInstant, planMessages, planDaily, lastDailySlot, lastWeeklySlot, isDue, prefsOf, DAY, LIMITS } from "./plan.js";
import { followEmail, activityEmail, messageEmail, dailyEmail, weeklyEmail } from "./templates.js";
import { sendEmail } from "./send.js";

const AUD = "startsy-web-email";
// kind: a setting name (follow, activity, messages, upvotes, weekly), "daily" (everything on daily) or "all".
export const unsubscribeToken = (userId, kind) => jwt.sign({ sub: String(userId), k: kind }, env.jwtSecret, { audience: AUD });
export const readUnsubscribeToken = (token) => jwt.verify(token, env.jwtSecret, { audience: AUD });

export const emailLinks = (user, kind) => {
  const t = unsubscribeToken(user._id, kind);
  return {
    unsubscribe: `${env.siteUrl}/unsubscribe?t=${encodeURIComponent(t)}`,
    oneClick: `${env.publicApiUrl}/web/v1/email/unsubscribe?t=${encodeURIComponent(t)}`,
    settings: `${env.siteUrl}/settings#email`,
    followers: user.username ? `${env.siteUrl}/u/${user.username}/followers` : `${env.siteUrl}/notifications`,
  };
};

const USER_FIELDS = "email name username status emailPrefs lastDailyDigestAt lastWeeklyDigestAt college city";
const loadUsers = async (ids) => new Map((await WebUser.find({ _id: { $in: [...new Set(ids.map(String))] } }).select(USER_FIELDS).lean()).map((u) => [String(u._id), u]));
const titles = async (ids) => new Map((await Post.find({ _id: { $in: ids } }).select("title body").lean()).map((p) => [String(p._id), p.title || p.body || "your post"]));

let running = false;

export async function runEmailsOnce(now = new Date()) {
  if (!env.emailNotifications) return { off: true };
  if (running) return { busy: true };
  running = true;
  const report = { sent: 0, skipped: 0, failed: 0 };
  try {
    let budget = env.emailDailyLimit - (await EmailLog.countDocuments({ sentAt: { $gte: new Date(now - DAY) } }));
    const log = await EmailLog.find({ sentAt: { $gte: new Date(now - 3 * DAY) } }).lean();

    const deliver = async (user, kind, mail, after) => {
      if (budget <= 0) return false;
      const l = emailLinks(user, mail.unsubscribeKind);
      const content = mail.build(l);
      try {
        await sendEmail({ to: user.email, subject: content.subject, html: content.html, text: content.text, unsubscribeUrl: l.oneClick });
      } catch (e) {
        report.failed += 1;
        console.error(`Notification email (${kind}) failed:`, e.message);
        return false;
      }
      budget -= 1;
      report.sent += 1;
      const row = { userId: user._id, kind, refs: mail.refs || [], sentAt: now };
      log.push(row);
      await EmailLog.create(row);
      if (after) await after();
      return true;
    };

    // 1. instant
    const pending = await Notification.find({ email: "pending" }).sort({ createdAt: 1 }).limit(2000).lean();
    const users = await loadUsers(pending.map((n) => n.userId));
    const instant = planInstant({ notifications: pending, users, log, now });
    if (instant.skip.length) {
      await Notification.updateMany({ _id: { $in: instant.skip } }, { email: "skipped" });
      report.skipped += instant.skip.length;
    }
    const actorIds = pending.map((n) => n.actorId).filter(Boolean);
    const actors = await loadUsers(actorIds);
    const postTitles = await titles(pending.map((n) => n.postId).filter(Boolean));
    for (const e of instant.emails) {
      const user = users.get(e.userId);
      const markSent = () => Notification.updateMany({ _id: { $in: e.notificationIds } }, { email: "sent" });
      if (e.kind === "follow") {
        const list = e.items.map((n) => actors.get(String(n.actorId))).filter(Boolean);
        await deliver(user, "follow", { unsubscribeKind: "follow", build: (l) => followEmail({ actors: list.length ? list : [null], site: env.siteUrl, links: l }) }, markSent);
      } else {
        const posts = e.byPost.map((p) => ({ ...p, title: postTitles.get(p.postId) || "your post", actorNames: p.actorIds.map((a) => actors.get(a)?.name || actors.get(a)?.username).filter(Boolean) }));
        await deliver(user, "activity", { unsubscribeKind: "activity", build: (l) => activityEmail({ posts, site: env.siteUrl, links: l }) }, markSent);
      }
    }

    // 2. unread messages
    const chats = await Chat.find({ lastMessageAt: { $gte: new Date(now - LIMITS.stale), $lte: new Date(now - LIMITS.messageDelay) }, "lastMessage.kind": "text" }).limit(2000).lean();
    const unread = chats.flatMap((c) =>
      c.members
        .filter((m) => String(m.userId) !== String(c.lastMessage?.senderId))
        .map((m) => ({ userId: m.userId, chatId: c._id, lastMessageAt: c.lastMessageAt, lastReadAt: m.lastReadAt, chat: c }))
    );
    const chatUsers = await loadUsers([...unread.map((u) => u.userId), ...chats.map((c) => c.lastMessage?.senderId).filter(Boolean)]);
    for (const e of planMessages({ unread, users: chatUsers, log, now }).emails) {
      const list = e.chats.map((u) => ({
        chatId: String(u.chatId),
        isGroup: u.chat.type === "group",
        name: u.chat.type === "group" ? u.chat.name || "a group" : chatUsers.get(String(u.chat.lastMessage?.senderId))?.name || "Someone",
      }));
      await deliver(chatUsers.get(e.userId), "message", { unsubscribeKind: "messages", refs: e.refs, build: (l) => messageEmail({ chats: list, site: env.siteUrl, links: l }) });
    }

    // 3. daily digest
    const daySlot = lastDailySlot(now);
    const stillPending = await Notification.find({ email: "pending", type: { $in: ["upvote", "comment", "reply"] } }).sort({ createdAt: 1 }).limit(5000).lean();
    const dailyUsers = await loadUsers(stillPending.map((n) => n.userId));
    const dailyTitles = await titles(stillPending.map((n) => n.postId).filter(Boolean));
    for (const e of planDaily({ notifications: stillPending, users: dailyUsers, log, now, slot: daySlot }).emails) {
      const user = dailyUsers.get(e.userId);
      const named = (rows) => rows.map((p) => ({ ...p, title: dailyTitles.get(p.postId) || "your post" }));
      await deliver(user, "daily", { unsubscribeKind: "daily", build: (l) => dailyEmail({ upvotes: named(e.upvotes), activity: named(e.activity), site: env.siteUrl, links: l }) }, async () => {
        await Notification.updateMany({ _id: { $in: e.notificationIds } }, { email: "sent" });
        await WebUser.updateOne({ _id: user._id }, { lastDailyDigestAt: now });
      });
    }

    // 4. weekly digest (at most 50 people per run, so one run stays short)
    const weekSlot = lastWeeklySlot(now);
    if (budget > 0) {
      const due = await WebUser.find({
        status: "active",
        username: { $exists: true, $ne: "" },
        "emailPrefs.weekly": { $ne: "off" },
        $or: [{ lastWeeklyDigestAt: null }, { lastWeeklyDigestAt: { $lt: weekSlot } }],
        createdAt: { $lt: weekSlot }, // people who joined after this Monday wait for the next one
      }).select(USER_FIELDS).limit(Math.min(50, budget)).lean();
      if (due.length) {
        const top = (await Post.find({ status: "visible", type: { $in: ["post", "question", "article"] }, anonymous: { $ne: true }, createdAt: { $gte: new Date(weekSlot - 7 * DAY) } }).sort({ upvoteCount: -1, commentCount: -1 }).limit(5).select("title body").lean())
          .map((p) => ({ id: String(p._id), title: p.title || p.body }));
        for (const user of due) {
          if (prefsOf(user).weekly !== "on" || !isDue(user.lastWeeklyDigestAt, weekSlot)) continue;
          const place = user.college || user.city;
          const people = place
            ? (await WebUser.find({ _id: { $ne: user._id }, status: "active", username: { $exists: true, $ne: "" }, createdAt: { $gte: new Date(weekSlot - 7 * DAY) }, $or: [{ college: place }, { city: place }] }).limit(5).select("name username founder.oneLiner builder.skills").lean())
                .map((u) => ({ name: u.name, username: u.username, line: u.founder?.oneLiner || (u.builder?.skills || []).slice(0, 3).join(", ") }))
            : [];
          const markDone = () => WebUser.updateOne({ _id: user._id }, { lastWeeklyDigestAt: now });
          if (!top.length && !people.length) {
            await markDone(); // nothing worth an email this week
            continue;
          }
          const sent = await deliver(user, "weekly", { unsubscribeKind: "weekly", build: (l) => weeklyEmail({ top, people, place, site: env.siteUrl, links: l }) }, markDone);
          if (!sent && budget <= 0) break;
        }
      }
    }
    return report;
  } finally {
    running = false;
  }
}

export function startEmailWorker() {
  if (!env.emailNotifications) return;
  console.warn(`Notification emails on (driver: ${env.emailDriver})`);
  const tick = () => runEmailsOnce().catch((e) => console.error("Email worker:", e.message));
  setTimeout(tick, 30_000).unref();
  setInterval(tick, 5 * 60_000).unref();
}
