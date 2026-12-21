// Notification email settings and unsubscribing.
// - GET/PATCH /me/email-prefs: how each kind of email arrives (choices in services/email/plan.js). Nothing can be
//   switched off here (founder, 2026-12-20); the Android app draws its settings from `choices`.
// - POST /email/unsubscribe?t=...: the link in every email (and mail apps' one-click "Unsubscribe"). No login
//   needed: the signed token says who and which kind.
import { Router } from "express";
import { z } from "zod";
import env from "../config/env.js";
import { WebUser } from "../models/WebUser.js";
import { requireUser } from "../middleware/auth.js";
import { body, h } from "../middleware/validate.js";
import { PREF_CHOICES, prefsOf } from "../services/email/plan.js";
import { readUnsubscribeToken } from "../services/email/worker.js";

const r = Router();
const prefsSchema = z.object(Object.fromEntries(Object.entries(PREF_CHOICES).map(([k, v]) => [k, z.enum(v.filter((x) => x !== "off")).optional()]))).strict();

r.get("/me/email-prefs", requireUser, (req, res) => {
  const prefs = prefsOf(req.user);
  // "off" is listed only for someone who already unsubscribed, so they can come back
  const choices = Object.fromEntries(Object.entries(PREF_CHOICES).map(([k, v]) => [k, v.filter((x) => x !== "off" || prefs[k] === "off")]));
  res.json({ prefs, choices, enabled: env.emailNotifications });
});

r.patch("/me/email-prefs", requireUser, body(prefsSchema), h(async (req, res) => {
  const set = Object.fromEntries(Object.entries(req.body).map(([k, v]) => [`emailPrefs.${k}`, v]));
  const user = await WebUser.findByIdAndUpdate(req.user._id, { $set: set }, { new: true }).lean();
  res.json({ prefs: prefsOf(user) });
}));

const LABEL = { follow: "new follower emails", activity: "comment and reply emails", messages: "message emails", upvotes: "upvote digests", weekly: "the weekly digest", away: "activity summary emails", profile: "reminders to finish your profile", daily: "the daily digest", all: "all notification emails" };

r.post("/email/unsubscribe", h(async (req, res) => {
  let t;
  try {
    t = readUnsubscribeToken(String(req.query.t || req.body?.t || ""));
  } catch {
    return res.status(400).json({ error: "This unsubscribe link is not valid. Reply to the email and we will do it for you." });
  }
  const user = await WebUser.findById(t.sub).lean();
  if (!user) return res.status(404).json({ error: "This account no longer exists." });
  const prefs = prefsOf(user);
  const set = {};
  if (t.k === "all") for (const k of Object.keys(PREF_CHOICES)) set[`emailPrefs.${k}`] = "off";
  else if (t.k === "daily") for (const k of Object.keys(PREF_CHOICES)) prefs[k] === "daily" && (set[`emailPrefs.${k}`] = "off");
  else if (PREF_CHOICES[t.k] || t.k === "profile") set[`emailPrefs.${t.k}`] = "off"; // profile: not a setting, only this link
  if (Object.keys(set).length) await WebUser.updateOne({ _id: user._id }, { $set: set });
  res.json({ ok: true, kind: t.k, message: `You won't get ${LABEL[t.k] || "these emails"} any more.` });
}));

export default r;
