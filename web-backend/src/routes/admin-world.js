// /admin/world, for the owner only: who plays startsy world, how far they get and whether they come back; every startup with its
// books; what goes on around them and the ways to change it (services/world/economy.js); presents; and the startsy fund, in which
// the owner answers the founders who ask for money: yes, no, or another offer.
import { Router } from "express";
import { z } from "zod";
import { WebUser } from "../models/WebUser.js";
import { WorldGame } from "../models/WorldGame.js";
import { ADMIN_FILTER } from "../config/admins.js";
import { requireOwner } from "../middleware/auth.js";
import { body, h, isId } from "../middleware/validate.js";
import { authorCard, cardsById } from "../services/shape.js";
import { clean } from "../services/text.js";
import { BUSINESS_IDS } from "../world/businesses.js";
import { MINDS } from "../world/cities.js";
import { CALAMITY, GOODS, ISSUE, LIMITS, placeName } from "../world/economy.js";
import { STAGES } from "../world/path.js";
import { newsSince, online, workers } from "../services/world/board.js";
import { change, changes, economy, end, envFor } from "../services/world/economy.js";
import { gameOf } from "../services/world/games.js";
import { PRESENTS, answerFund, givePresent, presents } from "../services/world/letters.js";

const r = Router();
r.use("/world", requireOwner, h(async (req, res, next) => { await economy(); next(); }));
const dayOf = (at) => new Date(+new Date(at) + 5.5 * 36e5).toISOString().slice(0, 10), nextDay = (d) => new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10);
const share = (n, of) => (of ? Math.round((n / of) * 100) : null);

r.get("/world", h(async (req, res) => {
  const admins = (await WebUser.find(ADMIN_FILTER).select("_id").lean()).map((u) => u._id), now = dayOf(Date.now());
  const rows = await WorldGame.find({ "came.0": { $exists: true }, _id: { $nin: admins } }).select("card books me came seenAt createdAt by").sort({ createdAt: 1 }).lean();
  const exits = (x) => (x.card?.exits || x.me?.exits || []).length, far = (x) => (exits(x) ? STAGES.length - 1 : x.card?.stage ?? 0);
  const could = rows.filter((x) => x.came[0] && x.came[0] < now), back = could.filter((x) => x.came.includes(nextDay(x.came[0])));
  const first = rows.slice(0, 10).map((x) => { const end = dayOf(Date.parse(x.came[0] || dayOf(x.createdAt)) + 7 * 864e5 - 5.5 * 36e5); return { days: x.came.filter((d) => d < end).length, over: now >= end }; });
  const latest = [...rows].sort((a, b) => b.seenAt - a.seenAt).slice(0, 1000), people = await cardsById(latest.map((x) => x._id)), jobs = workers();
  res.json({
    players: rows.length, today: rows.filter((x) => x.came.includes(now)).length, online: online(), invited: rows.filter((x) => x.by).length, returned: { n: back.length, of: could.length, share: share(back.length, could.length) }, first,
    stages: STAGES.map((s, k) => ({ name: s.name, n: rows.filter((x) => far(x) >= k).length })),
    list: latest.map((x) => ({ who: authorCard(people.get(String(x._id))), name: x.card?.name || null, works: jobs.get(String(x._id))?.c.name || null, biz: x.card?.biz, city: x.card?.city, hue: x.card?.hue, stage: x.card?.stage, value: x.card?.value || 0, at: x.card?.at.length, ...x.books, days: x.came.length, exits: exits(x), friend: !!x.by, seenAt: x.seenAt })),
    env: envFor(null), log: changes(), news: newsSince(0, 12).reverse(),
    presents: await presents(), waiting: await WorldGame.countDocuments({ "fund.status": "open" }),
  });
}));
const words = (max) => z.string().trim().max(max, `Keep it under ${max} characters.`).transform(clean);
const answer = (fn) => h(async (req, res) => { try { res.json(await fn(req)); } catch (e) { if (!e.say) throw e; res.status(e.status).json({ error: e.say }); } });
r.post("/world/present", body(z.object({ kind: z.enum(Object.keys(PRESENTS)), text: words(140).refine((s) => s.length > 2, "Write a few words."), id: z.string().refine(isId).optional() }).strict()), answer(async (req) => {
  await givePresent(req.body.kind, req.body.text, req.body.id);
  return { presents: await presents() };
}));

// One startup with everything in it: the owner's page works out the books with the rules of the game.
r.param("id", (req, res, next, id) => (isId(id) ? next() : res.status(404).json({ error: "Not found." })));
r.get("/world/startup/:id", h(async (req, res) => {
  const d = await gameOf(req.params.id);
  if (!d?.game || d.job) return res.status(404).json({ error: d?.job ? "Their own startup sleeps while they work for somebody else." : "That startup isn't there any more." });
  const { game, came, seenAt, openedAt, friends, letters, fund } = d, crew = Object.entries(game.crew), who = await cardsById([d._id, ...crew.map(([, [id]]) => id)]);
  res.json({ who: authorCard(who.get(String(d._id))), crew: crew.map(([h, [id]]) => ({ h: Number(h), ...authorCard(who.get(id)) })), game, came, seenAt, openedAt, friends: friends.length + (d.by ? 1 : 0), letters: letters.length, fund });
}));

// Turning the world (founder, 2026-12-25): prices, moods, banks, calamities, issues. What each value may be: LIMITS in src/world/economy.js.
const within = (x, range) => Array.isArray(range) && x >= range[0] && x <= range[1], one = (list, id) => Object.hasOwn(list, id);
const FITS = {
  goods: ({ what, x }) => GOODS.some((g) => g.id === what) && within(x, LIMITS.goods),
  want: ({ what, x }) => (!!placeName(what) || BUSINESS_IDS.includes(what) || MINDS.some((m) => m.id === what)) && within(x, LIMITS.want),
  bank: ({ what, x }) => one(LIMITS.bank, what) && within(x, LIMITS.bank[what]),
  dial: ({ what, x }) => one(LIMITS.dial, what) && within(x, LIMITS.dial[what]),
  calamity: ({ what, at, force, minutes }) => one(CALAMITY, what) && !!placeName(at) && !!force && !!minutes,
  issue: ({ what, at, minutes }) => one(ISSUE, what) && (!!placeName(at) || BUSINESS_IDS.includes(at) || isId(at)) && !!minutes,
};
r.post("/world/change", body(z.object({
  kind: z.enum(Object.keys(FITS)), what: z.string().max(24), at: z.string().max(24).optional(), x: z.number().optional(), force: z.number().int().min(1).max(3).optional(),
  minutes: z.number().int().min(1).max(30 * 1440).optional(), title: words(40).optional(), text: words(160).optional(),
}).strict().refine((c) => FITS[c.kind](c), "That can't be changed like this.")), h(async (req, res) => { await change(req.body); res.json({ env: envFor(null), log: changes() }); }));
r.post("/world/change/:line/end", h(async (req, res) => ((await end(req.params.line)) ? res.json({ env: envFor(null), log: changes() }) : res.status(404).json({ error: "That is over already." }))));

r.get("/world/fund", h(async (req, res) => {
  const rows = await WorldGame.find({ fund: { $ne: null } }).select("fund").sort({ "fund.at": -1 }).limit(60).lean(), people = await cardsById(rows.map((x) => x._id));
  res.json({ asks: rows.map((x) => ({ id: String(x._id), who: authorCard(people.get(String(x._id))), ...x.fund })) });
}));
r.post("/world/fund/:id", body(z.object({
  how: z.enum(["yes", "offer", "no"]), note: words(400).optional(), sum: z.number().int().min(1).max(1e17).optional(), part: z.number().min(0.1).max(100).transform((x) => Math.round(x * 10) / 1000).optional(), // part: in percent; 100 buys the whole company
}).strict().refine((x) => x.how !== "offer" || (x.sum && x.part), "Name the money and the part you want for it.")), answer(async (req) => ({ fund: await answerFund(req.params.id, req.body.how, req.body) })));

export default r;
