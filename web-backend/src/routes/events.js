// POST /web/v1/events: the website's own visit counter (no outside analytics service). The browser sends small
// batches: pages opened and left, buttons pressed, sign-up steps, features used, errors people saw.
// No login needed (visitors count too); with a valid login the events are tied to the member. Admins are never
// counted. Nothing here is echoed back, and bad batches are simply refused.
import { Router } from "express";
import mongoose from "mongoose";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { z } from "zod";
import { addEvents, EVENT_NAMES } from "../models/Event.js";
import { verifyAccess } from "../services/tokens.js";
import { clientIp } from "../middleware/limits.js";
import { body } from "../middleware/validate.js";

const r = Router();

// One tab sends a batch every few seconds at most. 600 a minute leaves room for a whole college behind one address.
const eventLimit = rateLimit({ windowMs: 60_000, limit: 600, standardHeaders: false, legacyHeaders: false, keyGenerator: (req) => ipKeyGenerator(clientIp(req)), message: { error: "Too many." } });

// Page addresses are stored as patterns, never with a username, post id or chat id in them.
export function pagePattern(path) {
  const p = String(path || "/").split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  const rules = [
    [/^\/u\/[^/]+\/(followers|following)$/, "/u/:username/$1"],
    [/^\/u\/[^/]+$/, "/u/:username"],
    [/^\/post\/[^/]+$/, "/post/:id"],
    [/^\/blog\/[^/]+$/, "/blog/:article"],
    [/^\/messages\/(?!new-group$)[^/]+$/, "/messages/:chat"],
    [/^\/world\/s\/[^/]+$/, "/world/s/:username"],
    [/^\/world\/new\/[^/]+$/, "/world/new/:business"],
    [/^\/hq\/join\/[^/]+$/, "/hq/join/:invite"],
    [/^\/hq\/(?!new$|join$)[^/]+\/items\/[^/]+$/, "/hq/:id/items/:item"],
    [/^\/hq\/(?!new$|join$)[^/]+(\/[a-z-]+)?$/, "/hq/:id$1"],
  ];
  for (const [re, to] of rules) if (re.test(p)) return p.replace(re, to).slice(0, 80);
  return /^\/[a-z0-9/_-]*$/i.test(p) ? p.slice(0, 80) : "/other";
}

const short = (n) => z.string().trim().max(n);
const propValue = z.union([short(120), z.number().finite(), z.boolean()]);
const batch = z
  .object({
    visitorId: z.string().regex(/^[a-zA-Z0-9-]{8,40}$/),
    sessionId: z.string().regex(/^[a-zA-Z0-9-]{0,40}$/).default(""),
    source: short(60).default(""),
    medium: short(40).default(""),
    campaign: short(60).default(""),
    device: z.enum(["phone", "tablet", "desktop", ""]).default(""),
    events: z
      .array(
        z.object({
          name: z.enum(EVENT_NAMES.filter((n) => n !== "download")), // downloads are counted by the server itself (GET /app/download)
          path: short(200).default("/"),
          ago: z.number().int().min(0).max(600_000).default(0), // how long ago it happened, in ms
          props: z.record(z.string().regex(/^[a-zA-Z_]{1,24}$/), propValue).refine((o) => Object.keys(o).length <= 6).optional(),
        })
      )
      .min(1)
      .max(25),
  })
  .strict();

r.post("/events", eventLimit, body(batch), (req, res) => {
  let userId = null;
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Bearer ")) {
    try {
      const t = verifyAccess(auth.slice(7));
      if (t.adm) return res.status(204).end(); // the founder's own visits would skew the numbers
      userId = t.sub;
    } catch { /* an expired login still counts as a visit, just without the member */ }
  }
  const b = req.body;
  const now = Date.now();
  addEvents(
    b.events.map((e) => ({
      name: e.name,
      visitorId: b.visitorId,
      sessionId: b.sessionId,
      userId: userId && new mongoose.Types.ObjectId(userId),
      path: pagePattern(e.path),
      source: b.source.toLowerCase(),
      medium: b.medium.toLowerCase(),
      campaign: b.campaign,
      device: b.device,
      ...(e.props && Object.keys(e.props).length && { props: e.props }),
      at: new Date(now - e.ago),
    }))
  );
  res.status(204).end();
});

export default r;
