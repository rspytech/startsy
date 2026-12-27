// Deals: two startups do something for each other for some days. Each side picks one of four ways to help, and how much of it. What that
// brings the one and costs the other is here: the website shows it while somebody changes the terms, the server counts with it.
// Terms are written as whoever holds them sees them: { i: [way, size], u: [way, size], days }. i: what I do, u: what you do for it.
import { feeds } from "./businesses.js";
import { calm, priceOf, rates, scales } from "./engine.js";
import { hash } from "./numbers.js";

export const OPEN = 1; // the stage they open with: as soon as somebody is hired
export const PLACES = 3; // so many can run at the same time
export const LENGTHS = [5, 15, 30]; // days of the game: 2, 6 and 12 real hours
export const ROUNDS = 6; // so often an offer can go back and forth
export const LEVEL = 0.05, LEVELS = 5; // every deal two partners had before makes the next one work better
export const ORDER = { people: 500, most: 375, secs: 1800 }; // the big order of two real partners: so many people served by hand within a real day by the two together, at most so many by one of them, and what both get for it
export const WAYS = { // gets: what it does for the other, costs: what for whoever does it, each a little, some, a lot. fit: one makes exactly what the other needs; then it costs nothing
  ads: { kind: "want", gets: [1.12, 1.22, 1.3], costs: [0.98, 0.94, 0.86] },
  goods: { kind: "cogs", gets: [0.95, 0.91, 0.88], costs: [1.01, 1.03, 1.07], fit: [0.92, 0.86, 0.81] },
  team: { kind: "cap", gets: [1.12, 1.22, 1.3], costs: [0.98, 0.94, 0.86] },
  pay: { gets: [0.04, 0.08, 0.14] }, // S bills every hour: this part of the gross profit of the smaller of the two
};
export const flip = (t) => ({ ...t, i: t.u, u: t.i }); // the same terms, seen by the other one
export const fair = (t) => t.i[0] !== "pay" || t.u[0] !== "pay"; // money against money is no deal
const fits = (way, from, to) => way === "goods" && feeds(from, to);
export const matches = (a, b) => feeds(a, b) || feeds(b, a);
export const perfect = (t, me, them) => fits(t.i[0], me, them) || fits(t.u[0], them, me); // one of them gives the other exactly what it needs
export const gets = ([way, size], from, to, n = 0) => { const W = WAYS[way]; return W.kind ? [W.kind, 1 + ((fits(way, from, to) ? W.fit : W.gets)[size] - 1) * (1 + LEVEL * Math.min(LEVELS, n))] : null; }; // n: deals they had before
export const costs = ([way, size], from, to) => { const W = WAYS[way]; return W.kind && !fits(way, from, to) ? [W.kind, W.costs[size]] : null; };
export const contract = (t, me, them, n) => ({ terms: t, days: t.days, does: [gets(t.u, them, me, n), costs(t.i, me, them)].filter(Boolean), ...(t.fee && { fee: t.u[0] === "pay" ? t.fee : -t.fee }) }); // what the engine keeps of it, for the one whose terms these are

// What every way would bring a startup, and what it would cost it, in S bills an hour: { g: its gross profit, gets: { ads: [a little, some, a lot], ... }, costs: ... }
const table = (g, f) => Object.fromEntries(["gets", "costs"].map((what) => [what, Object.fromEntries(Object.keys(WAYS).filter((w) => w !== "pay").map((w) => [w, [0, 1, 2].map((k) => Math.round(g * f(what, w, k)))]))]));
export function sideOf(s, them, n = 0) {
  const r = calm(s), g = Math.max(1, r.gross), lift = (d) => (d ? (rates(s, 1, (k) => (k === d[0] ? d[1] : 1)).net - r.net) / g : 0);
  return { g, ...table(g, (what, w, k) => lift(what === "gets" ? gets([w, k], them, s.biz, n) : costs([w, k], s.biz, them))) };
}
// The same, roughly, from what everybody may see of a startup: { biz, gross, needs: "team" (too busy) or "ads" (too quiet) }.
const HELPED = [0.085, 0.15, 0.2], TIRED = [-0.015, -0.045, -0.106], HARDLY = 0.07, CHEAP = [0.055, 0.1, 0.133], DEAR = [-0.01, -0.03, -0.07];
export const needsOf = (s) => ({ capacity: "team", demand: "ads" })[scales(calm(s)).kind] || "";
export function sideOfCard(c, them) {
  return { g: Math.max(1, c.gross), ...table(Math.max(1, c.gross), (what, w, k) => {
    const G = what === "gets";
    if (w === "goods") return G ? CHEAP[k] * (fits(w, them, c.biz) ? 1.5 : 1) : fits(w, c.biz, them) ? 0 : DEAR[k];
    return (G ? HELPED : TIRED)[k] * (c.needs === w ? 1 : c.needs ? HARDLY : 0.5);
  }) };
}

export const feeOf = ({ i, u }, a, b) => { const p = [i, u].find(([w]) => w === "pay"); return p ? Math.max(1, Number((WAYS.pay.gets[p[1]] * Math.min(a, b)).toPrecision(2))) : 0; }; // a, b: the gross profit of the two. A contract names a round sum
export function weigh(t, A, B) { // what the deal brings both an hour, [me, them]: { hour, k: that against what they earn anyway }
  const fee = t.fee || feeOf(t, A.g, B.g); // t.fee: fixed when the offer was made
  return [[A, t.u, t.i], [B, t.i, t.u]].map(([S, [get, much], [give, most]]) => {
    const hour = (S.gets[get]?.[much] ?? fee) + (S.costs[give]?.[most] ?? -fee);
    return { hour, k: hour / S.g };
  });
}
export const verdict = ([a, b]) => (a.k <= 0 ? "lose" : b.k <= 0 ? "cheat" : a.k > b.k * 1.6 ? "me" : b.k > a.k * 1.6 ? "them" : "fair");

const all = (days) => Object.keys(WAYS).flatMap((a) => [0, 1, 2].flatMap((k) => Object.keys(WAYS).flatMap((b) => [0, 1, 2].map((n) => ({ i: [a, k], u: [b, n], days }))))).filter((t) => t.i[0] !== t.u[0] || t.i[0] === "ads"); // the same for the same only makes sense for advertising
const best = (list, of) => list.reduce((top, t) => { const n = of(t); return n > top[0] ? [n, t] : top; }, [-Infinity, null])[1];
export const suggest = (A, B, days = LENGTHS[1], u) => best(all(days).filter((t) => (u ? String(t.u) === String(u) : t.i[0] !== "pay" && t.u[0] !== "pay")), (t) => { const [a, b] = weigh(t, A, B); return Math.min(a.k, b.k) - 0.002 * (t.i[1] + t.u[1]); }); // the one in which the one who gets less still gets the most. u: what they do is settled already

// ---- the startups run by the game: they answer at once, and they haggle ----------------------------------------------------------------------------
export const TEMPERS = [["Easy to deal with", 0.45], ["Wants it fair", 0.7], ["Drives a hard bargain", 1]]; // which part of your gain they want for themselves
export const PATIENCE = 3; // so many offers until they go home for the day
export function mood(c, day) { // how a startup of rivals.js feels today, the same for everybody
  const [n, m] = [0, 1].map((i) => hash([...c.city].reduce((x, l) => x * 31 + l.charCodeAt(0), 7) % 1e6, day, 40 + i));
  let a = 0, b = 1e10;
  for (let i = 0; i < 50; i++) { const g = (a + b) / 2; if (priceOf(g) < c.value) a = g; else b = g; }
  return { gross: Math.round(a), needs: n < 0.5 ? "team" : "ads", temper: Math.floor(m * TEMPERS.length) };
}
const changes = (a, b) => ["i", "u"].reduce((n, x) => n + (a[x][0] !== b[x][0] ? 2 : 0) + (a[x][1] !== b[x][1] ? 1 : 0), 0);
export function haggle(t, A, B, temper, left) { // [what they say, the terms they would sign]. A: the player's side, B: theirs, left: how many offers they still listen to
  const signs = (x) => { const [a, b] = weigh(x, A, B); return b.k >= 0.005 && b.k >= a.k * TEMPERS[temper][1]; };
  if (signs(t)) return ["yes", t];
  if (left <= 1) return ["no", null];
  const other = best(all(t.days).filter((x) => { const [a, b] = weigh(x, A, B); return signs(x) && a.k > b.k * 0.35; }), (x) => weigh(x, A, B)[1].k - 0.03 * changes(x, t)); // good for them, not too bad for the player, and close to what was on the table
  return other ? [changes(other, t) > 2 ? "far" : "near", other] : ["no", null];
}
