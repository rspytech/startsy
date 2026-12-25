// /admin/world, for the owner only: startsy world's control room and its fund (docs/WORLD.md, 3.10). The work is in
// services/world/owner.js; the forms of a change are checked here.
import { Router } from "express";
import { z } from "zod";
import { WebUser } from "../models/WebUser.js";
import { WorldLine } from "../models/WorldLine.js";
import { WorldPlayer } from "../models/WorldPlayer.js";
import { WorldStartup } from "../models/WorldStartup.js";
import { WorldTalk } from "../models/WorldTalk.js";
import { ADMIN_FILTER } from "../config/admins.js";
import { requireOwner } from "../middleware/auth.js";
import { body, h, isId, query } from "../middleware/validate.js";
import { authorCard, cardsById } from "../services/shape.js";
import { DIALS, NEEDS, PLACES, TYPES } from "../services/world/config.js";
import { cameBack } from "../services/world/control.js";
import { BASICS, INDUSTRIES } from "../services/world/economy.js";
import { income30, valueOf } from "../services/world/mind.js";
import { change, getWorld, isCatchingUp, record, stepMs } from "../services/world/run.js";
import { daysLeft } from "../services/world/books.js";
import { flushLines } from "../services/world/lines.js";
import { LINE, PLURAL, READY, TRAITS, YEAR, applyChange, bounds, dialList, fits, lineFor, ownersCard, tryChange, tryState, undoChange } from "../services/world/owner.js";
import { everyIdea, ideaFrom, questions, say } from "../services/world/startup.js";
import { offerMoney, offersFor } from "../services/world/team.js";
import { nameOf } from "../services/world/names.js";
import { JOB, NEED } from "../services/world/voice.js";
import { companyOf, dateOf, economyOf, face, festivals, openOnes, personCard, placeList, placeName, pricesOf, word, yearOf } from "../services/world/view.js";
import { own, text } from "./world.js";

const r = Router();
r.use("/world", requireOwner);
const run = (fn) => h(async (req, res) => { try { await fn(req, res); } catch (e) { if (!e.say) throw e; res.status(e.status).json({ error: e.say }); } });

// ---------- what a change can be ----------
const place = z.coerce.number().int().min(0).max(PLACES.length - 1), jobs = z.enum(Object.keys(JOB)), need = z.enum(NEEDS), part = z.number().min(0).max(1);
const who = z.object({ place: place.optional(), job: jobs.optional(), gender: z.enum(["M", "F"]).optional(), from: z.number().int().min(18).max(80).optional(), to: z.number().int().min(18).max(80).optional(), rich: z.number().min(0.3).max(4).optional() }).strict().refine((x) => (x.from ?? 18) <= (x.to ?? 80), "The first age must be the lower one.").default({});
const add = z.number().min(-0.5).max(0.5), times = z.number().min(0.2).max(4), some = (schema) => z.partialRecord(need, schema);
const patch = z.object({ purse: times.optional(), biz: times.optional(), ...Object.fromEntries(TRAITS.map((k) => [k, add.optional()])), net: z.union([z.literal(0), z.literal(1)]).optional(), upi: z.union([z.literal(0), z.literal(1)]).optional(), need: some(add).optional(), ok: some(add).optional() }).strict();
const person = z.object({ purse: z.number().int().min(0).max(200000).optional(), biz: z.number().int().min(0).max(200000).optional(), ...Object.fromEntries(TRAITS.map((k) => [k, z.number().min(0.03).max(0.97).optional()])), net: z.union([z.literal(0), z.literal(1)]).optional(), upi: z.union([z.literal(0), z.literal(1)]).optional(), need: some(part).optional(), ok: some(z.number().min(0).max(0.95)).optional() }).strict();
const changes = z.discriminatedUnion("type", [
  z.object({ type: z.literal("add"), n: z.number().int().min(1).max(1000), who }).strict(),
  z.object({ type: z.literal("remove"), n: z.number().int().min(1).max(1000).optional(), who, ids: z.array(z.number().int()).min(1).max(200).optional() }).strict(),
  z.object({ type: z.literal("group"), who, patch }).strict(),
  z.object({ type: z.literal("person"), id: z.number().int(), set: person }).strict(),
  z.object({ type: z.literal("basics"), values: z.partialRecord(z.enum(Object.keys(BASICS)), z.object({ price: z.number().min(0.5).max(3).optional(), works: part.optional() }).strict()) }).strict(),
  z.object({ type: z.literal("dials"), values: z.object(Object.fromEntries(Object.entries(DIALS).map(([k, [, low, high]]) => [k, z.number().min(low).max(high).optional()]))).strict() }).strict(),
  z.object({ type: z.literal("event"), name: text(40, "The name").refine((s) => s.length >= 3, "Give it a name."), wait: z.number().int().min(0).max(90).default(0), days: z.number().int().min(1).max(90), places: z.array(place).max(PLACES.length).default([]), lift: some(z.number().min(0.4).max(2)).default({}), purse: z.number().min(0.4).max(2).default(1) }).strict(),
]);
const step = z.object({ change: changes }).strict();

// ---------- the control room ----------
const logOf = async (w, n = 30) => (await flushLines(), await WorldLine.find({ kind: "admin" }).sort({ _id: -1 }).limit(n).lean()).map((l) => ({ id: String(l._id), text: l.text, type: l.parts?.type || "", date: dateOf(w, l.day), at: l.at, canUndo: !!l.undo && !l.undone, undone: !!l.undone }));
async function firstTen() { // members who opened a startup, admins left out: on how many more days of that week they came back
  const admins = (await WebUser.find(ADMIN_FILTER).select("_id").lean()).map((u) => u._id), first = new Map();
  for (const s of await WorldStartup.find({ founderId: { $nin: admins } }).sort({ _id: 1 }).limit(60).select("founderId createdAt back").lean()) {
    const k = String(s.founderId), had = first.get(k);
    if (had) had.days.push(...(s.back || [])); // a second startup in the same week
    else if (first.size < 10) first.set(k, { at: s.createdAt, days: [...(s.back || [])] });
  }
  return [...first.values()].map((x) => cameBack(x.at, x.days));
}
async function control(w) {
  const open = openOnes(w), hidden = new Set(w.ideas.hidden), at = {}, work = {};
  for (const a of w.people) { at[a.p] = (at[a.p] || 0) + 1; work[a.job] = (work[a.job] || 0) + 1; }
  const [log, players, talks, first] = await Promise.all([logOf(w), WorldPlayer.countDocuments(), WorldTalk.estimatedDocumentCount(), firstTen()]);
  return {
    day: w.day, date: dateOf(w), year: yearOf(w), pace: w.pace, paused: !!w.paused, catchingUp: isCatchingUp(), nextAt: new Date(w.nextAt), festivals: festivals(w), players, talks, first,
    people: { total: w.people.length, ...bounds, places: placeList().map((p) => ({ id: p.id, name: p.name, n: at[p.id] || 0 })), jobs: Object.entries(PLURAL).map(([id, name]) => ({ id, name, n: work[id] || 0 })) },
    basics: pricesOf(w).map((b) => ({ ...b, index: w.basics[b.id].price, unitPrice: BASICS[b.id][2] })), dials: dialList(w), needs: NEEDS.map((id) => ({ id, name: NEED[id][0] })), traits: TRAITS,
    events: w.events.filter((e) => w.day < e.from + e.days).map((e) => ({ id: e.id, name: e.name, where: e.places.map(placeName), from: dateOf(w, e.from), to: dateOf(w, e.from + e.days - 1), on: w.day >= e.from })), ready: READY, calendar: YEAR,
    ideas: { own: !!w.ideas.own, industries: Object.entries(INDUSTRIES).map(([id, [name]]) => ({ id, name, open: open.filter((c) => c.mark === id).length, sales: Math.round(open.filter((c) => c.mark === id).reduce((s, c) => s + income30(c), 0)), ideas: everyIdea(w).filter((i) => i.industry === id).map((i) => ({ name: i.name, line: i.line, price: i.price, on: !hidden.has(i.name), open: open.filter((c) => c.listed === i.name).length, added: w.ideas.added.some((x) => x.name === i.name) })) })), ...questions(w) },
    economy: economyOf(w), fund: w.fund, log,
  };
}
r.get("/world", run(async (req, res) => res.json(await control(await getWorld()))));

r.get("/world/try", run(async (req, res) => res.json({ trying: tryState() })));
r.post("/world/line", body(step), run(async (req, res) => res.json({ line: lineFor(await getWorld(), req.body.change) }))); // what the public would read
r.post("/world/try", body(step), run(async (req, res) => res.status(202).json({ trying: await tryChange(req.body.change) })));
r.post("/world/apply", body(step.extend({ line: text(LINE, "The line").optional() })), run(async (req, res) => {
  await change((w) => applyChange(w, req.user, req.body.change, req.body.line));
  res.json(await control(await getWorld()));
}));
r.post("/world/undo/:lineId", run(async (req, res) => {
  if (!isId(req.params.lineId)) throw say("This isn't here any more.", 404);
  await change((w) => undoChange(w, req.params.lineId));
  res.json(await control(await getWorld()));
}));
r.post("/world/pace", body(z.object({ pace: z.number().int().min(1).max(48) }).strict()), run(async (req, res) => {
  await change((w) => { const rest = Math.max(0, w.nextAt - Date.now()) / stepMs(w); w.pace = req.body.pace; w.nextAt = Date.now() + rest * stepMs(w); });
  res.json(await control(await getWorld()));
}));
r.post("/world/pause", body(z.object({ paused: z.boolean() }).strict()), run(async (req, res) => {
  await change((w) => {
    if (w.paused === req.body.paused) return;
    w.paused = req.body.paused;
    if (!w.paused) w.nextAt = Date.now() + stepMs(w); // it goes on from where it stopped
    record({ kind: "news", text: w.paused ? "The world stands still for a moment." : "The world goes on." });
  });
  res.json(await control(await getWorld()));
}));

const title = text(40, "The name").refine((s) => s.length >= 3, "Give it a name.");
r.post("/world/ideas", body(z.union([z.object({ own: z.boolean() }).strict(), z.object({ name: z.string().max(60), on: z.boolean() }).strict(), z.object({ add: own.extend({ name: title }) }).strict(), z.object({ remove: z.string().max(60) }).strict()])), run(async (req, res) => {
  const x = req.body;
  await change((w) => {
    if ("own" in x) { w.ideas.own = x.own; return record({ kind: "news", text: x.own ? "Founders can bring their own ideas now." : "New startups pick an idea from the list again." }); }
    if ("on" in x) { // hiding closes nobody: running startups keep their idea
      if (!everyIdea(w).some((i) => i.name === x.name)) throw say("There is no such idea.", 404);
      w.ideas.hidden = x.on ? w.ideas.hidden.filter((n) => n !== x.name) : [...new Set([...w.ideas.hidden, x.name])];
      return null;
    }
    if (x.remove) {
      if (openOnes(w).some((c) => c.listed === x.remove)) throw say("A startup uses this idea. Switch it off instead.", 409);
      w.ideas.added = w.ideas.added.filter((i) => i.name !== x.remove);
      return null;
    }
    const { name, ...answers } = x.add;
    if (everyIdea(w).some((i) => i.name.toLowerCase() === name.toLowerCase())) throw say("There is an idea with that name already.", 409);
    if (w.ideas.added.length >= 60) throw say("Sixty added ideas are enough.", 409);
    w.ideas.added = [...w.ideas.added, ideaFrom(answers, name)];
    return record({ kind: "news", text: `A new idea is on the list: ${name}.` });
  });
  res.json(await control(await getWorld()));
}));

// ---------- residents ----------
const find = z.object({ q: z.string().trim().max(40).default(""), place: place.optional(), job: jobs.optional(), gender: z.enum(["M", "F"]).optional(), from: z.coerce.number().int().min(18).max(80).optional(), to: z.coerce.number().int().min(18).max(80).optional(), page: z.coerce.number().int().min(0).max(400).default(0) });
r.get("/world/people", query(find), run(async (req, res) => {
  const w = await getWorld(), { q, page, ...x } = req.q, word1 = q.toLowerCase();
  const all = w.people.filter(fits(x)).filter((a) => !word1 || String(a.id) === word1 || nameOf(a).toLowerCase().startsWith(word1));
  res.json({ total: all.length, people: all.slice(page * 40, page * 40 + 40).map((a) => ({ ...face(a), customerOf: Object.keys(a.buys).length })), more: all.length > (page + 1) * 40 });
}));
r.get("/world/people/:id", run(async (req, res) => {
  const w = await getWorld(), a = w.people.find((x) => x.id === Number(req.params.id));
  if (!a) throw say("They have moved away.", 404);
  res.json({ person: personCard(w, a), values: ownersCard(a), buys: Object.entries(a.buys).map(([id, b]) => ({ id, name: companyOf(w, id)?.name || "", since: dateOf(w, b.since), happy: word("happy", b.happy) })).filter((b) => b.name), history: a.mem.slice(-12).reverse().map(([day, id, what]) => ({ date: dateOf(w, day), name: companyOf(w, id)?.name || "", what })) });
}));

// ---------- the fund ----------
async function fund(w, me) {
  const open = openOnes(w), [docs, offers] = await Promise.all([WorldStartup.find({ status: "open" }).select("shares founderId").lean(), offersFor(w, me)]), byId = new Map(docs.map((d) => [String(d._id), d])), cards = await cardsById(docs.map((d) => d.founderId));
  return {
    ...w.fund, day: w.day, date: dateOf(w), asks: offers.filter((o) => o.kind === "ask" && !o.isMine), waiting: offers.filter((o) => o.kind === "money").map((o) => ({ ...o })),
    startups: open.map((c) => { const d = byId.get(c.id), s = d?.shares || { total: 1, founder: 1, fund: 0 }; return { id: c.id, name: c.name, mark: c.mark, founder: authorCard(cards.get(c.owner)), launched: c.launched != null, customers: c.customers || 0, happy: c.customers ? word("happy", c.today?.happy || 0) : "", made: word("made", c.made), cash: Math.round(c.cash), daysLeft: daysLeft(c), sales30: Math.round(income30(c)), estimate: valueOf(c), team: 1 + c.crew.length, times: TYPES[c.offer.type].times, fund: Math.round((1000 * s.fund) / s.total) / 10, founderShare: Math.round((1000 * s.founder) / s.total) / 10, later: c.later ? { ...c.later, by: dateOf(w, c.later.byDay) } : null }; }).sort((a, b) => b.estimate - a.estimate),
  };
}
r.get("/world/fund", run(async (req, res) => res.json(await fund(await getWorld(), req.user))));
r.post("/world/fund", body(z.object({ size: z.number().int().min(0).max(1000000000) }).strict()), run(async (req, res) => {
  await change((w) => { const given = w.fund.size - w.fund.left; if (req.body.size < given) throw say(`${given.toLocaleString("en-IN")} rupees are given out already. The fund can't be smaller.`, 409); w.fund = { size: req.body.size, left: req.body.size - given }; });
  res.json(await fund(await getWorld(), req.user));
}));
const rupee = z.number().int().min(10000).max(50000000);
r.post("/world/fund/offer", body(z.object({ startupId: z.string().refine(isId), amount: rupee, shares: z.number().min(1).max(49), later: z.object({ amount: rupee, customers: z.number().int().min(1).max(1000000), days: z.number().int().min(10).max(365) }).strict().nullish() }).strict()), run(async (req, res) => {
  const { startupId, later, ...x } = req.body;
  await change(async (w) => {
    const c = companyOf(w, startupId), doc = c && (await WorldStartup.findById(startupId));
    if (!doc) throw say("This startup has closed.", 404);
    if (c.owner === String(req.user._id)) throw say("The fund can't put money into your own startup.", 409);
    await offerMoney(w, req.user, c, doc, { ...x, later: later ? { amount: later.amount, customers: later.customers, byDay: w.day + later.days } : null });
  });
  res.status(201).json(await fund(await getWorld(), req.user));
}));

export default r;
