// Plays startsy world with simulated players and prints how fast they get on: when each stage starts (minutes of play and real
// days), how long they wait with nothing to buy, and what they own at the end. Run it after changing numbers.js, path.js or
// engine.js:   node scripts/world-pace.mjs            all kinds of players, a few businesses
//              WHO=casual BIZ=kitchen DAYS=10 LOG=1 node scripts/world-pace.mjs
import { CHANNELS, OFFICE, PRICES, UPGRADES } from "../src/world/numbers.js";
import { PAPERS, STAGES } from "../src/world/path.js";
import { EVENTS } from "../src/world/events.js";
import * as E from "../src/world/engine.js";

const HOURS = 3600, D = 24 * HOURS, FRANCHISED = Number(process.env.FRANCHISE || 0.5); // so many of the cities a goal asks for are entered with a franchise
const daily = (list) => (days) => { const out = []; for (let d = 0; d < days; d++) for (const [h, min] of list) out.push([d * D + h * HOURS, min * 60]); return out; };
// When they play: [hour, minutes]. sharp: 0 picks almost anything they can pay, 1 always the best; taps a second.
const PEOPLE = {
  casual: { when: daily([[0, 8], [5, 8], [13, 8]]), sharp: 0.55, taps: 1.2 }, // three short looks a day
  evening: { when: daily([[0, 10]]), sharp: 0.55, taps: 1.2 }, // once a day
  keen: { when: (days) => [[0, 90 * 60], ...daily([[6, 15], [10, 15], [14, 20]])(days).slice(0), ], sharp: 0.85, taps: 2 }, // one long first evening, then three good looks a day
  binge: { when: (days) => daily([[0, 180]])(days), sharp: 0.9, taps: 2 }, // three hours every day
};
const money = (n) => n >= 1e7 ? `${(n / 1e7).toFixed(n >= 1e8 ? 0 : 1)}cr` : n >= 1e5 ? `${(n / 1e5).toFixed(1)}L` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : `${Math.round(n)}`;

const bestPrice = (s) => PRICES.map((p, k) => [E.rates({ ...s, price: k }, 1, false).net, k]).sort((a, b) => b[0] - a[0])[0][1];
export function play({ biz, city = "pune", who = "casual", days = 10, seed = 1, log = false, moves = null }) { // moves: a list to write every move into, as a browser does
  const P = PEOPLE[who], s = E.create({ biz, name: "Bot", city, seed });
  let last = 0, mending = null;
  const act = (a) => { const at = s.t, r = E.act(s, a); if (r && moves) { moves.push([at - last, ...a]); last = s.t; } return r; };
  let lot = seed * 7919 + 13;
  const luck = () => { lot = (Math.imul(lot, 1103515245) + 12345) & 0x7fffffff; return lot / 0x7fffffff; };
  let played = 0, dry = 0, longest = [0, 0], waits = STAGES.map(() => 0), secs = STAGES.map(() => 0), buys = 0, exitAt = null;
  const start = [{ stage: 0, min: 0, day: 0 }], notes = [], marks = [1, 2, 3, 5, 8, 12, 18, 25, 35, 50, 70, 100, 140, 200, 300, 450, 700, 1000];
  const say = (x) => { if (log) console.log(`  ${(played / 60).toFixed(1).padStart(6)} min  day ${(s.t / D).toFixed(2)}  ${money(E.calm(s).net).padStart(7)}/h  cash ${money(s.cash).padStart(7)}  ${x}`); };
  const doIt = (a) => { const r = act(a); if (r) { say(JSON.stringify(a)); if (!["goal", "stage", "seen", "ev", "catch", "gift"].includes(a[0])) { buys++; if (dry > longest[0]) longest = [dry, s.stage]; dry = 0; } } return r; };
  const wishes = () => { // what the goals of this stage still need
    const out = [];
    STAGES[s.stage].goals.forEach((g, i) => {
      if (s.done.includes(i)) return;
      const o = E.goalOf(s, g);
      if (o.done) return;
      if (o.kind === "line") { let i2 = o.v[0]; while (i2 && !s.line[i2 - 1]) i2--; out.push([["line", i2, 1], E.levelCost(s, "line", i2)]); }
      if (o.kind === "chan" && CHANNELS[o.v[0]].from <= s.stage) out.push([["chan", o.v[0], 1], E.levelCost(s, "chan", o.v[0])]);
      if (o.kind === "head") out.push([["head", o.v[0], 1, 0], E.levelCost(s, "team", o.v[0])]);
      if (o.kind === "star") { const k = UPGRADES.findIndex((u, x) => u.does[0] === "star" && !s.ups.includes(x)); const open = k < 0 ? -1 : E.upgradeOpen(s, k) ? k : UPGRADES.findIndex((u, x) => E.upgradeOpen(s, x)); if (open >= 0) out.push([["up", open], UPGRADES[open].cost]); }
      if (o.kind === "paper" && !s.papers.some((p) => p[0] === o.v)) out.push([["paper", o.v], PAPERS[o.v].cost]);
      if (o.kind === "cities" && E.paperDone(s, 1)) { const c = Object.values(E.CITY).filter((x) => !s.at.includes(x.id)).sort((a, b) => a.size - b.size)[Math.floor(luck() * 8)]; const way = FRANCHISED && luck() < FRANCHISED ? 1 : 0; out.push([["city", c.id, way], E.cityCost(s, c.id, way)]); }
    });
    return out;
  };
  const turn = () => {
    STAGES[s.stage].goals.forEach((g, i) => doIt(["goal", i]));
    if (s.stage < STAGES.length - 1 && s.done.length === STAGES[s.stage].goals.length && doIt(["stage"])) { start.push({ stage: s.stage, min: played / 60, day: s.t / D, net: E.calm(s).net, value: E.valueOf(s), books: E.calm(s), best: bestPrice(s) }); say(`==== ${STAGES[s.stage].name}`); }
    if (s.stage === STAGES.length - 1 && s.done.length === 4 && !exitAt) { exitAt = { stage: STAGES.length, min: played / 60, day: s.t / D, net: E.calm(s).net, value: E.valueOf(s) }; start.push(exitAt); }
    for (const b of s.bad) if (luck() < 0.15) { if (luck() < 0.4) doIt(["call", b.k]); else mending ||= b.k; } // some seconds after it broke
    if (s.stage >= 2 && !s.safe) doIt(["safe", 1]);
    if (s.ev && luck() < 0.3) { const k = luck() < 0.5 ? 0 : 1; if (!doIt(["ev", k])) doIt(["ev", 1 - k]); }
    if (s.drop && luck() < 0.25) doIt(["catch"]);
    if (s.t >= s.moveAt && s.stage >= 2) doIt(["move"]);
    const p = E.pitch(s);
    if (p && p.from <= s.stage && E.runRate(s) >= p.run) doIt(["raise", 1, p.asks.map((q) => (luck() < 0.7 ? q.right : 0)), 2]);
    for (const h of [0, 1]) if (!s.auto[h] && s.team[h] >= E.AUTO_FROM) doIt(["auto", h, 1]);
    if (PAPERS.some((x, k) => x.does && x.from <= s.stage && !s.papers.some((q) => q[0] === k) && s.cash > x.cost * 2 && doIt(["paper", k]))) return;
    for (let n = 0; n < (played < 600 ? 2 : 10); n++) { // at first every new thing has to be read
      const w = wishes().find((x) => x[1] <= s.cash);
      if (w && doIt(w[0])) continue;
      const need = Math.min(...wishes().map((x) => x[1])), inc = Math.max(1, E.calm(s).net);
      const list = E.advice(s, s.cash).filter((a) => a.back < 6000);
      if (!list.length) break;
      const pickOf = luck() < P.sharp ? 0 : Math.floor(luck() * Math.min(5, list.length));
      const a = list[pickOf];
      if (need < Infinity && need - s.cash < inc * 3 && a.back > 6 && a.cost > s.cash * 0.2) break; // saves for the goal when it is near
      if (!doIt(a.do)) break;
    }
  };
  for (const [at, len] of P.when(days).sort((a, b) => a[0] - b[0])) {
    if (at < s.t) continue;
    if (at > s.t) { const r = act(["away", at - s.t]); say(`-- back after ${(r.secs / 3600).toFixed(1)} h: +${money(r.cash)}`); }
    for (let i = 0; i < len; i++) {
      if (i === 30) act(["gift", 20000 + Math.floor(at / D)]);
      E.step(s); played++; dry++; secs[s.stage]++;
      if (!E.working(s)) act(["tap", 1 + (luck() < 0.4 ? 1 : 0)]);
      else if (i % 60 < 25) act(["tap", P.taps + luck() >= 2 ? 2 : 1]);
      if (mending && !act(["mend", mending, 6])) mending = null; // by hand, until it runs again
      if (dry > 20) waits[s.stage]++;
      if (i % (played < 600 ? 4 : 2) === 0) turn();
      if (played === marks[0] * 60) { const m = marks.shift(); notes.push(`${m}m ${money(E.calm(s).net)} (${money(s.tot.spent)})`); }
    }
    if (dry > longest[0]) longest = [dry, s.stage];
    const O = OFFICE[s.office + 1];
    if (O && O.from <= s.stage && s.cash >= O.cost) doIt(["office"]);
    dry = 0;
  }
  return { s, start, longest, waits, secs, buys, played, notes };
}

if (process.argv[1]?.endsWith("world-pace.mjs")) {
  const days = Number(process.env.DAYS || 12), whos = (process.env.WHO || "casual,evening,keen,binge").split(","), list = (process.env.BIZ || "kitchen,sneakers,space").split(",");
  const pc = (v, x) => Math.round((100 * v) / x.books.rev);
  for (const who of whos) for (const biz of list) {
    const t0 = performance.now(), { s, start, longest, waits, secs, buys, played, notes } = play({ biz, who, days, seed: Number(process.env.SEED || 3), city: process.env.CITY || "pune", log: !!process.env.LOG });
    console.log(`\n${who} · ${biz} · ${days} days, ${(played / 60).toFixed(0)} min played, ${buys} purchases, ${((performance.now() - t0) / 1000).toFixed(1)} s to simulate`);
    for (const x of start) console.log(`  ${(STAGES[x.stage]?.name || "RINGS THE BELL").padEnd(20)} ${x.min.toFixed(1).padStart(7)} min  real day ${x.day.toFixed(2).padStart(5)}  net ${money(x.net || 0).padStart(7)}/h  worth ${money(x.value || 0).padStart(7)}${x.books ? `  of 100 in: cogs ${pc(x.books.cogs, x)} pay ${pc(x.books.pay, x)} rent ${pc(x.books.rent, x)} ads ${pc(x.books.ads, x)} net ${pc(x.books.net, x)}; busy ${x.books.lines.map((l) => (l ? Math.round(l.full * 100) : "-")).join("/")}, best price ${Math.round(PRICES[x.best].is * 100)}%` : ""}${secs[x.stage] ? `   waits ${Math.round((100 * waits[x.stage]) / secs[x.stage])}%` : ""}`);
    const r = E.calm(s);
    console.log(`  net an hour (and spent so far) after minutes of play: ${notes.join(" · ")}`);
    console.log(`  end: net ${money(r.net)}/h, worth ${money(E.valueOf(s))}, cash ${money(s.cash)}, star ${r.star.toFixed(1)}, wants ${money(r.want)}/h, margin ${Math.round((100 * r.net) / r.rev)}%, own ${Math.round(s.own * 100)}%, cities ${s.at.length}, badges ${s.me.badges.length}, longest wait ${longest[0]} s (${STAGES[longest[1]].name})`);
    console.log(`  products ${s.line.join("/")} · channels ${s.chan.join("/")} · team ${s.team.join("/")} · improvements ${s.ups.length} · office ${s.office} · events ${s.tot.events} of ${EVENTS.length} · busy ${r.lines.map((l) => (l ? Math.round(l.full * 100) : "-")).join("/")}`);
  }
}
