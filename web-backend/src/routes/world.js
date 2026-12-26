// startsy world (docs/WORLD.md): the game's addresses. The rules of the game are in src/world/ (the website plays with the same
// files), what happens on the server is in services/world/. Here the input is checked and the answers are put together.
import { Router } from "express";
import { z } from "zod";
import { WebUser } from "../models/WebUser.js";
import { nameAllowed } from "../config/game.js";
import { optionalUser, requireUser } from "../middleware/auth.js";
import { worldLimit } from "../middleware/limits.js";
import { body, h, isId, query } from "../middleware/validate.js";
import { authorCard } from "../services/shape.js";
import { blockedEitherWay, blockedIds, followedIds, socialFor } from "../services/social.js";
import { clean } from "../services/text.js";
import { BUSINESS_IDS } from "../world/businesses.js";
import { CITIES } from "../world/cities.js";
import { board, inWords, isFirst, named, newsSince, online, ranking, theMap, today } from "../services/world/board.js";
import { economy, envFor } from "../services/world/economy.js";
import { gameOf } from "../services/world/games.js";
import { answerDeal, askDeal, askFund, cheer, invite, say } from "../services/world/letters.js";
import { market } from "../services/world/market.js";
import * as play from "../services/world/play.js";

const r = Router();
const run = (fn) => h(async (req, res) => { // an error made with say() is an answer for the player
  await Promise.all([board(), economy()]);
  try { res.json((await fn(req, res)) ?? { ok: true }); } catch (e) { if (!e.say) throw e; res.status(e.status).json({ error: e.say }); }
});
const member = [requireUser, (req, res, next) => (req.user.username ? next() : res.status(403).json({ error: "Finish your profile first." })), worldLimit];
const guest = [optionalUser, worldLimit];

const text = (max, what) => z.string().max(max, `Keep it under ${max} characters.`).transform((s) => clean(s).replace(/\s+/g, " ")).refine((s) => !/https?:|www\.|\d{7,}/i.test(s) && nameAllowed(s), `${what} can't have links, phone numbers or rude words.`);
const name = text(24, "The name").refine((s) => s.length >= 2, "Use at least 2 letters.");
const person = z.string().refine(isId, "That isn't here any more."), city = z.enum(CITIES.map((c) => c.id));
const sid = z.string().regex(/^[a-z0-9]{6,24}$/);
const parts = (max) => z.array(z.tuple([z.array(z.array(z.any()).min(2).max(8)).max(4000), z.number().int().min(0).max(1e9), z.string().max(200)])).max(max);

// ---- playing ---------------------------------------------------------------------------------------------------------------------------------
r.post("/world/open", member, body(z.object({ sid }).strict()), run((req) => play.open(req.user._id, req.body.sid)));
r.post("/world/sync", member, body(z.object({ sid, v: z.number(), rev: z.number().int().min(0), parts: parts(40), since: z.number().optional() }).strict()), run((req) => play.sync(req.user._id, req.body)));
r.post("/world/start", member, body(z.object({
  sid, biz: z.enum(BUSINESS_IDS), name, city, hue: z.number().int().min(0).max(7), by: z.string().max(24).optional(),
  guest: z.object({ seed: z.number().int().min(0).max(2 ** 31), parts: parts(6) }).strict().optional(),
}).strict()), run(async (req) => play.start(req.user._id, req.body, req.body.by && (await WebUser.findOne({ username: req.body.by.toLowerCase(), status: "active" }).select("_id").lean())?._id)));
r.post("/world/name", member, body(z.object({ name }).strict()), run((req) => play.rename(req.user._id, req.body.name)));
r.post("/world/over", member, body(z.object({ how: z.enum(["restart", "erase"]) }).strict()), run((req) => play.over(req.user._id, req.body.how)));

// ---- looking around: visitors see the startups, members also who runs them --------------------------------------------------------------------
r.get("/world/now", guest, run(() => ({ env: envFor(null), online: online(), news: newsSince(0) }))); // for whoever plays without an account
r.get("/world/map", guest, run(async (req) => ({ ...(await theMap(req.user)), online: online(), news: newsSince(0, 12) })));
const KINDS = ["india", "week", "city", "friends"];
r.get("/world/ranks", guest, query(z.object({ of: z.enum(KINDS).default("india"), city: city.optional() })), run(async (req) => {
  const { of, city: place } = req.q, me = req.user;
  if (of !== "friends") return ranking(of, me, { city: place || "mumbai" });
  if (!me) throw say("Make an account to see your friends here.", 401);
  const d = await gameOf(me._id), ids = new Set([...(await followedIds(me._id)), ...(d?.friends || []).map(String), String(d?.by || ""), String(me._id)]);
  return ranking("friends", me, { ids });
}));
r.get("/world/market", member, query(z.object({ city })), run(async (req) => ({ list: await market(await gameOf(req.user._id), req.q.city, req.user) }))); // who shares a city with you
// Whom to invite: people they follow who have no startup here.
r.get("/world/invite", member, run(async (req) => {
  const all = await board(), d = await gameOf(req.user._id), ids = (await followedIds(req.user._id)).filter((id) => !all.has(id)).slice(0, 200);
  const people = await WebUser.find({ _id: { $in: ids }, status: "active", username: { $exists: true, $ne: null } }).select("username name avatarUrl roles levels").sort({ lastActiveAt: -1 }).limit(20).lean();
  return { people: people.map((u) => ({ ...authorCard(u), invited: today() - (d?.invited[String(u._id)] ?? -99) < 7 })) };
}));
r.get("/world/s/:username", guest, run(async (req) => {
  const all = await board(), me = req.user, u = await WebUser.findOne({ username: req.params.username.toLowerCase(), status: "active" }).lean(), id = String(u?._id), c = all.get(id);
  if (!u || (me && (await blockedEitherWay(me._id, u._id)))) throw say("We can't find that startup.", 404);
  if (!c) return { gone: true, ...(me && { who: authorCard(u) }) };
  const [row] = await named([[id, c]], me), mine = me && (await gameOf(me._id));
  return {
    ...c, ...row, at: c.at, first: isFirst(id), isMine: id === String(me?._id),
    ...(me && { who: authorCard(u), social: await socialFor(me, u), cheered: mine?.cheered[id] === today(), partner: !!mine?.partners.some((p) => p.id === id && Date.now() - p.at < 864e5) }),
  };
}));

// ---- with each other ----------------------------------------------------------------------------------------------------------------------------
const friendly = async (req) => { if ((await blockedIds(req.user._id)).includes(req.body.id)) throw say("That isn't here any more.", 404); return req.body.id; };
r.post("/world/cheer", member, body(z.object({ id: person }).strict()), run(async (req) => cheer(req.user, await friendly(req))));
r.post("/world/invite", member, body(z.object({ id: person }).strict()), run(async (req) => invite(req.user, await friendly(req))));
r.post("/world/deal", member, body(z.object({ id: person, kind: z.enum(["buy", "sell", "promo"]) }).strict()), run(async (req) => askDeal(req.user, await friendly(req), req.body.kind)));
r.post("/world/deal/answer", member, body(z.object({ id: z.string().max(20), yes: z.boolean() }).strict()), run(async (req) => ({ letter: await answerDeal(req.user, req.body.id, req.body.yes) })));
r.post("/world/fund", member, body(z.object({ text: text(300, "Your pitch").refine((s) => s.length >= 10, "Say a little more.") }).strict()), run(async (req) => ({ fund: await askFund(req.user, req.body.text) })));

// ---- the card on top of the Community, and on a profile --------------------------------------------------------------------------------------------
export async function worldCard(me) {
  const all = await board(), id = String(me._id), c = all.get(id), d = await gameOf(id), { place, of } = await ranking("india", me);
  return { mine: c ? { ...inWords(c), team: c.team } : null, place, of, letters: (d?.letters.length || 0) + (d?.asked.length || 0), players: all.size, played: !!d?.openedAt };
}
r.get("/world/card", member, run((req) => worldCard(req.user)));
export async function worldOf(id) {
  const c = (await board()).get(String(id));
  return c ? { ...inWords(c), exits: c.exits.length, first: isFirst(id) } : null;
}
export default r;
