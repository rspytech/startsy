// Profile reminders: an email to people who made an account but never finished the profile step of sign-up (no
// username yet), so nobody can find them. Automatic once the owner switches it on in Admin -> Emails (off until then).
// At most three per person: a day after sign-up, 3 days after the first, 7 days after the second; never again once the
// profile is done or they unsubscribe. Sent from the team's Gmail like the activity summary, and the two share its
// daily limit (SUMMARY_PER_DAY, Gmail allows about 100 a day).
import env from "../../config/env.js";
import { WebUser } from "../../models/WebUser.js";
import { Post } from "../../models/Post.js";
import { EmailLog } from "../../models/EmailLog.js";
import { Setting } from "../../models/Setting.js";
import { DAY } from "./plan.js";
import { profileEmail } from "./profile-template.js";
import { emailLinks } from "./worker.js";
import { sendEmail, teamSender } from "./send.js";

export const NUDGES = { gapDays: [1, 3, 7], perDay: env.summaryPerDay };
export const TEAM_KINDS = ["away", "profile"]; // the emails that share the team Gmail's daily limit

export const profileState = async () => (await Setting.findById("profile").lean())?.value || {};
export const saveProfileState = (fields) =>
  Setting.updateOne({ _id: "profile" }, { $set: Object.fromEntries(Object.entries(fields).map(([k, v]) => [`value.${k}`, v])) }, { upsert: true });

// Everyone who stopped before the profile step (for the count in Admin), and those of them who still take reminders.
export const notFinished = { status: "active", emailVerified: true, $or: [{ username: { $exists: false } }, { username: "" }, { username: null }] };
const unfinished = { ...notFinished, "emailPrefs.profile": { $ne: "off" } };
// Who is due a reminder at `now`: the first a day after sign-up, the next ones that many days after the one before.
export const dueFilter = (now) => ({
  ...unfinished,
  $and: [{ $or: NUDGES.gapDays.map((days, i) => (i === 0
    ? { profileNudges: { $in: [0, null] }, createdAt: { $lt: new Date(now - days * DAY) } }
    : { profileNudges: i, lastProfileNudgeAt: { $lt: new Date(now - days * DAY) } })) }],
});

// Real numbers and the newest members with a photo or a line about them, the same for everyone in one run.
export async function facts(now = new Date()) {
  const done = { status: "active", username: { $exists: true, $ne: "" } };
  const [members, postsThisWeek, newest] = await Promise.all([
    WebUser.countDocuments(done),
    Post.countDocuments({ status: "visible", createdAt: { $gt: new Date(now - 7 * DAY) } }),
    WebUser.find({ ...done, avatarUrl: { $regex: /^https:\/\// } }).sort({ createdAt: -1 }).limit(3)
      .select("name username avatarUrl roles college city founder.oneLiner founder.startupName builder.skills").lean(),
  ]);
  const role = (u) => (u.roles || []).map((r) => (r === "founder" ? "Founder" : "Builder")).join(" and ");
  return {
    stats: { members, postsThisWeek },
    newest: newest.map((u) => ({
      name: u.name || u.username,
      avatarUrl: u.avatarUrl,
      line: [role(u), u.founder?.startupName || (u.builder?.skills || []).slice(0, 2).join(", ") || u.college || u.city].filter(Boolean).join(" · "),
    })),
  };
}

export const buildProfile = (user, nudge, f) =>
  profileEmail({ nudge, roles: user.roles, joinedAt: user.createdAt, ...f, site: env.siteUrl, links: emailLinks(user, "profile") });

const deliver = (user, mail) => sendEmail({ to: user.email, subject: mail.subject, html: mail.html, text: mail.text, unsubscribeUrl: emailLinks(user, "profile").oneClick, fromTeam: true });

// The owner's preview and test: the first reminder as their own account would get it.
export const previewProfile = async (user, nudge = 1) => buildProfile(user, nudge, await facts());
export async function sendProfileTest(user, nudge = 1) {
  const mail = await previewProfile(user, nudge);
  await deliver(user, { ...mail, subject: `Test: ${mail.subject}` });
}

export async function teamBudget(now) {
  const dayAgo = { sentAt: { $gte: new Date(now - DAY) } };
  const [team, all] = await Promise.all([EmailLog.countDocuments({ ...dayAgo, kind: { $in: TEAM_KINDS } }), EmailLog.countDocuments(dayAgo)]);
  // Through Brevo they also share the overall daily limit with the other emails.
  return Math.min(NUDGES.perDay - team, teamSender() === "gmail" ? Infinity : env.emailDailyLimit - all);
}

let running = false;
export async function runProfileOnce(now = new Date()) {
  if (running) return { busy: true };
  running = true;
  const report = { sent: 0, failed: 0 };
  try {
    if (!(await profileState()).on) return { off: true };
    let budget = await teamBudget(now);
    if (budget <= 0) return { ...report, waiting: true };
    const due = await WebUser.find(dueFilter(now)).sort({ createdAt: 1 }).limit(budget).lean();
    if (!due.length) return report;
    const f = await facts(now);
    for (const user of due) {
      const before = user.profileNudges || 0;
      // Mark it first, so two copies of the server (during a deploy) never email the same person twice.
      const claimed = await WebUser.updateOne({ _id: user._id, profileNudges: user.profileNudges ?? null }, { profileNudges: before + 1, lastProfileNudgeAt: now });
      if (!claimed.modifiedCount) continue;
      try {
        await deliver(user, buildProfile(user, before + 1, f));
      } catch (e) {
        report.failed += 1;
        // Clearly refused: they can get it next time. No clear answer: it may have been sent, so don't repeat it.
        if (e.refused) await WebUser.updateOne({ _id: user._id }, { profileNudges: user.profileNudges ?? 0, lastProfileNudgeAt: user.lastProfileNudgeAt || null });
        await saveProfileState({ lastError: e.message, lastErrorAt: now });
        console.error("Profile reminder failed:", e.message);
        return report; // the next one would most likely fail too; try again on the next run
      }
      budget -= 1;
      report.sent += 1;
      await Promise.all([
        EmailLog.create({ userId: user._id, kind: "profile", sentAt: now }),
        saveProfileState({ lastError: "", lastErrorAt: null }),
      ]);
    }
    return report;
  } finally {
    running = false;
  }
}
