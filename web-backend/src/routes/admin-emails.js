// /web/v1/admin/emails (owner only): the activity summary email (look at it, send one to yourself, send it to the
// members, stop a send that is still going) and the automatic profile reminders (switch, preview, test).
import { Router } from "express";
import { z } from "zod";
import env from "../config/env.js";
import { WebUser } from "../models/WebUser.js";
import { EmailLog } from "../models/EmailLog.js";
import { requireOwner } from "../middleware/auth.js";
import { chatLimit } from "../middleware/limits.js";
import { body, h } from "../middleware/validate.js";
import { AWAY, audienceFilter, awayState, endSend, previewFor, runAwayOnce, sendTest, startSend } from "../services/email/away.js";
import { teamSender } from "../services/email/send.js";
import { NUDGES, TEAM_KINDS, dueFilter, notFinished, previewProfile, profileState, saveProfileState, sendProfileTest } from "../services/email/profile.js";

const r = Router();
r.use("/emails", requireOwner);

r.get("/emails", h(async (req, res) => {
  const now = new Date();
  const dayAgo = { $gte: new Date(now - 864e5) };
  const [state, everyone, away, sentToday, optedOut, preview, pState, incomplete, due, nudgedToday, nudgedAll, nudgeOptOut, finishedAfter, pPreview] = await Promise.all([
    awayState(),
    WebUser.countDocuments(audienceFilter("all", now)),
    WebUser.countDocuments(audienceFilter("away", now)),
    EmailLog.countDocuments({ kind: { $in: TEAM_KINDS }, sentAt: dayAgo }),
    WebUser.countDocuments({ status: "active", "emailPrefs.away": "off" }),
    previewFor(req.user),
    profileState(),
    WebUser.countDocuments(notFinished),
    WebUser.countDocuments(dueFilter(now)),
    EmailLog.countDocuments({ kind: "profile", sentAt: dayAgo }),
    WebUser.countDocuments({ profileNudges: { $gt: 0 } }),
    WebUser.countDocuments({ "emailPrefs.profile": "off" }),
    WebUser.countDocuments({ profileNudges: { $gt: 0 }, username: { $exists: true, $ne: "" } }),
    previewProfile(req.user, Number(req.query.nudge) || 1),
  ]);
  const via = teamSender();
  res.json({
    send: state.send || null, lastSend: state.lastSend || null, lastError: state.lastError || "", lastErrorAt: state.lastErrorAt || null,
    via, from: via === "brevo" ? env.notifySender : env.teamEmail, teamEmail: env.teamEmail,
    people: { all: everyone, away }, sentToday, optedOut, rules: AWAY,
    previews: Object.fromEntries(Object.entries(preview).map(([k, m]) => [k, m && { subject: m.subject, html: m.html, example: m.example || "" }])),
    preview: preview.new && { subject: preview.new.subject, html: preview.new.html }, // for a page that was opened before 2026-12-26
    profile: {
      on: !!pState.on, lastError: pState.lastError || "", lastErrorAt: pState.lastErrorAt || null, rules: NUDGES,
      incomplete, due, sentToday: nudgedToday, reminded: nudgedAll, finished: finishedAfter, optedOut: nudgeOptOut,
      preview: { subject: pPreview.subject, html: pPreview.html },
    },
  });
}));

r.post("/emails/send", body(z.object({ to: z.enum(["all", "away"]) }).strict()), h(async (req, res) => {
  if (!(await startSend(req.body.to))) return res.status(409).json({ error: "A send is still going. Stop it first, or wait for it to finish." });
  runAwayOnce().catch((e) => console.error("Summary emails:", e.message)); // carries on after this answer
  res.json({ ok: true, send: (await awayState()).send || null });
}));

r.post("/emails/stop", h(async (req, res) => {
  const { send } = await awayState();
  if (send) await endSend(send, { stopped: true });
  res.json({ ok: true });
}));

r.post("/emails/profile", body(z.object({ on: z.boolean() }).strict()), h(async (req, res) => {
  await saveProfileState({ on: req.body.on, ...(req.body.on ? { onSince: new Date() } : {}) });
  res.json({ ok: true, on: req.body.on });
}));

r.post("/emails/profile/test", chatLimit, body(z.object({ nudge: z.number().int().min(1).max(3) }).strict()), h(async (req, res) => {
  try {
    await sendProfileTest(req.user, req.body.nudge);
  } catch (e) {
    return res.status(502).json({ error: e.message });
  }
  res.json({ ok: true, to: req.user.email });
}));

r.post("/emails/test", chatLimit, h(async (req, res) => {
  try {
    if (!(await sendTest(req.user, req.body?.world === "mine" ? "mine" : "new"))) return res.status(400).json({ error: "Nobody has a startup in startsy world yet, so there is nothing to show." });
  } catch (e) {
    return res.status(502).json({ error: e.message });
  }
  res.json({ ok: true, to: req.user.email });
}));

export default r;
