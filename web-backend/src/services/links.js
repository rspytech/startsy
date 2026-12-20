// What each trackable link (Admin -> Links) brought: people, visits, presses on Join / Log in and new members.
// Visits come from the site's own counter (models/Event.js), so they go back 90 days at most.
import env from "../config/env.js";
import { Event } from "../models/Event.js";
import { WebUser } from "../models/WebUser.js";

// The address GitHub Pages ends up at (www, and a "/" after the page): no redirects on the way, which some apps'
// built-in browsers handle badly.
const SITE = env.siteUrl.replace(/^https:\/\/startsy\.in$/, "https://www.startsy.in");
const finalPath = (p) => (/\/$|\.[a-z0-9]+$/i.test(p) ? p : `${p}/`);

export const linkUrl = (l) => {
  const q = new URLSearchParams({ utm_source: l.source, ...(l.medium ? { utm_medium: l.medium } : {}), utm_campaign: l.campaign });
  return `${SITE}${finalPath(l.path)}?${q}`;
};

const none = () => ({ visitors: 0, visits: 0, pressed: 0, joined: 0, lastAt: null });

// Map of campaign -> numbers for the range { $gte, $lt }. waysIn: the buttons that count as Join / Log in.
export async function linkStats(campaigns, range, waysIn, adminIds) {
  const out = new Map(campaigns.map((c) => [c, none()]));
  if (!campaigns.length) return out;
  const rows = await Event.aggregate([
    { $match: { campaign: { $in: campaigns }, at: range, userId: { $nin: adminIds } } },
    { $group: {
      _id: { c: "$campaign", v: "$visitorId" },
      first: { $min: "$at" }, last: { $max: "$at" }, sessions: { $addToSet: "$sessionId" },
      pressed: { $max: { $cond: [{ $and: [{ $eq: ["$name", "click"] }, { $in: [{ $ifNull: ["$props.cta", ""] }, waysIn] }] }, 1, 0] } },
    } },
  ]);
  // Joined = the same browser later signed in to an account made after the link was opened (also on a later visit).
  const owners = await Event.aggregate([
    { $match: { visitorId: { $in: [...new Set(rows.map((r) => r._id.v))] }, userId: { $ne: null, $nin: adminIds } } },
    { $group: { _id: { v: "$visitorId", u: "$userId" } } },
  ]);
  const users = new Map((await WebUser.find({ _id: { $in: owners.map((o) => o._id.u) }, createdAt: range }).select("createdAt").lean()).map((u) => [String(u._id), u.createdAt]));
  const joinedBy = new Map();
  for (const o of owners) if (users.has(String(o._id.u))) joinedBy.set(o._id.v, [...(joinedBy.get(o._id.v) || []), users.get(String(o._id.u))]);
  for (const r of rows) {
    const s = out.get(r._id.c);
    s.visitors += 1;
    s.visits += r.sessions.length;
    s.pressed += r.pressed;
    s.joined += (joinedBy.get(r._id.v) || []).filter((at) => at >= r.first).length;
    if (!s.lastAt || r.last > s.lastAt) s.lastAt = r.last;
  }
  return out;
}
