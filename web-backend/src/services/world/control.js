// What the admin can do to the world, how founders question people, and the checks on an idea read by the AI.
import { CHANNELS, DIALS, NEEDS, PLACES, TYPES } from "./config.js";
import { BASICS, bill, costOfLiving, prices, startBasics, uses } from "./economy.js";
import { clamp, link, makePerson, pick, rng } from "./people.js";
import { income30, live, okOf, sees, weigh, wish } from "./mind.js";

// Adds n people. want as in makePerson, for example { place: 12, job: "student" }; empty = a slice of India.
export function addPeople(world, n, want = {}) {
  const r = rng(`${world.seed}|add|${world.day}|${world.people.length}`), next = world.people.reduce((m, a) => Math.max(m, a.id), -1) + 1, fresh = Array.from({ length: n }, (_, i) => makePerson(r, next + i, want));
  world.people.push(...fresh);
  link(world.people, fresh, r);
  return fresh.map((a) => a.id);
}

// Moves up to n people out, chosen at random among those who fit. Returns how many customers each company loses.
export function removePeople(world, n, fits = () => true) {
  const r = rng(`${world.seed}|remove|${world.day}|${world.people.length}`), out = new Set(world.people.filter(fits).map((a) => [r(), a.id]).sort((x, y) => x[0] - y[0]).slice(0, n).map((x) => x[1])), lost = {};
  for (const a of world.people) { if (out.has(a.id)) for (const id of Object.keys(a.buys)) lost[id] = (lost[id] || 0) + 1; else a.links = a.links.filter((id) => !out.has(id)); }
  world.people = world.people.filter((a) => !out.has(a.id));
  return { removed: out.size, lost };
}

// Changes a whole group. patch: { purse: 1.2, biz: 0.8 } multiply; { open, thrift, wary, chatty, loyal, showy: +/- } add;
// { net: 1, upi: 0 } set; { need: { farm: 0.1 }, ok: { food: -0.2 } } add. Returns how many people changed.
export function changePeople(world, fits, patch) {
  const them = world.people.filter(fits);
  for (const a of them) {
    for (const k of ["purse", "biz"]) if (patch[k] !== undefined) a[k] = Math.round(a[k] * clamp(patch[k], 0.1, 5));
    for (const k of ["open", "thrift", "wary", "chatty", "loyal", "showy"]) if (patch[k] !== undefined) a[k] = clamp(a[k] + patch[k], 0.03, 0.97);
    for (const k of ["net", "upi"]) if (patch[k] !== undefined) a[k] = patch[k] ? 1 : 0;
    for (const k of ["need", "ok"]) for (const [n, v] of Object.entries(patch[k] || {})) if (NEEDS.includes(n)) a[k][NEEDS.indexOf(n)] = clamp(a[k][NEEDS.indexOf(n)] + v);
  }
  return them.length;
}

export function setDials(world, changes) { for (const [k, v] of Object.entries(changes)) if (DIALS[k] && Number.isFinite(v)) world.dials[k] = clamp(v, DIALS[k][1], DIALS[k][2]); }

// The necessities: { fuel: { price: 1.2 }, phone: { works: 0 } }. price 0.5 to 3, works 0 to 1.
export function setBasics(world, changes) {
  world.basics ||= startBasics();
  for (const [k, v] of Object.entries(changes)) if (BASICS[k]) for (const [f, lo, hi] of [["price", 0.5, 3], ["works", 0, 1]]) if (Number.isFinite(v?.[f])) world.basics[k][f] = clamp(v[f], lo, hi);
}

// Buying a necessity from a startup that supplies it, or from the game again (no seller). A supplier can serve four startups for
// each size it has. Returns whether it could be done.
export function buyFrom(world, buyer, k, seller) {
  if (!uses(buyer.offer.type).includes(k) || (seller && (seller === buyer || seller.closed || seller.launched == null || seller.offer.gives !== k))) return false;
  if (seller && !seller.offer.online && !buyer.offer.online && !seller.offer.places.some((p) => buyer.offer.places.includes(p))) return false; // not in the same town
  if (seller && world.companies.filter((x) => x !== buyer && !x.closed && x.supply?.[k] === seller.id).length >= 4 * (seller.size || 1)) return false; // full: it has to grow first
  buyer.supply = { ...buyer.supply };
  if (seller) buyer.supply[k] = seller.id; else delete buyer.supply[k];
  return true;
}

// Where the money of one sale goes, in rupees: { mandi: 29.3, road: 8, power: 5.7, work: 4.8, fees: 8.6, left: 15.6 }. Only for the team.
export function oneSale(world, c) {
  const t = TYPES[c.offer.type], cost = ((c.offer.usual || c.price) * t.cut + t.each) * world.dials.money, { parts, total } = bill(c, "making", cost, prices(world.basics), Object.fromEntries(world.companies.map((x) => [x.id, x])));
  const fees = c.price * t.fee;
  return Object.fromEntries(Object.entries({ ...parts, fees, left: c.price - total - fees }).map(([k, v]) => [k, Math.round(v * 10) / 10]));
}

// The state of the economy in four numbers, for everyone to see.
export function inWork(world) { // of those who want work, how many have it, in %
  const want = world.people.filter((a) => !["homemaker", "student", "retired"].includes(a.job));
  return Math.round((1000 * want.filter((a) => a.job !== "jobseeker").length) / want.length) / 10;
}
export function economy(world, jobs = inWork(world)) {
  const open = world.companies.filter((c) => !c.closed);
  return { living: costOfLiving(prices(world.basics)), jobs, sales: open.reduce((s, c) => s + income30(c), 0), open: open.length };
}

// "Try it first": runs two copies ahead, with and without the change, and compares every company. Touches nothing.
// Every startup is taken to keep doing what it is doing now, as long as it can pay for it; otherwise new people would
// never hear of anyone. It stops for breath after each day, so the server keeps answering people meanwhile.
export async function preview(world, change, days = 30, onDay = () => {}) {
  const start = { ...world, moves: world.moves.map((m, i) => ({ ...m, loop: i })) }, loops = start.moves.filter((m) => m.kind !== "fix");
  const [plain, changed] = [structuredClone(start), structuredClone(start)];
  change(changed);
  const goOn = (w) => { for (const m of loops) { const c = w.companies.find((x) => x.id === m.c); if (!c.closed && c.cash > 2 * m.money && !w.moves.some((x) => x.loop === m.loop)) w.moves.push({ ...m, left: m.days }); } };
  for (let i = 0; i < days; i++) { for (const w of [plain, changed]) { goOn(w); live(w); } onDay(i + 1); await new Promise((next) => setImmediate(next)); }
  return plain.companies.map((c, i) => ({ id: c.id, customers: [c.customers || 0, changed.companies[i].customers || 0], income: [income30(c), income30(changed.companies[i])], cash: [Math.round(c.cash), Math.round(changed.companies[i].cash)], closes: [!!c.closed, !!changed.companies[i].closed] }));
}

// Asking a person something. Returns facts only; words come from the AI or the templates.
//   "life"  what bothers them most, true       "today" how they manage now and what it costs, true
//   "where" where they notice new things, true "opinion" would you buy this? People are polite: worth nothing
//   "why"   for someone who said no or left: the real reason
export function ask(world, a, kind, c) {
  const r = rng(`${world.seed}|ask|${a.id}|${kind}|${world.day}`), need = c?.offer.serves[0].need || wish(a), i = NEEDS.indexOf(need), w = c && weigh(a, c, world.dials);
  if (kind === "life") return { need: wish(a), life: a.life?.text || null };
  if (kind === "today") return { need, matters: a.need[i] > 0.6 ? "a lot" : a.need[i] > 0.35 ? "somewhat" : "hardly", managing: okOf(a, i) > 0.6 ? "well" : okOf(a, i) > 0.35 ? "so-so" : "badly", canSpare: Math.round((a.purse * world.dials.money * 0.55 * (0.75 + 0.5 * r())) / 50) * 50 };
  if (kind === "where") return { via: pick(r, Object.keys(CHANNELS).map((v) => [v, sees(a, v) ** 3])) };
  if (kind === "opinion") return { says: r() < world.dials.polite ? "yes" : w && w.yes > 0.3 ? "yes" : "no" };
  if (kind === "why") return { why: a.mem.findLast((m) => m[1] === c.id && /^(no|left)_/.test(m[2]))?.[2] || (w.yes > 0.4 ? "would" : `no_${w.why}`) };
}

// An idea as read by the AI is a suggestion. This keeps every number inside the world's rules, whatever the text said.
export function safeOffer(raw = {}) {
  const num = (v, a, b, or) => (Number.isFinite(+v) ? clamp(+v, a, b) : or), type = TYPES[raw.type] ? raw.type : "agency", caps = [0.95, 0.6, 0.5, 0.35];
  const serves = (Array.isArray(raw.serves) ? raw.serves : []).filter((s, i, all) => NEEDS.includes(s?.need) && all.findIndex((x) => x?.need === s.need) === i).sort((x, y) => y.how - x.how).slice(0, 4).map((s, i) => ({ need: s.need, how: +num(s.how, 0.05, caps[i], 0.3).toFixed(2) }));
  if (!serves.length) return null; // the reader could not say what it is for: ask the founder
  const price = Math.round(num(raw.price, 1, 200000, 199)), online = !!raw.online, places = (raw.places || []).filter((p) => PLACES[p]).slice(0, online ? 40 : 2), who = raw.who || {};
  return {
    type, serves, usual: price, uses: num(raw.uses, 0.05, 60, 1), replaces: num(raw.replaces, 0, 0.9, 0), online, net: raw.net ? 1 : 0, upi: raw.upi ? 1 : 0, places: online ? places : places.length ? places : [0], kinds: [], claim: "honest",
    who: { jobs: (who.jobs || []).filter((j) => ["student", "farmer", "labourer", "business", "salaried", "driver", "professional", "homemaker", "retired", "jobseeker"].includes(j)), ...(["M", "F"].includes(who.gender) ? { gender: who.gender } : {}), ...(who.ages?.length === 2 ? { ages: [num(who.ages[0], 18, 80, 18), num(who.ages[1], 18, 80, 80)] } : {}), ...(who.kids ? { kids: 1 } : {}), ...(who.away ? { away: 1 } : {}) },
    ...(["mandi", "road", "power", "rent", "office"].includes(raw.gives) ? { gives: raw.gives } : {}),
    effort: num(raw.effort, 0.05, 1, 0.3), trustAsk: Math.max(num(raw.trustAsk, 0.1, 1, 0.4), { care: 0.6, finance: 0.65 }[type] || 0), newness: num(raw.newness, 0.05, 1, 0.4), clarity: num(raw.clarity, 0.2, 1, 0.8), show: num(raw.show, 0, 1, 0.3),
  };
}

// How close two ideas are, 0 to 1. From 0.8 the founder is told who else is doing it; below 0.5 against everyone = first of its kind.
export function alike(x, y) {
  const v = (o) => NEEDS.map((n) => o.serves.find((s) => s.need === n)?.how || 0), a = v(x), b = v(y), dot = a.reduce((s, q, i) => s + q * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b));
  const share = (p, q) => (!p?.length && !q?.length ? 1 : p?.length && q?.length ? p.filter((z) => q.includes(z)).length / Math.max(p.length, q.length) : 0.5);
  return dot * (x.type === y.type ? 1 : 0.7) * (0.6 + 0.4 * share(x.who?.jobs, y.who?.jobs));
}

// docs/WORLD.md, step 4: of the first ten who open a startup, at least five should come back on three more days of their first
// week. `days`: India's dates on which they looked in. `on`: that week isn't over yet.
const dateIn = (t) => new Date(+t + 5.5 * 36e5).toISOString().slice(0, 10), WEEK = 7 * 864e5;
export const cameBack = (at, days, now = Date.now()) => ({ back: new Set(days.filter((d) => d > dateIn(at) && d < dateIn(+at + WEEK))).size, on: now < +at + WEEK });
