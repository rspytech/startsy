// startsy world (CLAUDE.md, section 8): the game's addresses. The rules of the game are in src/world/ (the website plays with the same
// files), what happens on the server is in services/world/. Here the input is checked and the answers are put together.
import { Router } from "express";
import { z } from "zod";
import { WebUser } from "../models/WebUser.js";
import { optionalUser, requireUser } from "../middleware/auth.js";
import { worldLimit } from "../middleware/limits.js";
import { body, h, isId, query } from "../middleware/validate.js";
import { authorCard, cardsById } from "../services/shape.js";
import { nameAllowed } from "../services/names.js";
import { blockedEitherWay, blockedIds, followedIds, socialFor } from "../services/social.js";
import { clean } from "../services/text.js";
import { BUSINESS_IDS } from "../world/businesses.js";
import { CITIES } from "../world/cities.js";
import { HOW, LIMITS, MOST, SHOW } from "../world/fund.js";
import { CAPITAL, HEADS } from "../world/numbers.js";
import { USES } from "../world/path.js";
import { onPlay } from "../services/live.js";
import { board, cardOn, inWords, isFirst, named, newsSince, online, ranking, richOf, richest, theMap, today, town, waitsOf, workers } from "../services/world/board.js";
import { answer, closed, everybody, leave, offer, part } from "../services/world/crew.js";
import * as deals from "../services/world/deals.js";
import { economy, envFor } from "../services/world/economy.js";
import { answerFirm, firms, offerFirm, takeBack } from "../services/world/firms.js";
import { gameOf } from "../services/world/games.js";
import { swap } from "../services/world/garage.js";
import { askBack, askFund, cheer, invite, isOpen, say, takeFund } from "../services/world/letters.js";
import { market } from "../services/world/market.js";
import { answerPay, askPay, lapse } from "../services/world/payouts.js";
import * as play from "../services/world/play.js";
import { answerStake, offerStake } from "../services/world/stakes.js";
import { playing } from "../services/world/together.js";
import * as venues from "../services/world/venues.js";
import { PLANS, VENUES } from "../world/venues.js";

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
const home = async (me) => me && { _id: String((await gameOf(me._id))?.job?.at || me._id) }; // the startup somebody plays: the one they work in, else their own
const parts = (max) => z.array(z.tuple([z.array(z.array(z.any()).min(2).max(8)).max(4000), z.number().int().min(0).max(1e9), z.string().max(200)])).max(max);

// ---- playing ---------------------------------------------------------------------------------------------------------------------------------
r.post("/world/open", member, body(z.object({ sid }).strict()), run((req) => play.open(req.user._id, req.body.sid)));
r.post("/world/sync", member, body(z.object({ sid, v: z.number(), rev: z.number().int().min(0), parts: parts(40), since: z.number().optional() }).strict()), run((req) => play.sync(req.user._id, req.body)));
r.post("/world/start", member, body(z.object({
  sid, biz: z.enum(BUSINESS_IDS), name, city, hue: z.number().int().min(0).max(7), by: z.string().max(24).optional(), capital: z.number().refine((n) => CAPITAL.includes(n)).optional(),
  guest: z.object({ seed: z.number().int().min(0).max(2 ** 31), parts: parts(6) }).strict().optional(),
}).strict()), run(async (req) => play.start(req.user._id, req.body, req.body.by && (await WebUser.findOne({ username: req.body.by.toLowerCase(), status: "active" }).select("_id").lean())?._id)));
r.post("/world/switch", member, body(z.object({ id: z.string().max(12) }).strict()), run((req) => swap(req.user._id, req.body.id))); // another one of their companies; the browser opens it
r.post("/world/name", member, body(z.object({ name }).strict()), run((req) => play.rename(req.user._id, req.body.name)));
onPlay((id, said) => playing(id, said, closed, lapse)); // a startup that several people play: over the live connection
r.post("/world/over", member, body(z.object({ how: z.enum(["restart", "erase"]) }).strict()), run((req) => play.over(req.user._id, req.body.how)));

// ---- looking around: visitors see the startups, members also who runs them --------------------------------------------------------------------
r.get("/world/now", guest, run(() => ({ env: envFor(null), online: online(), news: newsSince(0) }))); // for whoever plays without an account
r.get("/world/map", guest, run(async (req) => ({ ...(await theMap(req.user)), online: online(), news: newsSince(0, 12) })));
r.get("/world/town", guest, query(z.object({ city })), run((req) => town(req.q.city, req.user)));
const place = z.enum(Object.keys(VENUES)), few = z.number().int().min(0).max(9); // the attractions: services/world/venues.js
r.get("/world/venue", guest, query(z.object({ id: place })), run((req) => venues.view(req.user, req.q.id)));
r.get("/world/venues", member, run((req) => venues.overview(req.user)));
r.post("/world/venue", member, body(z.object({ id: place, do: z.union([z.tuple([z.literal("buy"), z.string().max(12), name.optional()]), z.tuple([z.literal("name"), name]), z.tuple([z.literal("up"), few]), z.tuple([z.literal("start"), z.enum(PLANS.map((x) => x[0]))]), z.tuple([z.literal("answer"), few]), z.tuple([z.enum(["collect", "sell", "feed", "gather", "sign"])]), z.tuple([z.literal("bid"), z.number().int().min(1).max(1e12)]), z.tuple([z.literal("take"), z.string().max(12), z.string().max(12).nullable().optional(), name.optional()]), z.tuple([z.enum(["open", "away"]), z.number().int().min(1).max(1e6)])]) }).strict()), run((req) => venues.act(req.user, req.body.id, req.body.do)));
const KINDS = ["india", "week", "city", "friends", "now"];
r.get("/world/ranks", guest, query(z.object({ of: z.enum(KINDS).default("india"), city: city.optional() })), run(async (req) => {
  const { of, city: place } = req.q, me = await home(req.user);
  if (of !== "friends") return ranking(of, me, { city: place || "mumbai" });
  if (!me) throw say("Make an account to see your friends here.", 401);
  const d = await gameOf(req.user._id), ids = new Set([...(await followedIds(req.user._id)), ...(d?.friends || []).map(String), String(d?.by || ""), me._id]);
  return ranking("friends", me, { ids });
}));
const crewOf = async (c) => { const who = await cardsById(c.crew.map((x) => x[1])); return c.crew.map(([h, id]) => ({ job: `Co-founder, ${HEADS[h].field}`, ...authorCard(who.get(id)) })); }; // the real people who run a startup with its founder
r.get("/world/market", member, query(z.object({ city })), run(async (req) => ({ list: await market(await gameOf((await home(req.user))._id), req.q.city, req.user) }))); // who shares a city with you
// Whom to invite: people they follow who don't play yet.
r.get("/world/invite", member, run(async (req) => {
  const all = await board(), d = await gameOf(req.user._id), busy = workers(), ids = (await followedIds(req.user._id)).filter((id) => !all.has(id) && !busy.has(String(id))).slice(0, 200);
  const people = await WebUser.find({ _id: { $in: ids }, status: "active", username: { $exists: true, $ne: null } }).select("username name avatarUrl roles levels").sort({ lastActiveAt: -1 }).limit(20).lean();
  return { people: people.map((u) => ({ ...authorCard(u), invited: today() - (d?.invited[String(u._id)] ?? -99) < 7 })) };
}));
r.get("/world/s/:username", guest, run(async (req) => {
  const all = await board(), me = req.user, key = req.params.username.toLowerCase(), find = (q) => WebUser.findOne({ ...q, status: "active" }).lean();
  const u = (await find({ username: key })) || (/^[0-9a-f]{24}$/.test(key) ? await find({ _id: key }) : null), id = String(u?._id), card = all.get(id), c = card && { ...card, rev: undefined, buys: undefined, sells: undefined }; // a contract only knows the partner's number
  if (!u) throw say("We can't find that startup.", 404);
  const [blocked, [row] = [], mine, house, crew, social] = await Promise.all(me ? [blockedEitherWay(me._id, u._id), c && named([[id, c]], me), gameOf(me._id), home(me), c && crewOf(c), socialFor(me, u)] : [false, c && named([[id, c]])]);
  if (blocked) throw say("We can't find that startup.", 404);
  const rests = req.query.c && waitsOf(id, String(req.query.c)); // another company of theirs, which waits while they play this one
  if (rests) return { ...(await named([[id, rests]], me))[0], at: rests.at, waits: c?.name || true, isMine: id === String(me?._id), ...(me && { who: authorCard(u), social }) };
  const own = await richOf(id), rich = own && (me ? own : { things: own.things, venues: own.venues }); // what they own themselves. Everybody may see the things, only members what somebody is worth
  if (!c) return { gone: true, rich, ...(me && { who: authorCard(u), works: await worldOf(id) }) };
  return {
    ...c, ...row, at: c.at, first: isFirst(id), isMine: id === house?._id, crew: crew || [], rich,
    ...(me && { who: authorCard(u), social, cheered: mine?.cheered[id] === today() }),
  };
}));

// ---- with each other ----------------------------------------------------------------------------------------------------------------------------
const friendly = async (req, id = req.body.id) => { if ((await blockedIds(req.user._id)).includes(id)) throw say("That isn't here any more.", 404); return id; };
r.post("/world/cheer", member, body(z.object({ id: person }).strict()), run(async (req) => cheer(req.user, await friendly(req))));
r.post("/world/invite", member, body(z.object({ id: person }).strict()), run(async (req) => invite(req.user, await friendly(req))));
const startup = z.union([person, z.string().regex(/^game-[a-z]+$/)]); // game-...: one run by the game
const rate = z.number().min(0).max(1), words = text(300, "The note").optional(); // rate: a share of the customer's sales. deals.js keeps it within what is usual
r.get("/world/partners", member, run(async (req) => deals.partners(req.user, await blockedIds(req.user._id))));
r.get("/world/deal/:id", member, run(async (req) => { if (!startup.safeParse(req.params.id).success) throw say("That startup isn't there any more.", 404); return deals.partner(req.user, await friendly(req, req.params.id)); }));
r.post("/world/deal", member, body(z.object({ id: startup, buys: z.boolean(), rate, note: words }).strict()), run(async (req) => deals.offer(req.user, await friendly(req), req.body))); // buys: I would like to use what they make
r.post("/world/deal/answer", member, body(z.object({ id: z.string().max(20), how: z.enum(["yes", "no", "change"]), rate: rate.optional(), note: words }).strict().refine((x) => x.how !== "change" || x.rate !== undefined, "Name a share.")), run((req) => deals.answer(req.user, req.body.id, req.body.how, req.body)));
r.post("/world/deal/price", member, body(z.object({ c: z.string().max(12), rate, note: words }).strict()), run((req) => deals.reprice(req.user, req.body.c, req.body)));
r.post("/world/deal/end", member, body(z.object({ c: z.string().max(12) }).strict()), run((req) => deals.end(req.user, req.body.c)));
const ids = (list) => z.enum(list.map((x) => x.id));
const typedIn = { sum: z.number().int().min(LIMITS.sum[0]).max(LIMITS.sum[1]), part: z.number().min(LIMITS.part[0]).max(LIMITS.part[1]).transform((x) => Math.round(x * 10) / 1000) }; // a browser sends percent, as the owner's does
r.post("/world/fund", member, body(z.object({
  show: z.array(z.tuple([ids(SHOW), ids(HOW)])).min(1).max(MOST), ...typedIn, use: z.number().int().min(0).max(USES.length - 1), note: text(300, "The note").optional(),
}).strict()), run(async (req) => ({ fund: await askFund(req.user, req.body) })));
r.post("/world/fund/answer", member, body(z.object({
  id: z.string().max(20), how: z.enum(["yes", "no", "offer"]), sum: typedIn.sum.optional(), part: typedIn.part.optional(), note: text(300, "The note").optional(),
}).strict().refine((x) => x.how !== "offer" || (x.sum && x.part), "Name the money and the part you give for it.")), run((req) => takeFund(req.user, req.body.id, req.body.how, req.body)));

// ---- co-founders: a department, a part of the company, and leaving again --------------------------------------------------------------------------------
const share = z.number().min(0.1, "At least 0.1%.").max(99, "At most 99%.").transform((x) => Math.round(x * 10) / 1000); // a browser sends percent, 12.5 is an eighth
// ---- buying somebody else's company, and what founders do with their own money ------------------------------------------------------------------
const price = z.number().int().min(1).max(1e15);
r.get("/world/rich", member, run((req) => richest(req.user)));
r.get("/world/firms", member, run(async (req) => firms(req.user, new Set((await blockedIds(req.user._id)).map(String)))));
r.post("/world/firm", member, body(z.object({ id: startup, price, note: words, own: z.boolean().optional() }).strict()), run(async (req) => offerFirm(req.user, await friendly(req), req.body.price, req.body.note, req.body.own))); // own: with their own money
r.post("/world/firm/answer", member, body(z.object({ id: z.string().max(20), how: z.enum(["yes", "no", "price"]), price: price.optional(), note: words }).strict().refine((x) => x.how !== "price" || x.price, "Name a price.")), run((req) => answerFirm(req.user, req.body.id, req.body.how, req.body.price, req.body.note)));
r.post("/world/firm/back", member, run((req) => takeBack(req.user)));
r.post("/world/life", member, body(z.object({ do: z.union([z.tuple([z.literal("buy"), z.string().max(12), city, z.number().int().min(0).max(7)]), z.tuple([z.literal("sell"), z.number().int().min(0).max(199)]), z.tuple([z.literal("send"), z.number().int().min(0).max(199), z.string().regex(/^[0-9a-f]{24}$/)])]) }).strict()), run((req) => play.life(req.user._id, req.body.do)));
r.get("/world/people", member, query(z.object({ q: z.string().trim().max(60).default(""), page: z.coerce.number().int().min(0).max(500).default(0) })), run((req) => everybody(req.user, req.q.q, req.q.page)));
r.post("/world/job", member, body(z.object({ id: person, h: z.number().int().min(0).max(HEADS.length - 1), share }).strict()), run(async (req) => offer(req.user, await friendly(req), req.body.h, req.body.share)));
r.post("/world/job/answer", member, body(z.object({ id: z.string().max(20), how: z.enum(["yes", "no", "share"]), share: share.optional() }).strict().refine((x) => x.how !== "share" || x.share, "Name a number.")), run((req) => answer(req.user, req.body.id, req.body.how, req.body.share)));
r.post("/world/stake", member, body(z.object({ id: person.optional(), ...typedIn }).strict()), run(async (req) => (req.body.id ? offerStake(req.user, await friendly(req), req.body) : { fund: await askBack(req.user, req.body) }))); // buying back a part of the company: a co-founder's, or without an id the startsy fund's
r.post("/world/stake/answer", member, body(z.object({ id: z.string().max(20), how: z.enum(["yes", "no", "offer"]), sum: typedIn.sum.optional(), part: typedIn.part.optional() }).strict().refine((x) => x.how !== "offer" || (x.sum && x.part), "Name the money and the part.")), run((req) => answerStake(req.user, req.body.id, req.body.how, req.body)));
r.post("/world/job/end", member, body(z.object({ id: person.optional(), price: z.number().int().min(0).max(1e18).optional() }).strict()), run(async (req) => { // without an id: I leave; with one: somebody else has to
  if (req.body.id) return part(req.user, req.body.id, req.body.price);
  if (!(await gameOf(req.user._id))?.job) throw say("That job is over already.", 404);
  return leave(req.user._id);
}));
r.post("/world/pay", member, body(z.object({ sum: price }).strict()), run((req) => askPay(req.user, req.body.sum)));
r.post("/world/pay/answer", member, body(z.object({ id: z.string().max(20), how: z.enum(["yes", "no"]) }).strict()), run((req) => answerPay(req.user, req.body.id, req.body.how)));

// ---- the card on top of the Community, and on a profile --------------------------------------------------------------------------------------------
export async function worldCard(me) {
  const all = await board(), d = await gameOf(me._id), mine = await home(me), c = cardOn(mine._id), { place, of } = await ranking("india", mine);
  return { mine: c ? { ...inWords(c), team: c.team, ...(d?.job && { job: "co-founder" }) } : null, place, of, letters: (d && !d.job ? d.letters.length : 0) + (d?.asked.filter(isOpen).length || 0), players: all.size, played: !!d?.openedAt };
}
r.get("/world/card", member, run((req) => worldCard(req.user)));
export async function worldOf(id) {
  const c = (await board()).get(String(id)), job = !c && workers().get(String(id));
  if (job) return { ...inWords(job.c), first: isFirst(job.at), job: "Co-founder", at: (await cardsById([job.at])).get(job.at)?.username }; // they work for somebody else
  return c ? { ...inWords(c), first: isFirst(id) } : null;
}
export default r;
