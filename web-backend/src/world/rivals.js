// startsy world: one startup in every city that is run by the game, so the map is never empty and there is always somebody to
// overtake. The site always says that it is run by the game. They grow a little every real day, the same for everybody: no
// server and no database needed.
import { USUAL, act, calm, create, levelCost, valueOf } from "./engine.js";
import { DAY, UPGRADES, hash } from "./numbers.js";

const R = (city, name, biz, level) => ({ city, name, biz, level });
const VALUE = [6e5, 3e6, 15e6, 8e7, 4e8, 3e9, 2e10]; // what a rival of level 0 to 6 is worth on the first day
const STAGE = [1, 2, 3, 4, 5, 6, 6];
export const RIVALS = [
  R("mumbai", "Local Train Chai", "kitchen", 6), R("delhi", "Dilli Drop", "sneakers", 6), R("bengaluru", "Silk Board Labs", "ai", 6), R("hyderabad", "Rock Garden Chips", "semis", 5), R("chennai", "Marina Motors", "cabs", 5), R("kolkata", "Boi Para Skills", "skilling", 5),
  R("pune", "Peth Propulsion", "space", 4), R("ahmedabad", "Red Ledger Pay", "payments", 5), R("surat", "Zari Boxes", "packaging", 4), R("jaipur", "Gulabi Glow", "skincare", 4), R("lucknow", "Pehle Aap Events", "events", 4), R("indore", "Midnight Munch", "snacks", 4),
  R("kanpur", "Leather Lane", "sneakers", 3), R("nagpur", "Santra Express", "freight", 3), R("patna", "Topper Tola", "skilling", 4), R("visakhapatnam", "Harbour Lock", "security", 3), R("bhopal", "Two Lakes Tea", "kitchen", 3), R("coimbatore", "Loom Drones", "farms", 4),
  R("kochi", "Backwater Calm", "wellness", 3), R("chandigarh", "Sector 17 Live", "events", 3), R("vadodara", "Banyan Bots", "ai", 3), R("varanasi", "Ghat Kettle", "kitchen", 2), R("agra", "Sole of Agra", "sneakers", 3), R("ludhiana", "Hosiery Hover", "farms", 3),
  R("prayagraj", "Sangam Fix", "home", 3), R("bhubaneswar", "Temple Town Taxi", "cabs", 2), R("guwahati", "First Flush Films", "studio", 3), R("vijayawada", "Krishna Kitchen", "kitchen", 2), R("ranchi", "Waterfall Watts", "solar", 2), R("raipur", "Rice Bowl Drones", "farms", 2),
  R("rajkot", "Kathiawad Circuits", "semis", 2), R("nashik", "Grapevine Dash", "quick", 2), R("amritsar", "Golden Tadka", "kitchen", 2), R("madurai", "Jasmine Skin", "skincare", 2), R("thiruvananthapuram", "Monsoon Orbit", "space", 3), R("kota", "Second Innings", "refurb", 3),
  R("dehradun", "Doon Dogs", "pets", 1), R("srinagar", "Dal Lake Labs", "diagnostics", 1), R("jamshedpur", "Steel City Sweat", "fitness", 1), R("jodhpur", "Blue City Sun", "solar", 1), R("mysuru", "Sandal & Sleep", "wellness", 1), R("mangaluru", "Coast Kart", "quick", 1),
  R("hubballi", "Junction Joule", "charging", 1), R("siliguri", "Corridor Cargo", "freight", 1), R("udaipur", "Lake Lab", "diagnostics", 1), R("panaji", "Susegad Sundowner", "events", 2), R("puducherry", "Promenade Paws", "pets", 0), R("shillong", "Rock Capital", "studio", 1),
  R("imphal", "Loktak Leap", "fitness", 0), R("shimla", "Toy Train Tea", "kitchen", 0), R("gangtok", "Cloud Climb", "charging", 0), R("leh", "High Pass Rides", "cabs", 0),
];
// They grow by a fiftieth of their first value every real day, for a year at most.
export function rivalsAt(day) {
  const days = Math.min(365, Math.max(0, day - 20815)); // counted from 28 December 2026
  return RIVALS.map((r, i) => ({ id: `game-${r.city}`, city: r.city, name: r.name, biz: r.biz, hue: (i * 5) % 8, stage: STAGE[r.level], value: Math.round((VALUE[r.level] * (1 + days * 0.02)) / 1000) * 1000, cities: 1, game: true }));
}
// One of them as a startup that somebody can run: whoever buys it gets what it is worth in products, marketing and a team, never more, and it earns money. me: the
// buyer, because a good name makes everything bigger.
function built(r, me, size, full, env) { // size: of its team; full: how much of what is asked for has to be served before more marketing makes sense
  const s = create({ biz: r.biz, name: r.name, city: r.city, hue: r.hue, seed: hash(r.value, r.city.length, r.name.length) || 1, me: structuredClone(me) }), many = { line: Math.min(6, 1 + r.stage), chan: Math.min(8, 2 + r.stage) };
  if (env) act(s, ["env", env]); // how things are in its city right now
  s.t = 5 * DAY; s.stage = r.stage; s.office = Math.min(3, r.stage >> 1); s.ups = UPGRADES.map((_, i) => i).slice(0, r.stage);
  for (let h = 0; h < 5; h++) if (h < 2 || h < r.stage - 2) { s.team[h] = Math.max(1, Math.round(([4, 5, 8, 12, 15, 20, 30][r.stage] - 3 * h) * size)); s.staff[h] = [...USUAL, 0]; }
  s.papers = [0, 1, 3].filter((_, i) => r.stage > 2 + i).map((k) => [k, 0]);
  const fits = (kind, k, sure) => { const a = { ...s }; s[kind] = s[kind].map((n, i) => n + (i === k)); const b = { ...s }, now = valueOf(b); if (now <= r.value && now > valueOf(a) * 1.0005 && (sure || calm(b).net > calm(a).net)) return true; s[kind] = a[kind]; return false; };
  const grow = (kind, sure) => [...Array(many[kind]).keys()].sort((a, b) => levelCost(s, kind, a) - levelCost(s, kind, b)).some((k) => fits(kind, k, sure)); // the cheapest level that makes it worth more, but not too much
  for (let i = 0; i < 2000; i++) { const { want, served } = calm({ ...s }), short = served < want * full; if (!grow(short ? "line" : "chan", calm({ ...s }).net <= 0) && !grow(short ? "chan" : "line")) break; }
  return s;
}
export function startupOf(r, me = {}, env) { // of a few ways to build it the one that is worth the most and earns money
  let best = null;
  for (const size of [1, 0.6, 0.3]) for (const full of [0.97, 0.85, 0.7]) { const s = built(r, me, size, full, env), { net, gross } = calm({ ...s }), good = (net > gross * 0.05 ? 1 : 0.01) * valueOf({ ...s }); if (!best || good > best[1]) best = [s, good]; }
  return best[0];
}
