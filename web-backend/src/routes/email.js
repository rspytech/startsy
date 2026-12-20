// Notification email settings and unsubscribing.
// - GET/PATCH /me/email-prefs: each kind of email: instant / daily / off (choices in services/email/plan.js).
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
const prefsSchema = z.object(Object.fromEntries(Object.entries(PREF_CHOICES).map(([k, v]) => [k, z.enum(v).optional()]))).strict();

r.get("/me/email-prefs", requireUser, (req, res) => res.json({ prefs: prefsOf(req.user), choices: PREF_CHOICES, enabled: env.emailNotifications }));

r.patch("/me/email-prefs", requireUser, body(prefsSchema), h(async (req, res) => {
  const set = Object.fromEntries(Object.entries(req.body).map(([k, v]) => [`emailPrefs.${k}`, v]));
  const user = await WebUser.findByIdAndUpdate(req.user._id, { $set: set }, { new: true }).lean();
  res.json({ prefs: prefsOf(user) });
}));

const LABEL = { follow: "new follower emails", activity: "comment and reply emails", messages: "message emails", upvotes: "upvote digests", weekly: "the weekly digest", away: "“While you were away” emails", daily: "the daily digest", all: "all notification emails" };

r.post("/email/unsubscribe", h(async (req, res) => {
  let t;
  try {
    t = readUnsubscribeToken(String(req.query.t || req.body?.t || ""));
  } catch {
    return res.status(400).json({ error: "This unsubscribe link is not valid. Change your emails in Settings instead." });
  }
  const user = await WebUser.findById(t.sub).lean();
  if (!user) return res.status(404).json({ error: "This account no longer exists." });
  const prefs = prefsOf(user);
  const set = {};
  if (t.k === "all") for (const k of Object.keys(PREF_CHOICES)) set[`emailPrefs.${k}`] = "off";
  else if (t.k === "daily") for (const k of Object.keys(PREF_CHOICES)) prefs[k] === "daily" && (set[`emailPrefs.${k}`] = "off");
  else if (PREF_CHOICES[t.k]) set[`emailPrefs.${t.k}`] = "off";
  if (Object.keys(set).length) await WebUser.updateOne({ _id: user._id }, { $set: set });
  res.json({ ok: true, kind: t.k, message: `You won't get ${LABEL[t.k] || "these emails"} any more.` });
}));

export default r;
