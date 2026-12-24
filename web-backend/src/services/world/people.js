// Makes the people. Checked against official figures: HCES 2023-24 (spending), PLFS 2025 (work), CMS Telecom 2025
// (internet and online payment), UN 2024 (ages, towns and villages). Adults only; children exist inside families.
import { CHARACTER, NEEDS, PLACES, SPOTS } from "./config.js";

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function hash(text) { let h = 1779033703 ^ text.length; for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h | 0; }
export const dice = (h) => () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // 0 to 1, repeatable
export const rng = (text) => dice(hash(text));
export const bell = (r) => (r() + r() + r() + r() - 2) * 1.73; // around 0, spread about 1
export const freeShare = (spend) => clamp(0.1 + 0.13 * Math.log(spend / 2500), 0.05, 0.45); // the part of spending that is not already spoken for
export const pick = (r, pairs) => { let n = r() * pairs.reduce((s, p) => s + p[1], 0); for (const p of pairs) if ((n -= p[1]) <= 0) return p[0]; return pairs[pairs.length - 1][0]; };

const AGES = [[[18, 24], 17.5], [[25, 34], 24], [[35, 44], 20.5], [[45, 59], 22], [[60, 80], 16]];
const WORK = { // from 25 to 59, and before or after for those not studying or retired
  villageM: [["farmer", 42], ["labourer", 26], ["business", 13], ["salaried", 11], ["driver", 5], ["jobseeker", 3]], villageF: [["homemaker", 40], ["farmer", 32], ["labourer", 13], ["business", 8], ["salaried", 5], ["jobseeker", 2]],
  townM: [["salaried", 39], ["business", 29], ["driver", 10], ["labourer", 13], ["professional", 5], ["jobseeker", 4]], townF: [["homemaker", 58], ["salaried", 20], ["business", 11], ["professional", 3], ["labourer", 5], ["jobseeker", 3]],
};
const APPS = { fun: 0.16, shop: 0.18, money: 0.14, move: 0.14, learn: 0.08, food: 0.05, looks: 0.05 }; // people online already have big free apps for these
const EARNS = { professional: 2.2, salaried: 1.25, business: 1.15, farmer: 0.95, driver: 0.9, labourer: 0.68, homemaker: 1, student: 1.1, retired: 0.95, jobseeker: 0.85 };
const SPEND = { V: 4300, T: 5700, C: 6100, M: 6500 }; // a month, per head

// want: { place, job, gender: "M" | "F", age: [from, to], rich: 1 = as usual } for a group the admin adds. All optional.
export function makePerson(r, id, want = {}) {
  const p = want.place ?? pick(r, PLACES.map((q, i) => [i, q[6]])), [town, state, kind, y, x, , , rich] = PLACES[p], village = kind === "V", known = CHARACTER[town];
  const set = want.job || (known && r() < known[1] ? known[0] : null), span = want.age || (set === "student" ? [18, 24] : set === "retired" ? [60, 80] : pick(r, AGES)), age = Math.round(span[0] + r() * (span[1] - span[0]));
  const g = want.gender || (r() < 0.51 ? "M" : "F");
  const job = set || (age < 25 && r() < (village ? 0.36 : 0.55) ? "student" : age >= 60 && r() < (village ? 0.45 : 0.75) ? "retired" : pick(r, WORK[(village ? "village" : "town") + g]));
  const away = job === "student" && !village && r() < (town === "Kota" ? 0.85 : 0.4); // in a hostel or PG
  const married = !away && age > 21 && r() < clamp((age - 20) / 11, 0, 0.93), kids = married && age < 58 ? pick(r, [[0, 22], [1, 33], [2, 32], [3, 13]]) : 0;
  const elders = !away && age < 62 && r() < (village ? 0.42 : 0.32) ? 1 : 0, home = away ? 1 : clamp(1 + (married ? 1 : 2) + kids + elders + (r() < 0.55 ? 1 : 0), 1, 9);
  const spend = SPEND[kind] * rich * EARNS[job] * (away ? 1.1 : 1) * Math.exp(0.42 * bell(r)) * 0.93 * (want.rich || 1), wealthy = clamp(spend / 16000);
  const say = away ? 0.9 : { student: 0.16, homemaker: 0.5, retired: 0.4, jobseeker: 0.2 }[job] || (g === "M" ? 0.72 : 0.5); // how much of the family's free money is theirs to decide
  const online = (age < 30 ? 1.08 : age < 45 ? 0.98 : age < 60 ? 0.7 : 0.4) * (village ? 0.87 : 1) * (g === "F" ? (village ? 0.8 : 0.93) : 1.02) * (0.75 + 0.35 * clamp(spend / 8000));
  const net = r() < online ? 1 : 0, upi = net && r() < (g === "M" ? 0.82 : 0.6) ? 1 : 0, [lat, lon, spread = village ? 0.45 : 0.14] = village ? SPOTS[state][(r() * SPOTS[state].length) | 0] : [y, x];
  const trait = (mid) => +clamp(mid + 0.16 * bell(r), 0.03, 0.97).toFixed(2);
  const a = {
    id, w: 1, p, g, age, job, away, married, kids, elders, home, spend: Math.round(spend), purse: Math.round(spend * home * freeShare(spend) * say), net, upi, lat: +(lat + spread * clamp(bell(r), -1.6, 1.6)).toFixed(2), lon: +(lon + spread * clamp(bell(r), -1.6, 1.6)).toFixed(2),
    open: trait(0.42 + (age < 35 ? 0.12 : age > 55 ? -0.14 : 0) + (village ? -0.05 : 0.05)), thrift: trait(0.72 - 0.4 * wealthy), wary: trait(0.5 + (age > 50 ? 0.08 : 0) + (village ? 0.06 : 0)),
    chatty: trait(["homemaker", "business", "student"].includes(job) ? 0.55 : 0.45), loyal: trait(0.5), showy: trait(0.38 + (age < 30 ? 0.1 : 0) + 0.12 * wealthy),
    biz: job === "business" ? Math.round(1500 * Math.exp(0.7 * bell(r)) * (village ? 0.8 : 1.6)) : job === "farmer" ? Math.round(1100 * Math.exp(0.6 * bell(r)) * rich) : job === "professional" ? 2500 : 0, // what the shop, farm or practice can spend
    know: {}, buys: {}, mem: [], life: null, links: [],
  };
  const young = age < 30, base = { // how much each need matters in a life like this one
    food: away ? 0.72 : 0.42, time: job === "homemaker" ? 0.62 : g === "F" && home > 2 ? 0.7 : 0.38, thrift: 0.72 - 0.4 * wealthy, earn: { labourer: 0.75, driver: 0.7, business: 0.68, farmer: 0.65, homemaker: 0.42, retired: 0.15 }[job] ?? 0.48,
    job: { student: 0.62, jobseeker: 0.95, salaried: 0.36, labourer: 0.45 }[job] ?? 0.12, learn: { student: 0.85, jobseeker: 0.6, salaried: 0.32 }[job] ?? 0.16, child: kids ? 0.82 : 0.05, health: age > 55 ? 0.78 : 0.42, elders: elders ? 0.66 : age > 28 && age < 58 ? 0.36 : 0.12,
    looks: young ? 0.62 : g === "F" ? 0.46 : 0.28, status: 0.24 + 0.55 * a.showy, move: { salaried: 0.55, student: 0.52, driver: 0.6 }[job] ?? 0.36, home: married ? 0.48 : 0.24, fun: young ? 0.68 : 0.38, people: !married && age < 34 ? 0.68 : 0.4, faith: age > 45 ? 0.6 : 0.38, safe: g === "F" ? 0.55 : 0.36,
    calm: 0.42, money: ["salaried", "business", "professional"].includes(job) ? 0.52 : 0.34, paper: 0.3, shop: job === "business" ? 0.86 : job === "professional" ? 0.45 : 0.02, farm: job === "farmer" ? 0.9 : 0.03, make: young ? 0.4 : 0.18, pets: village ? (job === "farmer" ? 0.42 : 0.2) : r() < 0.12 ? 0.8 : 0.04, green: 0.16 + 0.15 * wealthy,
  };
  a.need = NEEDS.map((n) => +clamp(base[n] + 0.15 * bell(r)).toFixed(2));
  a.ok = NEEDS.map((n) => +clamp(0.42 + (village ? -0.07 : 0.03) + 0.16 * wealthy + net * (APPS[n] || 0) + 0.17 * bell(r), 0.05, 0.92).toFixed(2)); // how well today's way does the job
  return a;
}

// Four in ten residents are spread evenly, so no town is empty. `w` then says how many people like them each one stands
// for against the others, so India's totals stay right.
export function makePeople(seed, n) {
  const r = rng(`${seed}|people`), all = [], total = PLACES.reduce((s, x) => s + x[6], 0);
  PLACES.forEach((x, p) => {
    const here = Math.round((0.4 * n) / PLACES.length + (0.6 * n * x[6]) / total), w = +((n * x[6]) / total / here).toFixed(2);
    for (let i = 0; i < here; i++) all.push({ ...makePerson(r, all.length, { place: p }), w });
  });
  link(all, all, r);
  return all;
}

// Who talks to whom: people nearby with a similar life, and one person anywhere (family who moved away).
export function link(all, fresh, r) {
  const near = {}, far = (a, b) => Math.abs(a.age - b.age) / 12 + (a.job === b.job ? 0 : 1) + (a.g === b.g ? 0 : 0.6);
  for (const a of all) (near[a.p] ||= []).push(a);
  for (const a of fresh) {
    const some = Array.from({ length: 14 }, () => near[a.p][(r() * near[a.p].length) | 0]).sort((x, y) => far(a, x) - far(a, y)).slice(0, 4);
    for (const b of [...some, all[(r() * all.length) | 0]]) if (b !== a && !a.links.includes(b.id)) { a.links.push(b.id); if (b.links.length < 14) b.links.push(a.id); }
  }
}
