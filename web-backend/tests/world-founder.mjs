// A test founder and test ideas for the world's engine (used by world-engine.test.mjs).
import { makePeople } from "../src/services/world/people.js";
import { live } from "../src/services/world/mind.js";
import { safeOffer } from "../src/services/world/control.js";
import { allIdeas, startBasics } from "../src/services/world/economy.js";
import { PLACES, TYPES, startDials } from "../src/services/world/config.js";

export const place = (...names) => names.map((n) => PLACES.findIndex((p) => p[0] === n));
export const listed = (name) => { const i = allIdeas().find((x) => x.name === name); return { ...i, places: i.best ? place(i.best) : [] }; };
// Each idea: the offer, telling the right people, telling the wrong ones.
export const IDEAS = {
  tiffin: [listed("Hostel tiffin"), { via: "campus", places: place("Kota"), who: { jobs: ["student"] } }, { via: "radiotv", kinds: ["V"] }],
  tools: [listed("Farm tools on rent"), { via: "mandi", places: place("Rural Maharashtra"), who: { jobs: ["farmer"] } }, { via: "instagram", kinds: ["M"] }],
  box: [listed("Festival box"), { via: "temple", who: { likes: "faith" } }, { via: "campus" }],
  handloom: [listed("Handloom direct"), { via: "creators", who: { likes: "looks" } }, { via: "temple" }],
  van: [listed("School van you can track"), { via: "whatsapp", places: place("Ahmedabad"), who: { likes: "child" } }, { via: "mandi" }],
  nani: [listed("Rent a nani"), { via: "whatsapp", places: place("Pune"), who: { ages: [26, 48], likes: "child" } }, { via: "campus" }],
  english: [listed("English by phone call"), { via: "campus", who: { likes: "learn" } }, { via: "temple" }],
  parents: [listed("Parent visits"), { via: "creators", kinds: ["M", "C"], who: { ages: [28, 58], likes: "elders" } }, { via: "mandi" }],
  khata: [listed("Bolta khata"), { via: "shopkeepers", who: { jobs: ["business"] } }, { via: "temple" }],
  garba: [listed("Silent garba"), { via: "creators", places: place("Ahmedabad"), who: { ages: [18, 40], likes: "fun" } }, { via: "radiotv", kinds: ["V"] }],
  temple: [listed("Temple trips for parents"), { via: "temple", who: { likes: "faith" } }, { via: "mandi" }],
  trap: [listed("Solar insect trap"), { via: "mandi", places: place("Rural Andhra and Telangana"), who: { jobs: ["farmer"] } }, { via: "instagram", kinds: ["M"] }],
  blink: [{ type: "app", serves: [{ need: "health", how: 0.15 }], price: 99, uses: 1, online: true, net: 1, upi: 1, effort: 0.3, trustAsk: 0.2, newness: 0.7, clarity: 0.9, show: 0.3 }, { via: "youtube" }, { via: "mandi" }], // an app that reminds you to blink
};

const made = {};
export const world = (seed, dials = {}) => ({ seed, day: 0, startDay: 90, dials: { ...startDials(), ...dials }, basics: startBasics(), people: structuredClone((made[seed] ||= makePeople(seed, 5000))), companies: [], moves: [], events: [] });
export function open(w, key, { id = "a", claim = "honest", way = 1, helper = 0 } = {}) {
  const o = { ...safeOffer(IDEAS[key][0]), claim }, c = { id, offer: o, price: o.usual, made: 0.25, service: 0.5, trust: 0.2, cash: 500000 - TYPES[o.type].setup, size: 1, pay: helper ? 18000 : 0, launched: null, key, way, helper };
  w.companies.push(c);
  return c;
}
// A steady founder: builds every week, launches once the product is decent, then spends 7,700 a week telling people.
// Below 60,000 the spending stops. helper = the work quality of one builder on top (0 = none).
export function days(w, n, each) {
  for (let i = 0; i < n; i++) {
    each?.(i, w);
    for (const c of w.companies.filter((x) => !x.closed && x.key)) {
      if (i % 7) continue;
      const m = IDEAS[c.key][c.way], money = c.cash < 60000 ? 0 : TYPES[c.offer.type].week, add = (x) => w.moves.push({ c: c.id, days: 7, left: 7, quality: 0.62, ...x });
      add({ kind: "build", money });
      if (c.helper) add({ kind: i % 21 ? "build" : "serve", money, quality: c.helper });
      if (c.made > 0.5) c.launched ??= w.day;
      if (c.launched !== null && money) add({ kind: "tell", money: 7700, ...m, who: c.aim ? { ...m.who, jobs: c.aim } : m.who });
    }
    live(w);
  }
  return w;
}
export const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
// The middle of `what` (customers unless told otherwise) over several worlds.
export const middle = (key, { n = 200, dials, seeds = 5, each, what = (c) => c.customers || 0, ...how } = {}) => median(Array.from({ length: seeds }, (_, s) => { const w = world(`s${s}`, dials), c = open(w, key, how); days(w, n, each); return what(c, w); }));
