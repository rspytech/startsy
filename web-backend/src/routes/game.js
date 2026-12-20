// The home-page game (config/game.js). No account needed.
//   GET  /game              how many people played, and the top 10
//   POST /game/start        a new game, with the player's name (required): its id and the seven situations, without the answers
//   POST /game/:id/finish   marks the answers, puts a first game on the ranking, and sends back what was right and why
//   POST /game/:id/name     takes your name off the public ranking (empty name), or puts it back
// Admins: POST /admin/game/:id/hide-name removes someone's name from the ranking.
import { Router } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { z } from "zod";
import { GamePlay } from "../models/GamePlay.js";
import { MIN_MS, QUESTIONS, nameAllowed } from "../config/game.js";
import { optionalUser } from "../middleware/auth.js";
import { clientIp } from "../middleware/limits.js";
import { body, h, isId } from "../middleware/validate.js";
import { clean } from "../services/text.js";
import { gameCache } from "../services/cache.js";

const r = Router();
const TOP = 10;

// Generous, because a whole college can sit behind one address.
const gameLimit = rateLimit({ windowMs: 10 * 60_000, limit: Number(process.env.RATE_LIMIT_PER_MIN) || 200, standardHeaders: "draft-7", legacyHeaders: false, keyGenerator: (req) => ipKeyGenerator(clientIp(req)), message: { error: "Too many games at once. Please wait a few minutes." } });
const player = z.string().regex(/^[a-zA-Z0-9-]{16,40}$/, "Bad request.");

const onBoard = { counted: true, name: { $gt: "" } };
const better = (g) => ({ $or: [{ score: { $gt: g.score } }, { score: g.score, ms: { $lt: g.ms } }] });

const board = () => gameCache.get("board", async () => {
  const [played, rows] = await Promise.all([
    GamePlay.countDocuments({ counted: true }),
    GamePlay.find(onBoard).sort({ score: -1, ms: 1, _id: 1 }).limit(TOP).select("name score ms").lean(),
  ]);
  return { played, total: QUESTIONS.length, top: rows.map((g) => ({ id: String(g._id), name: g.name, score: g.score, ms: g.ms })) };
});

// Where a game stands among the names on the ranking (with or without its own name on it yet).
const rankOf = async (g) => 1 + (await GamePlay.countDocuments({ ...onBoard, ...better(g) }));

async function result(g) {
  const others = { counted: true, _id: { $ne: g._id } };
  const [info, rank, all, ahead] = await Promise.all([
    board(),
    rankOf(g),
    GamePlay.countDocuments(others),
    GamePlay.countDocuments({ ...others, ...better(g) }),
  ]);
  return {
    ...info, id: String(g._id), score: g.score, ms: g.ms, name: g.name, rank,
    counted: g.counted, // false = a practice game: this browser already has a counted one
    canRank: g.counted && g.ms >= MIN_MS,
    ahead: all >= 5 ? Math.round((100 * (all - ahead)) / all) : null, // "better than x% of players", once that means something
    lessons: QUESTIONS.map((q, i) => ({ picked: g.answers[i], right: q.right, then: q.options[g.answers[i]].then, how: q.how, rule: q.rule })),
  };
}

const shown = z.string("Type your name to play.").transform((s) => clean(s).replace(/\s+/g, " "))
  .refine((s) => !s || (s.length >= 2 && s.length <= 20), "Use 2 to 20 letters.")
  .refine((s) => !s || /^[\p{L}\p{M}\p{N} .'-]+$/u.test(s), "Use letters, numbers and spaces only.")
  .refine((s) => !s || (!/\d{6,}|\.(com|in|co|io|net|org)\b/i.test(s) && nameAllowed(s)), "Please pick another name.");
const start = z.object({ player, name: shown.refine((s) => s, "Type your name to play.") }).strict();

r.get("/game", h(async (req, res) => res.json(await board())));

r.post("/game/start", gameLimit, optionalUser, body(start), h(async (req, res) => {
  const g = await GamePlay.create({ ...req.body, userId: req.user?._id || null });
  res.status(201).json({ id: String(g._id), questions: QUESTIONS.map((q) => ({ topic: q.topic, story: q.story, ask: q.ask, options: q.options.map((o) => o.text) })) });
}));

const answers = z.array(z.number().int().min(0).max(3)).length(QUESTIONS.length, "Answer every situation first.");
r.post("/game/:id/finish", gameLimit, body(z.object({ player, answers }).strict()), h(async (req, res) => {
  const mine = { _id: req.params.id, player: req.body.player };
  let g = isId(req.params.id) && (await GamePlay.findOne(mine).lean());
  if (!g) return res.status(404).json({ error: "This game has ended. Please start a new one." });
  if (!g.finishedAt) { // sending the same game twice gives the first result again
    const now = new Date();
    const done = {
      finishedAt: now, ms: now - g.startedAt, answers: req.body.answers,
      score: QUESTIONS.filter((q, i) => q.right === req.body.answers[i]).length,
    };
    if (done.ms < MIN_MS) done.name = ""; // counted as a player, but not on the ranking
    const save = (counted) => GamePlay.updateOne({ ...mine, finishedAt: null }, { $set: { ...done, counted } });
    // the unique index decides whether this is the person's first finished game
    await save(true).catch((e) => { if (e.code !== 11000) throw e; return save(false); });
    g = await GamePlay.findOne(mine).lean();
  }
  res.json(await result(g));
}));

r.post("/game/:id/name", gameLimit, body(z.object({ player, name: shown }).strict()), h(async (req, res) => {
  const g = isId(req.params.id) && (await GamePlay.findOneAndUpdate(
    { _id: req.params.id, player: req.body.player, counted: true, ms: { $gte: MIN_MS } },
    { $set: { name: req.body.name } }, { new: true }
  ).lean());
  if (!g) return res.status(404).json({ error: "Only your first full game can go on the ranking." });
  res.json({ ...(await board()), name: g.name, rank: await rankOf(g) });
}));

export const adminGame = Router();
adminGame.post("/game/:id/hide-name", h(async (req, res) => {
  const g = isId(req.params.id) && (await GamePlay.findByIdAndUpdate(req.params.id, { $set: { name: "" } }));
  if (!g) return res.status(404).json({ error: "Not found." });
  res.json(await board());
}));

export default r;
