// "While you were away": one email for a member who hasn't visited for 3 days, with what happened since: new
// followers, upvotes and comments on their posts, and new posts. At most one a week, at most 4 in a row without a
// visit, only between 9:00 and 21:00 India time, and only while switched on in Admin -> Emails. Never sent when
// nothing happened. On Render's free plan this runs only while the server is awake (someone is using the site).
import env from "../../config/env.js";
import { WebUser } from "../../models/WebUser.js";
import { Post } from "../../models/Post.js";
import { Comment } from "../../models/Comment.js";
import { Vote } from "../../models/Vote.js";
import { Follow } from "../../models/Follow.js";
import { Block } from "../../models/Block.js";
import { EmailLog } from "../../models/EmailLog.js";
import { Setting } from "../../models/Setting.js";
import { DAY } from "./plan.js";
import { awayEmail } from "./away-template.js";
import { emailLinks } from "./worker.js";
import { sendEmail, teamSender } from "./send.js";

export const AWAY = { afterDays: 3, everyDays: 7, inARow: 4, perDay: 80, lookBackDays: 30 }; // Gmail allows about 100 a day

export const awayState = async () => (await Setting.findById("away").lean())?.value || {};
export const saveAwayState = (fields) =>
  Setting.updateOne({ _id: "away" }, { $set: Object.fromEntries(Object.entries(fields).map(([k, v]) => [`value.${k}`, v])) }, { upsert: true });

// Members who should get one now.
export const dueFilter = (now) => ({
  status: "active",
  username: { $exists: true, $ne: "" },
  "emailPrefs.away": { $ne: "off" },
  lastActiveAt: { $lt: new Date(now - AWAY.afterDays * DAY) },
  $and: [
    { $or: [{ lastAwayEmailAt: null }, { lastAwayEmailAt: { $lt: new Date(now - AWAY.everyDays * DAY) } }] },
    // a visit after the last email starts the count again
    { $or: [{ awayEmails: { $not: { $gte: AWAY.inARow } } }, { $expr: { $gt: ["$lastActiveAt", "$lastAwayEmailAt"] } }] },
  ],
});

const plain = (p) => String(p.title || p.body || "A photo").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[#>*`_~]/g, "").replace(/\s+/g, " ").trim();

// What happened for this person since `since`, or null when nothing did.
export async function digestFor(user, since, now = new Date()) {
  const at = { $gt: since, $lte: now };
  const blocks = await Block.find({ $or: [{ blockerId: user._id }, { blockedId: user._id }] }).lean();
  const hide = [user._id, ...blocks.map((b) => (String(b.blockerId) === String(user._id) ? b.blockedId : b.blockerId))];
  const mine = await Post.find({ authorId: user._id, status: "visible" }).select("title body").lean();
  const ids = mine.map((p) => p._id);
  const fresh = { status: "visible", authorId: { $nin: hide }, createdAt: at };
  const [follows, votes, comments, posts, postCount] = await Promise.all([
    Follow.find({ followingId: user._id, followerId: { $nin: hide }, createdAt: at }).sort({ createdAt: -1 }).lean(),
    Vote.find({ targetId: { $in: ids }, userId: { $nin: hide }, createdAt: at }).sort({ createdAt: -1 }).lean(),
    Comment.find({ postId: { $in: ids }, ...fresh }).sort({ createdAt: -1 }).lean(),
    Post.find(fresh).sort({ upvoteCount: -1, commentCount: -1, createdAt: -1 }).limit(4).lean(),
    Post.countDocuments(fresh),
  ]);
  const actorIds = [...follows.map((f) => f.followerId), ...votes.map((v) => v.userId), ...comments.map((c) => c.authorId), ...posts.map((p) => p.authorId)];
  const people = new Map((await WebUser.find({ _id: { $in: actorIds }, status: "active" })
    .select("name username avatarUrl founder.oneLiner builder.skills college city").lean()).map((u) => [String(u._id), u]));
  const who = (id) => people.get(String(id));
  const nameOf = (id) => who(id)?.name || who(id)?.username;

  const followers = follows.map((f) => who(f.followerId)).filter(Boolean);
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
  if (!followers.length && !onPosts.length && !posts.length) return null;
  const sum = (k) => onPosts.reduce((s, p) => s + p[k], 0);
  return {
    name: (user.name || "").trim().split(/\s+/)[0],
    since,
    counts: { followers: followers.length, upvotes: sum("upvotes"), comments: sum("comments"), posts: postCount },
    followers: followers.map((u) => ({ name: u.name || u.username, username: u.username, avatarUrl: u.avatarUrl, line: u.founder?.oneLiner || (u.builder?.skills || []).slice(0, 3).join(", ") || u.college || u.city || "" })),
    onPosts,
    posts: posts.map((p) => ({ id: String(p._id), type: p.type, title: plain(p), by: p.anonymous ? "Asked anonymously" : nameOf(p.authorId) || "A member", upvotes: p.upvoteCount, comments: p.commentCount })),
  };
}

export const buildAway = (user, digest) => awayEmail({ ...digest, site: env.siteUrl, links: emailLinks(user, "away") });

// The owner's preview and test email: their own last 30 days, from real records.
export async function previewFor(user, now = new Date()) {
  const digest = await digestFor(user, new Date(now - AWAY.lookBackDays * DAY), now);
  return digest && buildAway(user, digest);
}

const deliver = (user, mail) => sendEmail({ to: user.email, subject: mail.subject, html: mail.html, text: mail.text, unsubscribeUrl: emailLinks(user, "away").oneClick, fromTeam: true });

export async function sendTest(user) {
  const mail = await previewFor(user);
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
    if (!(await awayState()).enabled) return { off: true };
    const hour = new Date(+now + 5.5 * 36e5).getUTCHours();
    if (hour < 9 || hour >= 21) return { night: true };
    const dayAgo = { sentAt: { $gte: new Date(now - DAY) } };
    const [away, all] = await Promise.all([EmailLog.countDocuments({ ...dayAgo, kind: "away" }), EmailLog.countDocuments(dayAgo)]);
    // Through Brevo they also share the overall daily limit with the other emails.
    let budget = Math.min(AWAY.perDay - away, teamSender() === "gmail" ? Infinity : env.emailDailyLimit - all);
    // shortcut: people with nothing new are looked at again on every run; fine up to a few thousand members.
    for await (const user of WebUser.find(dueFilter(now)).sort({ lastActiveAt: -1 }).lean().cursor()) {
      if (budget <= 0) break;
      const before = user.lastAwayEmailAt || null;
      const since = new Date(Math.max(+user.lastActiveAt, +(before || 0), now - AWAY.lookBackDays * DAY));
      const digest = await digestFor(user, since, now);
      if (!digest) {
        report.nothingNew += 1;
        continue;
      }
      // Mark it first, so two copies of the server (during a deploy) never email the same person twice.
      const count = before && before > user.lastActiveAt ? (user.awayEmails || 0) + 1 : 1;
      const claimed = await WebUser.updateOne({ _id: user._id, lastAwayEmailAt: before }, { lastAwayEmailAt: now, awayEmails: count });
      if (!claimed.modifiedCount) continue;
      try {
        await deliver(user, buildAway(user, digest));
      } catch (e) {
        report.failed += 1;
        // Clearly refused: they can get it next time. No clear answer: it may have been sent, so don't repeat it.
        if (e.refused) await WebUser.updateOne({ _id: user._id }, { lastAwayEmailAt: before, awayEmails: user.awayEmails || 0 });
        await saveAwayState({ lastError: e.message, lastErrorAt: now });
        console.error("Away email failed:", e.message);
        break; // the next one would most likely fail too; try again on the next run
      }
      budget -= 1;
      report.sent += 1;
      await EmailLog.create({ userId: user._id, kind: "away", sentAt: now });
    }
    if (report.sent && !report.failed) await saveAwayState({ lastError: "", lastErrorAt: null });
    return report;
  } finally {
    running = false;
  }
}

export function startAwayWorker() {
  if (env.isTest) return; // tests run it by hand (/run-away)
  const tick = () => runAwayOnce().catch((e) => console.error("Away emails:", e.message));
  setTimeout(tick, 60_000).unref();
  setInterval(tick, 30 * 60_000).unref();
}
