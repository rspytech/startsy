// startsy world: the rules. One startup is a plain object (create), and only two things change it: a second goes by (step) or the
// player does something (act; being away is one of those things). Everything else reads it (calm, live, goalOf, advice ...).
// The website plays with this file at once and the server plays the same moves again before it believes them, so both must always
// get the same result: only + - * / and Math.floor/min/max/round/ceil/sqrt/imul here (Math.pow and the like may differ between
// machines), and never the real time or Math.random. No imports from outside this folder.
import { AIMED, BACK, BRANCH, BRANCH_ADDS, BRANCH_GROW, CHANNELS, DAY, DOUBLE, EMPTY, ENTRY, FEELS, FRANCHISE, HEADS, HEAD_STEP, HOUR, LINES, MARGIN, MONTH, OFFICE, OPENS, PARTNER, PAY_GROW, PRICES, STAFF, UPGRADES, UPKEEP, VERSION, WALKIN, YEAR, YEARS, hash } from "./numbers.js";
import { BADGE, BADGES, EXIT_FROM, FREE, GENEROUS, GIFTS, GIFT_FROM, LIFT, PAPERS, PITCH, ROUNDS, STAGES, USES } from "./path.js";
import { BUSINESSES, FAVOURITE, LAYERS } from "./businesses.js";
import { CITIES, MINDS } from "./cities.js";
import { CALAMITY, COVER, EASE, EVERY, ISSUE, ISSUES, NORMAL, goodsFor, hitsOf, isIn, willOf } from "./economy.js";
import { EVENTS } from "./events.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sum = (a) => a.reduce((n, v) => n + v, 0);
export { hash };
const powers = new Map();
const pow = (g, n) => { let a = powers.get(g); if (!a) powers.set(g, (a = [1])); while (a.length <= n) a.push(a[a.length - 1] * g); return a[n]; };
export const doubled = (level) => { let m = 1; for (const d of DOUBLE) if (level >= d) m *= 2; return m; };
export const nextDouble = (level) => DOUBLE.find((d) => d > level) || null;
const price = (x, level, n) => Math.ceil((x.cost * (pow(x.grow, level + n) - pow(x.grow, level))) / (x.grow - 1)); // the next n levels together
const MAX_LEVEL = 1000;
const zero = () => [0, 0, 0, 0, 0, 0, 0, 0];
export const BOOK = { rev: 0, cogs: 1, pay: 2, rent: 3, ads: 4, fee: 5, capex: 6, more: 7 }; // what each number of a day in the books is
const REV = 0, COGS = 1, PAY = 2, RENT = 3, ADS = 4, FEE = 5, CAPEX = 6, MORE = 7;

export const CITY = Object.fromEntries(CITIES.map((c) => [c.id, c]));

export function create({ biz, name, city, hue = 0, seed = 1, me = {} }) {
  return {
    v: VERSION, biz, name, city, hue, seed, t: 0, cash: 0, q: 5,
    line: [1, 0, 0, 0, 0, 0], chan: CHANNELS.map(() => 0), off: [], team: HEADS.map(() => 0), who: HEADS.map(() => 0), crew: {}, auto: [0, 0], // crew: departments run by a real person: { h: [their id, their part of a usual salary, since, earned so far] }
    ups: [], papers: [], at: [city], franchise: [], price: 2, office: 0, stage: 0, done: [], rounds: [], own: 1, loan: null,
    boosts: [], deals: [], heat: 0, coolUntil: 0, moveAt: 0, ev: null, evAt: 150, evs: [], drop: 0, dropAt: 95, tapAt: -1, mendAt: -1, seen: [],
    env: null, bad: [], badAt: 500, bads: [], had: [], safe: 0, // how things are around it (economy.js), its open issues, insurance
    today: zero(), days: [], month: zero(), months: [],
    tot: { rev: 0, served: 0, taps: 0, events: 0, drops: 0, rushes: 0, visits: 0, cheers: 0, deals: 0, fits: 0, away: 0, spent: 0, play: 0, fixed: 0 }, // play: seconds the player was there
    me: { rep: 0, friends: 0, badges: [], exits: [], gift: [0, 0], ...me },
  };
}

// The clock of a startup: day 1 begins at 8 in the morning.
export const clock = (t) => ({ day: Math.floor((t + OPENS) / DAY) + 1, hour: Math.floor(((t + OPENS) % DAY) / HOUR), minute: (t + OPENS) % HOUR });

// ---- what the business does in an hour, as it stands -----------------------------------------------------------------------------
export const dealsOf = (s) => (s.deals || []).filter((d) => d.to > s.t); // the contracts with other startups that are running (deals.js); a game from before there were any has no list
const dealt = (s, kind) => { let m = 1; for (const d of dealsOf(s)) for (const [k, v] of d.does) if (k === kind) m *= v; return m; };
const feesOf = (s) => dealsOf(s).reduce((n, d) => n + (d.fee || 0), 0); // what partners pay an hour, less what they are paid
const boost = (s, kind) => { let m = dealt(s, kind); for (const b of s.boosts) if (b[0] === kind && b[2] > s.t) m *= b[1]; return m; };
export const paperDone = (s, k) => s.papers.some((p) => p[0] === k && p[1] <= s.t);
export const around = (s) => s.env || NORMAL; // how things are: prices, moods, banks, calamities
// Everybody the startup can reach: how many of each kind of mind live in its cities, counted in home cities, and how willing they
// are to buy at the moment. goods: how much dearer everything it needs is; rivals: the cities it shares with others (below).
const crowds = new WeakMap(), weight = (s, c, i) => (i ? CITY[c].size * BRANCH_ADDS * (s.franchise?.includes(c) ? ENTRY[FRANCHISE].brings : 1) : 1);
export function crowd(s) {
  const kept = crowds.get(s.at), env = around(s);
  if (kept && kept.n === s.at.length && kept.env === env) return kept;
  const mix = [0, 0, 0, 0], mind = MINDS.map((m) => env.want[m.id] ?? 1);
  const rivals = [], parts = [];
  let W = 0;
  s.at.forEach((c, i) => {
    const w = weight(s, c, i), will = w * willOf(env, s.biz, c), part = mind.map((m, k) => (will * m * CITY[c].mix[k]) / 100);
    W += w; for (let k = 0; k < 4; k++) mix[k] += part[k];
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
// What every city brings: [{ city, want: customers an hour }], all of them together are the demand.
export function origins(s) {
  const r = calm(s), kept = Object.fromEntries(shares(s).map((x) => [x.city, x.keeps])), all = [0, 0, 0, 0];
  const list = crowd(s).parts.map(([city, part]) => [city, part.map((v, k) => { const n = v * (kept[city] ?? 1); all[k] += n; return n; })]);
  return list.map(([city, part]) => ({ city, want: r.want * r.who.reduce((n, w, k) => n + (w * part[k]) / all[k], 0) }));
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
  if (s.stage < 1) return []; // nobody's first minutes
  return around(s).now.filter((c) => c.kind === "calamity").map((c) => {
    const part = partIn(s, c.at), helper = CALAMITY[c.what].helps, eased = s.had.includes("e" + c.id) || (!!helper && (dealsOf(s).some((d) => d.biz === helper) || s.boosts.some((b) => b[4] === helper && b[2] > s.t))); // a partner whose business it is to help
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
// Four kinds of people to hire (the founder's blueprint). does: how much, before and from Series A on; pay: against a usual salary;
// bonus: what a crisis adds to it. A fresher who went on a course is the fifth kind.
export const TRAITS = [
  { id: "steady", name: "Steady operator", does: [1, 1], pay: 1 },
  { id: "fresher", name: "Scrappy fresher", does: [1.15, 0.6], pay: 0.5 },
  { id: "star", name: "10x star", does: [1.5, 1.5], pay: 2.5, bonus: 1.4 },
  { id: "veteran", name: "Big-tech veteran", does: [0.7, 1.25], pay: 2 },
  { id: "trained", name: "Trained fresher", does: [1.05, 1.05], pay: 0.75 },
  { id: "real", name: "Real builder", does: [1.25, 1.25], pay: 1 }, // somebody from startsy who plays along (services/world/crew.js)
];
export const FRESHER = 1, STAR = 2, VETERAN = 3, TRAINED = 4, REAL = 5;
// The salary of a job for an hour. With a real builder a part of the usual one was agreed, so it grows with every training like all the others.
export const wage = (h, level, who, part = 1) => ((HEADS[h].pay * (pow(PAY_GROW, level) - 1)) / (PAY_GROW - 1)) * TRAITS[who].pay * part;
const wageOf = (s, h) => wage(h, s.team[h], s.who[h], s.crew[h]?.[1]);
export const PART = [0.5, 3]; // what can be agreed: from half the usual salary to three times as much
export const monthly = (h, level, part) => wage(h, Math.max(1, level), REAL, part) * 24 * MONTH;
// What a real builder may do: everything that is going on, and all of their own department. The rest is for the founder to decide.
const ANYBODY = ["tap", "catch", "ev", "mend", "call", "ease", "goal", "visit"], DUTY = [["line", "city"], ["chan", "pause", "move"], ["paper", "safe", "repay"], ["up", "price"], ["office", "head", "swap"]];
export const may = (h, [kind, a]) => ANYBODY.includes(kind) || DUTY[h].includes(kind) || (kind === "auto" && a === h);
export const LATE = 5; // the stage from which a startup is big: Series A
// Three people apply for every job: a steady one, and two of the other three kinds. Each stage brings new ones.
export const applicants = (s, h) => { const no = h || s.stage ? 1 + Math.floor(hash(s.seed, 700 + h, s.stage) * 3) : VETERAN; return [0, FRESHER, STAR, VETERAN].filter((k) => k !== no); };
const layer = (s) => LAYERS[BUSINESSES[s.biz].layer];
const headDoes = (s, h) => s.team[h] * TRAITS[s.who[h]].does[s.stage < LATE ? 0 : 1] * (layer(s).heads.includes(h) ? FAVOURITE : 1);
const how = (s, who) => s.who.filter((w, h) => w === who && s.team[h]).length;
// How likely the team is to stop an issue before anybody notices: the department it falls to, and every veteran from Series A on.
export const guard = (s, k) => 1 - 1 / (1 + 0.03 * headDoes(s, ISSUE[k].of) + (ISSUE[k].strict && s.stage >= LATE ? 0.6 * how(s, VETERAN) : 0));

// busy: how the hour of the day compares with an average one; boosted: whether what is only going on for the moment counts too. "deals":
// only the contracts; or a function that says how much each kind is lifted.
export function rates(s, busy = 1, boosted = true) {
  const B = BUSINESSES[s.biz], Y = layer(s), P = PRICES[s.price], C = crowd(s), every = boosted === true, on = every || boosted === "deals", up = every ? (k) => boost(s, k) : on ? (k) => dealt(s, k) : boosted || (() => 1), fees = on ? feesOf(s) : 0, bad = every && (s.bad.length || around(s).now.length) ? troubles(s) : FINE;
  const now = up("want") * bad.want * busy; // customers of this very hour: a lucky one, a busy one, one with a flood
  let star = 3 + P.star + bad.star, cogsMult = up("cogs") * bad.cogs * C.goods, wantMult = 1, all = up("all") * (s.stage < LATE ? Y.early : Y.late), tap = 1, worth = 1;
  const lineMult = [1, 1, 1, 1, 1, 1];
  const does = (d) => { if (!d) return; if (d[0] === "star") star += d[1]; else if (d[0] === "cogs") cogsMult *= d[1]; else if (d[0] === "want") wantMult *= d[1]; else if (d[0] === "all") all *= d[1]; else if (d[0] === "tap") tap *= d[1]; else if (d[0] === "line") lineMult[d[1]] *= d[2]; else if (d[0] === "value") worth *= d[1]; };
  for (const u of s.ups) does(UPGRADES[u].does);
  for (const [k, at] of s.papers) if (at <= s.t) does(PAPERS[k].does);
  star += Math.min(0.5, 0.02 * headDoes(s, 3));
  if (every) for (const b of s.boosts) if (b[0] === "star" && b[2] > s.t) star += b[1];
  star = clamp(star, 1, 5);
  all *= (1 + 0.02 * s.me.rep) * (1 + 0.05 * Math.min(10, s.me.friends)) * (1 + BADGE * s.me.badges.length);
  const lent = up("cap"); let hands = (1 + HEAD_STEP * headDoes(s, 0)) * lent * bad.cap * C.W; // lent: help from others, or people of yours who help somebody else; C.W: every branch has a team of its own
  for (const [, , , , use, lift] of s.rounds) { hands *= 1 + USES[use].cap * lift; wantMult *= 1 + USES[use].want * lift; } // what the investors' money was spent on

  // Who comes: people who pass by and people the marketing brings, each kind as much as it likes the price and the rating.
  const like = [...C.mix], fresh = [0, 0, 0, 0], likes = liking(s.biz, s.price, star);
  for (const [city, part, Q, others] of C.rivals) { const k = keeps(s, shareOf(likes, star, city, Q), others) - 1; for (let j = 0; j < 4; j++) like[j] += part[j] * k; }
  for (let k = 0; k < 4; k++) { like[k] *= likes[k]; fresh[k] = WALKIN * like[k]; }
  let paid = 0, ads = 0;
  const grown = wantMult; // bigger campaigns cost more; a lucky hour, a busy one or a good head of marketing does not
  wantMult *= now * (1 + HEAD_STEP * headDoes(s, 1));
  const saves = 1 / (1 + 0.02 * headDoes(s, 2)); // a good finance head keeps the bills down
  const chans = CHANNELS.map((c, j) => {
    if (!s.chan[j] || s.off.includes(j)) return null; // not there yet, or paused
    const n = s.chan[j] * doubled(s.chan[j]) * c.brings, cost = n * c.cac * C.W * grown * saves * Y.ads, wide = c.mind === null ? 1 : 1 - AIMED;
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
    const units = sold * each * all, income = units * sells + (sold * all * L.gain * P.is) / MARGIN, out = Math.min(income - sold * all * L.gain * 0.1, Math.max(units * costs * 0.2, units * costs + sold * all * L.gain * (cogsMult - 1) * Y.cogs)); // cheaper or dearer costs move everybody in a layer by as many S bills, whatever the margin; nobody sells below cost
    rev += income; cogs += out; upkeep += UPKEEP * L.gain * ((EMPTY * cap) / lent + (1 - EMPTY) * sold); // you pay for your own, whoever they work for
    if (sold > served) served = sold;
    if (want - sold > lost) lost = want - sold;
    lines.push({ cap, sold, units, rev: income, gross: income - out, full: sold / cap });
  }
  const crisis = bad.want < 1 || bad.cap < 1 || bad.cogs > 1;
  let heads = 0;
  for (let h = 0; h < HEADS.length; h++) if (s.team[h]) heads += wageOf(s, h) * ((crisis && TRAITS[s.who[h]].bonus) || 1);
  const basket = (rev - cogs) / served, cover = s.safe ? Math.max(0, rev - cogs) * COVER.share : 0; // the insurance
  if (fees > 0) rev += fees; // a partner who pays for your help is one more customer, and one you pay sends a bill
  const gross = rev - cogs, pay = upkeep * STAFF * saves + heads, rent = upkeep * (1 - STAFF) * saves + cover + Math.max(0, -fees), fee = s.loan ? s.loan.edi / 24 : 0;
  const net = gross - pay - rent - ads - fee;
  return { W: C.W, star, back, want, come, who, paid, chans, lines, served, lost, rev, cogs, gross, pay, heads, rent, cover, ads, fee, net, tap, worth, goods: C.goods, basket };
}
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
export const runRate = (s) => calm(s).rev * 24 * YEAR;

// ---- seconds go by ---------------------------------------------------------------------------------------------------------------
export const working = (s) => s.team[0] > 0; // before the first hire you serve everybody yourself
export const RUSH = { need: 100, tap: 3, lasts: 15, rest: 30, mult: 2 };
export const QUEUE = 6;

const books = (s, k, v) => { s.today[k] += v; };
function earn(s, r, hours) { // the sales of so much time
  books(s, REV, r.rev * hours); books(s, COGS, r.cogs * hours);
  s.tot.rev += r.rev * hours; s.tot.served += r.served * hours;
  s.cash += r.gross * hours;
}
function pays(s, r, hours) { // the bills of so much time. Who has less than half an hour's gross profit left gets time from the landlord and the team, so nobody is ever stuck.
  const bills = r.pay + r.rent + r.ads + r.fee, share = s.cash < r.gross * 0.5 && r.net < r.gross * 0.1 ? clamp((r.gross * 0.9) / bills, 0, 1) : 1, k = hours * share;
  books(s, PAY, r.pay * k); books(s, RENT, r.rent * k); books(s, ADS, r.ads * k); books(s, FEE, r.fee * k);
  for (const h in s.crew) s.crew[h][3] += wageOf(s, h) * k;
  if (s.loan) { s.loan.owe -= r.fee * k; if (s.loan.owe <= 0.5) { s.loan = null; touched(s); } }
  s.cash = Math.max(0, s.cash - bills * k);
}

export function step(s) {
  s.t++; s.tot.play++;
  // What ends or arrives this very second counts from now on. It must come first: a startup that was just loaded knows nothing by heart.
  if (s.boosts.some((b) => b[2] <= s.t)) { s.boosts = s.boosts.filter((b) => b[2] > s.t); touched(s); }
  if (s.deals?.some((d) => d.to <= s.t)) { s.deals = dealsOf(s); touched(s); }
  if (s.papers.some((p) => p[1] === s.t)) touched(s);
  if (s.bad.some((b) => b.to <= s.t)) { s.bad = s.bad.filter((b) => b.to > s.t); touched(s); } // some things pass by themselves
  if (working(s)) { const r = live(s); earn(s, r, 1 / HOUR); pays(s, r, 1 / HOUR); } else s.q = Math.min(QUEUE, s.q + 0.9);
  if (s.heat > 0) s.heat = Math.max(0, s.heat - 1);
  if (s.ev && s.ev[1] <= s.t) s.ev = null;
  if (!s.ev && s.t >= s.evAt && s.stage >= 1) happens(s);
  if (s.t >= s.badAt) goesWrong(s);
  if (s.drop && s.drop <= s.t) s.drop = 0;
  if (!s.drop && s.t >= s.dropAt && working(s)) { s.drop = s.t + 16; s.dropAt = s.t + 100 + Math.floor(hash(s.seed, s.t, 7) * 80); }
  if (s.t % 3 === 0) for (let h = 0; h < 2; h++) if (s.auto[h]) buyFor(s, h);
  if (s.t % 5 === 0) earned(s);
  if ((s.t + OPENS) % DAY === 0) close(s, clock(s.t).day - 1);
  return s;
}
function close(s, day) { // midnight: the books of the day, and of the month after thirty days
  const row = s.today.map(Math.round);
  s.days.push([day, ...row]);
  if (s.days.length > 14) s.days.shift();
  for (let i = 0; i < row.length; i++) s.month[i] += row[i];
  s.today = zero();
  if (day % MONTH === 0) { s.months.push([day / MONTH, ...s.month]); if (s.months.length > 12) s.months.shift(); s.month = zero(); }
}
export const netOf = (b) => b[REV] - b[COGS] - b[PAY] - b[RENT] - b[ADS] - b[FEE]; // a day or a month without its number in front

function happens(s) {
  const fits = EVENTS.map((e, i) => i).filter((i) => { const e = EVENTS[i]; return (e.from || 0) <= s.stage && (e.to ?? 99) >= s.stage && (!e.biz || e.biz === s.biz) && !s.evs.includes(i); });
  if (!fits.length) { s.evs = s.evs.slice(-4); s.evAt = s.t + 5; return; }
  const own = fits.filter((i) => EVENTS[i].biz), pool = own.length && hash(s.seed, s.t, 3) < 0.4 ? own : fits;
  const i = pool[Math.floor(hash(s.seed, s.t, 4) * pool.length)];
  s.ev = [i, s.t + 60, s.t];
  s.evs = [...s.evs, i].slice(-12);
  s.evAt = s.t + 130 + Math.floor(hash(s.seed, s.t, 5) * 60);
}

// Something breaks, somebody leaves, a letter from the court: an issue stays until it is repaired or over. how: what the owner of
// startsy wrote about it, when it came from there.
export function strike(s, k, how = {}) {
  const I = ISSUE[k];
  if (!I || s.bad.length >= 3 || s.bad.some((b) => b.k === k)) return null;
  const b = { k, at: s.t, to: s.t + I.lasts, left: I.work, ...(how.title && { title: how.title }), ...(how.text && { text: how.text }) };
  if (I.takes && !s.safe) { b.took = Math.round(Math.min(s.cash, worthOf(s, I.takes))); s.cash -= b.took; books(s, MORE, -b.took); }
  s.bad = [...s.bad, b]; touched(s);
  return b;
}
function goesWrong(s) { // by itself, every so many minutes of play
  const often = around(s).issues;
  s.badAt = s.t + (often > 0 ? Math.floor((EVERY[0] + hash(s.seed, s.t, 31) * EVERY[1]) / often / layer(s).trouble) : 60);
  const can = ISSUES.filter((x) => x.from <= s.stage && !s.bads.includes(x.id)), stars = how(s, STAR);
  if (stars && !s.bads.includes("poached")) for (let n = 0; n < stars * 2; n++) can.push(ISSUE.poached); // everybody wants them
  if (!(often > 0) || !working(s) || !can.length || s.stage < 2) return;
  const k = can[Math.floor(hash(s.seed, s.t, 32) * can.length)].id;
  s.bads = [...s.bads, k].slice(-4); // not the same again soon
  if (hash(s.seed, s.t, 33) >= guard(s, k)) strike(s, k);
}
export const repairCost = (s, k) => Math.round(worthOf(s, ISSUE[k].pay) * (s.safe ? 1 - COVER.pays : 1));

// What something gives: from goals, events, letters. "secs" is so many seconds of your own gross profit, so it is worth something at every size.
export const worthOf = (s, secs) => Math.max(20, Math.round((calm(s).gross * secs) / HOUR));
export function give(s, list) {
  let cash = 0;
  for (const d of list || []) {
    if (d[0] === "secs") { const n = worthOf(s, Math.abs(d[1])); cash += d[1] < 0 ? -Math.min(n, s.cash + cash) : n; }
    else if (d[0] === "cash") cash += d[1];
    else if (d[0] === "boost") s.boosts.push([d[1], d[2], s.t + d[3], d[4] || "", ...(d[5] ? [d[5]] : [])]); // d[5]: the business of a partner, in deals from before there were contracts
    else if (d[0] === "friend") s.me.friends = Math.min(50, s.me.friends + 1);
    else if (d[0] === "deal") { s.tot.deals++; if (d[1]) s.tot.fits++; } // d[1]: one of the two makes what the other needs
    else if (d[0] === "contract") s.deals = [...dealsOf(s).filter((x) => x.id !== d[1].id), { ...d[1], from: s.t, to: s.t + d[1].days * DAY }];
    else if (d[0] === "cheer") s.tot.cheers++;
    else if (d[0] === "fund") { cash += d[1]; s.own *= 1 - d[2]; }
    else if (d[0] === "hire") { const [, h, id, part] = d; s.team[h] ||= 1; s.who[h] = REAL; s.crew[h] = [id, part, s.t, 0]; } // a real person takes over, and nothing that was learned is lost
    else if (d[0] === "quit") { const h = d[1]; delete s.crew[h]; s.who[h] = 0; s.team[h] = Math.ceil(s.team[h] * 0.8); } // somebody from the town has to learn it again
  }
  cash = Math.round(cash);
  s.cash = Math.max(0, s.cash + cash); books(s, MORE, cash);
  touched(s);
  return cash;
}

// ---- what can be bought: for the pages, the department heads and the simulated players -------------------------------------------------
const LADDER = { line: LINES, chan: CHANNELS, team: HEADS };
export const levelCost = (s, kind, i, n = 1) => price(LADDER[kind][i], s[kind][i], n);
export function most(s, kind, i) { // how many levels the cash is good for
  let n = 1;
  while (n < 200 && s[kind][i] + n < MAX_LEVEL && levelCost(s, kind, i, n + 1) <= s.cash) n++;
  return n;
}
export const swapCost = (s, h) => Math.ceil(price(HEADS[h], 0, s.team[h]) / 4); // a course, or somebody new in that job
export const lineOpen = (s, i) => LINES[i].from <= s.stage && (!i || s.line[i - 1] > 0);
export const cityCost = (s, id, way = 0) => Math.ceil(BRANCH * pow(BRANCH_GROW, (way === BACK ? s.at.indexOf(id) : s.at.length) - 1) * CITY[id].size * ENTRY[way].cost);
export const opener = (s, id) => dealsOf(s).find((d) => d.city === id); // a partner who is at home there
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
  for (let i = 0; i < LINES.length; i++) if (lineOpen(s, i)) {
    add(["line", i, 1], levelCost(s, "line", i), (c) => { c.line[i]++; });
    const d = nextDouble(s.line[i]), n = d - s.line[i];
    if (s.line[i] && n > 1 && n <= 12) add(["line", i, n], levelCost(s, "line", i, n), (c) => { c.line[i] += n; });
  }
  for (let j = 0; j < CHANNELS.length; j++) if (CHANNELS[j].from <= s.stage && !s.off.includes(j)) {
    add(["chan", j, 1], levelCost(s, "chan", j), (c) => { c.chan[j]++; });
    const d = nextDouble(s.chan[j]), n = d - s.chan[j];
    if (s.chan[j] && n > 1 && n <= 12) add(["chan", j, n], levelCost(s, "chan", j, n), (c) => { c.chan[j] += n; });
  }
  for (let h = 0; h < HEADS.length; h++) if (HEADS[h].from <= s.stage) add(["head", h, 1, 0], levelCost(s, "team", h), (c) => { c.team[h]++; });
  for (let k = 0; k < UPGRADES.length; k++) if (upgradeOpen(s, k)) {
    if (UPGRADES[k].does[0] !== "tap") add(["up", k], UPGRADES[k].cost, (c) => { c.ups.push(k); });
    else if (UPGRADES[k].cost <= reachable) { const gain = calm(s).gross * 0.2; out.push({ do: ["up", k], cost: UPGRADES[k].cost, gain, back: UPGRADES[k].cost / gain }); } // what a few taps now and then are worth
  }
  const into = (id, way) => add(["city", id, way], cityCost(s, id, way), (x) => enter(x, id, way));
  if (paperDone(s, 1)) for (const { id } of CITIES) if (!s.at.includes(id)) into(id, opener(s, id) ? PARTNER : 0); else if (s.franchise?.includes(id)) into(id, BACK);
  return out.sort((a, b) => a.back - b.back || a.cost - b.cost);
}
function buyFor(s, h) { // a head with a free hand buys what pays back soonest, never more than a seventh of the cash
  const kind = h === 0 ? "line" : "chan";
  let best = null;
  for (let i = 0; i < s[kind].length; i++) {
    if (!s[kind][i] || (kind === "chan" && s.off.includes(i))) continue;
    const cost = levelCost(s, kind, i);
    if (cost > s.cash / 7) continue;
    const gain = gainOf(s, (c) => { c[kind][i]++; });
    if (gain > 0 && (!best || cost / gain < best[0])) best = [cost / gain, i];
  }
  if (best) ACTS[kind](s, best[1], 1);
}

// ---- goals and badges ----------------------------------------------------------------------------------------------------------------
const HAVE = {
  tap: (s) => s.tot.taps, line: (s, v) => s.line[v[0]], chan: (s, v) => s.chan[v[0]], head: (s, v) => s.team[v[0]], net: (s) => Math.max(0, calm(s).net), run: runRate, star: (s) => Math.round(calm(s).star * 10) / 10, want: (s) => calm(s).want,
  paper: (s, v) => (paperDone(s, v) ? 1 : 0), round: (s, v) => (s.rounds.length > v ? 1 : 0), cities: (s) => s.at.length, value: valueOf,
  heads: (s) => sum(s.team), cash: (s) => s.cash, chans: (s) => s.chan.filter((n) => n > 0).length, lines: (s) => s.line.filter((n) => n > 0).length, level: (s) => Math.max(...s.line), events: (s) => s.tot.events, drops: (s) => s.tot.drops, rushes: (s) => s.tot.rushes,
  papers: (s) => s.papers.filter((p) => p[1] <= s.t).length, streak: (s) => s.me.gift[1], fixed: (s) => s.tot.fixed, visits: (s) => s.tot.visits, cheers: (s) => s.tot.cheers, deals: (s) => s.tot.deals, fits: (s) => s.tot.fits, friends: (s) => s.me.friends, exits: (s) => s.me.exits.length,
};
export function goalOf(s, g) { // how far a goal is: { kind, v, have, need, done }
  const kind = Object.keys(g).find((k) => HAVE[k]), v = g[kind], have = HAVE[kind](s, v), need = Array.isArray(v) ? v[1] : kind === "paper" || kind === "round" ? 1 : v;
  return { kind, v, have, need, done: have >= need - 1e-9 };
}
function earned(s) { // new badges
  for (const b of BADGES) if (!s.me.badges.includes(b.id) && goalOf(s, b).done) { s.me.badges.push(b.id); touched(s); }
}

// ---- investors and the bank ----------------------------------------------------------------------------------------------------------
const thin = Object.fromEntries(Object.entries(BUSINESSES).map(([id, b]) => [id, b.lines.slice(0, 4).reduce((n, l) => n + l.price[0] / (l.price[0] - l.price[1]), 0) / 4 / 1.6])); // how much more revenue a business needs for the same gross profit
const nice = (n) => { let k = 1; while (n / k >= 100) k *= 10; return Math.round(n / k) * k; };
export function pitch(s) { // the next round: what they ask and what they offer. Whoever keeps less of each sale has to show more sales
  const k = s.rounds.length, R = ROUNDS[k];
  if (!R) return null;
  const r = calm(s), pick = (n, m) => Math.floor(hash(s.seed, 900 + k, n) * m), pct = (v) => Math.round(v * 100), value = valueOf(s) * around(s).bank.mood * (1 + Math.min(0.2, 0.006 * headDoes(s, 2))); // a head of finance gets a better price
  const cac = Math.max(1, Math.round(r.ads / Math.max(1e-9, r.paid)));
  const facts = [ // [what they ask, the true answer, two wrong ones]
    ["margin", pct(r.gross / Math.max(1, r.rev)), (v) => [clamp(v + (v > 60 ? -25 : 25), 1, 99), clamp(v + (v > 45 ? -12 : 13), 1, 99)]],
    ["back", pct(r.back), (v) => [clamp(v + 20, 1, 99), v > 25 ? v - 14 : v + 38]],
    ["cac", cac, (v) => [v * 3, v < 3 ? v * 6 : Math.round(v / 3)]],
    ["cities", s.at.length, (v) => [v + 2, v + 5]],
    ["own", pct(s.own), (v) => [clamp(v - 18, 1, 100), v > 90 ? 51 : v + 9]],
  ];
  const first = pick(1, facts.length), asks = [0, 1, 2].map((n) => facts[(first + n * 2) % facts.length]).map(([id, v, wrong], n) => {
    const list = [v, ...wrong(v)], turn = pick(10 + n, 3);
    return { id, options: [0, 1, 2].map((x) => list[(x + turn) % 3]), right: (3 - turn) % 3 };
  });
  return { k, ...R, run: nice(R.run * thin[s.biz]), asks, value, offers: R.sells.map((part, i) => ({ part, pays: GENEROUS[i], lift: LIFT[i] })) };
}
export const offerCash = (p, i, right) => Math.round(p.value * p.offers[i].part * p.offers[i].pays * (0.85 + PITCH * right));
export const loanSum = (s) => { const b = around(s).bank; return b.open ? Math.floor((Math.max(0, calm(s).net) * b.hours) / 1000) * 1000 : 0; };

// ---- the player does something: null when it can't be done, else what happened -----------------------------------------------------------
const spend = (s, n) => { if (!(n >= 0) || s.cash < n) return false; s.cash -= n; books(s, CAPEX, n); s.tot.spent += n; return true; };
const whole = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
export const MOVE = { from: 2, rest: DAY, lasts: 45, mult: 2.5 };
export const AUTO_FROM = 15; // the level at which a head may buy without asking
const solved = (s, k) => { s.bad = s.bad.filter((b) => b.k !== k); s.tot.fixed++; touched(s); };

const levels = (kind, open) => (s, i, n) => {
  if (!whole(i, 0, LADDER[kind].length - 1) || !whole(n, 1, 200) || s[kind][i] + n > MAX_LEVEL || !open(s, i) || !spend(s, levelCost(s, kind, i, n))) return null;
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
  line: levels("line", (s, i) => lineOpen(s, i)),
  chan: levels("chan", (s, j) => CHANNELS[j].from <= s.stage),
  head(s, h, n, who) {
    if (!whole(h, 0, HEADS.length - 1) || HEADS[h].from > s.stage || (!s.team[h] && (n !== 1 || !applicants(s, h).includes(who ?? 0)))) return null;
    const first = !s.team[h], r = levels("team", () => true)(s, h, n);
    if (r && first) { s.who[h] = who ?? 0; touched(s); }
    return r && { level: r.level, hired: first };
  },
  swap(s, h, who) { // somebody else takes over, and a part of what was learned goes; or a fresher goes on a course, and stays
    const course = who === TRAINED;
    if (!whole(h, 0, HEADS.length - 1) || !s.team[h] || s.crew[h] || who === s.who[h] || !(course ? s.who[h] === FRESHER : applicants(s, h).includes(who)) || !spend(s, swapCost(s, h))) return null;
    s.who[h] = who; if (!course) s.team[h] = Math.ceil(s.team[h] * 0.8);
    touched(s);
    return { who, level: s.team[h] };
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
  price(s, k) { if (!whole(k, 0, PRICES.length - 1) || k === s.price || s.stage < 1) return null; s.price = k; touched(s); return { price: k }; },
  paper(s, k) {
    if (!whole(k, 0, PAPERS.length - 1) || PAPERS[k].from > s.stage || s.papers.some((p) => p[0] === k) || !spend(s, PAPERS[k].cost)) return null;
    s.papers.push([k, s.t + PAPERS[k].secs]); touched(s);
    return { paper: k };
  },
  city(s, id, way = 0) { // way: one of ENTRY
    if (!Object.hasOwn(CITY, id) || !whole(way, 0, BACK) || s.at.includes(id) !== (way === BACK) || (way === BACK && !s.franchise?.includes(id)) || (way === PARTNER && !opener(s, id))) return null;
    if (!paperDone(s, 1) || !spend(s, cityCost(s, id, way))) return null;
    enter(s, id, way); touched(s);
    return { city: id };
  },
  office(s) {
    const O = OFFICE[s.office + 1];
    if (!O || O.from > s.stage || !spend(s, O.cost)) return null;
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
  raise(s, i, answers, use) {
    const p = pitch(s);
    if (!p || p.from > s.stage || runRate(s) < p.run || !paperDone(s, 0) || !whole(i, 0, 2) || !whole(use, 0, USES.length - 1) || !Array.isArray(answers)) return null;
    const right = p.asks.filter((q, n) => answers[n] === q.right).length, sum = offerCash(p, i, right), cash = Math.round(sum * FREE);
    s.cash += cash; books(s, MORE, cash);
    s.own *= 1 - p.offers[i].part;
    s.rounds.push([sum, p.offers[i].part, Math.round(p.value), clock(s.t).day, use, p.offers[i].lift]);
    s.boosts.push(["want", 1.5, s.t + 90, "news"]); touched(s); // everybody writes about it
    return { sum, cash, right };
  },
  loan(s) {
    const n = loanSum(s), { fee, days } = around(s).bank;
    if (s.loan || s.stage < 2 || n < 1000) return null;
    const owe = Math.round(n * (1 + fee));
    s.loan = { sum: n, owe, edi: owe / days }; s.cash += n; books(s, MORE, n); touched(s);
    return { cash: n };
  },
  repay(s) { if (!s.loan) return null; const n = Math.ceil(s.loan.owe); if (s.cash < n) return null; s.cash -= n; books(s, FEE, n); s.loan = null; touched(s); return { paid: n }; },
  move(s) { // the business's own big day
    if (s.stage < MOVE.from || s.t < s.moveAt) return null;
    s.moveAt = s.t + MOVE.rest;
    s.boosts.push(["want", MOVE.mult, s.t + MOVE.lasts, "move"], ["cap", MOVE.mult, s.t + MOVE.lasts, "move"]); touched(s);
    return { move: true };
  },
  catch(s) {
    const at = s.drop; // what is in it does not depend on the second in which it is caught
    if (!at) return null;
    s.drop = 0; s.tot.drops++;
    if (hash(s.seed, at, 11) < 0.35) { give(s, [["boost", "all", 2, 30, "gift"]]); return { boost: true }; }
    return { cash: give(s, [["secs", 20 + Math.floor(hash(s.seed, at, 12) * 25)]]) };
  },
  ev(s, k) {
    const e = s.ev && whole(k, 0, 3) && EVENTS[s.ev[0]].options[k];
    if (!e) return null;
    const cost = e.costs ? worthOf(s, e.costs) : 0;
    if (cost && !spend(s, cost)) return null;
    const lucky = e.odds === undefined || hash(s.seed, s.ev[2], 20 + k) < e.odds;
    s.ev = null; s.tot.events++;
    const cash = give(s, lucky ? e.does : e.else);
    return { cash: cash - cost, lucky, say: lucky ? e.say : e.bad };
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
  safe(s, on) { if (s.stage < COVER.from || !!on === !!s.safe) return null; s.safe = on ? 1 : 0; touched(s); return { safe: s.safe }; },
  auto(s, h, on) { if (!whole(h, 0, 1) || s.team[h] < AUTO_FROM) return null; s.auto[h] = on ? 1 : 0; return { auto: s.auto[h] }; },
  gift(s, day) { // the daily gift. The day is India's real day: the server checks that it is today.
    const [last, streak] = s.me.gift;
    if (!Number.isInteger(day) || day <= last || s.stage < GIFT_FROM) return null;
    s.me.gift = [day, day === last + 1 ? streak + 1 : 1];
    return { streak: s.me.gift[1], cash: give(s, [["secs", GIFTS[Math.min(GIFTS.length, s.me.gift[1]) - 1] * HOUR]]) };
  },
  mail(s, letter) { return Array.isArray(letter?.does) ? { cash: give(s, letter.does) } : null; }, // something another player, the fund or startsy sent. The server only lets letters through that it wrote itself
  seen(s, key) { if (key === "again") { s.seen = []; return { seen: key }; } if (typeof key !== "string" || key.length > 24 || s.seen.length > 80 || s.seen.includes(key)) return null; s.seen.push(key); return { seen: key }; },
  visit(s) { s.tot.visits++; return { visits: s.tot.visits }; },
  away(s, secs) { // the player was gone for so many seconds
    if (!whole(secs, 1, 1e8)) return null;
    const O = OFFICE[s.office], counted = working(s) ? Math.min(secs, O.hours * 3600) : 0;
    s.drop = 0; s.ev = null; s.heat = 0; s.boosts = s.boosts.filter((b) => b[2] > s.t + secs); // what lasts longer than that goes on
    touched(s);
    const before = s.cash, from = s.t, to = s.t + secs, was = clock(from).day;
    while (s.t < to) { // day by day, so that the books are right, and from one deal that ends to the next: contracts go on
      const next = Math.min(to, s.t + DAY - ((s.t + OPENS) % DAY), ...dealsOf(s).map((d) => d.to)), open = Math.max(0, Math.min(next, from + counted) - s.t), r = open && rates(s, 1, "deals");
      if (open && r.net > 0) { const k = (open / HOUR) * O.pace; earn(s, r, k); pays(s, r, k); }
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
    if (ipo ? s.stage < STAGES.length - 1 || s.done.length < STAGES[s.stage].goals.length : s.stage < EXIT_FROM) return null;
    const value = Math.round(valueOf(s) * (ipo ? 1.4 : 1)), stake = Math.round(value * s.own), rep = repFor(stake);
    s.over = { how: ipo ? "ipo" : "sold", value, stake, rep, day: clock(s.t).day };
    s.me.rep += rep;
    s.me.exits.push({ name: s.name, biz: s.biz, how: s.over.how, value, stake, day: s.over.day });
    earned(s);
    return s.over;
  },
};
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
export const mark = (s) => [s.t, Math.round(s.cash), sum(s.line), sum(s.chan), sum(s.team), sum(s.who), s.stage, s.done.length, s.at.length, s.ups.length, s.rounds.length, s.tot.deals, s.me.badges.length, s.bad.length, s.tot.fixed].join(".");
