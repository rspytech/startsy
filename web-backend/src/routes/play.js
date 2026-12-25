// The levels game on /search (situations in config/play.js). Members only; each plays the role(s) they picked.
//   GET  /play                 my levels, points and best rounds, and the rules
//   GET  /play/board?track=    the ranking of one role: top 10 and my own place
//   GET  /play/leaders         the top 3 of each role (also in GET /home as `leaders`)
//   POST /play/start           { track, level }: a new round of five situations not seen lately, options mixed
//   POST /play/:id/answer      { pick }: answers the next situation; says if it was right and why. The fifth one
//                              finishes the round: 4 of 5 right passes the level and opens the next one.
// Points for a round: 10 x level for each right answer, plus up to 10 x level for speed when passed. A member's points
// for a role are their best passed round on each level added up, so playing again can only help (most is 360).
import { Router } from "express";
import { z } from "zod";
import { WebUser } from "../models/WebUser.js";
import { LevelPlay } from "../models/LevelPlay.js";
import { LEVELS, PASS, QUESTIONS, ROUND, TRACKS } from "../config/play.js";
import { requireUser } from "../middleware/auth.js";
import { playLimit } from "../middleware/limits.js";
import { body, h, isId, query } from "../middleware/validate.js";
import { authorCard } from "../services/shape.js";
import { memo } from "../services/cache.js";

const r = Router();
export const boardCache = memo(60_000);
const track = z.enum(["founder", "builder"]);
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Top `n` of those who have this role now (whoever switches back finds their points again; cached for a minute, dropped whenever someone's points change).
export const leaders = (t, n = 10) =>
  boardCache.get(t, async () => {
    const rows = await WebUser.find({ status: "active", roles: t, [`xp.${t}`]: { $gt: 0 } })
      .sort({ [`xp.${t}`]: -1, [`xpAt.${t}`]: 1, _id: 1 })
      .limit(10)
      .select(`username name avatarUrl roles levels xp.${t}`)
      .lean();
    return rows.map((u, i) => ({ rank: i + 1, user: authorCard(u), level: u.levels?.[t] || 0, xp: u.xp[t] }));
  }).then((rows) => rows.slice(0, n));

// The top 3 of each role, for the top of the Community feed.
export const topThree = async () => ({ founder: await leaders("founder", 3), builder: await leaders("builder", 3) });

const mine = async (me, t) => {
  const xp = me.xp?.[t] || 0;
  if (!xp || !me.roles?.includes(t)) return null;
  const at = me.xpAt?.[t] || new Date(0);
  const ahead = await WebUser.countDocuments({
    status: "active",
    roles: t,
    $or: [{ [`xp.${t}`]: { $gt: xp } }, { [`xp.${t}`]: xp, [`xpAt.${t}`]: { $lt: at } }],
  });
  return { rank: ahead + 1, level: me.levels?.[t] || 0, xp };
};

async function bestRounds(userId, t) {
  const rows = await LevelPlay.aggregate([
    { $match: { userId, track: t, passed: true } },
    { $group: { _id: "$level", points: { $max: "$points" }, right: { $max: "$right" }, rounds: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((x) => [x._id, { points: x.points, right: x.right, rounds: x.rounds }]));
}

const tracksOf = (me) => TRACKS.filter((t) => me.roles?.includes(t));

r.get("/play", requireUser, h(async (req, res) => {
  const me = req.user;
  const tracks = tracksOf(me);
  const best = Object.fromEntries(await Promise.all(tracks.map(async (t) => [t, await bestRounds(me._id, t)])));
  res.json({
    tracks,
    levels: Object.fromEntries(tracks.map((t) => [t, me.levels?.[t] || 0])),
    xp: Object.fromEntries(tracks.map((t) => [t, me.xp?.[t] || 0])),
    best,
    rules: { round: ROUND, pass: PASS, levels: LEVELS },
  });
}));

r.get("/play/leaders", requireUser, h(async (req, res) => res.json(await topThree())));

r.get("/play/board", requireUser, query(z.object({ track })), h(async (req, res) => {
  const t = req.q.track;
  const [top, me, players] = await Promise.all([
    leaders(t),
    mine(req.user, t),
    boardCache.get(`n:${t}`, () => WebUser.countDocuments({ status: "active", roles: t, [`xp.${t}`]: { $gt: 0 } })),
  ]);
  res.json({ track: t, top, me, players });
}));

r.post("/play/start", requireUser, playLimit, body(z.object({ track, level: z.number().int().min(1).max(3) }).strict()), h(async (req, res) => {
  const me = req.user;
  const { track: t, level } = req.body;
  if (!me.roles?.includes(t)) return res.status(403).json({ error: `This game is for ${t}s. You can switch your role in Settings.` });
  if ((me.levels?.[t] || 0) < level - 1) return res.status(403).json({ error: `Pass level ${level - 1} first.` });
  const pool = QUESTIONS[t][level];
  // Situations from the last rounds are left out, so every round is a new set (15 in a list = 3 rounds before any repeat).
  const recent = await LevelPlay.find({ userId: me._id, track: t, level }).sort({ startedAt: -1 }).limit(Math.floor(pool.length / ROUND) - 1 || 1).select("picks.q").lean();
  const seen = new Set(recent.flatMap((p) => p.picks.map((x) => x.q)));
  const fresh = shuffle(pool.map((_, i) => i).filter((i) => !seen.has(i)));
  const rest = shuffle(pool.map((_, i) => i).filter((i) => seen.has(i)));
  const picks = [...fresh, ...rest].slice(0, ROUND).map((q) => ({ q, order: shuffle([0, 1, 2, 3]) }));
  const play = await LevelPlay.create({ userId: me._id, track: t, level, picks });
  res.status(201).json({
    id: String(play._id), track: t, level, pass: PASS, seconds: LEVELS[level].seconds,
    questions: picks.map(({ q, order }) => ({ ask: pool[q].ask, options: order.map((k) => pool[q].options[k]) })),
  });
}));

r.post("/play/:id/answer", requireUser, playLimit, body(z.object({ pick: z.number().int().min(0).max(3) }).strict()), h(async (req, res) => {
  const me = req.user;
  const play = isId(req.params.id) && (await LevelPlay.findOne({ _id: req.params.id, userId: me._id }).lean());
  if (!play) return res.status(404).json({ error: "This round has ended. Start a new one." });
  const n = play.answers.length;
  if (play.finishedAt || n >= play.picks.length) return res.status(409).json({ error: "This round is already finished." });
  const { q, order } = play.picks[n];
  const situation = QUESTIONS[play.track][play.level][q];
  const right = order[req.body.pick] === 0; // the right option is first in config/play.js
  // Only counts if no other answer to this situation got in first (two taps at once).
  const saved = await LevelPlay.updateOne({ _id: play._id, answers: { $size: n } }, { $push: { answers: req.body.pick }, $inc: { right: right ? 1 : 0 } });
  if (!saved.modifiedCount) return res.status(409).json({ error: "That situation was already answered." });
  const out = { right, correct: order.indexOf(0), why: situation.why };
  if (n + 1 < play.picks.length) return res.json(out);

  // The last answer: mark the round.
  const total = play.right + (right ? 1 : 0);
  const ms = Date.now() - play.startedAt;
  const passed = total >= PASS;
  const limit = LEVELS[play.level].seconds * 1000;
  const bonus = passed ? Math.round(10 * play.level * Math.max(0, 1 - ms / limit)) : 0;
  const points = total * 10 * play.level + bonus;
  await LevelPlay.updateOne({ _id: play._id }, { $set: { finishedAt: new Date(), ms, passed, points } });

  const t = play.track;
  const before = { level: me.levels?.[t] || 0, xp: me.xp?.[t] || 0 };
  const best = await bestRounds(me._id, t);
  const xp = [1, 2, 3].reduce((sum, l) => sum + (best[l]?.points || 0), 0);
  const level = passed ? Math.max(before.level, play.level) : before.level;
  const now = new Date();
  if (xp !== before.xp || level !== before.level) {
    await WebUser.updateOne({ _id: me._id }, { $set: { [`levels.${t}`]: level, [`xp.${t}`]: xp, ...(xp > before.xp ? { [`xpAt.${t}`]: now } : {}) } });
    boardCache.clear();
  }
  const after = { ...me, levels: { ...me.levels, [t]: level }, xp: { ...me.xp, [t]: xp }, xpAt: { ...me.xpAt, [t]: xp > before.xp ? now : me.xpAt?.[t] } };
  res.json({
    ...out,
    result: {
      right: total, of: play.picks.length, pass: PASS, passed, ms, bonus, points,
      newLevel: level > before.level ? level : 0, level, xp, gained: xp - before.xp,
      place: await mine(after, t),
    },
  });
}));

export default r;
