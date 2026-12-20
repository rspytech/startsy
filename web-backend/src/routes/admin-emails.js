// /web/v1/admin/emails (owner only): the "While you were away" emails. See how many are due, look at one, send one
// to yourself, switch them on or off.
import { Router } from "express";
import { z } from "zod";
import env from "../config/env.js";
import { WebUser } from "../models/WebUser.js";
import { EmailLog } from "../models/EmailLog.js";
import { requireOwner } from "../middleware/auth.js";
import { chatLimit } from "../middleware/limits.js";
import { body, h } from "../middleware/validate.js";
import { AWAY, awayState, dueFilter, previewFor, saveAwayState, sendTest } from "../services/email/away.js";
import { teamSender } from "../services/email/send.js";

const r = Router();
r.use("/emails", requireOwner);

r.get("/emails", h(async (req, res) => {
  const now = new Date();
  const [state, due, sentToday, sentWeek, optedOut, preview] = await Promise.all([
    awayState(),
    WebUser.countDocuments(dueFilter(now)),
    EmailLog.countDocuments({ kind: "away", sentAt: { $gte: new Date(now - 864e5) } }),
    WebUser.countDocuments({ lastAwayEmailAt: { $gte: new Date(now - 7 * 864e5) } }),
    WebUser.countDocuments({ status: "active", "emailPrefs.away": "off" }),
    previewFor(req.user),
  ]);
  const via = teamSender();
  res.json({
    enabled: !!state.enabled, lastError: state.lastError || "", lastErrorAt: state.lastErrorAt || null,
    via, from: via === "brevo" ? env.notifySender : env.teamEmail, teamEmail: env.teamEmail,
    due, sentToday, sentWeek, optedOut, rules: AWAY,
    preview: preview && { subject: preview.subject, html: preview.html },
  });
}));

r.post("/emails/away", body(z.object({ enabled: z.boolean() }).strict()), h(async (req, res) => {
  await saveAwayState({ enabled: req.body.enabled });
  res.json({ ok: true, enabled: req.body.enabled });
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
