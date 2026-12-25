// startsy world (docs/WORLD.md): the game's addresses, for signed-in members with a finished profile. The rules live in
// services/world/; here the input is checked and the answers are put together. Every change goes through change(), one after
// the other. Nothing about what a person wants, earns or thinks of an offer is ever sent (services/world/view.js).
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { WorldPlayer } from "../models/WorldPlayer.js";
import { WorldStartup } from "../models/WorldStartup.js";
import { nameAllowed } from "../config/game.js";
import { requireUser } from "../middleware/auth.js";
import { worldLimit, worldTalkLimit } from "../middleware/limits.js";
import { body, h, isId, query } from "../middleware/validate.js";
import { authorCard, cardsById } from "../services/shape.js";
import { clean } from "../services/text.js";
import { memo } from "../services/cache.js";
import { NEEDS, PLACES, TYPES } from "../services/world/config.js";
import { BASICS, INDUSTRIES, TWISTS } from "../services/world/economy.js";
import { ask } from "../services/world/control.js";
import { clamp } from "../services/world/people.js";
import { catchUp, change, getWorld, isCatchingUp, peek, saveSoon, touch, visited } from "../services/world/run.js";
import { daysLeft } from "../services/world/books.js";
import { personOf } from "../services/world/kept.js";
import { newestLines } from "../services/world/lines.js";
import { countAgain, jobById, jobsBy, lastOf, openOffers, playerCount, playerOf, startupById } from "../services/world/records.js";
import { metBy, newTalk, saveTalk, talksOf } from "../services/world/talks.js";
import { KINDS, busy, cancelJob, jobView, menu, plan, planView, playMoment, startMove, takeJob } from "../services/world/jobs.js";
import { buyFromGame, foundedAgain, ideaList, launch, loan, openStartup, readIdea, say, setPrice, setTrade, short, startupPage } from "../services/world/startup.js";
import * as team from "../services/world/team.js";
import { NEED, answer } from "../services/world/voice.js";
import { companyOf, dateOf, economyOf, face, festivals, foundedBy, historyOf, lightStates, lightsAt, mineOf, openOnes, personCard, placeList, pricesOf, stateOf, town, word, worksIn, yearOf } from "../services/world/view.js";

const r = Router();
const TALKS = 6; // conversations a real day
const KOTA = 12; // the town a newcomer sees first
const today = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10); // India's date

// The days a founder looks in during the first week, for the owner's "Do they come back?". One small write a day.
const cameOn = new Map();
function came(c) {
  const d = today();
  if (cameOn.get(c.id) === d) return;
  cameOn.set(c.id, d);
  WorldStartup.collection.updateOne({ _id: new mongoose.Types.ObjectId(c.id), createdAt: { $gt: new Date(Date.now() - 7 * 864e5) } }, { $addToSet: { back: d } }).catch(() => cameOn.delete(c.id)); // past the hooks: no page shows it
}
// The founder is back: what happened since the last time, and a clean slate for the next one. Saved only when something is new.
function welcomeBack(w, c) {
  const { day, won, lost } = c.away, days = w.day - Math.max(day, c.launched ?? w.day); // only the days it was open
  if (day !== w.day || won || lost || c.notes || Date.now() - (c.seenAt || 0) > 10 * 60_000) { Object.assign(c, { away: { day: w.day, won: 0, lost: 0 }, notes: 0, seenAt: Date.now() }); saveSoon(); }
  came(c);
  return days >= 7 ? { days, won, lost } : null;
}

const member = [requireUser, (req, res, next) => (req.user.username ? next() : res.status(403).json({ error: "Finish your profile first." })), worldLimit];
const run = (fn) => h(async (req, res) => { // an error made with say() is an answer for the player
  try { await fn(req, res); } catch (e) { if (!e.say) throw e; res.status(e.status).json({ error: e.say }); }
});
const id = (v) => { if (!isId(v)) throw say("That isn't here any more.", 404); return v; };
const player = async (req) => { const p = await playerOf(req.user._id); if (!p) throw say("Make your player card first.", 428); return p; }; // 428: the site leads there and back

const text = (max, what = "That") => z.string().max(max, `Keep it under ${max} characters.`).transform((s) => clean(s).replace(/\s+/g, " ")).refine((s) => !s || (!/https?:|www\.|\d{7,}/i.test(s) && nameAllowed(s)), `${what} can't have links, phone numbers or rude words.`);
const name = (max = 30) => text(max, "The name").refine((s) => s.length >= 2, "Use at least 2 letters.");
const place = z.coerce.number().int().min(0).max(PLACES.length - 1), rupee = (min, max) => z.number().int().min(min, `At least ₹${min.toLocaleString("en-IN")}.`).max(max, `At most ₹${max.toLocaleString("en-IN")}.`), percent = (min, max) => z.number().min(min, `At least ${min}%.`).max(max, `At most ${max}%.`);
const no = z.object({}).strict();

// ---------- the first look ----------
const newsOf = async (w, n) => (await newestLines("news", n)).map((l) => ({ id: String(l._id), text: l.text, startupId: l.startupId ? String(l.startupId) : null, date: w ? dateOf(w, l.day) : null, at: l.at }));
async function streetOf(w, place) {
  return (await newestLines(`street|${place}`, 6)).filter((l) => personOf(w, l.personId)).map((l) => ({ id: String(l._id), text: l.text, mood: l.mood, who: face(personOf(w, l.personId)), startupId: l.startupId ? String(l.startupId) : null }));
}
const summary = (w, c) => ({ ...short(w, c), cash: Math.round(c.cash), daysLeft: daysLeft(c), happy: c.customers ? word("happy", c.today?.happy || 0) : null, made: word("made", c.made), work: w.moves.filter((m) => m.c === c.id).length });
const jobOf = (w, uid) => { const m = w.moves.find((x) => x.by === uid); return m && { id: m.id, title: m.title, daysLeft: m.left, todo: m.todo || 0 }; };

r.get("/world", member, query(z.object({ town: place.optional() })), run(async (req, res) => {
  const w = await getWorld(), me = req.user, uid = String(me._id), p = await playerOf(uid), own = foundedBy(w, uid), c = mineOf(w, uid), at = req.q.town ?? c?.base ?? p?.home ?? KOTA;
  let away = null;
  if (p) {
    visited(w);
    catchUp(); // in the background: nobody waits for it
    if (own) away = welcomeBack(w, own);
  }
  const [met, news, street, asked, last, players] = await Promise.all([metBy(uid), newsOf(w, 6), streetOf(w, at), openOffers(), own ? null : lastOf(uid), playerCount()]), offers = asked.filter((o) => (o.toId ? String(o.toId) === uid : me.isOwner)).length;
  res.json({
    player: p && { home: p.home, path: p.path, look: p.look, toured: !!p.tour }, players, startups: openOnes(w).length,
    day: w.day, date: dateOf(w), year: yearOf(w), pace: w.pace, paused: !!w.paused, catchingUp: isCatchingUp(), nextAt: new Date(w.nextAt), festivals: festivals(w), away,
    places: placeList(), prices: pricesOf(w), economy: economyOf(w), news, street, town: town(w, at, c, met),
    mine: own && summary(w, own), teams: worksIn(w, uid).map((x) => ({ ...summary(w, x), cash: undefined })), job: jobOf(w, uid), offers,
    last: last && { id: String(last._id), name: last.name, again: foundedAgain(last) },
  });
}));

// The card on Home. A member who doesn't play yet never makes the server load the world.
const openCache = memo(60_000);
export async function worldCard(user, { wait = true } = {}) {
  const p = await playerOf(user._id);
  if (p && !wait && !peek()) { getWorld(false).catch(() => {}); return null; } // Home doesn't wait: the page asks again
  const w = p ? await getWorld(false) : peek(), c = w && p && mineOf(w, user._id);
  const [news, players, startups] = await Promise.all([newsOf(w, 3), playerCount(), w ? openOnes(w).length : openCache.get("all", () => WorldStartup.countDocuments({ status: "open" }))]);
  return { playing: !!p, toured: !!p?.tour, news, players, startups, ...(w ? { day: w.day, date: dateOf(w), festivals: festivals(w), town: town(w, c?.base ?? p?.home ?? KOTA, c || null, p ? await metBy(user._id) : new Set()) } : {}), mine: c ? (c.owner === String(user._id) ? summary(w, c) : { ...summary(w, c), cash: undefined }) : null, job: w && p ? jobOf(w, String(user._id)) : null };
}
r.get("/world/card", member, run(async (req, res) => res.json(await worldCard(req.user))));

// ---------- the player card ----------
const card = z.object({ home: place, path: z.enum(["found", "join", "look"]), look: z.enum(["", "cap", "glasses", "scarf", "headphones"]).default("") }).strict();
r.post("/world/player", member, body(card), run(async (req, res) => {
  const p = await WorldPlayer.findByIdAndUpdate(req.user._id, { $set: req.body }, { new: true, upsert: true }).lean();
  countAgain();
  res.status(201).json({ player: { home: p.home, path: p.path, look: p.look, toured: !!p.tour } });
}));
r.post("/world/player/tour", member, body(z.object({ done: z.boolean() }).strict()), run(async (req, res) => {
  await player(req);
  await WorldPlayer.updateOne({ _id: req.user._id }, { $set: { tour: req.body.done ? new Date() : null } });
  res.json({ ok: true });
}));

// ---------- towns, the map and people ----------
r.get("/world/town/:place", member, run(async (req, res) => {
  const p = place.safeParse(req.params.place);
  if (!p.success) throw say("There is no such place.", 404);
  const w = await getWorld(), c = mineOf(w, req.user._id), [met, street] = await Promise.all([metBy(req.user._id), streetOf(w, p.data)]);
  res.json({ town: town(w, p.data, c, met), street });
}));
// Where everybody lives is sent once; after that only who changed colour. at = the number the browser already has.
r.get("/world/lights", member, query(z.object({ at: z.coerce.number().optional() })), run(async (req, res) => {
  const w = await getWorld(), c = mineOf(w, req.user._id), met = await metBy(req.user._id);
  const now = JSON.stringify({ at: w.peopleAt, states: lightStates(w, c, met), shops: openOnes(w).map((x) => ({ id: x.id, name: x.name, placeId: x.base, mine: x === c })) });
  res.type("json").send(req.q.at === w.peopleAt ? now : `${now.slice(0, -1)},"people":${lightsAt(w)}}`); // where 5,000 people live is kept as text, ready to send
}));

const findPerson = (w, v) => { const a = personOf(w, v); if (!a) throw say("They have moved away.", 404); return a; };
const YOUR = (need) => NEED[need][1].replace(/\bmy\b/g, "your"), QUESTION = { life: () => "What is on your mind these days?", today: (need) => `How do you ${YOUR(need)} today?`, where: () => "Where do you hear about new things?", opinion: (n, c) => `Would you buy ${c.name}?`, why: (n, c, left) => (left ? "Why did you stop?" : "Why didn't you take it?") };
const saidNo = (a, c) => c && a.mem.findLast((m) => m[1] === c.id && /^(no|left)_/.test(m[2]))?.[2];
async function personView(w, a, user) {
  const c = mineOf(w, user._id), { list, met } = await talksOf(user._id), date = today(), used = list.filter((t) => t.date === date).length, talks = list.filter((t) => t.personId === a.id).slice(0, 6), now = talks.find((t) => t.date === date), need = c ? c.offer.serves[0].need : null, was = saidNo(a, c);
  return {
    person: personCard(w, a), state: stateOf(w, a, c, met), startup: c && { id: c.id, name: c.name }, history: historyOf(w, a, c), talk: now ? now.lines : [], left: Math.max(0, TALKS - used), started: !!now,
    earlier: talks.filter((t) => t !== now).map((t) => ({ date: dateOf(w, t.day), facts: t.lines.map((l) => ({ kind: l.kind, text: l.fact })) })),
    questions: Object.entries(QUESTION).filter(([kind]) => (kind === "opinion" ? c : kind === "why" ? was && !a.buys[c.id] : kind !== "today" || need)).map(([kind, q]) => ({ kind, text: q(need, c, was?.startsWith("left_")), done: !!now?.lines.some((l) => l.kind === kind) })),
  };
}
r.get("/world/people/:id", member, run(async (req, res) => { const w = await getWorld(); res.json(await personView(w, findPerson(w, req.params.id), req.user)); }));

r.post("/world/people/:id/talk", member, worldTalkLimit, body(z.object({ kind: z.enum(["life", "today", "where", "opinion", "why"]) }).strict()), run(async (req, res) => {
  const me = req.user, uid = String(me._id), { kind } = req.body, w = await getWorld(), crew = (c) => Promise.all((c ? [c.owner, ...c.crew] : []).map(talksOf));
  await Promise.all([player(req), talksOf(uid), crew(mineOf(w, uid))]); // in memory before anybody has to wait for it
  const { a, talk, line } = await change(async (w) => {
    const a = findPerson(w, req.params.id), c = mineOf(w, uid), date = today(), mine = await talksOf(uid);
    if (["opinion", "why", "today"].includes(kind) && !c) throw say("Open or join a startup first. Then you can ask about it.", 409);
    const was = saidNo(a, c);
    if (kind === "why" && (!was || a.buys[c.id])) throw say("They haven't said no to you.", 409);
    let talk = mine.list.find((t) => t.personId === a.id && t.date === date), line = null;
    if (!talk) {
      if (mine.list.filter((t) => t.date === date).length >= TALKS) throw say(`You talked to ${TALKS} people today. There are more tomorrow.`, 409);
      const lately = c && (await crew(c)).some(({ list }) => list.some((t) => String(t.startupId) === c.id && t.personId === a.id && t.day > w.day - 7));
      talk = newTalk(mine, { userId: me._id, personId: a.id, date, startupId: c?.id || null, day: w.day });
      if (c && !lately) { // a real talk: they remember the startup, and trust it a little more
        const k = (a.know[c.id] ||= { k: 0, t: 0 });
        k.k = clamp(k.k + 0.25);
        k.t = clamp(k.t + 0.05, -0.6, Math.max(k.t, 0.5));
        touch(a);
      }
    }
    if (!talk.lines.some((l) => l.kind === kind)) {
      const raised = c?.raisedDay != null && w.day - c.raisedDay < 60, { say: words, fact } = answer(a, kind, ask(w, a, kind, c), { day: w.day, it: c?.name, raised });
      line = { kind, ask: QUESTION[kind](c?.offer.serves[0].need, c, was?.startsWith("left_")), say: words, fact };
      talk.lines.push(line);
    }
    return { a, talk, line };
  });
  if (line) await saveTalk(talk, line);
  res.json(await personView(w, a, me));
}));

// ---------- ideas and opening ----------
r.get("/world/ideas", member, run(async (req, res) => { const w = await getWorld(); res.json({ ...ideaList(w), places: placeList(), mine: foundedBy(w, req.user._id)?.id || null, player: !!(await playerOf(req.user._id)) }); }));

const own = z.object({
  what: text(200, "The idea").refine((s) => s.length >= 10, "Say in one sentence what it is."), industry: z.enum(Object.keys(INDUSTRIES)), kind: z.enum(Object.keys(TYPES)), needs: z.array(z.enum(NEEDS)).min(1, "Pick at least one need.").max(4),
  price: rupee(1, 200000), uses: z.number().min(0.05).max(60), replaces: z.enum(["nothing", "some", "most"]), known: z.enum(["everyone", "some", "nobody"]), online: z.boolean(),
}).strict();
r.post("/world/ideas/read", member, body(z.object({ name: z.string().max(60).optional(), twist: z.enum(["", ...Object.keys(TWISTS)]).default(""), place: place.nullish(), price: z.number().int().min(1).max(260000).optional(), own: own.optional() }).strict()), run(async (req, res) => {
  if (!req.body.name && !req.body.own) throw say("Pick an idea first.");
  const w = await getWorld();
  res.json(readIdea(w, req.user._id, req.body));
}));
r.post("/world/startups", member, body(z.object({ readingId: z.string().max(40), name: name() }).strict()), run(async (req, res) => {
  const c = await change((w) => openStartup(w, req.user, req.body));
  res.status(201).json({ id: c.id });
}));

// ---------- startups ----------
r.get("/world/startups", member, run(async (req, res) => {
  const w = await getWorld(), uid = String(req.user._id), open = openOnes(w), cards = await cardsById(open.map((c) => c.owner));
  res.json({ startups: open.sort((a, b) => b.openedDay - a.openedDay).slice(0, 100).map((c) => ({ ...short(w, c), founder: authorCard(cards.get(c.owner)), team: 1 + c.crew.length, industry: INDUSTRIES[c.mark]?.[0] || "", isMine: c.owner === uid || c.crew.includes(uid), jobs: Object.keys(c.posted || {}).length })) });
}));
const page = async (w, doc, user) => {
  const c = companyOf(w, doc._id), data = await startupPage(w, doc, c, user);
  if (!data.full) return data;
  const real = await team.canBeReal(w, doc), records = doc.team.length ? await team.recordsOf(w, doc.team.map((t) => t.userId)) : new Map();
  data.full.team = data.full.team.map((t) => ({ ...t, canBeReal: real.has(t.userId), quality: records.get(t.userId)?.quality ?? null, busy: busy(w, t.userId) }));
  return { ...data, full: { ...data.full, moves: menu(w, c, data.full.usualDays), busy: busy(w, user._id) } };
};
const here = (doc) => { if (!doc) throw say("This startup isn't here any more.", 404); return doc; };
const startupOf = async (v) => here(await startupById(id(v))); // to read from
const recordOf = async (v) => here(await WorldStartup.findById(id(v))); // to change and save
r.get("/world/startups/:id", member, run(async (req, res) => {
  const [w, doc] = await Promise.all([getWorld(), startupOf(req.params.id)]), c = companyOf(w, doc._id);
  if (c?.owner === String(req.user._id)) { visited(w); catchUp(); came(c); }
  res.json({ ...(await page(w, doc, req.user)), day: w.day, date: dateOf(w), canJoin: !!c && !!req.user.roles?.includes("builder") && c.owner !== String(req.user._id) && !c.crew.includes(String(req.user._id)), asked: !!c && (await openOffers()).some((o) => o.kind === "join" && String(o.startupId) === c.id && String(o.fromId) === String(req.user._id)) });
}));
r.get("/world/startups/:id/notebook", member, run(async (req, res) => {
  const [w, doc] = await Promise.all([getWorld(), startupOf(req.params.id)]), uid = String(req.user._id);
  if (String(doc.founderId) !== uid && !doc.team.some((t) => t.leftDay == null && String(t.userId) === uid)) throw say("Only the team can read this.", 403);
  const all = await Promise.all([...new Set([String(doc.founderId), ...doc.team.map((t) => String(t.userId))])].map(talksOf)); // everybody who ever worked there
  const talks = all.flatMap(({ list }) => list.filter((t) => String(t.startupId) === String(doc._id))).sort((a, b) => b.createdAt - a.createdAt).slice(0, 60), count = {};
  for (const t of talks) for (const l of t.lines) if (l.kind === "where" || l.kind === "life") count[l.fact] = (count[l.fact] || 0) + 1;
  res.json({ talks: talks.map((t) => { const a = personOf(w, t.personId); return { id: String(t._id), date: dateOf(w, t.day), who: a ? face(a) : null, facts: t.lines.map((l) => ({ kind: l.kind, text: l.fact })) }; }).filter((t) => t.who), often: Object.entries(count).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t, n]) => ({ text: t, n })), of: talks.length });
}));

// What only the founder decides. Each answers with the startup's page as it is afterwards. writes: fn changes the record itself.
const founder = (path, schema, fn, writes = false) => r.post(`/world/startups/:id/${path}`, member, body(schema), run(async (req, res) => {
  const w = await getWorld(), decide = async (w) => {
    const doc = await (writes ? recordOf : startupOf)(req.params.id), c = companyOf(w, doc._id);
    if (!c) throw say("This startup has closed.", 409);
    if (c.owner !== String(req.user._id)) throw say("Only the founder can do this.", 403);
    return fn({ w, c, doc, me: req.user, x: req.body });
  };
  await startupOf(req.params.id); // in memory before anybody has to wait for it
  const out = await (req.body.dry ? decide(w) : change(decide)); // dry: nothing changes, so it needs no place in the line
  res.json(out?.answer || { ...(await page(w, await startupOf(req.params.id), req.user)), day: w.day, date: dateOf(w) });
}));
const move = z.object({
  kind: z.enum(KINDS), hands: z.string().max(24).default("me"), title: text(80, "The title").optional(), money: z.number().int().min(0).max(5000000).optional(), days: z.number().int().min(1).max(21).optional(), fee: z.number().int().min(0).max(200000).optional(), via: z.string().max(20).optional(),
  places: z.array(place).max(10).optional(), kinds: z.array(z.enum(["M", "C", "T", "V"])).max(4).optional(), who: z.object({ job: z.string().max(20).optional(), gender: z.enum(["", "M", "F"]).optional(), likes: z.boolean().optional() }).strict().optional(), bold: z.boolean().optional(), place: place.optional(), readingId: z.string().max(40).optional(), dry: z.boolean().optional(),
}).strict();
founder("launch", no, ({ w, c }) => launch(w, c));
founder("price", z.object({ price: z.number().int().min(1) }).strict(), ({ w, c, x }) => setPrice(w, c, x.price));
founder("loan", z.object({ take: rupee(10000, 100000000).optional(), payBack: rupee(1, 100000000).optional() }).strict().refine((x) => !!x.take !== !!x.payBack, "Take a loan or pay one back."), ({ w, c, x }) => { loan(w, c, x); });
founder("trade", z.object({ percent: percent(60, 140) }).strict(), ({ c, x }) => setTrade(c, x.percent));
founder("helper", z.object({ on: z.boolean() }).strict(), ({ w, c, doc, x }) => team.setHelper(w, c, doc, x.on), true);
founder("moves", move, async ({ w, c, doc, me, x }) => { // dry: only says what it would cost, take and reach
  if (x.dry) return { answer: { plan: planView(w, plan(w, c, x, me._id)) } };
  await startMove(w, c, doc, me, x);
});
founder("seats", z.object({ username: z.string().trim().min(1).max(30), title: name(40), pay: rupee(0, 60000), shares: percent(0, 20) }).strict(), async ({ c, doc, me, x }) => { await team.offerSeat(c, doc, me, x); });
founder("seats/end", z.object({ userId: z.string().refine(isId) }).strict(), async ({ w, c, doc, me, x }) => { await team.endSeat(w, c, doc, x.userId, me); }, true);
founder("fund", z.object({ amount: rupee(10000, 50000000), shares: percent(1, 49), text: text(300, "The text").default("") }).strict(), async ({ w, c, doc, me, x }) => { await team.askFund(w, c, doc, me, x); });
founder("close", z.object({ lastPay: z.boolean().default(false) }).strict(), async ({ w, c, x }) => { await team.closeStartup(w, c, "founder", x); });

r.post("/world/startups/:id/leave", member, body(no), run(async (req, res) => {
  await change(async (w) => { const doc = await recordOf(req.params.id), c = companyOf(w, doc._id); if (!c) throw say("This startup has closed.", 409); await team.endSeat(w, c, doc, req.user._id, req.user); });
  res.json({ ok: true });
}));
r.post("/world/startups/:id/join", member, body(z.object({ text: text(200, "The text").default("") }).strict()), run(async (req, res) => {
  await player(req);
  await change(async (w) => { const doc = await startupOf(req.params.id), c = companyOf(w, doc._id); if (!c) throw say("This startup has closed.", 409); await team.askToJoin(w, c, doc, req.user, req.body.text); });
  res.status(201).json({ ok: true });
}));
r.post("/world/startups/:id/real", member, body(z.object({ userId: z.string().refine(isId).optional() }).strict()), run(async (req, res) => {
  const { name } = await startupOf(req.params.id), both = await change(async (w) => team.makeReal(w, await recordOf(req.params.id), req.user, req.body.userId)), seat = req.body.userId || String(req.user._id);
  res.json({ both, name, username: (both && (await cardsById([seat])).get(seat)?.username) || null });
}));

// ---------- supply deals ----------
const deal = z.object({ buyerId: z.string().refine(isId), sellerId: z.string().refine(isId).nullish(), basic: z.enum(Object.keys(BASICS)) }).strict();
r.post("/world/supply", member, body(deal), run(async (req, res) => {
  await change(async (w) => { if (!req.body.sellerId) throw say("Pick a supplier."); await team.offerSupply(w, req.user, req.body); });
  res.status(201).json({ ok: true });
}));
r.post("/world/supply/end", member, body(deal), run(async (req, res) => {
  await change((w) => { const c = companyOf(w, req.body.buyerId); return c && !companyOf(w, c.supply?.[req.body.basic]) && c.owner === String(req.user._id) ? buyFromGame(w, c, req.body.basic) : team.endSupply(w, req.user, req.body); });
  res.json({ ok: true });
}));

// ---------- builders, offers, jobs, boards ----------
r.get("/world/builders", member, query(z.object({ q: z.string().trim().max(40).default("") })), run(async (req, res) => { const w = await getWorld(); res.json({ builders: await team.builders(w, req.user, req.q.q) }); }));
r.get("/world/offers", member, run(async (req, res) => { const w = await getWorld(); res.json({ offers: await team.offersFor(w, req.user) }); }));
r.post("/world/offers/:id/accept", member, body(no), run(async (req, res) => { if (!req.user.isOwner) await player(req); const o = await change((w) => team.accept(w, req.user, id(req.params.id))); res.json({ ok: true, startupId: String(o.startupId) }); }));
r.post("/world/offers/:id/decline", member, body(no), run(async (req, res) => { await change((w) => team.decline(w, req.user, id(req.params.id))); res.json({ ok: true }); }));
r.post("/world/offers/:id/withdraw", member, body(no), run(async (req, res) => { await team.withdraw(req.user, id(req.params.id)); res.json({ ok: true }); }));
r.post("/world/offers/:id/counter", member, body(z.object({ amount: rupee(10000, 50000000), shares: percent(1, 49) }).strict()), run(async (req, res) => { await change((w) => team.counter(w, req.user, id(req.params.id), req.body)); res.status(201).json({ ok: true }); }));

const jobCard = (w, j, cards, uid) => { const c = companyOf(w, j.startupId), m = w.moves.find((x) => x.id === String(j._id)); return { id: String(j._id), title: j.title, kind: j.kind, fee: j.fee, days: j.days, money: j.money, status: j.status, daysLeft: m?.left ?? null, isMine: String(j.toId) === uid, inTeam: !!c && (c.owner === uid || c.crew.includes(uid)), by: authorCard(cards.get(String(j.byId))), startup: c ? short(w, c) : null }; };
r.get("/world/jobs", member, run(async (req, res) => {
  const w = await getWorld(), uid = String(req.user._id), ids = [...w.companies.flatMap((c) => Object.keys(c.posted || {})), ...w.moves.filter((m) => m.by === uid).map((m) => m.id)];
  const rows = (await jobsBy([...new Set(ids)])).filter((j) => (j.status === "offered" && j.open) || (j.status === "working" && String(j.toId) === uid)).sort((a, b) => b.createdAt - a.createdAt).slice(0, 60), cards = await cardsById(rows.map((j) => j.byId));
  res.json({ jobs: rows.map((j) => jobCard(w, j, cards, uid)).filter((j) => j.startup), canTake: !!req.user.roles?.includes("builder"), busy: busy(w, uid) });
}));
const jobRecord = async (v) => { const j = await jobById(id(v)); if (!j) throw say("This job isn't here any more.", 404); return j; };
const maySee = (w, j, user) => { const uid = String(user._id), c = companyOf(w, j.startupId); return j.status === "offered" || [String(j.byId), String(j.toId)].includes(uid) || user.isOwner || c?.crew.includes(uid); };
r.get("/world/jobs/:id", member, run(async (req, res) => { const [w, j] = await Promise.all([getWorld(), jobRecord(req.params.id)]); if (!maySee(w, j, req.user)) throw say("Only the team can see this job.", 403); res.json(await jobView(w, j, req.user)); }));
r.post("/world/jobs/:id/take", member, body(no), run(async (req, res) => {
  await player(req);
  if (!req.user.roles?.includes("builder")) throw say("Jobs are for builders. Add the role in Settings.", 403);
  const w = await getWorld(), j = await jobRecord(req.params.id);
  await change((w) => takeJob(w, j, req.user));
  res.json(await jobView(w, j, req.user));
}));
r.post("/world/jobs/:id/moment", member, body(z.object({ n: z.number().int().min(0).max(2), chosen: z.array(z.string().max(30)).min(1).max(3) }).strict()), run(async (req, res) => {
  const w = await getWorld(), j = await jobRecord(req.params.id);
  if (String(j.toId) !== String(req.user._id)) throw say("This isn't your job.", 403);
  await change((w) => playMoment(w, j, req.body.n, req.body.chosen));
  res.json(await jobView(w, j, req.user));
}));
r.post("/world/jobs/:id/cancel", member, body(no), run(async (req, res) => { // the founder stops a job, or whoever does it gives it back
  const j = await jobRecord(req.params.id);
  if (![String(j.byId), String(j.toId)].includes(String(req.user._id))) throw say("This isn't your job.", 403);
  await change((w) => { if (!["offered", "working"].includes(j.status)) throw say("This work is finished.", 409); cancelJob(w, companyOf(w, j.startupId), j); });
  res.json({ ok: true });
}));
const boardCache = memo(60_000);
r.get("/world/boards", member, run(async (req, res) => { const w = await getWorld(); res.json({ ...(await boardCache.get("all", () => team.boards(w))), players: await playerCount(), economy: economyOf(w) }); }));

export default r;
export { own, text };
