// GET /web/v1/public/pulse: totals for the founder's phone widget. No sign-in, so only totals: never a name, email,
// username or id. Counted like Admin -> Insights (India's calendar day, admins left out). Kept for a minute.
import { Router } from "express";
import { WebUser } from "../models/WebUser.js";
import { Event } from "../models/Event.js";
import { ADMIN_FILTER } from "../config/admins.js";
import { h } from "../middleware/validate.js";
import { memo } from "../services/cache.js";
import { dayKey } from "../services/insights.js";
import { liveIds } from "../services/live.js";

const DAY = 864e5;

export async function buildPulse(now = new Date()) {
  const keys = Array.from({ length: 7 }, (_, i) => dayKey(now - (6 - i) * DAY));
  const midnight = (key) => new Date(`${key}T00:00:00+05:30`);
  const today = midnight(keys[6]);
  const adminIds = (await WebUser.find(ADMIN_FILTER).select("_id").lean()).map((u) => u._id);
  const people = { _id: { $nin: adminIds }, status: { $ne: "deleted" } };
  // The website reports visits (Event), the Android app does not: lastActiveAt has the app's people too. It is
  // written at most once an hour, so someone who was here just before midnight is found by their visits.
  const seenToday = await Event.distinct("userId", { at: { $gte: today, $lte: now }, userId: { $ne: null, $nin: adminIds } });
  const [perDay, loggedInToday, onlineNow, members, newThisWeek, founders, builders] = await Promise.all([
    Event.aggregate([
      { $match: { at: { $gte: midnight(keys[0]), $lte: now }, userId: { $nin: adminIds } } },
      { $group: { _id: { d: { $dateToString: { format: "%Y-%m-%d", date: "$at", timezone: "Asia/Kolkata" } }, v: "$visitorId" } } },
      { $group: { _id: "$_id.d", n: { $sum: 1 } } },
    ]),
    WebUser.countDocuments({ ...people, $or: [{ lastActiveAt: { $gte: today } }, { _id: { $in: seenToday } }] }),
    WebUser.countDocuments({ ...people, _id: { $in: liveIds(), $nin: adminIds } }),
    WebUser.countDocuments(people),
    WebUser.countDocuments({ ...people, createdAt: { $gte: new Date(now - 7 * DAY) } }),
    WebUser.countDocuments({ ...people, roles: "founder" }),
    WebUser.countDocuments({ ...people, roles: "builder" }),
  ]);
  const n = new Map(perDay.map((r) => [r._id, r.n]));
  return {
    visitors: keys.map((date) => ({ date, n: n.get(date) || 0 })),
    loggedInToday, // members who used the app or the website today while signed in
    onlineNow, // members with the app or the website open right now
    members,
    newThisWeek,
    founders,
    builders,
  };
}

const cache = memo(60_000);
const r = Router();
r.get("/public/pulse", h(async (req, res) => {
  const data = await cache.get("pulse", () => buildPulse());
  res.set("Cache-Control", "public, max-age=60");
  res.json(data);
}));
export default r;
