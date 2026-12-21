// Things that help people find their way in:
// - GET /public/preview: a peek at the Community for visitors on startsy.in (no sign-in).
// - GET /posts/pinned: the posts an admin pinned above the feed (weekly prompt threads).
// - GET /users/suggested: people to follow (same college or city, or the other role).
// - GET /users/search?q=: finding people by name, place, startup or skill.
// - GET /me/checklist: the first-login steps and which are done.
import { Router } from "express";
import { WebUser } from "../models/WebUser.js";
import { Post } from "../models/Post.js";
import { Follow } from "../models/Follow.js";
import { requireUser } from "../middleware/auth.js";
import { z } from "zod";
import { h, query } from "../middleware/validate.js";
import { feedCache, peopleCache } from "../services/cache.js";
import { blockedIds } from "../services/social.js";
import { shapePosts } from "../services/shape.js";

const r = Router();

// ---------- public preview ----------
// Only a first name and a role, never a username, photo or link: visitors can see that people are here
// without being able to look anyone up. Anonymous questions stay anonymous. Kept for a minute, so a busy
// landing page costs the database one query a minute.
const firstName = (name) => String(name || "").trim().split(/\s+/)[0].slice(0, 20) || "A member";
const roleOf = (roles = []) => (roles.includes("founder") && roles.includes("builder") ? "Founder and builder" : roles.includes("founder") ? "Founder" : roles.includes("builder") ? "Builder" : "Member");
const excerpt = (s, n) => {
  const t = String(s || "").replace(/[#>*`_~[\]()!]/g, "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
};

export async function buildPreview() {
  const weekAgo = new Date(Date.now() - 7 * 864e5);
  const [rows, founders, builders] = await Promise.all([
    Post.find({ status: "visible", type: { $in: ["post", "question"] }, reportCount: 0 }).sort({ createdAt: -1 }).limit(5).lean(),
    WebUser.countDocuments({ status: "active", roles: "founder", createdAt: { $gte: weekAgo } }),
    WebUser.countDocuments({ status: "active", roles: "builder", createdAt: { $gte: weekAgo } }),
  ]);
  const authors = new Map(
    (await WebUser.find({ _id: { $in: rows.map((p) => p.authorId) } }).select("name roles").lean()).map((u) => [String(u._id), u])
  );
  return {
    posts: rows.map((p) => {
      const a = p.anonymous ? null : authors.get(String(p.authorId));
      return {
        id: String(p._id),
        type: p.type,
        topic: p.topic,
        text: excerpt(p.title || p.body, 160) || "Shared a photo",
        author: p.anonymous ? null : { firstName: firstName(a?.name), role: roleOf(a?.roles) },
        upvoteCount: p.upvoteCount,
        commentCount: p.commentCount,
        createdAt: p.createdAt,
      };
    }),
    // Real counts only. The website shows the line only when there is something worth showing.
    joinedThisWeek: { founders, builders },
  };
}

let cached = null;
r.get("/public/preview", h(async (req, res) => {
  if (!cached || Date.now() - cached.at > 60_000) cached = { at: Date.now(), data: await buildPreview() };
  res.set("Cache-Control", "public, max-age=60");
  res.json(cached.data);
}));
export const clearPreviewCache = () => (cached = null);

// ---------- pinned posts ----------
export async function pinnedFor(me) {
  const rows = await feedCache.get("pinned", () => Post.find({ pinned: true, status: "visible" }).sort({ createdAt: -1 }).limit(3).lean());
  return { posts: await shapePosts(rows, me) };
}
r.get("/posts/pinned", requireUser, h(async (req, res) => res.json(await pinnedFor(req.user))));

// ---------- waiting for a reply ----------
// New members' first posts and questions nobody has answered yet (last 14 days), so the people already here
// can welcome newcomers and help, which is what makes a newcomer stay. Not your own, nobody you blocked.
// The newest 40 of each are loaded once for everyone; each person then gets the first 3 that fit them.
async function waitingPool() {
  const since = new Date(Date.now() - 14 * 864e5);
  const newcomers = await WebUser.find({ createdAt: { $gte: since }, status: "active" }).sort({ createdAt: -1 }).select("_id").limit(500).lean();
  const base = { status: "visible", commentCount: 0, createdAt: { $gte: since } };
  return Promise.all([
    Post.find({ ...base, type: "post", authorId: { $in: newcomers.map((u) => u._id) } }).sort({ createdAt: -1 }).limit(40).lean(),
    Post.find({ ...base, type: "question" }).sort({ createdAt: -1 }).limit(40).lean(),
  ]);
}

export async function waitingFor(me) {
  const [pool, blocked] = await Promise.all([feedCache.get("waiting", waitingPool), blockedIds(me._id)]);
  const skip = new Set([String(me._id), ...blocked]);
  const shaped = await shapePosts(pool.flatMap((list) => list.filter((p) => !skip.has(String(p.authorId))).slice(0, 3)), me, { votes: false });
  return {
    posts: shaped.map((p) => ({ id: p.id, type: p.type, text: excerpt(p.title || p.body, 140) || "Shared a photo", author: p.author, newcomer: p.type === "post", createdAt: p.createdAt })),
  };
}
r.get("/posts/waiting", requireUser, h(async (req, res) => res.json(await waitingFor(req.user))));

// ---------- people to follow ----------
// Scores the 300 most recently active members: same college +3, same city +2, the other role +2
// (founders see builders and builders see founders), has a photo or bio +1. People you already follow,
// anyone blocked either way, and unfinished profiles are left out.
export function scoreCandidate(me, u) {
  const same = (a, b) => a && b && String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  let score = 0;
  if (same(me.college, u.college)) score += 3;
  if (same(me.city, u.city) || same(me.college, u.city) || same(me.city, u.college)) score += 2;
  const meF = me.roles?.includes("founder");
  const meB = me.roles?.includes("builder");
  if ((meF && u.roles?.includes("builder")) || (meB && u.roles?.includes("founder"))) score += 2;
  if (u.avatarUrl || u.bio) score += 1;
  return score;
}

export async function suggestedFor(me) {
  const [following, blocked, pool] = await Promise.all([
    Follow.find({ followerId: me._id }).select("followingId").limit(5000).lean(),
    blockedIds(me._id),
    peopleCache.get("pool", () =>
      WebUser.find({ status: "active", username: { $exists: true, $ne: "" }, "roles.0": { $exists: true } })
        .sort({ lastActiveAt: -1 })
        .limit(300)
        .select("username name avatarUrl roles levels college city bio founder.oneLiner founder.startupName builder.skills lastActiveAt")
        .lean()
    ),
  ]);
  const skip = new Set([String(me._id), ...following.map((f) => String(f.followingId)), ...blocked]);
  const people = pool
    .filter((u) => !skip.has(String(u._id)))
    .map((u) => ({ u, score: scoreCandidate(me, u) }))
    .sort((a, b) => b.score - a.score || new Date(b.u.lastActiveAt) - new Date(a.u.lastActiveAt))
    .slice(0, 6)
    .map(({ u }) => ({
      id: String(u._id),
      username: u.username,
      name: u.name,
      avatarUrl: u.avatarUrl,
      roles: u.roles,
      levels: u.levels,
      place: u.college || u.city || "",
      line: u.founder?.oneLiner || u.founder?.startupName || (u.builder?.skills || []).slice(0, 3).join(", "),
    }));
  return { people };
}
r.get("/users/suggested", requireUser, h(async (req, res) => res.json(await suggestedFor(req.user))));

// ---------- finding people (the Search page) ----------
// By name, username, college, city, startup or skill; at most 20, most recently active first. Your own account,
// anyone blocked either way and unfinished profiles are left out. following = you already follow them.
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
r.get("/users/search", requireUser, query(z.object({ q: z.string().trim().min(2, "Type at least 2 letters.").max(60) })), h(async (req, res) => {
  const me = req.user;
  const words = req.q.q.split(/\s+/).slice(0, 4).map((w) => new RegExp(escape(w), "i"));
  const blocked = await blockedIds(me._id);
  const found = await WebUser.find({
    status: "active", username: { $exists: true, $ne: "" }, "roles.0": { $exists: true },
    _id: { $nin: [me._id, ...blocked] },
    $and: words.map((w) => ({ $or: [{ name: w }, { username: w }, { college: w }, { city: w }, { "founder.startupName": w }, { "builder.skills": w }] })),
  })
    .sort({ lastActiveAt: -1 })
    .limit(20)
    .select("username name avatarUrl roles levels college city founder.oneLiner founder.startupName builder.skills")
    .lean();
  const follows = new Set((await Follow.find({ followerId: me._id, followingId: { $in: found.map((u) => u._id) } }).select("followingId").lean()).map((f) => String(f.followingId)));
  res.json({
    people: found.map((u) => ({
      id: String(u._id), username: u.username, name: u.name, avatarUrl: u.avatarUrl, roles: u.roles, levels: u.levels,
      place: u.college || u.city || "",
      line: u.founder?.oneLiner || u.founder?.startupName || (u.builder?.skills || []).slice(0, 3).join(", "),
      following: follows.has(String(u._id)),
    })),
  });
}));

// ---------- first-login checklist ----------
export async function checklistFor(me) {
  const [posted, asked, following] = await Promise.all([
    Post.exists({ authorId: me._id, type: "post", status: { $ne: "removed" } }),
    Post.exists({ authorId: me._id, type: "question", status: { $ne: "removed" } }),
    Follow.countDocuments({ followerId: me._id }),
  ]);
  const steps = {
    profile: !!(me.avatarUrl || me.bio), // the signup basics are done; a photo or a bio completes it
    introduced: !!posted,
    followed: following >= 3,
    asked: !!asked,
  };
  return { steps, following, done: Object.values(steps).every(Boolean) };
}
r.get("/me/checklist", requireUser, h(async (req, res) => res.json(await checklistFor(req.user))));

export default r;
