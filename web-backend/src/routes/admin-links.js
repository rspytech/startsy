// /web/v1/admin/links: make trackable (UTM) links to startsy.in and see what each one brings.
import { Router } from "express";
import { z } from "zod";
import { Link } from "../models/Link.js";
import { Event, KEEP_DAYS } from "../models/Event.js";
import { WebUser } from "../models/WebUser.js";
import { ADMIN_FILTER } from "../config/admins.js";
import { body, h, isId } from "../middleware/validate.js";
import { clean, slugify } from "../services/text.js";
import { linkStats, linkUrl } from "../services/links.js";
import { WAY_IN, dayKey } from "../services/insights.js";

const r = Router();
const DAY = 864e5;
const adminIds = async () => (await WebUser.find(ADMIN_FILTER).select("_id").lean()).map((u) => u._id);
const shape = (l, stats) => ({ id: String(l._id), name: l.name, source: l.source, medium: l.medium, campaign: l.campaign, path: l.path, url: linkUrl(l), createdAt: l.createdAt, ...stats });

r.get("/links", h(async (req, res) => {
  const links = await Link.find().sort({ createdAt: -1 }).limit(200).lean();
  const range = { $gte: new Date(Date.now() - KEEP_DAYS * DAY), $lt: new Date() };
  const campaigns = links.map((l) => l.campaign), admins = await adminIds();
  const [stats, everyone] = await Promise.all([
    linkStats(campaigns, range, Object.values(WAY_IN).flat(), admins),
    Event.distinct("visitorId", { campaign: { $in: campaigns }, at: range, userId: { $nin: admins } }),
  ]);
  res.json({ links: links.map((l) => shape(l, stats.get(l.campaign))), keepDays: KEEP_DAYS, uniquePeople: everyone.length });
}));

// utm values: lowercase letters, numbers, - _ and . (what people type is tidied, not refused).
const tag = (max) => z.string().trim().toLowerCase().max(max, `Keep it under ${max} characters.`).transform((s) => s.replace(/[^a-z0-9._]+/g, "-").replace(/^-+|-+$/g, ""));
const name = z.string().max(60, "Keep the name under 60 characters.").transform(clean).refine((s) => s.length >= 2, "Give the link a name.");
const newLink = z
  .object({
    name,
    source: tag(60).refine(Boolean, "Say where you will post it."),
    medium: tag(40).default(""),
    path: z.string().trim().max(200).regex(/^\/(?!\/)[A-Za-z0-9/._-]*$/, "Use a page on startsy.in, starting with /.").default("/"),
  })
  .strict();

r.post("/links", body(newLink), h(async (req, res) => {
  const base = slugify(req.body.name).slice(0, 50);
  // "away" belongs to the While-you-were-away emails.
  for (let n = 1; n <= 50; n++) {
    const campaign = n === 1 ? base : `${base}-${n}`;
    if (campaign === "away" || (await Link.exists({ campaign }))) continue;
    try {
      const l = await Link.create({ ...req.body, campaign, createdBy: req.user._id });
      return res.status(201).json({ link: shape(l, { visitors: 0, visits: 0, pressed: 0, joined: 0, lastAt: null }) });
    } catch (e) {
      if (e.code !== 11000) throw e; // made at the same moment with the same name: try the next number
    }
  }
  res.status(400).json({ error: "Too many links share this name. Pick another one." });
}));

// One link, day by day for the last 30 days, with the devices people used.
r.get("/links/:id", h(async (req, res) => {
  const l = isId(req.params.id) && (await Link.findById(req.params.id).lean());
  if (!l) return res.status(404).json({ error: "Not found." });
  const now = Date.now();
  const match = { campaign: l.campaign, at: { $gte: new Date(now - 30 * DAY) }, userId: { $nin: await adminIds() } };
  const people = (key) => Event.aggregate([{ $match: match }, { $group: { _id: key, v: { $addToSet: "$visitorId" } } }, { $project: { n: { $size: "$v" } } }]);
  const [days, devices] = await Promise.all([
    people({ $dateToString: { format: "%Y-%m-%d", date: "$at", timezone: "Asia/Kolkata" } }),
    people("$device"),
  ]);
  const n = (rows, k) => rows.find((x) => x._id === k)?.n || 0;
  res.json({
    daily: Array.from({ length: 30 }, (_, i) => dayKey(now - (29 - i) * DAY)).map((date) => ({ date, visitors: n(days, date) })),
    devices: { phone: n(devices, "phone"), tablet: n(devices, "tablet"), desktop: n(devices, "desktop") },
  });
}));

r.patch("/links/:id", body(z.object({ name }).strict()), h(async (req, res) => {
  const l = isId(req.params.id) && (await Link.findByIdAndUpdate(req.params.id, { name: req.body.name }, { new: true }));
  if (!l) return res.status(404).json({ error: "Not found." });
  res.json({ ok: true, name: l.name });
}));

// Only takes it off the list: the address keeps working wherever it was shared.
r.delete("/links/:id", h(async (req, res) => {
  const l = isId(req.params.id) && (await Link.findByIdAndDelete(req.params.id));
  if (!l) return res.status(404).json({ error: "Not found." });
  res.json({ ok: true });
}));

export default r;
