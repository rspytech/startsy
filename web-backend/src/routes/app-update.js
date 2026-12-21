// The newest version of the Android app, so the app can offer it in the feed.
// - GET /app/version: what the app asks when it opens (no sign-in needed). version "" = nothing to offer.
// - PUT /admin/app (owner only): set after a new APK is built, from Admin -> App on startsy.in.
// - GET /app/download: the website's "Download the Android app" button. Counts one download for Admin -> Insights
//   (an Event "download"; no IP stored) and sends the phone straight to the APK file, so it starts downloading.
import { Router } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Setting } from "../models/Setting.js";
import { requireOwner } from "../middleware/auth.js";
import { body, h } from "../middleware/validate.js";
import { clientIp } from "../middleware/limits.js";
import { Event } from "../models/Event.js";
import env from "../config/env.js";
import { pagePattern } from "./events.js";
import { memo } from "../services/cache.js";
import { clean } from "../services/text.js";

const NONE = { version: "", url: "", notes: "", setAt: null };
const cache = memo(5 * 60_000);
const current = () => cache.get("app", async () => ({ ...NONE, ...(await Setting.findById("app").lean())?.value }));

const r = Router();
r.get("/app/version", h(async (req, res) => res.json(await current())));

const downloadLimit = rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: "draft-7", legacyHeaders: false, keyGenerator: (req) => ipKeyGenerator(clientIp(req)) });
const word = (x, n, re) => (typeof x === "string" && re.test(x) ? x.slice(0, n) : "");
export function deviceOf(ua = "") {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone/i.test(ua)) return "phone";
  return ua ? "desktop" : "";
}

// ?v= the browser's random visitor number, p= the page the button was on, f= which button (intro, end, settings), s= where the visit came from,
// n=1 = a browser where the admin signed in (not counted). Without v (Do Not Track) the download counts with a random number.
r.get("/app/download", downloadLimit, h(async (req, res) => {
  const app = await current();
  if (!app.url) return res.redirect(302, env.siteUrl + "/");
  const q = req.query;
  if (q.n !== "1") {
    await Event.create({
      name: "download",
      visitorId: word(q.v, 40, /^[a-zA-Z0-9-]{8,40}$/) || randomUUID(),
      path: pagePattern(word(q.p, 200, /^\/[^\s]*$/) || "/"),
      source: word(q.s, 60, /^[\w.-]+$/).toLowerCase(),
      device: deviceOf(req.get("user-agent")),
      props: { version: app.version, ...(word(q.f, 20, /^[a-z_]+$/) && { from: q.f }) },
    }).catch(() => {}); // a hiccup in counting must never stop the download
  }
  res.set("Cache-Control", "no-store").redirect(302, app.url);
}));
export default r;

const schema = z
  .object({
    version: z.union([z.literal(""), z.string().trim().regex(/^\d{1,4}\.\d{1,4}\.\d{1,4}$/, "Write the version like 1.2.0.")]),
    url: z.union([z.literal(""), z.string().trim().max(500).url("Use the full link to the APK, starting with https://").refine((u) => u.startsWith("https://"), "The link must start with https://")]),
    notes: z.string().max(400, "Keep what's new under 400 characters.").transform(clean).default(""),
  })
  .strict()
  .refine((b) => !b.version || b.url, "Add the link to the APK.");

export const adminApp = Router();
adminApp.get("/app", requireOwner, h(async (req, res) => res.json(await current())));
adminApp.put("/app", requireOwner, body(schema), h(async (req, res) => {
  const value = req.body.version ? { ...req.body, setAt: new Date() } : NONE;
  await Setting.updateOne({ _id: "app" }, { $set: { value } }, { upsert: true });
  cache.clear();
  res.json(await current());
}));
