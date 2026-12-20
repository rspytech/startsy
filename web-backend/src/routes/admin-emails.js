// /web/v1/admin/emails (owner only): the activity summary email. Look at it, send one to yourself, send it to the
// members, stop a send that is still going.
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

const r = Router();
r.use("/emails", requireOwner);

r.get("/emails", h(async (req, res) => {
  const now = new Date();
  const [state, everyone, away, sentToday, optedOut, preview] = await Promise.all([
    awayState(),
    WebUser.countDocuments(audienceFilter("all", now)),
    WebUser.countDocuments(audienceFilter("away", now)),
    EmailLog.countDocuments({ kind: "away", sentAt: { $gte: new Date(now - 864e5) } }),
    WebUser.countDocuments({ status: "active", "emailPrefs.away": "off" }),
    previewFor(req.user),
  ]);
  const via = teamSender();
  res.json({
    send: state.send || null, lastSend: state.lastSend || null, lastError: state.lastError || "", lastErrorAt: state.lastErrorAt || null,
    via, from: via === "brevo" ? env.notifySender : env.teamEmail, teamEmail: env.teamEmail,
    people: { all: everyone, away }, sentToday, optedOut, rules: AWAY,
    preview: preview && { subject: preview.subject, html: preview.html },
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

r.post("/emails/test", chatLimit, h(async (req, res) => {
  try {
    if (!(await sendTest(req.user))) return res.status(400).json({ error: "There is nothing to show yet: no posts in the last 30 days." });
  } catch (e) {
    return res.status(502).json({ error: e.message });
  }
  res.json({ ok: true, to: req.user.email });
}));

export default r;
