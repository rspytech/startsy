// What players may see of the world. Every card is built field by field: what a person wants, earns, thinks or would say yes
// to never leaves the server (docs/WORLD.md, 3.5).
import { CALENDAR, PLACES } from "./config.js";
import { BASICS, prices } from "./economy.js";
import { economy, inWork } from "./control.js";
import { daily, livesIn, personOf } from "./kept.js";
import { clamp, hash, rng } from "./people.js";
import { WorldTalk } from "../../models/WorldTalk.js";
import { memo } from "../cache.js";
import { nameOf } from "./names.js";
import { JOB, KIND, hello } from "./voice.js";

// ---------- the date ----------
const LENGTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function dateOf(w, day = w.day) { let d = ((w.startDay || 0) + day) % 365, m = 0; while (d >= LENGTH[m]) d -= LENGTH[m++]; return `${d + 1} ${MONTH[m]}`; }
export const yearOf = (w, day = w.day) => 1 + Math.floor(((w.startDay || 0) + day) / 365);
const LAMPS = ["Ganesh festival", "Onam", "Navratri and Durga Puja", "Diwali"];
const running = (w) => { const doy = ((w.startDay || 0) + w.day) % 365; return CALENDAR.filter(([, from, days]) => (doy - from + 365) % 365 < days); };
const here = (states, p) => !states?.length || states.includes(PLACES[p][1]);
export const festivals = (w, p) => [...running(w).filter((e) => p === undefined || here(e[5], p)).map((e) => e[0]), ...(w.events || []).filter((e) => w.day >= e.from && w.day < e.from + e.days && (p === undefined || !e.places?.length || e.places.includes(p))).map((e) => e.name)];
const lampsOn = (w, p) => running(w).some((e) => LAMPS.includes(e[0]) && here(e[5], p));

// ---------- prices and the economy ----------
export function pricesOf(w) {
  const now = prices(w.basics);
  return Object.entries(BASICS).map(([id, [name, unit, base]]) => ({ id, name, unit, price: +(base * now[id]).toFixed(base < 20 ? 1 : 0), start: base, up: now[id] > 1.005 ? 1 : now[id] < 0.995 ? -1 : 0, works: w.basics[id].works }));
}
export const economyOf = (w) => economy(w, daily(w, null, "work", () => inWork(w)));

// ---------- places ----------
export const placeName = (p) => PLACES[p]?.[0] || "";
const EVERY = PLACES.map(([name, , kind, lat, lon, language], id) => ({ id, name, kind, kindName: KIND[kind], lat, lon, language }));
export const placeList = () => EVERY;

// ---------- whose startup ----------
export const openOnes = (w) => w.companies.filter((c) => !c.closed);
export const companyOf = (w, id) => w.companies.find((c) => c.id === String(id) && !c.closed) || null;
export const foundedBy = (w, userId) => openOnes(w).find((c) => c.owner === String(userId)) || null;
export const worksIn = (w, userId) => openOnes(w).filter((c) => c.crew?.includes(String(userId)));
export const mineOf = (w, userId) => foundedBy(w, userId) || worksIn(w, userId)[0] || null; // whose customers a player sees in green
export const inTown = (c, p) => c.offer.places.includes(p) || (c.offer.online && c.base === p); // an online startup stands where its founder lives
export const WORDS = { made: ["Not ready", "Rough", "Decent", "Good", "Loved"], service: ["Careless", "So-so", "Good", "Excellent"], trust: ["Nobody knows you", "A few trust you", "Many trust you", "A trusted name"], happy: ["Unhappy", "So-so", "Happy", "In love with it"] };
const STEPS = { made: [0.3, 0.5, 0.7, 0.85], service: [0.38, 0.55, 0.75], trust: [0.3, 0.45, 0.62], happy: [0.45, 0.58, 0.72] };
export const step = (what, v) => STEPS[what].filter((x) => v >= x).length;
export const word = (what, v) => WORDS[what][step(what, v)];

// ---------- people ----------
const metCache = memo(10 * 60_000);
export const metBy = (userId) => metCache.get(String(userId), async () => new Set(await WorldTalk.distinct("personId", { userId })));
export const nowMet = async (userId, id) => { (await metBy(userId)).add(id); };
export const forgetMet = (userId) => metCache.forget(String(userId));

// "" a stranger, "met" someone I talked to, "mine" my customer, "left" an unhappy customer or someone who left me in the last two weeks
export function stateOf(w, a, c, met) {
  const b = c && a.buys[c.id];
  if (b) return b.happy < 0.5 ? "left" : "mine";
  if (c && a.mem.some((m) => m[1] === c.id && w.day - m[0] < 14 && m[2].startsWith("left_"))) return "left";
  return met.has(a.id) ? "met" : "";
}
const family = (a) => [a.away ? "lives in a hostel" : a.married ? "married" : a.home > 1 ? "lives with family" : "lives alone", a.kids ? (a.kids === 1 ? "one child" : `${["", "", "two", "three"][a.kids]} children`) : "", a.elders ? "parents at home" : ""].filter(Boolean).join(", ");
// The short card: a face with a name. Everything on it can be seen by looking at the person.
export const face = (a) => ({ id: a.id, name: nameOf(a), age: a.age, gender: a.g, work: JOB[a.job], place: placeName(a.p) });
export const personCard = (w, a) => {
  const at = a.works && companyOf(w, a.works);
  return { ...face(a), placeId: a.p, hello: hello(a), language: PLACES[a.p][5], family: family(a), phone: a.net ? "has a smartphone" : "has a simple phone", life: a.life?.text || "", employer: at ? { id: at.id, name: at.name } : null };
};
const heard = { friend_good: "A friend told them good things about it", friend_bad: "A friend warned them about it", bought: "Bought it", hired: "Got a job there", fired: "Lost the job there" };
export const historyOf = (w, a, c) => (c ? a.mem.filter((m) => m[1] === c.id).slice(-8).map(([day, , what]) => ({ day, date: dateOf(w, day), text: heard[what] || (what.startsWith("left_") ? "Stopped buying it" : "Looked at it and said no") })) : []);

// ---------- one town, for drawTown() ----------
const SEEN = 70, TALKERS = 5;
let said = { day: -1, who: new Set() }; // who spoke on the street in the last two days
export function spoke(w, ids) { said = { day: w.day, who: new Set([...(said.day === w.day - 1 ? said.last || [] : []), ...ids]), last: ids }; }
const talkers = (w, p) => daily(w, null, `talk|${p}`, () => new Set(livesIn(w, p).filter((a) => said.who.has(a.id) || a.life).map((a) => [said.who.has(a.id) ? 0 : 1 + rng(`${a.id}|${w.day}`)(), a.id]).sort((x, y) => x[0] - y[0]).slice(0, TALKERS).map((x) => x[1])));
const RANK = { left: 0, mine: 1, met: 2, "": 4 };
export function town(w, p, c, met) {
  const talks = talkers(w, p), all = livesIn(w, p).map((a) => { const s = stateOf(w, a, c, met); return { a, s, at: RANK[s] - (talks.has(a.id) ? 1.5 : 0) }; }).sort((x, y) => x.at - y.at || x.a.id - y.a.id);
  const shops = openOnes(w).filter((x) => inTown(x, p)).sort((x, y) => (y === c) - (x === c) || (y.customers || 0) - (x.customers || 0)).slice(0, 5);
  const [name, , kind] = PLACES[p];
  return {
    place: { id: p, name, kind, kindName: KIND[kind] }, day: w.day, festival: lampsOn(w, p), festivals: festivals(w, p), residents: all.length,
    shops: shops.map((x) => ({ id: x.id, name: x.name, mark: x.mark, mine: x === c, open: x.launched != null })),
    people: all.slice(0, SEEN).map(({ a, s }) => [a.id, s, talks.has(a.id) ? 1 : 0]),
  };
}

// ---------- the map of lights ----------
const LIGHT = { met: 1, mine: 2, left: 3 }, NOBODY = new Set();
let homes = { of: null, n: 0, text: "" }; // where everybody lives, ready to send: the same for all players
export const lightsAt = (w) => { if (homes.of !== w.people || homes.n !== w.people.length) homes = { of: w.people, n: w.people.length, text: JSON.stringify(w.people.map((a) => [a.id, a.lat, a.lon, a.p])) }; return homes.text; };
export function lightStates(w, c, met) {
  const own = c ? daily(w, c, "lights", () => new Map(w.people.flatMap((a) => { const s = LIGHT[stateOf(w, a, c, NOBODY)]; return s ? [[a.id, s]] : []; }))) : new Map();
  return [...own, ...[...met].filter((id) => !own.has(id) && personOf(w, id)).map((id) => [id, LIGHT.met])];
}

// A fixed random order for one person and one thing, so a page shows the same thing when it is opened again. some() takes only
// a few of them, without mixing them all.
export const shuffled = (list, key) => { const r = rng(String(key)); return list.map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); };
export function some(list, key, n) {
  if (n * 2 >= list.length) return shuffled(list, key).slice(0, n);
  const r = rng(String(key)), out = new Set();
  while (out.size < n) out.add((r() * list.length) | 0);
  return [...out].map((i) => list[i]);
}
export const noise = (key) => (hash(String(key)) >>> 0) / 4294967296;
export const share = (x) => clamp(Math.round(x * 100), 0, 100);
