// The rules of startsy world (src/world/), without server or database: the same moves always give the same startup, the books add up,
// nobody gets stuck, every surprise works, all businesses are equally good, and the pace stays the one it was tuned to.
import test from "node:test";
import assert from "node:assert/strict";
import { BUSINESSES, BUSINESS_IDS } from "../src/world/businesses.js";
import { CITIES, MINDS } from "../src/world/cities.js";
import { BASKET, CALAMITIES, FOREVER, GOODS, ISSUES, NORMAL, REGIONS, BREAKS, conditions, dayOf, issueText, market, regionOf, wild } from "../src/world/economy.js";
import { EVENTS } from "../src/world/events.js";
import { CHANNELS, DAY, HEADS, HOUR, LINES, OFFICE, PRICES, UPGRADES } from "../src/world/numbers.js";
import { BADGES, PAPERS, ROUNDS, STAGES } from "../src/world/path.js";
import { RIVALS, rivalsAt } from "../src/world/rivals.js";
import * as E from "../src/world/engine.js";
import { play } from "../scripts/world-pace.mjs";

const copy = (s) => JSON.parse(JSON.stringify(s));
const chai = (more) => Object.assign(E.create({ biz: "chai", name: "Test", city: "pune", seed: 5 }), more);
const run = (s, n) => { for (let i = 0; i < n; i++) E.step(s); return s; };

test("the lists are complete", () => {
  assert.equal(CITIES.length, 52);
  for (const c of CITIES) { assert.equal(c.mix.reduce((a, b) => a + b), 100, c.id); assert.ok(c.who && c.state && c.size > 0, c.id); }
  assert.equal(MINDS.length, 4);
  assert.equal(BUSINESS_IDS.length, 12);
  for (const id of BUSINESS_IDS) {
    const b = BUSINESSES[id];
    assert.equal(b.lines.length, LINES.length, id); assert.equal(b.ups.length, UPGRADES.length, id); assert.equal(b.fit.length, CHANNELS.length, id); assert.equal(b.curve.length, 24, id);
    for (const l of b.lines) assert.ok(l.price[0] > l.price[1] && l.price[1] > 0, `${id} ${l.name}`);
    assert.ok(Math.abs(b.curve.reduce((x, y) => x + y) / 24 - 1) < 0.01, `${id}: an average hour is an average hour`);
  }
  assert.deepEqual(CITIES.map((c) => c.id).filter((id) => RIVALS.filter((r) => r.city === id).length !== 1), []);
  assert.deepEqual(rivalsAt(21000), rivalsAt(21000));
  for (const e of EVENTS) assert.ok(e.title && e.text && e.options.length >= 2 && (!e.biz || BUSINESSES[e.biz]), e.title);
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
});

test("the same moves always give the same startup, also after saving and loading in between", () => {
  const log = [], { s } = play({ biz: "voice", city: "kochi", seed: 42, days: 1.5, who: "casual", moves: log });
  assert.ok(s.stage >= 4 && new Set(log.map((m) => m[1])).size >= 14, "a game with nearly every kind of move");
  let r = E.create({ biz: "voice", name: "Bot", city: "kochi", seed: 42 });
  for (let i = 0; i < log.length; i += 40) { // in parts, as a browser sends them
    const part = log.slice(i, i + 40), to = part.reduce((n, m) => n + m[0] + (m[1] === "away" ? m[2] : 0), r.t);
    assert.ok(E.replay(r, part, to), `part ${i / 40}`);
    r = copy(r); // saved and loaded
  }
  assert.ok(E.replay(r, [], s.t));
  assert.deepEqual(copy(r), copy(s));
  assert.equal(E.mark(r), E.mark(s));
  assert.equal(E.replay(copy(r), [[0, "city", "mumbai"]], r.t), false, "a move that can't be done is noticed");
  assert.equal(E.replay(copy(r), [], r.t + 4000), false, "more than an hour of play at once is not play");
});

test("the books add up to the last S bill in the bank", () => {
  const { s } = play({ biz: "biryani", days: 1, who: "casual" }), b = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const d of s.days) d.slice(1).forEach((v, i) => { b[i] += v; });
  s.today.forEach((v, i) => { b[i] += v; });
  assert.ok(s.days.length <= 14);
  const s2 = chai({ stage: 3, team: [3, 0, 0, 0, 0], line: [40, 12, 3, 0, 0, 0], chan: [6, 5, 0, 0, 0, 0, 0, 0], cash: 5e4 });
  const before = s2.cash; run(s2, 600); E.act(s2, ["line", 0, 1]); E.act(s2, ["tap", 3]); E.act(s2, ["loan"]); run(s2, 300);
  const t = s2.today.map((v, i) => v + s2.days.reduce((n, d) => n + d[i + 1], 0)), B = E.BOOK;
  const sum = t[B.rev] - t[B.cogs] - t[B.pay] - t[B.rent] - t[B.ads] - t[B.fee] - t[B.capex] + t[B.more];
  assert.ok(Math.abs(s2.cash - before - sum) < 12, `${s2.cash - before} is ${sum}`);
  assert.equal(E.netOf(t), t[0] - t[1] - t[2] - t[3] - t[4] - t[5]);
});

test("being away: the team goes on for as long as the office allows, and never at a loss", () => {
  const s = chai({ team: [1, 0, 0, 0, 0], line: [10, 0, 0, 0, 0, 0], stage: 1, cash: 100 }), a = copy(s), b = copy(s);
  const two = E.act(a, ["away", 2 * 3600]), day = E.act(b, ["away", 24 * 3600]);
  assert.ok(two.cash > 0 && Math.abs(two.cash - day.cash) < 1 && day.full, "two hours count in the first office");
  assert.equal(b.t, s.t + 86400);
  assert.equal(b.days.length, 14, "sixty days went by, the last fourteen are in the books");
  const poor = chai({ team: [1, 0, 0, 0, 0], line: [2, 0, 0, 0, 0, 0], chan: [30, 0, 0, 0, 0, 0, 0, 0], stage: 2, cash: 50 });
  assert.ok(E.act(poor, ["away", 7200]).cash >= 0);
  const nobody = chai({});
  assert.equal(E.act(nobody, ["away", 7200]).cash, 0, "without a team nobody serves");
});

test("nobody gets stuck: without money and with every bill there is, a startup still earns", () => {
  const s = chai({ stage: 3, cash: 0, team: [14, 8, 0, 0, 0], line: [3, 1, 0, 0, 0, 0], chan: [40, 30, 10, 5, 0, 0, 0, 0], loan: { sum: 1e6, owe: 1e6, edi: 1e5 } });
  assert.ok(E.calm(s).net < 0);
  for (let i = 0; i < 6000; i++) { E.step(s); const a = E.advice(s, s.cash)[0]; if (a) E.act(s, a.do); } // without a single tap
  assert.ok(E.calm(s).net > 0, "it has worked its way out");
  assert.ok(E.act(s, ["tap", 5]).cash > 0);
  const loud = chai({ stage: 2, cash: 1e4, team: [2, 0, 0, 0, 0], line: [2, 0, 0, 0, 0, 0], chan: [30, 0, 0, 0, 0, 0, 0, 0] }), net = E.calm(loud).net;
  assert.ok(E.act(loud, ["pause", 0]).paused && E.calm(loud).net > net && E.calm(loud).ads === 0, "a campaign can rest");
  assert.ok(!E.act(loud, ["pause", 0]).paused && E.calm(loud).net === net);
});

test("every surprise and every answer to it works, for every business", () => {
  EVENTS.forEach((e, i) => e.options.forEach((o, k) => {
    for (const seed of [1, 2, 3]) {
      const s = chai({ seed, stage: Math.max(1, e.from || 0), team: [2, 0, 0, 0, 0], line: [30, 5, 0, 0, 0, 0], chan: [5, 0, 0, 0, 0, 0, 0, 0], cash: 1e6, biz: e.biz || "chai" });
      run(s, 2); s.ev = [i, s.t + 60, s.t];
      const r = E.act(s, ["ev", k]);
      assert.ok(r && r.say && Number.isFinite(s.cash) && s.cash >= 0, `${e.title}: ${o.label}`);
      assert.equal(s.ev, null);
      run(s, 5);
      assert.ok(Number.isFinite(s.cash));
    }
  }));
  const s = chai({ stage: 1, team: [1, 0, 0, 0, 0], line: [10, 0, 0, 0, 0, 0] }), seen = new Set();
  for (let i = 0; i < 9000; i++) { E.step(s); if (s.ev) { seen.add(s.ev[0]); E.act(s, ["ev", 0]); } }
  assert.ok(seen.size > 8, `they change: ${seen.size}`);
});

// ---- how things are around the startups --------------------------------------------------------------------------------------------------------------
const mid = (more) => chai({ stage: 4, cash: 1e6, team: [10, 6, 2, 0, 0], line: [60, 40, 12, 0, 0, 0], chan: [40, 30, 12, 4, 0, 0, 0, 0], at: ["pune", "mumbai", "kochi"], papers: [[0, 1], [1, 1]], ...more });
const env = (more) => ({ ...copy(NORMAL), n: 5, ...more }), hit = (what, at = "all", force = 2) => env({ now: [{ id: "a1", kind: "calamity", what, at, force }] });

test("the economy: lists that fit together, and one answer for every moment", () => {
  for (const id of BUSINESS_IDS) {
    assert.equal(Object.values(BASKET[id]).reduce((a, b) => a + b), 100, id);
    for (const g of Object.keys(BASKET[id])) assert.ok(GOODS.some((x) => x.id === g), `${id} ${g}`);
    assert.ok(BREAKS[id].length === 2 && issueText({ k: "breakdown" }, id).title, id);
  }
  const names = [...BUSINESS_IDS, ...CITIES.map((c) => c.id), ...REGIONS.map((r) => r.id), ...MINDS.map((m) => m.id), "all"];
  assert.equal(new Set(names).size, names.length, "whom a mood is about is always clear");
  assert.ok(CITIES.every((c) => regionOf[c.id]));
  const now = 1798190000000, H = 36e5, id = "a".repeat(24);
  const log = [
    { id: "x1", kind: "goods", what: "milk", x: 2, from: now - 5 * H, to: now - H }, { id: "x2", kind: "want", what: "mumbai", x: 0.5, from: now - 3 * H, to: FOREVER },
    { id: "x3", kind: "bank", what: "open", x: 0, from: now - 2 * H, to: FOREVER }, { id: "x4", kind: "calamity", what: "flood", at: "west", force: 3, from: now - 90 * 6e4, to: now + H }, { id: "x5", kind: "issue", what: "fire", at: id, from: now - 1000, to: now + H },
  ];
  for (let k = 0; k < 200; k++) { // whatever the moment: from the last change on it was as it is now
    const at = now - k * 7 * 6e4, e = conditions(log, at, id);
    assert.ok(e.n <= at);
    assert.deepEqual(conditions(log, e.n, id), e);
  }
  const e = conditions(log, now, id), before = conditions(log, now - 4 * H), usual = market(dayOf(now)).milk;
  assert.equal(e.goods.milk, usual); assert.equal(before.goods.milk, Math.round(market(dayOf(now - 4 * H)).milk * 200) / 100);
  assert.ok(e.want.mumbai === 0.5 && e.bank.open === 0 && e.now.some((x) => x.what === "flood") && e.now.some((x) => x.what === "fire"));
  assert.ok(!conditions(log, now).now.some((x) => x.what === "fire"), "an issue for one startup is nobody else's business");
  const days = Array.from({ length: 200 }, (_, k) => 20000 + k), all = days.flatMap(wild);
  assert.ok(all.length > 150 && all.length < 300 && new Set(all.map((w) => w.what)).size >= 6 && all.every((w) => w.at !== "all" && w.to > w.from), `${all.length} calamities by themselves in 200 days`);
  assert.ok(days.every((d) => Object.values(market(d)).every((x) => x >= 0.88 && x <= 1.12)));
  const w = all[0], calm = conditions([{ id: "s", kind: "stop", what: w.id, from: w.from + 1000, to: w.to }], w.from + 2000);
  assert.ok(conditions([], w.from + 2000).now.some((x) => x.id === w.id) && !calm.now.some((x) => x.id === w.id), "the owner can end those too");
  assert.equal(conditions([{ id: "s", kind: "dial", what: "nature", x: 0, from: 1, to: FOREVER }], w.from + 2000).now.length, 0);
});

test("calamities: they hit where you are, not every business the same way, and something can be done", () => {
  const s = mid(), net = E.live(s).net, off = mid({ env: hit("flood", "northeast") });
  assert.equal(E.live(off).net, net, "a flood where you have no shop is news, nothing else");
  const part = mid({ env: hit("flood", "kochi") }), west = mid({ env: hit("flood", "west") }), all = mid({ env: hit("flood", "all", 3) });
  assert.ok(E.live(part).net < net && E.live(west).net < E.live(part).net && E.live(all).net < E.live(west).net);
  assert.equal(E.calm(all).net, E.calm(s).net, "goals and investors look at an ordinary day");
  assert.ok(E.act(west, ["ease", "a1"]) && E.live(west).net > E.live(mid({ env: hit("flood", "west") })).net && !E.act(west, ["ease", "a1"]), "half of the damage, once");
  const cabs = Object.assign(E.create({ biz: "cabs", name: "T", city: "delhi" }), { ...mid(), biz: "cabs", env: hit("strike") });
  assert.ok(E.live(cabs).net > E.live({ ...cabs, env: null }).net * 1.3 && !E.act(cabs, ["ease", "a1"]), "no lorries, no trains: everybody takes a cab");
  for (const c of CALAMITIES) for (const biz of BUSINESS_IDS) { const x = mid({ biz, env: hit(c.id, "all", 3) }); assert.ok(Number.isFinite(E.live(x).net) && E.live(x).rev > 0, `${c.id} ${biz}`); }
  assert.equal(E.calamities(chai({ env: hit("flood") })).length, 0, "nobody's first minutes");
});

test("issues: they stay until they are repaired, by hand or by somebody, and insurance pays", () => {
  for (const i of ISSUES) {
    const s = mid(), net = E.live(s).net, cash = s.cash;
    assert.ok(E.strike(s, i.id) && !E.strike(s, i.id), i.id);
    assert.ok(E.live(s).net < net * 0.99, `${i.id} hurts`);
    assert.equal(s.cash < cash, i.takes > 0);
    const hand = copy(s), over = copy(s);
    for (let n = 0; n < i.work; n += 5) assert.ok(E.act(hand, ["mend", i.id, 5]));
    assert.ok(!hand.bad.length && hand.tot.fixed === 1 && Math.abs(E.live(hand).net - net) < 1);
    const safe = Object.assign(copy(s), { safe: 1 });
    assert.ok(E.repairCost(safe, i.id) <= E.repairCost(s, i.id) * 0.21);
    assert.ok(E.act(s, ["call", i.id]).cost > 0 && !s.bad.length && !E.act(s, ["call", i.id]));
    over.badAt = 1e9; run(over, i.lasts); assert.ok(!over.bad.length && !over.tot.fixed, "or it is over by itself");
  }
  const s = mid({ t: 100, evAt: 1e9 }), seen = [];
  for (let n = 0; n < 9000; n++) { E.step(s); if (s.bad.length) { seen.push(s.bad[0].k); E.act(s, ["call", s.bad[0].k]); } }
  assert.ok(seen.length >= 7 && seen.length <= 15 && new Set(seen).size >= 5, `${seen.length} in two and a half hours of play`);
  const quiet = mid({ t: 100, evAt: 1e9, env: env({ issues: 0 }) }); run(quiet, 3000);
  assert.equal(quiet.bad.length + quiet.bads.length, 0, "the owner's dial at zero");
  const insured = mid({ safe: 0 }), before = E.calm(insured).net;
  assert.ok(E.act(insured, ["safe", 1]) && E.calm(insured).net < before && !E.act(insured, ["safe", 1]) && E.act(insured, ["safe", 0]) && E.calm(insured).net === before);
  const sent = mid(); assert.deepEqual(E.act(sent, ["env", env({ now: [{ id: "b1", kind: "issue", what: "rumour", at: "chai", title: "Own words" }, { id: "b2", kind: "issue", what: "fire", at: "leh" }] })]).began, ["rumour"], "whom it is meant for");
  assert.equal(sent.bad[0].title, "Own words");
  assert.ok(!E.act(sent, ["env", env()]), "an older state is no news"); assert.deepEqual(E.act(sent, ["env", env({ n: 6, now: [{ id: "b1", kind: "issue", what: "rumour", at: "chai" }] })]).began, [], "once");
});

test("prices, moods and banks: what the owner turns arrives in the books", () => {
  const s = mid(), r = E.calm(s), dear = mid({ env: env({ goods: { ...NORMAL.goods, milk: 1.5 } }) }), other = mid({ env: env({ goods: { ...NORMAL.goods, metal: 3 } }) });
  assert.ok(E.calm(dear).cogs > r.cogs * 1.1 && E.calm(dear).net < r.net && E.calm(other).net === r.net, "chai needs milk and no steel");
  const less = mid({ env: env({ want: { mumbai: 0.5 } }) }), least = mid({ env: env({ want: { all: 0.5 } }) }), fit = mid({ env: env({ want: { cabs: 0.5, delhi: 0.5, north: 0.3 } }) });
  assert.ok(E.calm(less).want < r.want && E.calm(least).want < E.calm(less).want && E.calm(fit).want === r.want);
  assert.ok(Math.abs(E.calm(least).ads - r.ads) < 1 && E.calm(least).ads / E.calm(least).paid > r.ads / r.paid * 1.5, "the posters cost the same and bring fewer people");
  const shut = mid({ env: env({ bank: { ...NORMAL.bank, open: 0 } }) }), big = mid({ env: env({ bank: { ...NORMAL.bank, hours: 60, fee: 0.2, days: 5 } }) });
  assert.ok(E.loanSum(shut) === 0 && !E.act(shut, ["loan"]) && Math.abs(E.loanSum(big) / E.loanSum(s) - 2) < 0.01);
  const n = E.act(big, ["loan"]).cash; assert.ok(Math.abs(big.loan.owe - n * 1.2) < 1 && Math.abs(big.loan.edi * 5 - big.loan.owe) < 1);
  assert.ok(Math.abs(E.pitch(mid({ env: env({ bank: { ...NORMAL.bank, mood: 0.5 } }) })).value / E.pitch(s).value - 0.5) < 0.001);
  // everything at its worst at once, and still nobody is stuck
  const poor = mid({ cash: 0, env: env({ issues: 4, want: { all: 0.3 }, goods: Object.fromEntries(GOODS.map((g) => [g.id, 3])), bank: { ...NORMAL.bank, open: 0, mood: 0.2 }, now: ["flood", "power", "crash"].map((what, k) => ({ id: "w" + k, kind: "calamity", what, at: "all", force: 3 })) }) });
  run(poor, 3000); assert.ok(poor.cash >= 0 && Number.isFinite(poor.cash) && E.act(poor, ["tap", 5]).cash > 0);
  poor.env = env({ n: 9 }); poor.bad = []; run(poor, 600); assert.ok(poor.cash > 0 && E.calm(poor).net > 0, "when it is over the money is back");
});

test("nonsense from a browser is refused and never pays", () => {
  const s = run(chai({ stage: 9, team: [20, 20, 20, 20, 20], line: [50, 50, 50, 50, 50, 5], cash: 1e6 }), 5), before = copy(s);
  const odd = [undefined, null, -1, 1.5, 99, "0", "constructor", "__proto__", {}, [], NaN, Infinity, true, 1e9];
  const kinds = ["line", "chan", "head", "up", "price", "paper", "city", "goal", "raise", "ev", "auto", "gift", "mail", "seen", "away", "exit", "tap", "env", "mend", "call", "ease", "safe", "nothing", "__proto__", "toString"];
  let cash = s.cash;
  for (const kind of kinds) for (const x of odd) for (const y of [undefined, -5, 1.5, "1", null, {}]) {
    const c = copy(before);
    const r = E.act(c, [kind, x, y, x]);
    assert.ok(Number.isFinite(c.cash) && c.cash >= 0, `${kind} ${String(x)}`);
    if (r && !["away", "tap", "exit", "seen", "auto", "gift", "price", "head"].includes(kind)) assert.ok(c.cash <= cash + 1 || kind === "goal", `${kind} ${JSON.stringify([x, y])}`);
  }
  assert.equal(E.act(copy(before), ["tap", 13]), null);
  const c = copy(before);
  assert.ok(E.act(c, ["tap", 12]) && !E.act(c, ["tap", 1]), "once a second");
});

test("investors: the answers are in your own books, and knowing them pays", () => {
  const s = play({ biz: "skincare", days: 0.2, who: "casual", seed: 4 }).s;
  s.stage = 3; s.rounds = [];
  const p = E.pitch(s);
  assert.equal(p.asks.length, 3);
  for (const q of p.asks) assert.ok(new Set(q.options).size === 3, `${q.id}: three different answers`);
  assert.ok(E.offerCash(p, 1, 3) > E.offerCash(p, 1, 0) * 1.3);
  assert.ok(E.offerCash(p, 2, 3) > E.offerCash(p, 1, 3));
});

test("the way is clear: every stage has goals on several pages, and nothing asks for what is not open yet", () => {
  STAGES.forEach((st, k) => {
    assert.ok(st.goals.length >= 3 && st.goals.length <= 4);
    for (const g of st.goals) {
      if (g.line) assert.ok(LINES[g.line[0]].from <= k, st.id);
      if (g.chan) assert.ok(CHANNELS[g.chan[0]].from <= k, st.id);
      if (g.head) assert.ok(HEADS[g.head[0]].from <= k, st.id);
      if (g.paper !== undefined) assert.ok(PAPERS[g.paper].from <= k, st.id);
      if (g.round !== undefined) assert.ok(ROUNDS[g.round].from <= k, st.id);
    }
  });
  assert.ok(OFFICE.every((o, i) => !i || (o.from ?? 0) >= (OFFICE[i - 1].from ?? 0)));
  assert.equal(PRICES[2].is, 0);
});

test("the pace: something to do all the time at first, and years ahead of you later", () => {
  const p = play({ biz: "chai", days: 16, who: "casual", seed: 3 }), at = (k) => p.start.find((x) => x.stage === k);
  assert.ok(at(1).min < 2.5, `first customers after ${at(1).min} minutes`);
  assert.ok(at(3).min > 4 && at(3).min < 14, `the Angel stage after ${at(3).min} minutes`);
  assert.ok(at(7).day > 1 && at(7).day < 6, `a unicorn on day ${at(7).day}`);
  assert.ok(at(9).day > 7, `the stock exchange not before day ${at(9).day}`);
  const first = play({ biz: "drones", days: 0.1, who: "casual", seed: 3 });
  assert.ok(first.longest[0] <= 45, `never more than ${first.longest[0]} seconds with nothing to buy`);
});

test("fair: no business and no home city is the easy one", () => {
  const net = (o) => [1, 2, 3].reduce((n, seed) => n + E.calm(play({ days: 3, who: "casual", seed, ...o }).s).net / 3, 0); // three games each: luck evens out
  const all = BUSINESS_IDS.map((biz) => net({ biz })), homes = ["mumbai", "leh", "patna", "imphal"].map((city) => net({ biz: "events", city }));
  for (const list of [all, homes]) assert.ok(Math.max(...list) / Math.min(...list) < 1.35, list.map((n) => Math.round(n / 1e5)).join(" "));
});

test("ringing the bell: the startup ends, what the founder is known for stays and helps the next one", () => {
  const s = chai({ stage: 9, done: [0, 1, 2, 3], team: [30, 20, 20, 20, 20], line: [300, 200, 200, 100, 80, 50], chan: [50, 50, 50, 40, 40, 30, 20, 10], own: 0.5, cash: 1e9 });
  const r = E.act(s, ["exit", "ipo"]);
  assert.ok(r.rep > 0 && s.over && s.me.exits.length === 1);
  assert.equal(E.act(s, ["tap", 1]), null, "it is over");
  const next = E.create({ biz: "games", name: "Next", city: "goa", seed: 1, me: s.me });
  assert.ok(next.me.badges.includes("exit"));
  const plain = E.create({ biz: "games", name: "Next", city: "goa", seed: 1 });
  Object.assign(next, { city: "pune", at: ["pune"] }); Object.assign(plain, { city: "pune", at: ["pune"] });
  assert.ok(E.calm(next).gross > E.calm(plain).gross);
  assert.equal(E.act(chai({ stage: 2 }), ["exit", "sold"]), null, "nobody buys an idea");
  assert.ok(HOUR * 24 === DAY);
});
