// startsy world: the rules. One startup is a plain object (create), and only two things change it: a second goes by (step) or the
// player does something (act; being away is one of those things). Everything else reads it (calm, live, goalOf, advice ...).
// The website plays with this file at once and the server plays the same moves again before it believes them, so both must always
// get the same result: only + - * / and Math.floor/min/max/round/ceil/sqrt/imul here (Math.pow and the like may differ between
// machines), and never the real time or Math.random. No imports from outside this folder.
import { AIMED, BACK, BRANCH, BRINK, BRANCH_ADDS, BRANCH_GROW, CHANNELS, DAY, DOUBLE, ENTRY, FEELS, FILLED, FRANCHISE, GROWS, HEADS, HEAD_STEP, HOUR, HURRY, LEARNS, LINES, LOTS, MARGIN, MONTH, NOTICE, OFFICE, OPENS, PARTNER, PAY_GROW, PRICES, RESALE, SALE, SEARCH, SERVING, SKILL, SPENDS, SPREAD, STAFF, STANDS, UPGRADES, VERSION, VESTING, WALKIN, WASTE, YEAR, YEARS, hash } from "./numbers.js";
import { BADGE, BADGES, FREE, GIFTS, GIFT_FROM, PAPERS, ROUNDS, STAGES, USES, liftOf } from "./path.js";
import { BUSINESSES, FAVOURITE, LAYERS } from "./businesses.js";
import { CITIES, MINDS } from "./cities.js";
import { CALAMITY, COVER, EASE, EVERY, ISSUE, ISSUES, NORMAL, goodsFor, hitsOf, isIn, willOf } from "./economy.js";
import { EVENTS } from "./events.js";
import { CAP, SERVE, helpOf, usual } from "./supply.js";
import { buy, purseOf, sell, send, thing, wealth, drives } from "./life.js";
import { COMPANY, FREE_MONTHS, gainTax, paidOut, sale } from "./tax.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sum = (a) => a.reduce((n, v) => n + v, 0);
export { hash, purseOf };
const powers = new Map();
const pow = (g, n) => { let a = powers.get(g); if (!a) powers.set(g, (a = [1])); while (a.length <= n) a.push(a[a.length - 1] * g); return a[n]; };
export const doubled = (level) => { let m = 1; for (const d of DOUBLE) if (level >= d) m *= 2; return m; };
export const nextDouble = (level) => DOUBLE.find((d) => d > level) || null;
const price = (x, level, n) => Math.ceil((x.cost * (pow(x.grow, level + n) - pow(x.grow, level))) / (x.grow - 1)); // the next n levels together
const MAX_LEVEL = 1000;
const STEPS = [[0, 0], [1, 1], ...[...DOUBLE, MAX_LEVEL].map((b) => [b, b * doubled(b) * Math.SQRT1_2])];
export const steady = (level) => { let i = 1; while (STEPS[i][0] < level) i++; const [a, x] = STEPS[i - 1], [b, y] = STEPS[i]; return x + ((y - x) * (level - a)) / (b - a); }; // staff and rent grow with every level and not in one jump when the output doubles
const zero = () => [0, 0, 0, 0, 0, 0, 0, 0, 0];
export const BOOK = { rev: 0, cogs: 1, pay: 2, rent: 3, ads: 4, fee: 5, capex: 6, more: 7, tax: 8 }; // what each number of a day in the books is. Days from before there were taxes are one shorter
const REV = 0, COGS = 1, PAY = 2, RENT = 3, ADS = 4, FEE = 5, CAPEX = 6, MORE = 7, TAX = 8;

export const CITY = Object.fromEntries(CITIES.map((c) => [c.id, c]));

export function create({ biz, name, city, hue = 0, seed = 1, me = {}, capital = 0 }) { // capital: what the founder puts in from their own money
  return {
    v: VERSION, biz, name, city, hue, seed, t: 0, cash: capital, outside: capital, q: 5,
    line: [1, 0, 0, 0, 0, 0], chan: CHANNELS.map(() => 0), off: [], team: HEADS.map(() => 0), staff: {}, left: {}, hired: 0, crew: {}, holders: [], auto: [0, 0], // staff: whoever was hired (meets); left: the level a job starts at when it is open again; crew: departments run by a co-founder: { h: [their id, since, their part of the company] }; holders: who has left and still owns something: [id, part]
    ups: [], papers: [], at: [city], franchise: [], price: 2, office: 0, stage: 0, done: [], rounds: [], asked: null, own: 1, loan: null, // asked: the stage in which the startsy fund was asked last
    boosts: [], deals: [], firms: [], heat: 0, coolUntil: 0, moveAt: 0, ev: null, evAt: 150, evs: [], drop: 0, dropAt: 95, tapAt: -1, mendAt: -1, seen: [],
    env: null, bad: [], badAt: 500, bads: [], had: [], safe: 0, red: 0, // red: the second in which the account went below zero. How things are around it (economy.js), its open issues, insurance
    today: zero(), days: [], month: zero(), months: [],
    tot: { rev: 0, served: 0, taps: 0, events: 0, drops: 0, rushes: 0, visits: 0, cheers: 0, deals: 0, fits: 0, away: 0, spent: 0, play: 0, fixed: 0, tax: 0 }, // play: seconds the player was there
    me: { rep: 0, friends: 0, badges: [], exits: [], gift: [0, 0], ...me, purse: purseOf(me) - capital },
  };
}

// The clock of a startup: day 1 begins at 8 in the morning.
export const clock = (t) => ({ day: Math.floor((t + OPENS) / DAY) + 1, hour: Math.floor(((t + OPENS) % DAY) / HOUR), minute: (t + OPENS) % HOUR });

// ---- what the business does in an hour, as it stands -----------------------------------------------------------------------------
export const dealsOf = (s) => (s.deals || []).filter((d) => d.to > s.t); // contracts from before 2026-12-30, "help for help": they run until their end. A game from before there were any has no list
export const tradesOf = (s) => s.trial || around(s).trade || []; // deals: who supplies this startup and whom it supplies (supply.js). They are the server's, like everything around a startup. trial: what one would bring
const runs = (s) => tradesOf(s).filter((x) => x.on);
const dealt = (s, kind) => { let m = 1; for (const d of dealsOf(s)) for (const [k, v] of d.does) if (k === kind) m *= v; for (const x of runs(s)) if (x.buys) { const [k, v] = helpOf(x); if (k === kind) m *= v; } return m; };
export const partnersOf = (s) => [...dealsOf(s), ...runs(s)];
const feesOf = (s) => dealsOf(s).reduce((n, d) => n + (d.fee || 0), 0); // what partners pay an hour, less what they are paid
const boost = (s, kind) => { let m = dealt(s, kind); for (const b of s.boosts) if (b[0] === kind && b[2] > s.t) m *= b[1]; return m; };
export const paperDone = (s, k) => s.papers.some((p) => p[0] === k && p[1] <= s.t);
// The company's own tax: none before the S Tax number, and none for the first months with the startsy certificate. s.taxFrom: when there began to be taxes, for a startup from before
const taxEnds = (s, p) => Math.max(p[1], s.taxFrom || 0) + FREE_MONTHS * MONTH * DAY;
export function taxOf(s) { // { part: of the net profit, until: the second in which the free months end }
  if (!paperDone(s, 1)) return { part: 0, until: 0 };
  const got = s.papers.find((p) => p[0] === 2 && p[1] <= s.t), until = got ? taxEnds(s, got) : 0;
  return s.t < until ? { part: 0, until } : { part: COMPANY, until: 0 };
}
export const around = (s) => s.env || NORMAL; // how things are: prices, moods, banks, calamities
// Everybody the startup can reach: how many of each kind of mind live in its cities, counted in home cities, and how willing they
// are to buy at the moment. goods: how much dearer everything it needs is; rivals: the cities it shares with others (below).
export const grownIn = (s, c) => s.grown?.[c] || 0; // the steps it has grown in a city
const crowds = new WeakMap(), weight = (s, c, i) => (i ? CITY[c].size * BRANCH_ADDS * (s.franchise?.includes(c) ? ENTRY[FRANCHISE].brings : 1) : 1) * (1 + (i ? GROWS.AWAY : GROWS.HOME) * grownIn(s, c)); // counted anew when s.at is a new list
export function crowd(s) {
  const kept = crowds.get(s.at), env = around(s);
  if (kept && kept.n === s.at.length && kept.env === env) return kept;
  const mix = [0, 0, 0, 0], mind = MINDS.map((m) => env.want[m.id] ?? 1);
  const rivals = [], parts = [];
  let W = 0; // also the size of the team: every branch has one of its own
  s.at.forEach((c, i) => {
    const w = weight(s, c, i), will = w * willOf(env, s.biz, c), part = mind.map((m, k) => (will * m * CITY[c].mix[k]) / 100);
    W += w;
    for (let k = 0; k < 4; k++) mix[k] += part[k];
    parts.push([c, part]);
    if (env.market?.[c]) rivals.push([c, part, ...env.market[c]]);
  });
  const made = { n: s.at.length, env, W, mix, goods: goodsFor(env, s.biz, s.at[0]), rivals, parts };
  crowds.set(s.at, made);
  return made;
}
// How a city is split between the startups that do the same there (founder, 2026-12-26: "the customers will split and go to the one
// who has a better strategy"). Size never counts, only what a customer notices: the price, the rating, how much is done for marketing,
// and whether they are served when they come. Two who are equally good get 65% each of what one would have alone, because two shops
// also bring more people into the street. Nobody ever loses more than half, and a young startup is left alone at first.
export const SPLIT = { grows: 0.3, least: 0.5, most: 1.3 };
export const counts = (stage) => clamp((stage - 1) / 3, 0, 1); // so much a startup takes part: not before product-market fit, fully from the Seed round on
const cube = (v) => v * v * v; // being a tenth better brings a third more customers
const liking = (biz, price, star) => BUSINESSES[biz].love.map((l, j) => l * (1 + (PRICES[price].want - 1) * FEELS.price[j]) * Math.max(0.2, 1 + (star - 3) * FEELS.star[j] * LAYERS[BUSINESSES[biz].layer].star)); // how much each kind of customer likes a price and a rating
const taste = (likes, star, city) => { const m = CITY[city].mix; return ((likes[0] * m[0] + likes[1] * m[1] + likes[2] * m[2] + likes[3] * m[3]) * (star - 1)) / 100; }; // and what the people of one city make of that
const loud = (c) => 1 + 5 * Math.min(0.2, c.ads), prompt = (c) => 0.5 + c.serve; // ads: the part of the gross profit that goes into marketing; serve: the part of those who come who are served
export const effort = (c) => cube(loud(c) * prompt(c));
export const pull = (c, city) => cube(taste(liking(c.biz, c.price, c.star), c.star, city)) * effort(c); // c: a startup as others see it (services/world/board.js)
const shareOf = (likes, star, city, Q) => { const own = cube(taste(likes, star, city)); return own / (own + Q); }; // Q: how strongly the others pull, for every bit of effort this one makes
const keeps = (s, share, others) => 1 + (clamp(share * (1 + SPLIT.grows * others), SPLIT.least, SPLIT.most) - 1) * counts(s.stage);
export const shares = (s) => { const { star } = calm(s), likes = liking(s.biz, s.price, star); return crowd(s).rivals.map(([city, , Q, others, n, name, id, first]) => { const share = shareOf(likes, star, city, Q); return { city, share, keeps: keeps(s, share, others), n, name, id, first: !!first }; }); }; // for the pages: n others, and the strongest of them
export const reasons = (a, b, city) => { // why more people go to a than to b: over 1 where a is better
  const by = (price, star) => taste(liking(a.biz, price, star), star, city);
  return { price: by(a.price, a.star) / by(b.price, a.star), star: by(a.price, a.star) / by(a.price, b.star), ads: loud(a) / loud(b), serve: prompt(a) / prompt(b) };
};
// The part of the startup that is in the middle of a calamity: 0 to 1.
export const partIn = (s, place) => { let all = 0, hit = 0; s.at.forEach((c, i) => { const w = weight(s, c, i); all += w; if (isIn(place, c)) hit += w; }); return hit / all; };
// What every city brings: [{ city, want: customers an hour, rev: revenue an hour }], all of them together are the demand and what the products sell.
export function origins(s) {
  const r = calm(s), kept = Object.fromEntries(shares(s).map((x) => [x.city, x.keeps])), all = [0, 0, 0, 0];
  const list = crowd(s).parts.map(([city, part]) => [city, part.map((v, k) => { const n = v * (kept[city] ?? 1); all[k] += n; return n; })]);
  const sales = r.lines.reduce((n, l) => n + (l?.rev || 0), 0);
  return list.map(([city, part]) => { const share = r.who.reduce((n, w, k) => n + (w * part[k]) / all[k], 0); return { city, want: r.want * share, rev: sales * share }; });
}
// What a city would change, before anybody has paid for it: more customers and more net profit an hour. n: so many do the same there
// already, each of them taken to be as good as this startup.
export function expand(s, id, way = 0, n = 0) {
  const was = calm(s), c = copy(s), env = around(s);
  enter(c, id, way);
  if (n) c.env = { ...env, market: { ...env.market, [id]: [n * cube(taste(liking(s.biz, s.price, was.star), was.star, id)), n, n] } };
  const r = rates(c, 1, false);
  return { want: r.want - was.want, net: r.net - was.net };
}
const enter = (s, id, way) => { // a new list each time, so that the customers are counted again
  s.franchise = (s.franchise || []).filter((c) => c !== id);
  if (way === FRANCHISE) s.franchise.push(id);
  s.at = way === BACK ? [...s.at] : [...s.at, id];
};
const hurts = (kind, v) => (kind === "cogs" ? v > 1 : kind === "star" ? v < 0 : v < 1);
export function calamities(s) { // the ones that touch it: { ...as in env.now, part, eased, hits }
  if (s.stage < 2) return []; // nobody's first minutes
  return around(s).now.filter((c) => c.kind === "calamity").map((c) => {
    const part = partIn(s, c.at), helper = CALAMITY[c.what].helps, eased = s.had.includes("e" + c.id) || (!!helper && (partnersOf(s).some((d) => d.biz === helper) || s.boosts.some((b) => b[4] === helper && b[2] > s.t))); // a partner whose business it is to help
    return { ...c, part, eased, hits: hitsOf(c, s.biz).map(([kind, v]) => [kind, 1 + (v - 1) * part * (eased && hurts(kind, v) ? 0.5 : 1)]) };
  }).filter((c) => c.part > 0);
}
const troubles = (s) => { // everything of that kind at once: calamities and its own issues
  const m = { want: 1, cap: 1, cogs: 1, star: 0 };
  for (const c of calamities(s)) for (const [kind, v] of c.hits) m[kind] *= Math.max(0.1, v);
  for (const b of s.bad) for (const [kind, v] of ISSUE[b.k].hits) { if (kind === "star") m.star += v; else m[kind] *= v; }
  return m;
};
export const matchOf = (biz, id) => { const c = CITY[id], love = BUSINESSES[biz].love; let m = 0; for (let k = 0; k < 4; k++) m += (c.mix[k] * love[k]) / 100; return m; }; // how well a business suits a city: about 0.85 to 1.2
// Who has a job: somebody who came to an interview, with skills of their own (meets), or a co-founder, a real person who plays along (services/world/crew.js).
const COFOUNDER = { does: 1.25, calm: 1.25, learns: 1, pay: 0, skills: [4, 4, 3] };
export const USUAL = [3, 3, 3, 1]; // what can be expected of whoever comes for a job that is open
export function personOf(s, h) { // { does, calm: how well they keep issues away, learns: what their training costs, pay } against somebody usual, skills: 1 to 5 each
  if (s.crew[h]) return COFOUNDER;
  const [craft, calm, quick, pay] = s.staff[h] || USUAL;
  return { does: SKILL[craft - 1], calm: SKILL[calm - 1], learns: LEARNS[quick - 1], pay, skills: [craft, calm, quick] };
}
// The next one who comes: [craft, cool head, learning, the part of a usual salary they ask for, who they are]. The better, the dearer, but not always.
function meets(s, h) {
  s.hired = (s.hired || 0) + 1;
  const lot = (j) => hash(s.seed, 800 + s.hired, j), [craft, calm, quick] = [0, 1, 2].map((j) => LOTS[Math.floor(lot(j) * LOTS.length)]);
  s.staff = { ...s.staff, [h]: [s.hired > 1 ? craft : Math.max(3, craft), calm, quick, Math.round((0.45 + 0.1 * craft + 0.02 * (calm + quick) + 0.3 * lot(3)) * 20) / 20, Math.floor(lot(4) * 1000)] }; // the very first one can do the job: whoever begins has enough to learn
}
// The salary of a job for an hour. A co-founder works for their part of the company.
export const wage = (h, level, part = 1) => ((HEADS[h].pay * (pow(PAY_GROW, level) - 1)) / (PAY_GROW - 1)) * part;
export const wageOf = (s, h) => wage(h, s.team[h], personOf(s, h).pay);
export const vested = (s, h) => { const [, since, part, , sold = 0] = s.crew[h]; return Math.max(0, (part + sold) * Math.min(1, (s.t - since) / (VESTING * MONTH * DAY)) - sold); }; // what a co-founder has earned of their part by now. sold: what they have sold of it already
const crewOf = (s, id) => Object.keys(s.crew).find((h) => s.crew[h][0] === id), heldBy = (s, id) => s.holders?.find((x) => x[0] === id)?.[1] || 0;
export const fundPart = (s) => Math.max(0, 1 - s.own - sum(Object.values(s.crew).map((c) => c[2])) - sum((s.holders || []).map((x) => x[1])));
export const partOf = (s, id) => { const h = crewOf(s, id); return heldBy(s, id) + (h === undefined ? 0 : s.crew[h][2]); }; // all that somebody but the founder owns
export const sellable = (s, id) => { if (!id) return fundPart(s); const h = crewOf(s, id); return heldBy(s, id) + (h === undefined ? 0 : vested(s, h)); }; // and what of it is theirs for good. Without an id: the startsy fund's
export const monthly = (h, level, part) => wage(h, Math.max(1, level), part) * 24 * MONTH;
// What a co-founder may do: everything that is going on, and all of their own department. The rest is for the founder to decide.
const ANYBODY = ["tap", "catch", "ev", "mend", "call", "ease", "goal", "visit"], DUTY = [["line", "less", "city", "grow"], ["chan", "pause", "move"], ["paper", "safe", "repay"], ["up", "price"], ["office", "head", "fire"]];
export const may = (h, [kind, a]) => ANYBODY.includes(kind) || DUTY[h].includes(kind) || (kind === "auto" && a === h);
export const leader = (s) => { // whose part is the highest: a co-founder's department, or -1 for the founder, also when two have the same. Only they part with a co-founder
  const list = Object.entries(s.crew).map(([h, [id]]) => [Number(h), partOf(s, id)]).sort((a, b) => b[1] - a[1]), [[h, most] = [], next] = list, more = (x) => most > x + 1e-9;
  return h !== undefined && more(s.own) && (!next || more(next[1])) ? h : -1;
};
export const LATE = 5; // the stage from which a startup is big: Series A
const layer = (s) => LAYERS[BUSINESSES[s.biz].layer];
export const headDoes = (s, h, k = "does") => s.team[h] * personOf(s, h)[k] * (layer(s).heads.includes(h) ? FAVOURITE : 1); // two departments count more than the others in every layer
export const guard = (s, k) => 1 - 1 / (1 + 0.03 * headDoes(s, ISSUE[k].of, "calm")); // how likely the department it falls to stops an issue before anybody notices

// busy: how the hour of the day compares with an average one; boosted: whether what is only going on for the moment counts too. "deals":
// only the contracts; or a function that says how much each kind is lifted.
export function rates(s, busy = 1, boosted = true) {
  const B = BUSINESSES[s.biz], Y = layer(s), P = PRICES[s.price], C = crowd(s), every = boosted === true, on = every || boosted === "deals", up = every ? (k) => boost(s, k) : on ? (k) => dealt(s, k) : boosted || (() => 1), fees = on ? feesOf(s) : 0, trade = on ? runs(s) : [], bad = every && (s.bad.length || around(s).now.length) ? troubles(s) : FINE;
  const [spared, extra] = s.before ? [0.05, 3] : [1, 1], now = up("want") * bad.want * busy; // customers of this very hour: a lucky one, a busy one, one with a flood
  let star = 3 + P.star + bad.star, cogsMult = up("cogs") * bad.cogs * C.goods, dear = up("bills") * spared, wantMult = 1, all = s.stage < LATE ? Y.early : Y.late, tap = 1, worth = 1;
  const lineMult = [1, 1, 1, 1, 1, 1];
  const does = (d) => { if (!d) return; if (d[0] === "star") star += d[1]; else if (d[0] === "cogs") cogsMult *= d[1]; else if (d[0] === "want") wantMult *= d[1]; else if (d[0] === "all") all *= d[1]; else if (d[0] === "tap") tap *= d[1]; else if (d[0] === "line") lineMult[d[1]] *= d[2]; else if (d[0] === "value") worth *= d[1]; };
  for (const u of s.ups) does(UPGRADES[u].does);
  for (const [k, at] of s.papers) if (at <= s.t) does(PAPERS[k].does);
  star += Math.min(0.5, 0.02 * headDoes(s, 3));
  if (every) for (const b of s.boosts) if (b[0] === "star" && b[2] > s.t) star += b[1];
  for (const x of trade) if (x.buys) { const [k, v] = helpOf(x); if (k === "star") star += v; }
  star = clamp(star, 1, 5);
  all *= (1 + 0.02 * s.me.rep) * (1 + 0.05 * Math.min(10, s.me.friends)) * (1 + BADGE * s.me.badges.length);
  const size = all * (1 + SPREAD * (s.at.length - 1)); // whatever makes more also needs more people, only luck doesn't
  all *= up("all") * extra;
  let hands = (1 + HEAD_STEP * headDoes(s, 0)) * up("cap") * bad.cap * C.W;
  for (const [, , , , use, lift] of s.rounds) { hands *= 1 + USES[use].cap * lift; wantMult *= 1 + USES[use].want * lift; } // what the investors' money was spent on

  // Who comes: people who pass by and people the marketing brings, each kind as much as it likes the price and the rating.
  const like = [...C.mix], fresh = [0, 0, 0, 0], likes = liking(s.biz, s.price, star);
  for (const [city, part, Q, others] of C.rivals) { const k = keeps(s, shareOf(likes, star, city, Q), others) - 1; for (let j = 0; j < 4; j++) like[j] += part[j] * k; }
  for (let k = 0; k < 4; k++) { like[k] *= likes[k]; fresh[k] = WALKIN * like[k]; }
  let paid = 0, ads = 0;
  const grown = wantMult; // bigger campaigns cost more; a lucky hour, a busy one or a good head of marketing does not
  wantMult *= now * (1 + HEAD_STEP * headDoes(s, 1));
  const saves = 1 - Math.min(0.25, 0.01 * headDoes(s, 2)); // a good person in finance keeps the bills down
  const chans = CHANNELS.map((c, j) => {
    if (!s.chan[j] || s.off.includes(j)) return null; // not there yet, or paused
    const n = s.chan[j] * doubled(s.chan[j]) * c.brings, cost = n * c.cac * C.W * grown * saves * Y.ads * spared, wide = c.mind === null ? 1 : 1 - AIMED;
    let brings = 0;
    for (let k = 0; k < 4; k++) { const f = n * B.fit[j] * like[k] * (wide + (c.mind === k ? AIMED * 4 : 0)); fresh[k] += f; brings += f; }
    paid += brings * wantMult; ads += cost;
    return { brings: brings * wantMult, cost, cac: cost / (brings * wantMult) };
  });
  let come = 0, back = 0.2 + (star - 3) * 0.15 + Math.min(0.15, 0.006 * headDoes(s, 4));
  for (let k = 0; k < 4; k++) come += fresh[k];
  const who = fresh.map((f) => f / come);
  for (let k = 0; k < 4; k++) back += who[k] * FEELS.back[k];
  back = clamp(back, 0.05, 0.8);
  come *= wantMult;
  const want = come / (1 - back);

  // What you can make, and what of it is bought: the smaller of the two counts most, but both always help a little.
  const lines = [];
  let rev = 0, cogs = 0, upkeep = 0, served = 0, lost = 0;
  for (let i = 0; i < LINES.length; i++) {
    const L = LINES[i], [sells, costs] = B.lines[i].price, each = L.gain / (sells - costs); // each: how many of these a customer buys
    if (!s.line[i]) { lines.push(null); continue; }
    const cap = s.line[i] * doubled(s.line[i]) * L.cap * lineMult[i] * hands;
    const r = want / cap, r2 = r * r, sold = want / Math.sqrt(Math.sqrt(1 + r2 * r2));
    const place = steady(s.line[i]) * L.cap * C.W, idle = STANDS * L.gain * size * place * WASTE * Math.max(0, FILLED - sold / place); // idle: what is paid for places that nobody needs
    const units = sold * each * all, income = units * sells + (sold * all * L.gain * P.is) / MARGIN, out = Math.min(income - sold * all * L.gain * 0.1, Math.max(units * costs * 0.2, units * costs + sold * all * L.gain * (cogsMult - 1) * Y.cogs)); // cheaper or dearer costs move everybody in a layer by as many S bills, whatever the margin; nobody sells below cost
    rev += income; cogs += out; upkeep += L.gain * size * (SERVING[i] * sold + STANDS * place) + idle;
    if (sold > served) served = sold;
    if (want - sold > lost) lost = want - sold;
    lines.push({ cap, sold, units, rev: income, gross: income - out, full: sold / cap, idle });
  }
  const sales = rev;
  for (const x of trade) if (x.buys) cogs = Math.max(0, cogs + (x.rate - usual(x.biz, s.biz)) * sales); // a partner in place of the outside seller, whose price is in the COGS
  let heads = 0;
  for (let h = 0; h < HEADS.length; h++) if (s.team[h]) heads += wageOf(s, h);
  const basket = (sales - cogs) / served, cover = s.safe ? Math.max(0, rev - cogs) * COVER.share : 0; // the insurance
  const owned = (s.firms || []).reduce((n, f) => n + f[4], 0); // the companies it has bought
  rev += owned;
  const sold = trade.filter((x) => !x.buys), costs = sold.reduce((n, x) => n + SERVE * usual(s.biz, x.biz) * x.rev, 0), paidIn = sold.reduce((n, x) => n + x.rate * x.rev, 0), gain = paidIn - costs, most = CAP * Math.max(0, sales - cogs), part = gain > most ? most / gain : 1; // a share of what every customer sells, less what serving them costs
  rev += paidIn * part; cogs += costs * part;
  if (fees > 0) rev += fees; // a partner who pays for your help is one more customer, and one you pay sends a bill
  const rent = (upkeep * (1 - STAFF) * saves + OFFICE[s.office].rent) * dear + cover + Math.max(0, -fees);
  const gross = rev - cogs, pay = (upkeep * STAFF * saves + heads) * dear + owned * THEIRS, fee = s.loan ? s.loan.edi / 24 : 0;
  const before = gross - pay - rent - ads - fee, tax = Math.max(0, before) * taxOf(s).part, net = before - tax;
  return { W: C.W, star, back, want, come, who, paid, chans, lines, served, lost, rev, cogs, gross, pay, heads, rent, cover, ads, fee, tax, net, tap, worth, goods: C.goods, basket, trade: { in: gain * part, full: part < 1 } };
}
export const THEIRS = 0.65; // so much of its profit a company that was bought needs for its own people
const FINE = { want: 1, cap: 1, cogs: 1, star: 0 };

const calms = new WeakMap(), lives = new WeakMap();
export const calm = (s) => { let r = calms.get(s); if (!r) calms.set(s, (r = rates(s, 1, false))); return r; }; // an average hour without anything special going on: what cards, goals and investors look at
export const live = (s) => { const h = clock(s.t).hour; let r = lives.get(s); if (!r || r.hour !== h) { r = rates(s, BUSINESSES[s.biz].curve[h]); r.hour = h; lives.set(s, r); } return r; }; // this very hour
const touched = (s) => { calms.delete(s); lives.delete(s); };

// Which side is short, the hands or the customers. busy: how much of one more percent of capacity would arrive in the sales, 0 to 1;
// cap: the people it is enough for, over all products; i: the product that misses the most sales; kind: a key of TERMS.
export function scales(r) {
  let busy = 0, most = -1, i = 0;
  r.lines.forEach((l, k) => {
    if (!l) return;
    const q = r.want / l.cap, x = q * q * q * q, missed = l.rev * (r.want / l.sold - 1);
    busy += ((l.rev / r.rev) * x) / (1 + x);
    if (missed > most) { most = missed; i = k; }
  });
  return { busy, cap: r.want * Math.sqrt(Math.sqrt((1 - busy) / busy)), i, kind: busy > 0.6 ? "capacity" : busy < 0.4 ? "demand" : "" };
}

// What an investor would pay for all of it: years of gross profit, more years the bigger it is.
export function priceOf(g) { // g: the gross profit of an hour
  let years = YEARS[YEARS.length - 1][1];
  for (let i = 1; i < YEARS.length; i++) if (g < YEARS[i][0]) { const [a, ya] = YEARS[i - 1], [b, yb] = YEARS[i]; years = ya + ((yb - ya) * (g - a)) / (b - a); break; }
  return g * 24 * YEAR * years;
}
export function valueOf(s) { const r = calm(s); return priceOf(Math.max(0, r.gross)) * (1 + (r.star - 3) * 0.1) * r.worth; }
// What others pay for it, or for a part of it, goes by the highest worth of the last three real days that somebody also played for an hour in: how things stand
// at one moment changes with a single tap. s.top = [[second, seconds played, worth], ...], the highest first.
const RECENT = 3 * 86400, PLAYED = 3600, APART = 6 * 3600;
function peak(s) {
  const now = Math.round(valueOf(s)), top = (s.top || []).filter(([t, play, worth]) => worth > now && (s.t - t < RECENT || s.tot.play - play < PLAYED));
  s.top = top.length && s.t - top[top.length - 1][0] < APART ? top : [...top, [s.t, s.tot.play, now]];
}
export const fairOf = (s) => Math.max(valueOf(s), ...(s.top || []).map((x) => x[2]));
export const fortune = (s) => purseOf(s.me) + wealth(s.me) + s.own * valueOf(s); // everything the founder has: their own account, their things, their part of the company
export const runRate = (s) => calm(s).rev * 24 * YEAR;

// ---- seconds go by ---------------------------------------------------------------------------------------------------------------
export const working = (s) => s.team[0] > 0 || !!s.left?.[0]; // before the first hire you serve everybody yourself; a place that has opened stays open when somebody is let go
export const RUSH = { need: 100, tap: 3, lasts: 15, rest: 30, mult: 2 };
export const QUEUE = 6;

const books = (s, k, v) => { s.today[k] = (s.today[k] || 0) + v; };
// How much of the cash the company has not earned: money from the fund, a loan, the founder's own, levels sold back. Only what it has earned is ever paid out
// (payable). Whatever is spent uses this up first. A startup from before this was counted: what its rounds have put in the bank, and an open loan.
export const outsideOf = (s) => s.outside ?? Math.max(0, Math.min(s.cash, s.rounds.reduce((n, r) => n + r[0] * FREE, 0) + (s.loan?.owe || 0)));
const goes = (s, n) => { s.outside = Math.max(0, outsideOf(s) - n); s.cash -= n; };
const comes = (s, n) => { const had = outsideOf(s); s.cash += n; s.outside = Math.max(0, Math.min(s.cash, had + n)); };
function earn(s, r, hours) { // the sales of so much time
  books(s, REV, r.rev * hours); books(s, COGS, r.cogs * hours);
  s.tot.rev += r.rev * hours; s.tot.served += r.served * hours;
  s.cash += r.gross * hours;
}
function pays(s, r, hours) { // the bills of so much time, all of them: the account may go below zero
  books(s, PAY, r.pay * hours); books(s, RENT, r.rent * hours); books(s, ADS, r.ads * hours); books(s, FEE, r.fee * hours);
  if (s.loan) { s.loan.owe -= r.fee * hours; if (s.loan.owe <= 0.5) { s.loan = null; touched(s); } }
  if (r.tax) { books(s, TAX, r.tax * hours); s.tot.tax = (s.tot.tax || 0) + r.tax * hours; }
  goes(s, (r.pay + r.rent + r.ads + r.fee + r.tax) * hours);
}
// What eats the profit, the worst first: [{ id, hour: so many S bills an hour, i: which one }]. For the warning, for the books, and to tell somebody why it went wrong.
export function leaks(s) {
  const r = calm(s), out = [], add = (id, hour, i) => { if (hour > r.gross * 0.03) out.push({ id, hour: Math.round(hour), i }); };
  r.lines.forEach((l, i) => l && add("empty", l.idle, i)); // more than anybody needs
  s.chan.forEach((n, j) => n && !s.off.includes(j) && add("ads", gainOf(s, (c) => { c.off.push(j); }), j)); // campaigns that cost more than they bring
  s.team.forEach((n, h) => n && add("team", gainOf(s, (c) => { c.team[h] = 0; }), h)); // and people who do
  const [net, k] = PRICES.map((_, i) => [rates({ ...s, price: i }, 1, false).net, i]).reduce((a, b) => (b[0] > a[0] ? b : a));
  add("price", net - r.net, k);
  add("loan", r.fee);
  add("trouble", r.net - rates(s).net); // issues, calamities, and what was decided
  add("spent", (s.today[CAPEX] + s.days.slice(-2).reduce((n, d) => n + d[1 + CAPEX], 0)) / 48); // new things in the last days, instead of a reserve
  return out.sort((a, b) => b.hour - a.hour);
}
const back = (s) => { const n = s.held || 0; s.held = 0; s.cash += n; books(s, MORE, n); return n; }; // what was set aside for a payout
// A company that was bought with money nobody had earned (outsideOf the one that paid) carries that sum with it: s.lent = { n, to: which company paid, name }. When it is
// sold, so much goes back there first, still as money nobody has earned. Else the startsy fund's money would be somebody's own after buying a company and selling it.
// What lies in its own bank and was not earned (less what is still to be paid back of a loan) goes to the startsy fund, as `bank`: else selling the company would be a way around payable.
export const afterLent = (s, all) => {
  const bank = Math.max(0, Math.min(Math.round(all), Math.round(Math.min(s.cash, outsideOf(s)) - (s.loan?.owe || 0)))), back = Math.max(0, Math.min(Math.round(all - bank), s.lent?.n || 0));
  return { bank, back, left: all - bank - back };
};
function past(s, over, all) { // a company that is over. all: what is paid out for all of its shares: everybody gets their part, and the founder's goes into their purse
  const { bank, back: lent, left } = afterLent(s, all);
  const part = (x) => Math.max(0, Math.round(left * x)), due = (x) => (over.how === "broke" ? 0 : gainTax(part(x) - (s.paid || 0) * x)), tax = due(s.own), stake = part(s.own) - tax, { day } = clock(s.t); // the tax on what it brought above what it cost
  if (s.held) back(s);
  s.over = { ...over, ...(lent && { back: lent }), ...(bank && { bank }), ...(tax && { tax }), stake, day, pays: [...Object.values(s.crew).map((c) => [c[0], c[2]]), ...(s.holders || [])].map(([id, x]) => [id, part(x) - due(x), ...(due(x) ? [due(x)] : [])]).filter((x) => x[1]) };
  sale(s.me, stake, tax + Math.round(s.tot.tax || 0));
  s.me.exits.push({ name: s.name, biz: s.biz, how: over.how, value: over.value, stake, day });
  earned(s);
  return s.over;
}
export const owes = (s) => Math.round((s.loan?.owe || 0) - s.cash - (s.held || 0)); // the loan, less what is in the bank or set aside: whoever buys the company gets both
// How far below zero S Bank lets the account go: a part of what the company is worth (founder, 2026-12-28: "For bankruptcy 8 hrs is too less"). What it was worth when
// it went below zero (s.red) counts as well, so nobody is bankrupt because the worth has fallen; and never less than the bills of KEEP hours.
export const brinkOf = (s) => Math.round(Math.max(BRINK * Math.max(valueOf(s), s.red || 0), KEEP * billsOf(s)));
function broke(s) { // S Bank closes the account and sells what is left. The debts are paid first, the rest goes to whoever owns the shares
  const worth = Math.round(valueOf(s)), value = Math.round(worth * SALE), debts = owes(s);
  past(s, { how: "broke", worth, value, debts, rep: 0, why: leaks(s).slice(0, 3) }, value - debts);
}

export function step(s) {
  s.t++;
  if (s.over) return s;
  s.tot.play++;
  // What ends or arrives this very second counts from now on. It must come first: a startup that was just loaded knows nothing by heart.
  if (s.boosts.some((b) => b[2] <= s.t)) { s.boosts = s.boosts.filter((b) => b[2] > s.t); touched(s); }
  if (s.deals?.some((d) => d.to <= s.t)) { s.deals = dealsOf(s); touched(s); }
  if (s.papers.some((p) => p[1] === s.t || (p[0] === 2 && taxEnds(s, p) === s.t))) touched(s);
  if (s.bad.some((b) => b.to <= s.t)) { s.bad = s.bad.filter((b) => b.to > s.t); touched(s); } // some things pass by themselves
  if (working(s)) { const r = live(s); earn(s, r, 1 / HOUR); pays(s, r, 1 / HOUR); if (s.auto[0] || s.auto[1]) allows(s, r.net / HOUR); } else s.q = Math.min(QUEUE, s.q + 0.9);
  if (s.heat > 0) s.heat = Math.max(0, s.heat - 1);
  if (s.ev && s.ev[1] <= s.t) { s.ev = null; give(s, [LATE_BY].map(harder(hardOf(s)))); } // nobody decided
  if (!s.ev && s.t >= s.evAt && s.stage >= 2 && !s.before) happens(s);
  if (s.t >= s.badAt) goesWrong(s);
  if (s.drop && s.drop <= s.t) s.drop = 0;
  if (!s.drop && s.t >= s.dropAt && working(s)) { s.drop = s.t + 16; s.dropAt = s.t + 100 + Math.floor(hash(s.seed, s.t, 7) * 80); }
  if (s.t % 3 === 0) for (let h = 0; h < 2; h++) if (s.auto[h]) buyFor(s, h);
  if (s.t % 5 === 0) earned(s);
  if (s.t % 30 === 0) peak(s);
  if ((s.t + OPENS) % DAY === 0) close(s, clock(s.t).day - 1);
  if (s.cash >= 0) s.red = 0; else { s.red ||= Math.max(1, Math.round(valueOf(s))); if (-s.cash >= brinkOf(s)) broke(s); }
  return s;
}
// How hard the decisions are (Admin -> World -> Decisions): the owner's dial, 0.5 to 2. What an answer costs and what goes wrong counts so many times as
// much, and a gamble works less often; what an answer brings stays. At 1 everything is as it is written in events.js.
const hardOf = (s) => around(s).hard ?? 1;
const harder = (x) => (d) => {
  if (x === 1) return d;
  if (d[0] === "secs") return d[1] < 0 ? ["secs", d[1] * x] : d;
  const [, kind, m, ...rest] = d, bad = kind === "star" ? m < 0 : kind === "cogs" || kind === "bills" ? m > 1 : m < 1;
  return bad ? ["boost", kind, kind === "star" ? m * x : Math.max(0.2, 1 + (m - 1) * x), ...rest] : d;
};
export function answersTo(s, i, x = hardOf(s)) { // the answers to question i, as hard as they are now
  return EVENTS[i].options.map((o) => (x === 1 ? o : { ...o, ...(o.costs && { costs: o.costs * x }), ...(o.odds && { odds: Math.min(0.95, o.odds * (1.2 - 0.2 * x)) }), does: o.does.map(harder(x)), ...(o.else && { else: o.else.map(harder(x)) }) }));
}
const LATE_BY = ["boost", "star", -0.3, 8 * HOUR, "late"]; // a question that nobody answers costs trust
function close(s, day) { // midnight: the books of the day, and of the month after thirty days
  const row = s.today.map(Math.round);
  s.days.push([day, ...row]);
  if (s.days.length > 14) s.days.shift();
  for (let i = 0; i < row.length; i++) s.month[i] = (s.month[i] || 0) + row[i];
  s.today = zero();
  if (day % MONTH === 0) { s.months.push([day / MONTH, ...s.month]); if (s.months.length > 12) s.months.shift(); s.month = zero(); }
}
export const netOf = (b) => b[REV] - b[COGS] - b[PAY] - b[RENT] - b[ADS] - b[FEE] - (b[TAX] || 0); // a day or a month without its number in front

function happens(s) {
  const fits = EVENTS.map((e, i) => i).filter((i) => { const e = EVENTS[i]; return (e.from || 0) <= s.stage && (e.to ?? 99) >= s.stage && (!e.biz || e.biz === s.biz) && !s.evs.includes(i); });
  if (!fits.length) { s.evs = s.evs.slice(-4); s.evAt = s.t + 5; return; }
  const own = fits.filter((i) => EVENTS[i].biz), pool = own.length && hash(s.seed, s.t, 3) < 0.4 ? own : fits;
  const i = pool[Math.floor(hash(s.seed, s.t, 4) * pool.length)];
  s.ev = [i, s.t + 90, s.t];
  s.evs = [...s.evs, i].slice(-12);
  s.evAt = s.t + 200 + Math.floor(hash(s.seed, s.t, 5) * 120);
}

// Something breaks, somebody leaves, a letter from the court: an issue stays until it is repaired or over. how: what the owner of
// startsy wrote about it, when it came from there.
export function strike(s, k, how = {}) {
  const I = ISSUE[k];
  if (!I || s.bad.length >= 3 || s.bad.some((b) => b.k === k)) return null;
  const b = { k, at: s.t, to: s.t + I.lasts, left: I.work, ...(how.title && { title: how.title }), ...(how.text && { text: how.text }) };
  if (I.takes && !s.safe) { b.took = Math.round(clamp(worthOf(s, I.takes), 0, Math.max(0, s.cash))); goes(s, b.took); books(s, MORE, -b.took); }
  s.bad = [...s.bad, b]; touched(s);
  return b;
}
function goesWrong(s) { // by itself, every so many minutes of play
  const often = around(s).issues;
  s.badAt = s.t + (often > 0 ? Math.floor((EVERY[0] + hash(s.seed, s.t, 31) * EVERY[1]) / often / layer(s).trouble) : 60);
  const can = ISSUES.filter((x) => x.from <= s.stage && !s.bads.includes(x.id));
  if (!(often > 0) || !working(s) || !can.length || s.stage < 2) return;
  const k = can[Math.floor(hash(s.seed, s.t, 32) * can.length)].id;
  s.bads = [...s.bads, k].slice(-4); // not the same again soon
  if (hash(s.seed, s.t, 33) >= 1 - (1 - guard(s, k)) * dealt(s, "calm")) strike(s, k);
}
export const repairCost = (s, k) => Math.round(worthOf(s, ISSUE[k].pay) * (s.safe ? 1 - COVER.pays : 1));

// What something gives: from goals, events, letters. "secs" is so many seconds of your own gross profit, so it is worth something at every size.
export const worthOf = (s, secs) => Math.max(20, Math.round((calm(s).gross * secs) / HOUR));
// What a list of effects brings in all until the last of them has passed: { later: so many S bills more or less of net profit, secs }. Cash that comes at once is not in it.
export function bringsOf(s, list) {
  const lifts = (list || []).filter((d) => d[0] === "boost"), net = (l) => rates({ ...s, boosts: l.map((d) => [d[1], d[2], Infinity, ""]) }).net, usual = net([]);
  let secs = 0, later = 0;
  for (const to of [...new Set(lifts.map((d) => d[3]))].sort((a, b) => a - b)) { later += ((net(lifts.filter((d) => d[3] >= to)) - usual) * (to - secs)) / HOUR; secs = to; }
  return { later: Math.round(later), secs };
}
export const harmOf = (s, hits, secs) => -bringsOf(s, hits.map(([k, v]) => ["boost", k, k === "star" ? -v : 1 / v, secs])).later; // what something that is going on already brings (or costs, below zero) from now until it is over
export function give(s, list) {
  let cash = 0, lent = 0; // lent: not earned
  for (const d of list || []) {
    if (d[0] === "secs") { const n = worthOf(s, Math.abs(d[1])); cash += d[1] < 0 ? -n : n; }
    else if (d[0] === "cash") cash += d[1];
    else if (d[0] === "boost") s.boosts.push([d[1], d[2], s.t + d[3], d[4] || "", ...(d[5] ? [d[5]] : [])]); // d[5]: the business of a partner, in deals from before there were contracts
    else if (d[0] === "friend") s.me.friends = Math.min(50, s.me.friends + 1);
    else if (d[0] === "deal") { s.tot.deals++; if (d[1]) s.tot.fits++; } // d[1]: one of the two makes what the other needs
    else if (d[0] === "contract") s.deals = [...dealsOf(s).filter((x) => x.id !== d[1].id), { ...d[1], from: s.t, to: s.t + d[1].days * DAY }];
    else if (d[0] === "cheer") s.tot.cheers++;
    else if (d[0] === "fund") { lent += d[1]; thin(s, d[2]); } // how the fund paid until 2026-12-27
    else if (d[0] === "round") { const [, sum, part, use, value] = d; lent += sum * FREE; thin(s, part); s.rounds.push([sum, part, value, clock(s.t).day, use, liftOf(sum, value)]); s.boosts.push(["want", 1.5, s.t + 90, "news"]); } // everybody writes about it
    else if (d[0] === "sold") past(s, { how: d[2] || "fund", value: d[1], rep: named(s, grew(s, d[1])), ...(d[3] && { by: d[3] }), ...(d[4] && { own: true }) }, d[1] - owes(s)); // the fund has bought all of it, or another founder (d[4]: with their own money)
    else if (d[0] === "firm") { const [, id, name, biz, city, gross, sum, lent = sum, own] = d; if (own) { s.me.purse = purseOf(s.me) - sum; continue; } s.firms = [...(s.firms || []), [id, name, biz, city, gross, sum, s.t]]; s.outside = Math.max(0, Math.min(s.cash - sum, outsideOf(s) - lent)); s.cash -= sum; books(s, CAPEX, sum); } // a company this one has bought. lent: how much of the price was not earned, as the server saw it when they agreed. own: the founder has paid it themselves
    else if (d[0] === "back") lent += d[1]; // one that was bought with money nobody had earned has been sold
    else if (d[0] === "stake") { // a part changes hands, paid from somebody's own account: [, whose it was (null: the startsy fund), how much of the company, for how much, who has bought it (nothing: the founder)]. The server passes the money on (parts)
      const [, id, part, price, buyer] = d, old = id && s.holders?.find((x) => x[0] === id), rest = id ? part - Math.min(part, old?.[1] || 0) : 0, h = id && crewOf(s, id);
      if (old) { old[1] -= part - rest; s.holders = s.holders.filter((x) => x[1] > 1e-9); }
      if (h !== undefined && h !== null && rest > 0) { const c = s.crew[h]; s.crew[h] = [c[0], c[1], c[2] - rest, c[3] || 0, (c[4] || 0) + rest]; }
      if (buyer) { const x = (s.holders ||= []).find((y) => y[0] === buyer); if (x) x[1] += part; else s.holders.push([buyer, part]); } else { s.own += part; s.me.purse = purseOf(s.me) - price; }
      if (id && price) s.parts = { ...s.parts, [id]: (s.parts?.[id] || 0) + price };
    }
    else if (d[0] === "purse") sale(s.me, d[1], d[2] || 0); // d[2]: the tax that was kept back
    else if (d[0] === "paid") paidOut(s.me, d[1]); // a dividend, before tax
    else if (d[0] === "thing") s.me.things = [...(s.me.things || []), d[1]]; // a present, or one that came back
    else if (d[0] === "hire") { const [, h, id, part] = d, share = Math.min(part, s.own * 0.99); s.own -= share; s.team[h] ||= s.left?.[h] || 1; s.crew[h] = [id, s.t, share]; delete s.staff[h]; } // a co-founder takes over, and nothing that was learned is lost
    else if (d[0] === "quit") { // whoever leaves keeps what they have earned of their part, the rest goes back to the founder
      const h = d[1], [id, , part] = s.crew[h], share = vested(s, h), old = (s.holders ||= []).find((x) => x[0] === id);
      s.own += part - share;
      if (old) old[1] += share; else if (share) s.holders.push([id, share]);
      delete s.crew[h]; empty(s, h, d[2]);
    }
  }
  cash = Math.round(cash); lent = Math.round(lent);
  if (cash < 0) goes(s, -cash); else s.cash += cash;
  if (lent) comes(s, lent);
  books(s, MORE, cash + lent);
  touched(s);
  return cash + lent;
}

const thin = (s, part) => { s.own *= 1 - part; for (const c of Object.values(s.crew)) { c[2] *= 1 - part; if (c[4]) c[4] *= 1 - part; } for (const x of s.holders || []) x[1] *= 1 - part; }; // new shares are made: everybody's part gets smaller
export const empty = (s, h, level = afterSwap(s.team[h])) => { s.left = { ...s.left, [h]: level }; s.team[h] = 0; delete s.staff[h]; if (h < 2) s.auto[h] = 0; }; // the job is open again, and whoever comes next finds some notes
const grew = (s, value) => Math.max(0, value - (s.paid || 0)) * s.own; // paid: what a company was bought for. Only what was made of it since is the founder's work, else two friends could sell one back and forth and be famous
const named = (s, stake) => { const rep = repFor(stake); s.me.rep += rep; return rep; };

// ---- what can be bought: for the pages, the department heads and the simulated players -------------------------------------------------
const LADDER = { line: LINES, chan: CHANNELS, team: HEADS };
export const searchCost = (s, h) => (s.old?.includes(h) ? 0 : Math.max(HEADS[h].cost, STAGES[s.stage].gives * SEARCH)); // finding somebody: the bigger the company, the dearer. old: since.js, startsy pays
export const levelCost = (s, kind, i, n = 1) => (kind !== "team" ? price(LADDER[kind][i], s[kind][i], n) : s.team[i] ? Math.ceil(price(HEADS[i], s.team[i], n) * personOf(s, i).learns * dealt(s, "train")) : searchCost(s, i));
export function most(s, kind, i) { // how many levels the cash is good for
  let n = 1;
  while (n < 200 && s[kind][i] + n < MAX_LEVEL && levelCost(s, kind, i, n + 1) <= s.cash) n++;
  return n;
}
export const noticePay = (s, h) => Math.ceil(wageOf(s, h) * NOTICE);
export const afterSwap = (level) => Math.ceil(level * 0.8); // a part of what was learned goes with whoever goes
export const resale = (s, i, n) => Math.floor(price(LINES[i], s.line[i] - n, n) * RESALE);
export const cityCost = (s, id, way = 0) => Math.ceil(BRANCH * pow(BRANCH_GROW, (way === BACK ? s.at.indexOf(id) : s.at.length) - 1) * CITY[id].size * ENTRY[way].cost);
export function growCost(s, id) {
  const gross = s.days.slice(-3).reduce((most, d) => Math.max(most, (d[1 + REV] - d[1 + COGS]) / 24), calm(s).gross), i = s.at.indexOf(id), level = grownIn(s, id);
  const adds = (weight(s, id, i) / (1 + (i ? GROWS.AWAY : GROWS.HOME) * level)) * (i ? GROWS.AWAY : GROWS.HOME);
  return Math.ceil((gross * GROWS.HOURS * adds * pow(GROWS.STEP, level)) / crowd(s).W);
}
export const canGrow = (s, id) => s.at.length > 1 && s.at.includes(id) && !s.franchise?.includes(id) && grownIn(s, id) < GROWS.MOST; // from the second city on; a franchise is bought back first
const grow = (s, id) => { s.grown = { ...s.grown, [id]: grownIn(s, id) + 1 }; s.at = [...s.at]; };
export function growth(s, id) { // what one more step there would bring an hour
  const c = copy(s), at = (x) => origins(x).find((o) => o.city === id), was = at(s);
  grow(c, id);
  const now = at(c);
  return { want: now.want - was.want, rev: now.rev - was.rev, net: calm(c).net - calm(s).net };
}
export const opener = (s, id) => partnersOf(s).find((d) => d.city === id); // a partner who is at home there
const copy = (s) => ({ ...s, line: [...s.line], chan: [...s.chan], off: [...s.off], team: [...s.team], ups: [...s.ups] });
export function gainOf(s, change) { // how much more net profit an hour this would bring
  const c = copy(s);
  change(c);
  return rates(c, 1, false).net - calm(s).net;
}
export const upgradeOpen = (s, k) => { const d = UPGRADES[k].does; return !s.ups.includes(k) && (d[0] !== "line" || s.line[d[1]] > 0) && UPGRADES.every((u, i) => i >= k - 2 || s.ups.includes(i) || (u.does[0] === "line" && !s.line[u.does[1]])); }; // the next few, never the whole ladder at once

// Everything that could be bought now or soon, the quickest to pay itself back first: { do: the action, cost, gain, back (hours) }
export function advice(s, reachable = Infinity) {
  const out = [], add = (doing, cost, change) => { if (cost > reachable) return; const gain = gainOf(s, change); if (gain > 0) out.push({ do: doing, cost, gain, back: cost / gain }); };
  for (let i = 0; i < LINES.length; i++) {
    add(["line", i, 1], levelCost(s, "line", i), (c) => { c.line[i]++; });
    const d = nextDouble(s.line[i]), n = d - s.line[i];
    if (s.line[i] && n > 1 && n <= 12) add(["line", i, n], levelCost(s, "line", i, n), (c) => { c.line[i] += n; });
  }
  for (let j = 0; j < CHANNELS.length; j++) if (!s.off.includes(j)) {
    add(["chan", j, 1], levelCost(s, "chan", j), (c) => { c.chan[j]++; });
    const d = nextDouble(s.chan[j]), n = d - s.chan[j];
    if (s.chan[j] && n > 1 && n <= 12) add(["chan", j, n], levelCost(s, "chan", j, n), (c) => { c.chan[j] += n; });
  }
  for (let h = 0; h < HEADS.length; h++) add(["head", h, 1], levelCost(s, "team", h), (c) => { c.team[h]++; });
  for (let k = 0; k < UPGRADES.length; k++) if (upgradeOpen(s, k)) {
    if (UPGRADES[k].does[0] !== "tap") add(["up", k], UPGRADES[k].cost, (c) => { c.ups.push(k); });
    else if (UPGRADES[k].cost <= reachable) { const gain = calm(s).gross * 0.2; out.push({ do: ["up", k], cost: UPGRADES[k].cost, gain, back: UPGRADES[k].cost / gain }); } // what a few taps now and then are worth
  }
  const into = (id, way) => add(["city", id, way], cityCost(s, id, way), (x) => enter(x, id, way));
  if (paperDone(s, 1)) for (const { id } of CITIES) if (!s.at.includes(id)) into(id, opener(s, id) ? PARTNER : 0); else if (s.franchise?.includes(id)) into(id, BACK);
  for (const id of s.at) if (canGrow(s, id)) add(["grow", id], growCost(s, id), (x) => grow(x, id));
  return out.sort((a, b) => a.back - b.back || a.cost - b.cost);
}
// What the heads with a free hand may spend: a part of the profit as it comes in, never what came all at once (founder, 2026-12-28: "Btw I didn't receive 10cr":
// they had spent it within seconds), and the bills of KEEP hours always stay in the bank.
const allows = (s, net) => { s.budget = clamp((s.budget || 0) + Math.max(0, net) * SPENDS, 0, Math.max(0, s.cash - KEEP * billsOf(s))); };
function buyFor(s, h) { // such a head buys what pays back soonest
  const kind = h === 0 ? "line" : "chan";
  let best = null;
  for (let i = 0; i < s[kind].length; i++) {
    if (!s[kind][i] || (kind === "chan" && s.off.includes(i))) continue;
    const cost = levelCost(s, kind, i);
    if (cost > (s.budget || 0)) continue;
    const gain = gainOf(s, (c) => { c[kind][i]++; });
    if (gain > 0 && (!best || cost / gain < best[0])) best = [cost / gain, i];
  }
  if (!best) return;
  const i = best[1], cost = levelCost(s, kind, i), [, , n, paid] = s.bought?.find((x) => x[0] === h && x[1] === i && s.t - x[4] < DAY) || [h, i, 0, 0];
  if (!ACTS[kind](s, i, 1)) return;
  s.budget -= cost;
  s.bought = [[h, i, n + 1, paid + cost, s.t], ...(s.bought || []).filter((x) => x[0] !== h || x[1] !== i)].slice(0, 8); // for the pages: what, how many levels, for how much, when
}

// ---- goals and badges ----------------------------------------------------------------------------------------------------------------
const HAVE = {
  tap: (s) => s.tot.taps, line: (s, v) => s.line[v[0]], chan: (s, v) => s.chan[v[0]], head: (s, v) => s.team[v[0]], net: (s) => Math.max(0, calm(s).net), run: runRate, star: (s) => Math.round(calm(s).star * 10) / 10, want: (s) => calm(s).want,
  paper: (s, v) => (paperDone(s, v) ? 1 : 0), round: (s, v) => (s.rounds.length > v || s.asked === s.stage ? 1 : 0), cities: (s) => s.at.length, value: valueOf,
  heads: (s) => sum(s.team), cash: (s) => s.cash, chans: (s) => s.chan.filter((n) => n > 0).length, lines: (s) => s.line.filter((n) => n > 0).length, level: (s) => Math.max(...s.line), events: (s) => s.tot.events, drops: (s) => s.tot.drops, rushes: (s) => s.tot.rushes,
  papers: (s) => s.papers.filter((p) => p[1] <= s.t).length, streak: (s) => s.me.gift[1], fixed: (s) => s.tot.fixed, visits: (s) => s.tot.visits, cheers: (s) => s.tot.cheers, deals: (s) => s.tot.deals, fits: (s) => s.tot.fits, friends: (s) => s.me.friends, exits: (s) => s.me.exits.filter((x) => x.how !== "broke" && x.value >= 1e7).length, thing: (s, [kind]) => (s.me.things || []).map((x) => thing(x[0])).filter((x) => (kind === "wheels" ? drives(x) : x?.kind === kind)).length, set: (s, [kind]) => new Set((s.me.things || []).filter((x) => thing(x[0])?.kind === kind).map((x) => x[0])).size, things: (s) => (s.me.things || []).length, given: (s) => s.me.given || 0, taxes: (s) => (s.me.tax || 0) + (s.tot.tax || 0), worth: fortune, again: (s) => (s.stage > 2 && s.me.exits.some((x) => x.how === "broke") ? 1 : 0),
};
export function goalOf(s, g) { // how far a goal is: { kind, v, have, need, done }
  const kind = Object.keys(g).find((k) => HAVE[k]), v = g[kind], have = HAVE[kind](s, v), need = Array.isArray(v) ? v[1] : kind === "paper" || kind === "round" ? 1 : v;
  return { kind, v, have, need, done: have >= need - 1e-9 };
}
function earned(s) { // new badges
  for (const b of BADGES) if (!s.me.badges.includes(b.id) && goalOf(s, b).done) { s.me.badges.push(b.id); touched(s); }
}

// ---- the startsy fund and the bank ---------------------------------------------------------------------------------------------------
export const roundOf = (s) => Math.min(ROUNDS.length - 1, Math.max(s.rounds.length, s.stage - 3)); // which round would be next
export const billsOf = (s) => { const r = calm(s); return r.pay + r.rent + r.ads + r.fee; }; // an hour
export const KEEP = 8; // the hours of bills that stay in the company
export const payable = (s) => (working(s) ? Math.max(0, Math.floor(s.cash - Math.max(KEEP * billsOf(s), outsideOf(s)))) : 0);
export const loanSum = (s) => { const b = around(s).bank; return b.open ? Math.floor((Math.max(0, calm(s).net) * b.hours) / 1000) * 1000 : 0; };

// ---- the player does something: null when it can't be done, else what happened -----------------------------------------------------------
const spend = (s, n) => { if (!(n >= 0) || s.cash < n) return false; goes(s, n); books(s, CAPEX, n); s.tot.spent += n; return true; };
const whole = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
export const MOVE = { rest: DAY, lasts: 45, mult: 2.5 };
export const AUTO_FROM = 15; // the level at which a head may buy without asking
const solved = (s, k) => { s.bad = s.bad.filter((b) => b.k !== k); s.tot.fixed++; touched(s); };

const levels = (kind) => (s, i, n) => {
  if (!whole(i, 0, LADDER[kind].length - 1) || !whole(n, 1, 200) || s[kind][i] + n > MAX_LEVEL || !spend(s, levelCost(s, kind, i, n))) return null;
  const was = s[kind][i];
  s[kind][i] += n; touched(s);
  return { level: s[kind][i], opened: !was, doubled: was > 0 && doubled(s[kind][i]) > doubled(was) };
};
const ACTS = {
  tap(s, n, all) { // at most once a second, with all the taps of that second. all: with real builders several people tap, and the server counts for each of them
    if (!whole(n, 1, all ? 999 : 12) || (!all && s.tapAt === s.t)) return null;
    s.tapAt = s.t;
    const r = live(s);
    let each = r.basket * r.tap, k = n, rush = false;
    if (!working(s)) { k = Math.min(n, Math.floor(s.q)); if (!k) return { cash: 0 }; s.q -= k; each *= s.line[0]; } // everybody in the queue is served by hand; a bigger pot serves more at once
    else {
      each = Math.max(each, (r.gross * 0.1 * r.tap) / HOUR);
      if (s.t >= s.coolUntil) { s.heat += RUSH.tap * n; if (s.heat >= RUSH.need) { rush = true; s.heat = 0; s.coolUntil = s.t + RUSH.lasts + RUSH.rest; s.tot.rushes++; } }
    }
    const cash = each * k, more = r.rev / Math.max(1, r.gross);
    s.tot.taps += k; s.tot.served += k; s.tot.rev += cash * more; s.cash += cash;
    books(s, REV, cash * more); books(s, COGS, cash * (more - 1));
    if (rush) { s.boosts.push(["all", RUSH.mult, s.t + RUSH.lasts, "rush"]); touched(s); }
    return { cash, served: k, rush };
  },
  line: levels("line"),
  chan: levels("chan"),
  head(s, h, n) { // somebody is hired, and only then it shows who they are; or whoever has the job is trained
    const first = !s.team[h];
    if (!whole(h, 0, HEADS.length - 1) || (first && n !== 1)) return null;
    const r = levels("team")(s, h, n);
    if (r && first) { meets(s, h); s.team[h] = s.left?.[h] || 1; s.old = s.old?.filter((x) => x !== h); touched(s); } // the one before has left some notes
    return r && { level: s.team[h], hired: first };
  },
  fire(s, h) { // somebody is let go, and the job is open again
    if (!whole(h, 0, HEADS.length - 1) || !s.team[h] || s.crew[h]) return null;
    const cost = noticePay(s, h); // also when there is no money left: a bill like the others
    goes(s, cost); books(s, PAY, cost); empty(s, h); touched(s);
    return { gone: h };
  },
  less(s, i, n) { // a part of a product is sold again: less to pay for every hour
    if (!whole(i, 0, LINES.length - 1) || !whole(n, 1, MAX_LEVEL) || s.line[i] <= n) return null;
    const cash = resale(s, i, n);
    s.line[i] -= n; comes(s, cash); books(s, CAPEX, -cash); touched(s);
    return { cash, level: s.line[i] };
  },
  pause(s, j) { // a campaign that costs more than it brings can rest
    if (!whole(j, 0, CHANNELS.length - 1) || !s.chan[j]) return null;
    s.off = s.off.includes(j) ? s.off.filter((x) => x !== j) : [...s.off, j]; touched(s);
    return { paused: s.off.includes(j) };
  },
  up(s, k) {
    if (!whole(k, 0, UPGRADES.length - 1) || !upgradeOpen(s, k) || !spend(s, UPGRADES[k].cost)) return null;
    s.ups.push(k); touched(s);
    return { up: k };
  },
  price(s, k) { if (!whole(k, 0, PRICES.length - 1) || k === s.price) return null; s.price = k; touched(s); return { price: k }; },
  paper(s, k) {
    if (!whole(k, 0, PAPERS.length - 1) || s.papers.some((p) => p[0] === k) || !spend(s, PAPERS[k].cost)) return null;
    s.papers.push([k, s.t + PAPERS[k].secs]); touched(s);
    return { paper: k };
  },
  city(s, id, way = 0) { // way: one of ENTRY
    if (!Object.hasOwn(CITY, id) || !whole(way, 0, BACK) || s.at.includes(id) !== (way === BACK) || (way === BACK && !s.franchise?.includes(id)) || (way === PARTNER && !opener(s, id))) return null;
    if (!paperDone(s, 1) || !spend(s, cityCost(s, id, way))) return null;
    enter(s, id, way); touched(s);
    return { city: id };
  },
  grow(s, id) {
    if (!Object.hasOwn(CITY, id) || !canGrow(s, id) || !spend(s, growCost(s, id))) return null;
    grow(s, id); touched(s);
    return { grown: grownIn(s, id) };
  },
  office(s) {
    const O = OFFICE[s.office + 1];
    if (!O || !spend(s, O.cost)) return null;
    s.office++;
    return { office: s.office };
  },
  goal(s, i) {
    const S = STAGES[s.stage];
    if (!whole(i, 0, S.goals.length - 1) || s.done.includes(i) || !goalOf(s, S.goals[i]).done) return null;
    s.done.push(i);
    s.cash += S.gives; books(s, MORE, S.gives);
    return { cash: S.gives, all: s.done.length === S.goals.length };
  },
  stage(s) { // every goal of the stage is claimed: on to the next
    if (s.stage >= STAGES.length - 1 || s.done.length < STAGES[s.stage].goals.length) return null;
    s.stage++; s.done = [];
    s.boosts.push(["all", 2, s.t + 60, "stage"]); touched(s);
    return { stage: s.stage };
  },
  ask(s) { // the startsy fund is asked for the next round (services/world/letters.js). That is all a goal needs: the answer takes a person, and nobody has to stand still until then
    if (s.rounds.length >= ROUNDS.length || !paperDone(s, 0)) return null;
    s.asked = s.stage;
    return { asked: roundOf(s) };
  },
  loan(s) {
    const n = loanSum(s), { fee, days } = around(s).bank;
    if (s.loan || n < 1000) return null;
    const owe = Math.round(n * (1 + fee));
    s.loan = { sum: n, owe, edi: owe / days }; comes(s, n); books(s, MORE, n); touched(s);
    return { cash: n };
  },
  repay(s) { if (!s.loan) return null; const n = Math.ceil(s.loan.owe); if (s.cash < n) return null; goes(s, n); books(s, FEE, n); s.loan = null; touched(s); return { paid: n }; },
  move(s) { // the business's own big day
    if (!working(s) || s.t < s.moveAt) return null;
    s.moveAt = s.t + MOVE.rest;
    s.boosts.push(["want", MOVE.mult, s.t + MOVE.lasts, "move"], ["cap", MOVE.mult, s.t + MOVE.lasts, "move"]); touched(s);
    return { move: true };
  },
  catch(s) {
    const at = s.drop; // what is in it does not depend on the second in which it is caught
    if (!at) return null;
    s.drop = 0; s.tot.drops++;
    if (hash(s.seed, at, 11) < 0.35) { give(s, [["boost", "all", 2, 30, "gift"]]); return { boost: true }; }
    return { cash: give(s, [["secs", 10 + Math.floor(hash(s.seed, at, 12) * 15)]]) };
  },
  ev(s, k) {
    const e = s.ev && whole(k, 0, 3) && answersTo(s, s.ev[0])[k];
    if (!e) return null;
    const cost = e.costs ? worthOf(s, e.costs) : 0;
    if (cost && !spend(s, cost)) return null;
    const lucky = e.odds === undefined || hash(s.seed, s.ev[2], 20 + k) < e.odds;
    s.ev = null; s.tot.events++; touched(s);
    const does = lucky ? e.does : e.else, { later, secs } = bringsOf(s, does), cash = give(s, does);
    return { cash, cost, later, secs, total: cash - cost + later, lucky, say: lucky ? e.say : e.bad };
  },
  env(s, E) { // how things are around the startups has changed. The server only lets the true state through (services/world/economy.js)
    if (!E || !(E.n > around(s).n) || !Array.isArray(E.now)) return null;
    s.env = E; touched(s);
    const began = [];
    for (const c of E.now) if (c.kind === "issue" && !s.had.includes(c.id) && s.stage >= 1 && (c.at === s.biz || c.at.length === 24 || s.at.some((x) => isIn(c.at, x)))) { s.had = [...s.had.slice(-29), c.id]; const b = strike(s, c.what, c); if (b) began.push(b.k); }
    return { env: E.n, began };
  },
  mend(s, k, n, all) { // repaired by hand: counted like serving, once a second with all the taps of that second
    const b = s.bad.find((x) => x.k === k);
    if (!b || !whole(n, 1, all ? 999 : 12) || (!all && s.mendAt === s.t)) return null;
    s.mendAt = s.t;
    b.left -= n;
    if (b.left <= 0) solved(s, k);
    return { left: Math.max(0, b.left) };
  },
  call(s, k) { // somebody is paid for it
    if (!s.bad.some((x) => x.k === k)) return null;
    const cost = repairCost(s, k);
    if (!spend(s, cost)) return null;
    solved(s, k);
    return { cost };
  },
  ease(s, id) { // something is done against a calamity: half of the damage
    const c = calamities(s).find((x) => x.id === id);
    if (!c || c.eased || !c.hits.some(([kind, v]) => hurts(kind, v)) || !spend(s, worthOf(s, EASE))) return null;
    s.had = [...s.had.slice(-29), "e" + id]; touched(s);
    return { eased: id };
  },
  take(s, sum) { // a dividend: everybody who owns a part of the company gets their part. The server passes on what is not the founder's (services/world/crew.js), and with co-founders only it does this (payouts.js)
    const n = s.held || (whole(sum, 1, 1e18) ? Math.min(sum, payable(s)) : 0), all = Math.floor(n * s.own); // what was set aside is paid, all of it
    if (n < 1) return null;
    if (s.held) s.held = 0; else { s.cash -= n; books(s, MORE, -n); }
    const { got: mine, tax } = paidOut(s.me, all);
    for (const [id, part] of [...Object.values(s.crew).map((c) => [c[0], c[2]]), ...(s.holders || [])]) { const sum = Math.floor(n * part); if (sum) s.owed = { ...s.owed, [id]: (s.owed?.[id] || 0) + sum }; }
    touched(s);
    return { taken: n, mine, tax };
  },
  hold(s, sum) { // the money of a payout is set aside while the co-founders answer: nothing can spend it. Only the server does this, and what comes next: take or free
    if (s.held || !Object.keys(s.crew).length || !whole(sum, 1, payable(s))) return null;
    s.held = sum; s.cash -= sum; books(s, MORE, -sum); touched(s);
    return { held: sum };
  },
  free(s) { if (!s.held) return null; const n = back(s); touched(s); return { back: n }; }, // nobody is paid: it is the company's again
  put(s) { // the founder's own money, only to save the company: nobody buys their way up
    const n = Math.min(Math.floor(purseOf(s.me)), Math.ceil(KEEP * billsOf(s) - s.cash));
    if (s.cash >= 0 || n < 1) return null;
    s.me.purse = purseOf(s.me) - n; comes(s, n); books(s, MORE, n); touched(s);
    return { put: n };
  },
  buy: (s, ...what) => buy(s.me, ...what), sell: (s, i) => sell(s.me, i), // things for the founder (life.js)
  send(s, i, to, day) { const r = send(s.me, i, to, day); if (r) s.gave = [...(s.gave || []), [to, r.sent]]; return r; }, // the server takes it there
  safe(s, on) { if (!!on === !!s.safe) return null; s.safe = on ? 1 : 0; touched(s); return { safe: s.safe }; },
  auto(s, h, on) { if (!whole(h, 0, 1) || s.team[h] < AUTO_FROM) return null; s.auto[h] = on ? 1 : 0; if (!s.auto[0] && !s.auto[1]) s.budget = 0; return { auto: s.auto[h] }; },
  gift(s, day) { // the daily gift. The day is India's real day: the server checks that it is today.
    const [last, streak] = s.me.gift;
    if (!Number.isInteger(day) || day <= last || s.stage < GIFT_FROM) return null;
    s.me.gift = [day, day === last + 1 ? streak + 1 : 1];
    return { streak: s.me.gift[1], cash: give(s, [["secs", GIFTS[Math.min(GIFTS.length, s.me.gift[1]) - 1] * HOUR]]) };
  },
  mail(s, letter) { return Array.isArray(letter?.does) && letter.does.every((d) => d[0] !== "stake" || ((d[4] || purseOf(s.me) >= d[3]) && sellable(s, d[1]) >= d[2] - 1e-9)) ? { cash: give(s, letter.does) } : null; }, // something another player, the fund or startsy sent. The server only lets letters through that it wrote itself
  seen(s, key) { if (key === "again") { s.seen = []; return { seen: key }; } if (typeof key !== "string" || key.length > 24 || s.seen.length > 80 || s.seen.includes(key)) return null; s.seen.push(key); return { seen: key }; },
  visit(s) { s.tot.visits++; return { visits: s.tot.visits }; },
  away(s, secs) { // the player was gone for so many seconds
    if (!whole(secs, 1, 1e8)) return null;
    peak(s);
    const O = OFFICE[s.office], counted = s.team[0] ? Math.min(secs, O.hours * 3600) : 0; // nobody in operations: the doors stay closed until the player is back
    s.drop = 0; s.ev = null; s.heat = 0; s.boosts = s.boosts.filter((b) => b[2] > s.t + secs); // what lasts longer than that goes on
    touched(s);
    const before = s.cash, from = s.t, to = s.t + secs, was = clock(from).day;
    while (s.t < to) { // day by day, so that the books are right, and from one deal that ends to the next: contracts go on
      const next = Math.min(to, s.t + DAY - ((s.t + OPENS) % DAY), ...dealsOf(s).map((d) => d.to)), open = Math.max(0, Math.min(next, from + counted) - s.t), r = open && rates(s, 1, "deals");
      if (open) { const all = (open / HOUR) * O.pace, k = r.net < 0 ? Math.min(all, Math.max(0, s.cash) / -r.net) : all; earn(s, r, k); pays(s, r, k); } // when the money is gone, the team closes the doors and waits
      s.t = next;
      if ((s.t + OPENS) % DAY === 0) close(s, clock(s.t).day - 1);
    }
    s.evAt = s.t + 25; s.dropAt = s.t + 45; s.badAt = s.t + Math.max(60, s.badAt - from);
    s.bad = s.bad.filter((b) => b.to > s.t); s.deals = dealsOf(s);
    touched(s);
    const cash = s.cash - before;
    s.tot.away += cash;
    return { secs, counted, cash, days: clock(s.t).day - was, full: secs > counted };
  },
  exit(s, way) { // the whole company is sold, or its shares go to the S Exchange
    const ipo = way === "ipo";
    if (ipo ? s.stage < STAGES.length - 1 || s.done.length < STAGES[s.stage].goals.length : !working(s)) return null;
    const value = exitValue(s, ipo), left = value - owes(s);
    past(s, { how: ipo ? "ipo" : "sold", value, rep: named(s, Math.min(Math.max(0, afterLent(s, left).left) * s.own, grew(s, value))) }, left);
    return s.over;
  },
};
export const exitValue = (s, ipo) => Math.round(valueOf(s) * (ipo ? 1.4 : s.red ? HURRY : 1)); // whoever has to sell gets less
export const repFor = (stake) => Math.floor(Math.sqrt(stake / 1e7)); // your name grows with what your own shares were worth
export const repOf = (earned) => repFor(earned * 10); // and with what somebody else has paid you

export function act(s, [kind, ...args]) {
  if (s.over || !Object.hasOwn(ACTS, kind)) return null;
  return ACTS[kind](s, ...args);
}

// Plays a list of moves again: each one is [seconds since the one before, kind, ...what it needs]. Ends at the second `to`.
// fix(move) looks at every move first and can say no (null) or put something in (a letter for its number).
export const MOST_STEPS = 3600; // an hour of play at once; whoever was gone for longer was away
export function replay(s, log, to, fix = (move) => move, loose = false) { // loose: a move that can't be done is left out
  let steps = 0;
  const go = (n) => { steps += n; if (!(n >= 0) || steps > MOST_STEPS) return false; for (let i = 0; i < n; i++) step(s); return true; };
  for (const [wait, ...move] of log) {
    if (!whole(wait, 0, MOST_STEPS) || !go(wait)) return false;
    const m = fix(move, s);
    if ((!m || !act(s, m)) && !loose) return false;
  }
  return whole(to, s.t, s.t + MOST_STEPS) && go(to - s.t);
}
// Two copies of a startup that agree on this are the same.
export const mark = (s) => [s.t, Math.round(s.cash), Math.round(outsideOf(s)), s.held || 0, sum(s.line), sum(s.chan), sum(s.team), s.stage, s.done.length, s.at.length, s.ups.length, s.rounds.length, s.tot.deals, s.me.badges.length, s.bad.length, s.tot.fixed].join(".");
