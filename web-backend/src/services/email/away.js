// The activity summary email: what happened on a member's profile (unread direct messages, new followers, upvotes and comments on their posts)
// the new posts and startsy world (world.js), since their last summary (at most 30 days back). The owner sends it by hand from Admin -> Emails
// (founder, 2026-12-20), to everyone or only to members who have been away. Nobody gets an empty one. Gmail allows
// about 100 emails a day, so a bigger send carries on the next day by itself. On Render's free plan that runs only
// while the server is awake (someone is using the site).
import env from "../../config/env.js";
import { WebUser } from "../../models/WebUser.js";
import { Post } from "../../models/Post.js";
import { Comment } from "../../models/Comment.js";
import { Vote } from "../../models/Vote.js";
import { Follow } from "../../models/Follow.js";
import { Chat } from "../../models/Chat.js";
import { Message } from "../../models/Message.js";
import { Block } from "../../models/Block.js";
import { EmailLog } from "../../models/EmailLog.js";
import { Setting } from "../../models/Setting.js";
import { DAY } from "./plan.js";
import { awayEmail } from "./away-template.js";
import { emailLinks } from "./worker.js";
import { sendEmail } from "./send.js";
import { runProfileOnce, teamBudget } from "./profile.js";
import { exampleWorld, worldFor, worldMail } from "./world.js";

export const AWAY = { awayDays: 3, perDay: env.summaryPerDay, lookBackDays: 30 };

export const awayState = async () => (await Setting.findById("away").lean())?.value || {};
export const saveAwayState = (fields) =>
  Setting.updateOne({ _id: "away" }, { $set: Object.fromEntries(Object.entries(fields).map(([k, v]) => [`value.${k}`, v])) }, { upsert: true });

// Who a send goes to; `at` is when the owner pressed Send.
export const audienceFilter = (audience, at) => ({
  status: "active",
  username: { $exists: true, $ne: "" },
  "emailPrefs.away": { $ne: "off" },
  ...(audience === "away" ? { lastActiveAt: { $lt: new Date(at - AWAY.awayDays * DAY) } } : {}),
});

// Starts a send; false when one is still going. state.send = { audience, startedAt, sent }.
export async function startSend(audience) {
  try {
    await Setting.updateOne({ _id: "away", "value.send": null }, { $set: { "value.send": { audience, startedAt: new Date(), sent: 0 }, "value.lastError": "", "value.lastErrorAt": null } }, { upsert: true });
    return true;
  } catch (e) {
    if (e.code === 11000) return false; // the record exists and has a send going
    throw e;
  }
}
// Ends the send that started then (not a newer one) and remembers how it went.
export async function endSend(send, extra = {}) {
  const fresh = (await awayState()).send;
  if (!fresh || +fresh.startedAt !== +send.startedAt) return;
  await Setting.updateOne({ _id: "away", "value.send.startedAt": send.startedAt }, { $set: { "value.send": null, "value.lastSend": { ...fresh, ...extra, endedAt: new Date() } } });
}

const plain = (p) => String(p.title || p.body || "A photo").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[#>*`_~]/g, "").replace(/\s+/g, " ").trim();

// Unread direct messages by sender, newest first: [{ chatId, senderId, count }]. Names and counts only, never the words: chats are private.
async function unreadDms(user, since, now, hide) {
  const chats = await Chat.find({ type: "direct", "members.userId": user._id, lastMessageAt: { $gt: since } }).select("members").lean();
  const readAt = (c) => c.members.find((m) => String(m.userId) === String(user._id))?.lastReadAt || 0;
  if (!chats.length) return [];
  const rows = await Message.aggregate([
    { $match: { kind: "text", status: "visible", senderId: { $nin: hide }, $or: chats.map((c) => ({ chatId: c._id, createdAt: { $gt: new Date(Math.max(+since, +readAt(c))), $lte: now } })) } },
    { $group: { _id: "$chatId", senderId: { $first: "$senderId" }, count: { $sum: 1 }, last: { $max: "$createdAt" } } },
    { $sort: { last: -1 } },
  ]);
  return rows.map((r) => ({ chatId: String(r._id), senderId: r.senderId, count: r.count }));
}

// What happened for this person since `since`, or null when nothing did.
export async function digestFor(user, since, now = new Date()) {
  const at = { $gt: since, $lte: now };
  const blocks = await Block.find({ $or: [{ blockerId: user._id }, { blockedId: user._id }] }).lean();
  const hide = [user._id, ...blocks.map((b) => (String(b.blockerId) === String(user._id) ? b.blockedId : b.blockerId))];
  const mine = await Post.find({ authorId: user._id, status: "visible" }).select("title body").lean();
  const ids = mine.map((p) => p._id);
  const fresh = { status: "visible", authorId: { $nin: hide }, createdAt: at };
  const [follows, votes, comments, posts, postCount, dms, world] = await Promise.all([
    Follow.find({ followingId: user._id, followerId: { $nin: hide }, createdAt: at }).sort({ createdAt: -1 }).lean(),
    Vote.find({ targetId: { $in: ids }, userId: { $nin: hide }, createdAt: at }).sort({ createdAt: -1 }).lean(),
    Comment.find({ postId: { $in: ids }, ...fresh }).sort({ createdAt: -1 }).lean(),
    Post.find(fresh).sort({ upvoteCount: -1, commentCount: -1, createdAt: -1 }).limit(4).lean(),
    Post.countDocuments(fresh),
    unreadDms(user, since, now, hide),
    worldFor(user, since, hide.slice(1)),
  ]);
  const actorIds = [...follows.map((f) => f.followerId), ...votes.map((v) => v.userId), ...comments.map((c) => c.authorId), ...posts.map((p) => p.authorId), ...dms.map((d) => d.senderId)];
  const people = new Map((await WebUser.find({ _id: { $in: actorIds }, status: "active" })
    .select("name username avatarUrl founder.oneLiner builder.skills college city").lean()).map((u) => [String(u._id), u]));
  const who = (id) => people.get(String(id));
  const nameOf = (id) => who(id)?.name || who(id)?.username;

  const followers = follows.map((f) => who(f.followerId)).filter(Boolean);
  const messages = dms.filter((d) => who(d.senderId)).map((d) => ({ chatId: d.chatId, count: d.count, name: nameOf(d.senderId), avatarUrl: who(d.senderId).avatarUrl }));
  const onPosts = mine
    .map((p) => {
      const v = votes.filter((x) => String(x.targetId) === String(p._id) && who(x.userId));
      const c = comments.filter((x) => String(x.postId) === String(p._id));
      return {
        id: String(p._id), title: plain(p), upvotes: v.length, comments: c.length,
        upvoters: v.map((x) => nameOf(x.userId)),
        lastComment: c[0] ? { by: (!c[0].anonymous && nameOf(c[0].authorId)) || "Someone", text: plain(c[0]) } : null,
      };
    })
    .filter((p) => p.upvotes || p.comments)
    .sort((a, b) => b.upvotes + b.comments - (a.upvotes + a.comments));
  if (!messages.length && !followers.length && !onPosts.length && !posts.length && !world.fresh) return null;
  const sum = (k) => onPosts.reduce((s, p) => s + p[k], 0);
  return {
    name: (user.name || "").trim().split(/\s+/)[0],
    since,
    world,
    counts: { messages: messages.reduce((s, m) => s + m.count, 0), followers: followers.length, upvotes: sum("upvotes"), comments: sum("comments"), posts: postCount },
    messages,
    followers: followers.map((u) => ({ name: u.name || u.username, username: u.username, avatarUrl: u.avatarUrl, line: u.founder?.oneLiner || (u.builder?.skills || []).slice(0, 3).join(", ") || u.college || u.city || "" })),
    onPosts,
    posts: posts.map((p) => ({ id: String(p._id), type: p.type, title: plain(p), by: p.anonymous ? "Asked anonymously" : nameOf(p.authorId) || "A member", upvotes: p.upvoteCount, comments: p.commentCount })),
  };
}

export const buildAway = (user, digest) => awayEmail({ ...digest, site: env.siteUrl, links: emailLinks(user, "away") });

// The owner's previews and test emails: their own last 30 days, from real records. new: for somebody without a startup in startsy world,
// mine: for somebody who has one (null while nobody has).
export async function previewFor(user, now = new Date()) {
  const asNew = { ...(user.toObject?.() || user), worldMail: null };
  const [digest, mine] = await Promise.all([digestFor(asNew, new Date(now - AWAY.lookBackDays * DAY), now), exampleWorld(asNew)]);
  return {
    new: buildAway(user, { ...digest, world: { kind: "new", first: true, players: digest.world.players || 0 } }),
    mine: mine && { ...buildAway(user, { ...digest, world: mine }), example: mine.example ? mine.name : "" },
  };
}

const deliver = (user, mail) => sendEmail({ to: user.email, subject: mail.subject, html: mail.html, text: mail.text, unsubscribeUrl: emailLinks(user, "away").oneClick, fromTeam: true });

export async function sendTest(user, kind = "new") {
  const mail = (await previewFor(user))[kind];
  if (!mail) return false;
  await deliver(user, { ...mail, subject: `Test: ${mail.subject}` });
  return true;
}

let running = false;
export async function runAwayOnce(now = new Date()) {
  if (running) return { busy: true };
  running = true;
  const report = { sent: 0, nothingNew: 0, failed: 0 };
  try {
    const { send } = await awayState();
    if (!send) return { off: true };
    let budget = await teamBudget(now); // shared with the profile reminders
    const waiting = { ...audienceFilter(send.audience, send.startedAt), $or: [{ lastAwayEmailAt: null }, { lastAwayEmailAt: { $lt: send.startedAt } }] };
    for await (const user of WebUser.find(waiting).sort({ lastActiveAt: -1 }).lean().cursor()) {
      const before = user.lastAwayEmailAt || null;
      const since = new Date(Math.max(+user.createdAt, +(before || 0), now - AWAY.lookBackDays * DAY));
      const digest = await digestFor(user, since, now);
      if (!digest) {
        report.nothingNew += 1;
        continue;
      }
      if (budget <= 0) return { ...report, waiting: true }; // the rest tomorrow
      if (+((await awayState()).send?.startedAt || 0) !== +send.startedAt) return { ...report, stopped: true };
      // Mark it first, so two copies of the server (during a deploy) never email the same person twice.
      const claimed = await WebUser.updateOne({ _id: user._id, lastAwayEmailAt: before }, { lastAwayEmailAt: now, worldMail: worldMail(digest.world, now) });
      if (!claimed.modifiedCount) continue;
      try {
        await deliver(user, buildAway(user, digest));
      } catch (e) {
        report.failed += 1;
        // Clearly refused: they can get it next time. No clear answer: it may have been sent, so don't repeat it.
        if (e.refused) await WebUser.updateOne({ _id: user._id }, { lastAwayEmailAt: before, worldMail: user.worldMail || null });
        await saveAwayState({ lastError: e.message, lastErrorAt: now });
        console.error("Summary email failed:", e.message);
        return report; // the next one would most likely fail too; try again on the next run
      }
      budget -= 1;
      report.sent += 1;
      await Promise.all([
        EmailLog.create({ userId: user._id, kind: "away", sentAt: now }),
        Setting.updateOne({ _id: "away", "value.send.startedAt": send.startedAt }, { $inc: { "value.send.sent": 1 }, $set: { "value.lastError": "", "value.lastErrorAt": null } }),
      ]);
    }
    await endSend(send, { nothingNew: report.nothingNew });
    return { ...report, done: true };
  } finally {
    running = false;
  }
}

// Every 30 minutes: the profile reminders (when switched on), and carries on with a send that is waiting for tomorrow's emails, or that a restart interrupted.
export function startAwayWorker() {
  if (env.isTest) return; // tests run it by hand (/run-away)
  const tick = () => runAwayOnce()
    .catch((e) => console.error("Summary emails:", e.message))
    .then(() => runProfileOnce())
    .catch((e) => console.error("Profile reminders:", e.message));
  setTimeout(tick, 60_000).unref();
  setInterval(tick, 30 * 60_000).unref();
}
