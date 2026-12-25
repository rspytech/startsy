// The owner's control room (docs/WORLD.md, 3.10): people, necessities, dials and events. Every change can be tried out first
// on two copies of the world, writes one public line, and is kept in the log with what is needed to take it back.
import zlib from "node:zlib";
import { WorldLine } from "../../models/WorldLine.js";
import { CALENDAR, DIALS, NEEDS, PLACES } from "./config.js";
import { BASICS } from "./economy.js";
import { addPeople, changePeople, preview, removePeople, setBasics, setDials } from "./control.js";
import { link, rng } from "./people.js";
import { forgetSums } from "./kept.js";
import { getWorld, record, saveEverythingNext } from "./run.js";
import { flushLines } from "./lines.js";
import { companyOf, dateOf, placeName } from "./view.js";
import { say } from "./startup.js";

const LEAST = 500, MOST = 8000; // residents. A world day has to stay short on a small server
const TRAITS = ["open", "thrift", "wary", "chatty", "loyal", "showy"];
const PLURAL = { student: "students", farmer: "farmers", labourer: "daily-wage workers", business: "shopkeepers and business owners", salaried: "salaried people", driver: "drivers", professional: "professionals", homemaker: "homemakers", retired: "retired people", jobseeker: "people looking for work" };

// [what it is called, in words, the line when it goes up, the line when it goes down]
export const DIAL = {
  money: ["Cost of living", "What everything costs, and what people earn with it", "Everything costs more now, and people earn more with it.", "Everything costs less now, and people earn less with it."],
  income: ["Free money", "Free money people have", "People have more money to spare now.", "People have less money to spare now."],
  thrift: ["Thrift", "How careful they are with money", "People count their rupees more carefully now.", "People are a little freer with their money now."],
  trust: ["Proof they need", "How much proof they need before they trust a startup", "People want more proof before they trust a startup.", "People trust new startups sooner now."],
  open: ["Curiosity", "How ready they are to try new things", "People are readier to try new things now.", "People like to stay with what they know now."],
  patience: ["Patience", "How long an unhappy customer stays", "Unhappy customers stay a little longer now.", "Unhappy customers leave sooner now."],
  talk: ["Talk", "How much they tell each other", "People tell each other more now.", "People tell each other less now."],
  memory: ["Memory", "How long they remember, good and bad", "People remember longer now, the good and the bad.", "People forget sooner now, the good and the bad."],
  polite: ["Politeness", "How often they say \"yes, nice idea\" out of politeness", "People are politer when you ask them for an opinion.", "People say more openly what they think of an idea."],
  rising: ["Rising taste", "How fast good becomes normal", "People get used to good things faster now.", "People get used to good things more slowly now."],
  attention: ["Attention", "How often they look at something new", "People look at new things more often now.", "People look at new things less often now."],
  life: ["Life", "How much happens in their lives", "More is happening in people's lives now.", "People's lives are calmer now."],
  crowdLocal: ["Crowd in town", "How many people one resident stands for, for local startups", "Towns are busier now: there are more customers for local startups.", "Towns are quieter now: there are fewer customers for local startups."],
  crowdOnline: ["Crowd online", "How many people one resident stands for, for online startups", "More people are online now.", "Fewer people are online now."],
};
const COSTS = { bank: (p) => `The bank asks ${p}% a year on a loan now`, fuel: (p) => `Petrol costs ₹${p} a litre now`, phone: (p) => `Calls and data cost ₹${p} a month now`, power: (p) => `Electricity costs ₹${p} a unit now`, road: (p) => `Sending a parcel costs ₹${p} now`, mandi: (p) => `The wholesale market asks ₹${p} a kilo now`, rent: (p) => `Rent is ₹${p} a square foot now`, office: (p) => `Registering a startup costs ₹${p} now` };
const STATE = { bank: "The bank", fuel: "Petrol pumps", phone: "The mobile network", power: "The power", road: "Buses, trains and parcels", mandi: "The wholesale market", rent: "Renting", office: "The government office", public: "The government hospital and school" };
const many = (k) => ["fuel", "road"].includes(k);
const works = (k, v) => (v >= 0.9 ? `${STATE[k]} ${many(k) ? "run" : "runs"} normally again` : v >= 0.2 ? `${STATE[k]} ${many(k) ? "run" : "runs"} badly at the moment` : `${STATE[k]} ${many(k) ? "are" : "is"} down`);
export const READY = [ // events to start from
  { name: "Exam month", days: 30, lift: { learn: 1.35, calm: 1.2, fun: 0.85 }, purse: 1, line: "It's exam month. Everybody is studying." }, { name: "Good harvest", days: 40, lift: { farm: 1.1, home: 1.15 }, purse: 1.25, line: "The harvest was good, and people have money to spend." },
  { name: "Heavy rain", days: 14, lift: { home: 1.3, move: 1.3, health: 1.15, fun: 0.8 }, purse: 0.9, line: "Heavy rain. Roads are slow and people stay at home." }, { name: "Festival bonus", days: 20, lift: { looks: 1.2, status: 1.15, fun: 1.15 }, purse: 1.3, line: "The festival bonus is here." },
];
export const YEAR = CALENDAR.map(([name, from, days]) => ({ name, from, days }));

export const fits = (x = {}) => (a) => (x.place === undefined || a.p === x.place) && (!x.job || a.job === x.job) && (!x.gender || a.g === x.gender) && a.age >= (x.from ?? 0) && a.age <= (x.to ?? 200);
const group = (x = {}, n) => { // "150 students", "40 women aged 18 to 25"
  if (n === 1) return "One person";
  const what = x.job ? PLURAL[x.job] : x.gender ? (x.gender === "F" ? "women" : "men") : "people", age = x.from || x.to ? ` aged ${x.from ?? 18} to ${x.to ?? 80}` : "";
  return `${n === undefined ? "" : `${n.toLocaleString("en-IN")} `}${what}${age}`;
};
export const LINE = 160; // letters in one line of news
const sentences = (list) => list.filter(Boolean).reduce((all, s) => (all.length + s.length < LINE ? `${all} ${s}`.trim() : all), "") || "Something changed in the world."; // as many as fit
const wants = (x = {}) => ({ ...(x.place !== undefined ? { place: x.place } : {}), ...(x.job ? { job: x.job } : {}), ...(x.gender ? { gender: x.gender } : {}), ...(x.from || x.to ? { age: [x.from ?? 18, x.to ?? 80] } : {}), ...(x.rich ? { rich: x.rich } : {}) });

// ---------- one change: check() before, run() on the world or a copy of it, line() for everyone to read ----------
const CHANGES = {
  add: {
    check(w, x) { if (w.people.length + x.n > MOST) throw say(`There is room for ${(MOST - w.people.length).toLocaleString("en-IN")} more people.`, 409); },
    run: (w, x) => ({ ids: addPeople(w, x.n, wants(x.who)) }),
    line: (w, x) => `${group(x.who, x.n)} moved to ${x.who?.place !== undefined ? placeName(x.who.place) : "towns and villages all over India"}.`,
    back(w, { ids }) { const out = new Set(ids); removePeople(w, w.people.length, (a) => out.has(a.id)); },
  },
  remove: {
    check(w, x) {
      const n = x.ids ? w.people.filter((a) => x.ids.includes(a.id)).length : Math.min(x.n, w.people.filter(fits(x.who)).length);
      if (!n) throw say("Nobody fits.", 409);
      if (w.people.length - n < LEAST) throw say(`At least ${LEAST} people have to stay.`, 409);
    },
    run(w, x) {
      const before = w.people, copies = new Map(before.map((a) => [a.id, a]));
      if (x.ids) removePeople(w, x.ids.length, (a) => x.ids.includes(a.id)); else removePeople(w, x.n, fits(x.who));
      for (const a of w.people) copies.delete(a.id);
      return { people: [...copies.values()] };
    },
    line(w, x, out) {
      const list = out?.people || w.people.filter(x.ids ? (a) => x.ids.includes(a.id) : fits(x.who)), place = x.who?.place ?? (list.length === 1 ? list[0].p : undefined);
      return `${group(x.who, x.ids ? list.length : Math.min(x.n, list.length))} left${place !== undefined ? ` ${placeName(place)}` : ""}.`;
    },
    back(w, { people }) { // they come home: their old ties, customers of what still exists
      const here = new Set(w.people.map((a) => a.id)), list = people.filter((a) => !here.has(a.id)), now = new Set([...here, ...list.map((a) => a.id)]);
      for (const a of list) {
        for (const id of Object.keys(a.buys)) if (!companyOf(w, id)) delete a.buys[id];
        if (a.works && !companyOf(w, a.works)) { a.works = null; a.job = "jobseeker"; }
        a.links = a.links.filter((id) => now.has(id));
      }
      w.people.push(...list);
      link(w.people, list, rng(`${w.seed}|back|${w.day}`));
    },
  },
  group: {
    check(w, x) { if (!w.people.some(fits(x.who))) throw say("Nobody fits.", 409); if (!Object.keys(x.patch).length) throw say("Move at least one slider."); },
    run(w, x) {
      const keys = Object.keys(x.patch).filter((k) => !["need", "ok"].includes(k)), old = w.people.filter(fits(x.who)).map((a) => [a.id, { ...Object.fromEntries(keys.map((k) => [k, a[k]])), ...(x.patch.need ? { need: [...a.need] } : {}), ...(x.patch.ok ? { ok: [...a.ok] } : {}) }]);
      changePeople(w, fits(x.who), x.patch);
      return { old };
    },
    line: (w, x) => `Life changed for ${group(x.who)}${x.who?.place !== undefined ? ` in ${placeName(x.who.place)}` : ""}.`,
    back(w, { old }) { const at = new Map(old); for (const a of w.people) if (at.has(a.id)) Object.assign(a, at.get(a.id)); },
  },
  person: {
    check(w, x) { if (!w.people.some((a) => a.id === x.id)) throw say("They have moved away.", 404); },
    run(w, x) {
      const a = w.people.find((y) => y.id === x.id), { need = {}, ok = {}, ...rest } = x.set, old = { ...Object.fromEntries(Object.keys(rest).map((k) => [k, a[k]])), need: [...a.need], ok: [...a.ok] };
      Object.assign(a, rest);
      for (const [list, values] of [[a.need, need], [a.ok, ok]]) for (const [n, v] of Object.entries(values)) list[NEEDS.indexOf(n)] = v;
      return { old: [[a.id, old]] };
    },
    line: (w, x) => `Life changed for somebody in ${placeName(w.people.find((a) => a.id === x.id).p)}.`,
    back: (w, u) => CHANGES.group.back(w, u),
  },
  basics: {
    check(w, x) { if (!Object.entries(x.values).some(([k, v]) => Object.entries(v).some(([f, y]) => w.basics[k][f] !== y))) throw say("Move at least one slider."); },
    run(w, x) { const old = structuredClone(w.basics); setBasics(w, x.values); return { basics: Object.fromEntries(Object.keys(x.values).map((k) => [k, old[k]])) }; },
    line: (w, x) => sentences(Object.entries(x.values).flatMap(([k, v]) => [v.price !== undefined && v.price !== w.basics[k].price && COSTS[k] ? `${COSTS[k](costs(k, v.price))}.` : "", v.works !== undefined && v.works !== w.basics[k].works ? `${works(k, v.works)}.` : ""])),
    back: (w, { basics }) => setBasics(w, basics),
  },
  dials: {
    check(w, x) { if (!Object.entries(x.values).some(([k, v]) => w.dials[k] !== v)) throw say("Move at least one slider."); },
    run(w, x) { const old = Object.fromEntries(Object.keys(x.values).map((k) => [k, w.dials[k]])); setDials(w, x.values); return { dials: old }; },
    line: (w, x) => sentences(Object.entries(x.values).filter(([k, v]) => w.dials[k] !== v).map(([k, v]) => DIAL[k][v > w.dials[k] ? 2 : 3])),
    back: (w, { dials }) => setDials(w, dials),
  },
  event: {
    check(w, x) { if (w.events.filter((e) => w.day < e.from + e.days).length >= 6) throw say("Six events at once are enough.", 409); },
    run(w, x) { const e = { id: `e${w.day}-${w.events.length}-${x.name.length}`, name: x.name, from: w.day + x.wait, days: x.days, lift: x.lift, purse: x.purse, places: x.places }; w.events = [...w.events.filter((y) => w.day < y.from + y.days + 30), e]; return { event: e.id }; },
    line: (w, x) => READY.find((e) => e.name === x.name && !x.wait && !x.places.length)?.line || `${x.name}${x.wait ? ` starts on ${dateOf(w, w.day + x.wait)}` : " has begun"}${x.places.length ? ` in ${x.places.slice(0, 3).map(placeName).join(", ")}${x.places.length > 3 ? " and other places" : ""}` : ""}.`,
    back(w, { event }) { w.events = w.events.filter((e) => e.id !== event); },
  },
};
const costs = (k, index) => { const p = BASICS[k][2] * index; return (p < 20 ? +p.toFixed(1) : Math.round(p)).toLocaleString("en-IN"); };
const PEOPLE = ["add", "remove", "group", "person"];
const moved = (w) => { w.peopleAt = Date.now(); saveEverythingNext(); };

export const lineFor = (w, x) => CHANGES[x.type].line(w, x);
export function applyChange(w, owner, x, words) {
  const change = CHANGES[x.type];
  change.check(w, x);
  const auto = change.line(w, x), undo = change.run(w, x), line = words || (x.type === "remove" ? change.line(w, x, undo) : auto);
  if (PEOPLE.includes(x.type)) moved(w);
  forgetSums();
  record({ kind: "admin", userId: owner._id, text: line, parts: { type: x.type }, undo: zlib.gzipSync(JSON.stringify(undo)) });
  record({ kind: "news", text: line });
  return line;
}
export async function undoChange(w, id) {
  await flushLines();
  const l = await WorldLine.findOne({ _id: id, kind: "admin" });
  if (!l?.undo || l.undone) throw say("This can't be taken back any more.", 409);
  CHANGES[l.parts.type].back(w, JSON.parse(zlib.gunzipSync(l.undo)));
  if (PEOPLE.includes(l.parts.type)) moved(w);
  forgetSums();
  l.set({ undone: true, undo: undefined });
  await l.save();
  record({ kind: "news", text: `Taken back: ${l.text}` });
}

// ---------- "Try it first": in the background, one at a time ----------
const DAYS = 30;
let trying = null;
export const tryState = () => trying && { id: trying.id, day: trying.day, days: DAYS, line: trying.line, result: trying.result, error: trying.error };
export async function tryChange(x) {
  if (trying && !trying.result && !trying.error) throw say("Something is being tried out already. Wait until it is done.", 409);
  const w = await getWorld();
  CHANGES[x.type].check(w, x);
  const mine = (trying = { id: Date.now().toString(36), day: 0, line: lineFor(w, x), result: null, error: "" }), names = new Map(w.companies.map((c) => [c.id, c.name]));
  preview(w, (copy) => CHANGES[x.type].run(copy, x), DAYS, (day) => { mine.day = day; })
    .then((rows) => { mine.result = rows.filter((r) => names.has(r.id)).map((r) => ({ ...r, name: names.get(r.id) })); })
    .catch((e) => { console.error("World preview:", e); mine.error = "That didn't work. Try again."; });
  return tryState();
}

// ---------- people, for the owner only: the one place where wishes and money of a resident are shown ----------
export const ownersCard = (a) => ({ id: a.id, spend: a.spend, purse: a.purse, biz: a.biz, net: a.net, upi: a.upi, ...Object.fromEntries(TRAITS.map((k) => [k, a[k]])), need: Object.fromEntries(NEEDS.map((n, i) => [n, +a.need[i].toFixed(2)])), ok: Object.fromEntries(NEEDS.map((n, i) => [n, +a.ok[i].toFixed(2)])) });
export const dialList = (w) => Object.entries(DIALS).map(([id, [start, low, high]]) => ({ id, name: DIAL[id][0], text: DIAL[id][1], value: w.dials[id], start, low, high }));
export const bounds = { least: LEAST, most: MOST, places: PLACES.length };
export { PLURAL, TRAITS };
