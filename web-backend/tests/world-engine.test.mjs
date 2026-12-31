// The rules of startsy world (src/world/), without server or database: the same moves always give the same startup, the books add up,
// whoever is careful survives and whoever isn't goes bankrupt, every surprise works, all businesses are equally good, the pace stays the
// one it was tuned to, and whoever played before the rules changed keeps what they have.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { BUSINESSES, BUSINESS_IDS, LAYERS } from "../src/world/businesses.js";
import * as P from "../src/world/supply.js";
import { CITIES, MINDS } from "../src/world/cities.js";
import { BASKET, CALAMITIES, FOREVER, GOODS, ISSUES, LOCAL, NORMAL, REGIONS, BREAKS, SCARCE, conditions, dayOf, goodsFor, issueText, market, regionOf, wild } from "../src/world/economy.js";
import { EVENTS } from "../src/world/events.js";
import * as F from "../src/world/fund.js";
import { CHANNELS, BRINK, DAY, HEADS, HOUR, LINES, MONTH, NOTICE, PRICES, SALE, UPGRADES, VERSION, VESTING } from "../src/world/numbers.js";
import { BADGES, PAPERS, ROUNDS, STAGES } from "../src/world/path.js";
import { RIVALS, rivalsAt } from "../src/world/rivals.js";
import * as D from "../src/world/deals.js";
import * as L from "../src/world/life.js";
import * as E from "../src/world/engine.js";
import * as T from "../src/world/tax.js";
import { asBefore, isOld, renew } from "../src/world/since.js";
import { play } from "../scripts/world-pace.mjs";

const copy = (s) => JSON.parse(JSON.stringify(s));
const kitchen = (more) => Object.assign(E.create({ biz: "kitchen", name: "Test", city: "pune", seed: 5 }), more);
const run = (s, n) => { for (let i = 0; i < n; i++) E.step(s); return s; };

test("the lists are complete", () => {
  assert.equal(CITIES.length, 52);
  for (const c of CITIES) { assert.equal(c.mix.reduce((a, b) => a + b), 100, c.id); assert.ok(c.who && c.state && c.size > 0, c.id); }
  assert.equal(MINDS.length, 4);
  assert.equal(BUSINESS_IDS.length, 25);
  for (const id of BUSINESS_IDS) {
    const b = BUSINESSES[id];
    assert.equal(b.lines.length, LINES.length, id); assert.equal(b.ups.length, UPGRADES.length, id); assert.equal(b.fit.length, CHANNELS.length, id); assert.equal(b.curve.length, 24, id);
    for (const l of b.lines) assert.ok(l.price[0] > l.price[1] && l.price[1] > 0, `${id} ${l.name}`);
    assert.ok(Math.abs(b.curve.reduce((x, y) => x + y) / 24 - 1) < 0.01, `${id}: an average hour is an average hour`);
    assert.ok(LAYERS[b.layer] && b.what && b.serve && b.paper.length === 3 && b.move.length === 2, id);
    assert.ok(P.NEEDS[id].length === 4 && new Set(P.NEEDS[id]).size === 4 && P.NEEDS[id].every((x) => BUSINESSES[x] && x !== id) && P.SUPPLY[id].why, `${id}: who supplies it`);
    assert.ok(BUSINESS_IDS.filter((x) => P.slotOf(x, id)).length >= 2, `${id}: whom it supplies`);
    assert.ok(EVENTS.filter((e) => e.biz === id).length >= 2, `${id}: surprises of its own`);
  }
  assert.deepEqual([1, 2, 3, 4].map((n) => BUSINESS_IDS.filter((id) => BUSINESSES[id].layer === n).length), [6, 6, 7, 6]);
  assert.deepEqual(CITIES.map((c) => c.id).filter((id) => RIVALS.filter((r) => r.city === id).length !== 1), []);
  assert.deepEqual(rivalsAt(21000), rivalsAt(21000));
  for (const e of EVENTS) assert.ok(e.title && e.text && e.options.length >= 2 && (!e.biz || BUSINESSES[e.biz]), e.title);
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
});

test("no names from the real world: offices, laws, brands and apps are startsy's own", () => {
  const short = /\b(RBI|SEBI|GST|UPI|FSSAI|DGCA|BIS|ISO|DPIIT|NPCI|MCA|NABL|CDSCO|IRDAI|ISRO|NSE|BSE|DPDP|Ola|Uber|Zepto)\b/, long = /whatsapp|instagram|youtube|facebook|linkedin|twitter|telegram|google|paytm|phonepe|zomato|swiggy|blinkit|rapido|flipkart|amazon|netflix|aadhaar|sensex|nifty|startup india|make in india|reserve bank/i;
  const files = (dir) => fs.readdirSync(new URL(dir, import.meta.url), { recursive: true }).filter((f) => /\.jsx?$/.test(f)).map((f) => new URL(`${dir}${f.replaceAll("\\", "/")}`, import.meta.url));
  for (const f of [...files("../src/world/"), ...files("../../website/src/world/")]) fs.readFileSync(f, "utf8").split("\n").forEach((line, i) => assert.ok(!short.test(line) && !long.test(line), `${f.pathname.split("/").pop()}:${i + 1} ${line.trim().slice(0, 120)}`));
});

test("the same moves always give the same startup, also after saving and loading in between", () => {
  const log = [], { s } = play({ biz: "ai", city: "kochi", seed: 42, days: 3, who: "casual", moves: log });
  assert.ok(s.stage >= 4 && new Set(log.map((m) => m[1])).size >= 14, `a game with nearly every kind of move: ${s.stage}, ${[...new Set(log.map((m) => m[1]))]}`);
  let r = E.create({ biz: "ai", name: "Bot", city: "kochi", seed: 42 });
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
  const { s } = play({ biz: "quick", days: 1, who: "casual" }), b = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const d of s.days) d.slice(1).forEach((v, i) => { b[i] += v; });
  s.today.forEach((v, i) => { b[i] += v; });
  assert.ok(s.days.length <= 14);
  const s2 = kitchen({ stage: 3, team: [3, 0, 0, 0, 0], line: [40, 12, 3, 0, 0, 0], chan: [6, 5, 0, 0, 0, 0, 0, 0], cash: 5e4 });
  const before = s2.cash; run(s2, 600); E.act(s2, ["line", 0, 1]); E.act(s2, ["tap", 3]); E.act(s2, ["loan"]); run(s2, 300);
  const t = s2.today.map((v, i) => v + s2.days.reduce((n, d) => n + d[i + 1], 0)), B = E.BOOK;
  const sum = t[B.rev] - t[B.cogs] - t[B.pay] - t[B.rent] - t[B.ads] - t[B.fee] - t[B.capex] + t[B.more];
  assert.ok(Math.abs(s2.cash - before - sum) < 12, `${s2.cash - before} is ${sum}`);
  assert.equal(E.netOf(t), t[0] - t[1] - t[2] - t[3] - t[4] - t[5]);
});

test("being away: the team goes on for as long as the office allows, stops when the money is gone, and without somebody in operations nobody opens the doors", () => {
  const s = kitchen({ team: [1, 0, 0, 0, 0], line: [10, 0, 0, 0, 0, 0], chan: [6, 0, 0, 0, 0, 0, 0, 0], stage: 1, cash: 100 }), a = copy(s), b = copy(s);
  const two = E.act(a, ["away", 2 * 3600]), day = E.act(b, ["away", 24 * 3600]);
  assert.ok(two.cash > 0 && Math.abs(two.cash - day.cash) < 1 && day.full, "two hours count in the first office");
  assert.equal(b.t, s.t + 86400);
  assert.equal(b.days.length, 14, "sixty days went by, the last fourteen are in the books");
  const loss = { team: [1, 0, 0, 0, 0], line: [2, 0, 0, 0, 0, 0], chan: [30, 0, 0, 0, 0, 0, 0, 0], stage: 2 }, poor = kitchen({ ...loss, cash: 50 }), red = kitchen({ ...loss, cash: -50, t: 1000, red: 1 });
  assert.ok(E.calm(poor).net < 0 && Math.abs(E.act(poor, ["away", 7200]).cash + 50) < 0.01 && Math.abs(poor.cash) < 0.01, "a loss eats what is there, and no more");
  assert.ok(E.act(red, ["away", 7200]) && red.cash === -50 && !red.over, "S Bank waits as well");
  for (const x of [kitchen({}), kitchen({ ...loss, cash: 50, team: [0, 4, 0, 0, 0], left: { 0: 4 } })]) { const { cash } = x; assert.equal(E.act(x, ["away", 7200]).cash, 0); assert.equal(x.cash, cash); }
});

test("a company can fail: a warning, the reasons, what is left for everybody who owns a part of it, and a new start", () => {
  const poor = () => kitchen({ stage: 3, t: 10, cash: 3000, own: 0.6, team: [3, 8, 0, 0, 0], line: [3, 1, 0, 0, 0, 0], chan: [40, 30, 10, 5, 0, 0, 0, 0], crew: { 1: ["abc", 0, 0.3] }, holders: [["old", 0.1]], evAt: 1e9, badAt: 1e9, dropAt: 1e9 });
  const s = poor(); assert.ok(E.calm(s).net < 0 && E.leaks(s)[0].id === "ads");
  while (s.cash >= 0) E.step(s);
  assert.ok(s.red === Math.round(E.valueOf(s)) && !s.over && E.brinkOf(s) >= Math.floor(BRINK * s.red));
  let worth, brink, last; while (!s.over) { worth = Math.round(E.valueOf(s)); brink = E.brinkOf(s); last = s.cash; E.step(s); assert.ok(s.t < 1e5); }
  assert.ok(last > -brink && s.cash <= -brink * 0.99, "not before S Bank's limit, and not long after it");
  const o = s.over, left = Math.round(worth * SALE) - o.debts;
  assert.ok(o.how === "broke" && o.worth === worth && o.value === Math.round(worth * SALE) && o.debts > 0 && left > 0 && o.why.length > 0 && o.why[0].id === "ads" && o.why[0].hour > 0);
  assert.deepEqual([o.stake, o.pays], [Math.round(left * 0.6), [["abc", Math.round(left * 0.3)], ["old", Math.round(left * 0.1)]]]);
  assert.equal(E.act(s, ["tap", 1]), null, "it is over");
  assert.ok(s.me.purse === o.stake && s.me.exits.at(-1).how === "broke" && s.me.rep === 0);
  const next = E.create({ biz: "fitness", name: "Next", city: "goa", seed: 1, me: copy(s.me), capital: 1000 });
  assert.deepEqual([next.cash, next.me.purse, next.stage], [1000, o.stake - 1000, 0]);
  // with money again the bank forgets, and what the list of reasons says is what helps
  const back = poor(); while (back.cash >= 0) E.step(back); run(back, 100); back.cash = 1e4; E.step(back); assert.equal(back.red, 0);
  const falls = poor(); while (falls.cash >= 0) E.step(falls); const was = E.brinkOf(falls); falls.line = [1, 0, 0, 0, 0, 0]; const less = copy(falls); assert.ok(E.valueOf(less) < falls.red / 2 && E.brinkOf(less) >= Math.floor(BRINK * less.red) && was > 0, "worth less all at once: the limit stays");
  const saved = poor(), help = { ads: (i) => ["pause", i], empty: (i) => ["less", i, Math.ceil(saved.line[i] / 3)], team: (i) => ["fire", i], price: (i) => ["price", i] };
  for (let n = 0; n < 12 && E.calm(saved).net < 0; n++) { const l = E.leaks(saved)[0], was = E.calm(saved).net; assert.ok(E.act(saved, help[l.id](l.i)) && Math.abs(E.calm(saved).net - was - l.hour) <= Math.max(1, l.id === "empty" ? 1e9 : 1), `${l.id} brings what it says`); }
  assert.ok(E.calm(saved).net > 0);
  // whoever has debts that are higher than what is left gets nothing, and owes nothing
  const deep = kitchen({ ...poor(), loan: { sum: 1e9, owe: 1e9, edi: 1e3 }, cash: -1e8 }); E.step(deep); assert.ok(deep.over.how === "broke" && deep.over.stake === 0 && !deep.over.pays.length && deep.me.purse === 0);
});

test("whoever is careful survives, whoever buys blindly doesn't", () => {
  for (const [biz, seed] of [["kitchen", 3], ["space", 4]]) assert.ok(!play({ biz, seed, days: 2, who: "casual" }).s.over, biz);
  let broke = 0;
  for (const seed of [1, 2, 3, 4]) { // everything that can be paid for, every six seconds, whatever it is
    const s = kitchen({ seed }), list = [...LINES.map((_, i) => ["line", i, 1]), ...CHANNELS.map((_, i) => ["chan", i, 1]), ...HEADS.map((_, i) => ["head", i, 1])];
    for (let i = 0; i < 150 * 60 && !s.over; i++) {
      E.step(s); if (!s.red) E.act(s, ["tap", 2]); // once it is below zero they only look on
      if (i % 6) continue;
      STAGES[s.stage].goals.forEach((_, k) => E.act(s, ["goal", k])); E.act(s, ["stage"]);
      if (s.ev) E.act(s, ["ev", 0]);
      const can = list.filter(([kind, x]) => E.levelCost(s, kind === "head" ? "team" : kind, x) <= s.cash); if (can.length) E.act(s, can[Math.floor(E.hash(seed, i, 1) * can.length)]);
    }
    if (s.over?.how === "broke") broke++;
  }
  assert.ok(broke >= 3, `${broke} of 4 are bankrupt within two and a half hours`);
});

test("every surprise and every answer to it works, for every business", () => {
  EVENTS.forEach((e, i) => e.options.forEach((o, k) => {
    for (const seed of [1, 2, 3]) {
      const s = kitchen({ seed, stage: Math.max(1, e.from || 0), team: [2, 0, 0, 0, 0], line: [30, 5, 0, 0, 0, 0], chan: [5, 0, 0, 0, 0, 0, 0, 0], cash: 1e6, biz: e.biz || "kitchen" });
      run(s, 2); s.ev = [i, s.t + 60, s.t];
      const r = E.act(s, ["ev", k]);
      assert.ok(r && r.say && Number.isFinite(s.cash) && Number.isFinite(r.total), `${e.title}: ${o.label}`);
      assert.equal(s.ev, null);
      run(s, 5);
      assert.ok(Number.isFinite(s.cash));
    }
  }));
  const s = kitchen({ stage: 2, team: [1, 0, 0, 0, 0], line: [10, 0, 0, 0, 0, 0] }), seen = new Set();
  for (let i = 0; i < 9000; i++) { s.cash = 1e6; E.step(s); if (s.ev) { seen.add(s.ev[0]); E.act(s, ["ev", 0]); } }
  assert.ok(seen.size > 8, `they change: ${seen.size}`);
  const late = kitchen({ stage: 2, team: [1, 0, 0, 0, 0], line: [10, 0, 0, 0, 0, 0], ev: [0, 101, 11], t: 100, evAt: 1e9 }), star = E.live(late).star; run(late, 1); assert.ok(!late.ev && E.live(late).star < star, "a question that nobody answers costs trust");
});

// ---- how things are around the startups --------------------------------------------------------------------------------------------------------------
const mid = (more) => kitchen({ stage: 4, cash: 1e6, team: [14, 8, 2, 0, 0], line: [50, 35, 12, 0, 0, 0], chan: [50, 25, 0, 0, 0, 0, 0, 0], at: ["pune", "mumbai", "kochi"], papers: [[0, 1], [1, 1]], ...more });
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
  assert.equal(E.calamities(kitchen({ env: hit("flood") })).length, 0, "nobody's first minutes");
});

test("decisions: the owner says how much they can hurt; at the usual level they are as written", () => {
  const good = (d) => (d[0] === "secs" ? d[1] > 0 : d[1] === "star" ? d[2] > 0 : d[1] === "cogs" || d[1] === "bills" ? d[2] < 1 : d[2] > 1), size = (d) => (d[0] === "secs" ? Math.abs(d[1]) : d[1] === "star" ? Math.abs(d[2]) : Math.abs(d[2] - 1));
  EVENTS.forEach((e, i) => {
    assert.deepEqual(E.answersTo(mid(), i), e.options); assert.deepEqual(E.answersTo(mid({ env: env({ hard: 1 }) }), i), e.options);
    for (const hard of [0.5, 1.5, 2]) E.answersTo(mid({ env: env({ hard }) }), i).forEach((o, k) => {
      const was = e.options[k], more = (a, b) => (hard > 1 ? a >= b : a <= b);
      if (was.costs) assert.equal(o.costs, was.costs * hard);
      if (was.odds) assert.ok(o.odds > 0 && o.odds < 1 && more(was.odds, o.odds));
      for (const [now, then] of [[o.does, was.does], [o.else || [], was.else || []]]) now.forEach((d, n) => { assert.equal(good(d), good(then[n])); if (good(d)) assert.deepEqual(d, then[n]); else assert.ok(more(size(d), size(then[n])) && (d[0] === "secs" || d[1] === "star" || d[2] >= 0.2)); });
    });
  });
  const i = EVENTS.findIndex((e) => e.options.some((o) => o.costs)), k = EVENTS[i].options.findIndex((o) => o.costs), paid = (hard) => { const s = mid({ ev: [i, 1e9, 5], env: env({ hard }) }), cash = s.cash; assert.ok(E.act(s, ["ev", k])); return cash - s.cash; };
  assert.ok(paid(2) > paid(1) && paid(1) > paid(0.5), "and that is what is paid");
  const late = (hard) => { const s = mid({ t: 100, evAt: 1e9, badAt: 1e9, ev: [i, 101, 5], env: env({ hard }) }); E.step(s); return s.boosts.find((b) => b[3] === "late")[1]; };
  assert.deepEqual([late(1), late(2)], [-0.3, -0.6], "nobody answered");
  assert.deepEqual([conditions([{ id: "h", kind: "dial", what: "hard", x: 2, from: 1, to: FOREVER }], 9e12 / 10).hard, conditions([], 9e11).hard], [2, undefined]);
});

test("issues: they stay until they are repaired, by hand or by somebody, and insurance pays", () => {
  for (const i of ISSUES) {
    const s = mid(), net = E.live(s).net, cash = s.cash;
    assert.ok(E.strike(s, i.id) && !E.strike(s, i.id), i.id);
    assert.ok(E.live(s).net < net * 0.99, `${i.id} hurts`);
    assert.equal(s.cash < cash, i.takes > 0);
    const hand = copy(s), over = copy(s);
    assert.ok(i.work >= 100 && i.work <= 500, `${i.id}: ${i.work} taps`);
    assert.ok(E.act(hand, ["mend", i.id, 12]) && !E.act(hand, ["mend", i.id, 12]) && !E.act(copy(s), ["mend", i.id, 13]), "once a second, as many as fingers can");
    assert.equal(E.act(hand, ["mend", i.id, i.work - 12, 1]).left, 0);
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
  const sent = mid(); assert.deepEqual(E.act(sent, ["env", env({ now: [{ id: "b1", kind: "issue", what: "rumour", at: "kitchen", title: "Own words" }, { id: "b2", kind: "issue", what: "fire", at: "leh" }] })]).began, ["rumour"], "whom it is meant for");
  assert.equal(sent.bad[0].title, "Own words");
  assert.ok(!E.act(sent, ["env", env()]), "an older state is no news"); assert.deepEqual(E.act(sent, ["env", env({ n: 6, now: [{ id: "b1", kind: "issue", what: "rumour", at: "kitchen" }] })]).began, [], "once");
});

test("the neighbours: what nobody makes next door costs more", () => {
  const made = (goods) => env({ made: { pune: goods } }), all = Object.keys(LOCAL);
  for (const biz of BUSINESS_IDS) { const part = Object.entries(BASKET[biz]).filter(([g]) => LOCAL[g]).reduce((n, [, p]) => n + p / 100, 0); assert.ok(Math.abs(goodsFor(env(), biz, "pune") - goodsFor(made(all), biz, "pune") - part * (SCARCE - 1)) < 1e-9, biz); }
  assert.ok(E.calm(mid({ env: made(["paper", "power"]) })).net > E.calm(mid({ env: env() })).net && E.calm(mid({ env: env({ made: { leh: all } }) })).net === E.calm(mid({ env: env() })).net, "it has to be your own city");
  const now = 1798190000000, e = conditions([{ id: "m1", kind: "made", what: "paper", at: "pune", from: now - 5000, to: FOREVER }, { id: "m2", kind: "made", what: "fuel", at: "pune", from: now - 9000, to: now - 10 }], now);
  assert.deepEqual([e.made, e.n], [{ pune: ["paper"] }, now - 10]);
});

test("a city is split between those who do the same: the better strategy wins, size never counts, and nobody loses more than half", () => {
  const card = (s) => { const r = E.calm(s); return { biz: s.biz, price: s.price, star: r.star, ads: r.ads / r.gross, serve: r.served / r.want }; };
  const beside = (me, them, n = 1) => { const o = mid({ at: ["pune"], ...them }), s = mid({ at: ["pune"], ...me }), c = card(mid({ at: ["pune"], ...me })), Q = (n * E.pull(card(o), "pune") * E.counts(o.stage)) / E.effort(c); s.env = env({ market: { pune: [Q, n * E.counts(o.stage), n, "Them", "x", 0] } }); return [E.shares(s)[0], s]; };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is ${b}`), alone = mid({ at: ["pune"], env: env() });
  const [even, two] = beside({}, {});
  near(even.share, 0.5); near(even.keeps, 0.65); near(E.calm(two).want / E.calm(alone).want, 0.65); near(E.calm(two).ads, E.calm(alone).ads);
  for (const [better, worse] of [[{ price: 1 }, { price: 3 }], [{ ups: [2, 6] }, {}], [{}, { chan: [20, 10, 0, 0, 0, 0, 0, 0] }], [{}, { line: [3, 0, 0, 0, 0, 0] }]]) { const [x] = beside(better, worse), [y] = beside(worse, better); assert.ok(x.share > 0.5 && y.share < 0.5 && x.keeps > y.keeps, JSON.stringify(better)); near(x.share + y.share, 1); }
  assert.ok(beside({ price: 0 }, { price: 5 })[0].keeps > 1, "whoever wins a busy street clearly has more customers than alone");
  assert.equal(beside({}, {}, 30)[0].keeps, 0.5, "never more than half is lost"); assert.ok(beside({ price: 0 }, { price: 4 }, 3)[0].keeps > beside({}, {}, 3)[0].keeps, "being better pays in a crowd too");
  near(beside({ stage: 1 }, {})[0].keeps, 1); near(beside({ stage: 2 }, {})[0].keeps, 1 - 0.35 / 3); assert.ok(beside({}, { stage: 2 })[0].keeps > even.keeps, "whoever is new is left alone, and takes little");
  const wide = mid({ env: env({ market: { kochi: [1e9, 1, 1, "Them", "x", 0], leh: [1e9, 1, 1, "Them", "x", 0] } }) }), lost = 1 - E.calm(wide).want / E.calm(mid({ env: env() })).want;
  assert.ok(lost > 0 && lost < 0.1 && E.shares(wide).length === 1, "one of three cities, and none where it isn't");
  const why = E.reasons({ ...card(alone), price: 1 }, { ...card(alone), star: 4.5, ads: 0.01, serve: 0.6 }, "pune"); assert.ok(why.price > 1 && why.star < 1 && why.ads > 1 && why.serve > 1);
  const best = (s) => PRICES.map((p, k) => [E.rates({ ...s, price: k }, 1, false).net, k]).sort((x, y) => y[0] - x[0])[0][1];
  assert.ok(best(two) < best(alone), "with somebody next door the best price is a lower one");
});

test("growing in a city: more customers and revenue there, five steps, and nothing for whoever isn't there", () => {
  const s = mid({ t: 10, cash: 1e12, line: [48, 32, 9, 0, 0, 0] }), was = E.calm(s), sum = (x) => E.origins(x).reduce((n, o) => n + o.rev, 0), at = (x, id) => E.origins(x).find((o) => o.city === id);
  assert.ok(Math.abs(sum(s) / was.rev - 1) < 1e-9, "the revenue of all cities is what the products sell");
  for (const id of s.at) {
    const x = copy(s), e = E.growth(x, id), cost = E.growCost(x, id), cash = x.cash;
    assert.deepEqual(E.act(x, ["grow", id]), { grown: 1 }); assert.equal(cash - x.cash, cost);
    assert.ok(e.rev > 0 && e.want > 0 && Math.abs(at(x, id).rev - at(s, id).rev - e.rev) < 1e-6 && Math.abs(E.calm(x).net - was.net - e.net) < 1e-6, `${id}: what was promised is what comes`);
    assert.ok(E.calm(x).rev > was.rev && E.growCost(x, id) > cost * 3.8 && E.growCost(x, id) < cost * 4.2);
    for (let k = 0; k < 4; k++) assert.ok(E.act(x, ["grow", id]));
    assert.equal(E.act(x, ["grow", id]), null, "five steps");
  }
  const earned = mid({ days: [[1, 24e6, 0, 0, 0, 0, 0, 0, 0]] }), idle = { ...earned, off: [0, 1] }; assert.equal(E.growCost(idle, "pune"), E.growCost(earned, "pune"), "a pause in marketing makes it no cheaper");
  const half = copy(s); E.act(half, ["city", "delhi", 1]); assert.equal(E.act(half, ["grow", "delhi"]), null, "a franchise is bought back first"); E.act(half, ["city", "delhi", 3]); assert.ok(E.act(half, ["grow", "delhi"]));
  for (const bad of [["grow", "leh"], ["grow", "toString"], ["grow"], ["grow", 0]]) assert.equal(E.act(copy(s), bad), null, bad.join());
  assert.equal(E.act(mid({ at: ["pune"], cash: 1e12 }), ["grow", "pune"]), null); assert.equal(E.act(mid({ cash: 5 }), ["grow", "pune"]), null);
  assert.ok(E.may(0, ["grow", "pune"]) && !E.may(1, ["grow", "pune"]));
  const now = mid({ v: 2, crew: { 1: ["x", 5, 0.2, 0] } }), before = copy(now); assert.deepEqual(renew(now), { ...before, v: VERSION }, "a startup from the version before keeps everybody");
});

test("a new city brings customers and a team that serves them: a branch, a franchise or a partner who is at home there", () => {
  const s = mid({ t: 10, cash: 1e9, line: [48, 32, 9, 0, 0, 0] }), was = E.calm(s), at = (s, id) => E.origins(s).find((o) => o.city === id).want, go = (way, more) => { const x = copy({ ...s, ...more }); return [E.act(x, ["city", "delhi", way]), x]; };
  const deal = { deals: [{ id: "a", name: "Ghar", biz: "home", city: "delhi", to: 1e9, does: [] }] };
  assert.ok(Math.abs(E.origins(s).reduce((n, o) => n + o.want, 0) / was.want - 1) < 1e-9 && E.origins(s).length === 3, "all cities together are the demand");
  const [, own] = go(0), [, half] = go(1), [ok, led] = go(2, deal), price = E.cityCost(s, "delhi");
  assert.deepEqual([1e9 - own.cash, 1e9 - half.cash, 1e9 - led.cash], [price, Math.ceil(price / 2), Math.ceil(price / 2)]);
  assert.ok(ok && go(2)[0] === null && go(2, { deals: [{ ...deal.deals[0], city: "leh" }] })[0] === null && go(2, { deals: [{ ...deal.deals[0], to: 0 }] })[0] === null, "only with a deal that runs, and only where the partner is at home");
  for (const [way, x] of [[0, own], [1, half], [2, led]]) { const e = E.expand({ ...s, ...(way === 2 && deal) }, "delhi", way), now = E.calm(x), base = way === 2 ? E.calm({ ...copy(s), ...deal }) : was; assert.ok(Math.abs(now.want - base.want - e.want) < 1e-6 && Math.abs(now.net - base.net - e.net) < 1e-6 && e.want > 0 && e.net > 0, `way ${way}: what was promised is what comes`); }
  assert.ok(Math.abs(at(half, "delhi") / at(own, "delhi") - 0.5) < 0.02 && Math.abs(E.calm(led).want / E.calm(own).want - 1) < 0.05, "half of the customers with a franchise, all of them with a partner");
  assert.ok(E.calm(own).served / was.served > 1.05 && E.partIn(own, "delhi") > E.partIn(half, "delhi"), "a branch has a team of its own");
  assert.ok(E.expand(s, "delhi", 0, 2).want < E.expand(s, "delhi").want, "two others who do the same there take their part");
  // a franchise can be bought back, once, and then it is a branch like any other
  const back = E.cityCost(half, "delhi", 3); assert.equal(back, Math.ceil(price * 0.6)); assert.equal(E.act(copy(own), ["city", "delhi", 3]), null);
  const cash = half.cash; assert.ok(E.act(half, ["city", "delhi", 3]) && half.cash === cash - back && half.at.length === 4 && half.franchise.length === 0 && E.calm(half).want === E.calm(own).want);
  for (const bad of [["city", "delhi"], ["city", "delhi", 1], ["city", "delhi", 3], ["city", "leh", 3], ["city", "leh", 4], ["city", "leh", -1], ["city", "leh", 0.5], ["city", "leh", "0"], ["city", "toString", 0]]) assert.equal(E.act(copy(half), bad), null, bad.join());
  const old = mid({ t: 10, cash: 1e9 }); delete old.franchise; assert.ok(E.act(old, ["city", "delhi", 1]) && old.franchise.length === 1, "a game that was saved before there were franchises");
});

test("too busy or too quiet: what a little more capacity would bring decides, and the product that misses the most is named", () => {
  const see = (more) => { const s = mid({ env: env(), ...more }), r = E.rates(s), up = E.rates({ ...s, boosts: [["cap", 1.0001, s.t + 1]] }); return { ...E.scales(r), want: r.want, real: (up.rev / r.rev - 1) / 0.0001 }; };
  const loud = { chan: [150, 90, 60, 20, 0, 0, 0, 0] }, all = [{ chan: [40, 30, 12, 4, 0, 0, 0, 0], line: [48, 32, 9, 0, 0, 0] }, { line: [400, 300, 200, 0, 0, 0] }, loud, { ...loud, line: [200, 20, 90, 0, 0, 0] }, { chan: [1, 0, 0, 0, 0, 0, 0, 0] }].map(see);
  for (const x of all) assert.ok(Math.abs(x.busy - x.real) < 0.01 && (x.cap < x.want) === (x.busy > 0.5), JSON.stringify(x));
  assert.deepEqual([all[0].kind, all[1].kind, all[2].kind, all[3].i, all[4].kind], ["", "demand", "capacity", 1, "demand"]);
});

const trade = (biz, buyer, more) => ({ c: `c-${biz}`, id: "x", name: "Haan Ji", biz, hue: 1, city: "delhi", buys: 1, slot: P.slotOf(buyer, biz), rate: P.usual(biz, buyer), rev: 0, on: 1, ...more });
const dealing = (s, ...list) => ({ ...s, env: { ...(s.env || env()), trade: list } });

test("deals: what a supplier brings, for every pair there is, and that a share is a share of every sale", () => {
  for (const buyer of BUSINESS_IDS) for (const seller of BUSINESS_IDS.filter((x) => P.slotOf(buyer, x))) {
    const s = mid({ biz: buyer }), x = trade(seller, buyer), at = (rate, more) => D.brings(s, { ...x, rate, ...more }), good = at(D.aims(seller, buyer)), name = `${buyer} buys from ${seller}`;
    assert.ok(at(x.rate).help > -1 && good.all > 0 && good.saves > 0 && Math.abs(at(x.rate).saves) < 1e-6, name);
    assert.ok(at(P.within(0, seller, buyer)).all > good.all && good.all > at(P.within(1, seller, buyer)).all && at(x.rate, { game: true }).help <= at(x.rate).help + 1, `${name}: the lower the share the better, and a real founder helps more`);
    assert.ok(D.earns(seller, buyer, P.within(0, seller, buyer), 1000) > 0 && P.within(0, seller, buyer) < x.rate && P.within(1, seller, buyer) > x.rate, `${name}: whoever sells never loses`);
  }
});
test("deals: they run in the books, away too, rest without the partner, and never bring more than a part of one's own business", () => {
  const s = mid({ t: 10, cash: 1e9, team: [5, 5, 1, 1, 1] }), base = E.rates(s, 1, "deals"), sells = (n, rev, more) => trade("kitchen", "kitchen", { c: "s" + n, biz: "events", buys: 0, slot: "kitchen", rate: P.usual("kitchen", "events"), rev, ...more });
  const one = E.rates(dealing(s, sells(1, 1e4)), 1, "deals"), want = D.earns("kitchen", "events", P.usual("kitchen", "events"), 1e4);
  assert.ok(Math.abs(one.net - base.net - want) < 1e-6 && Math.abs(one.trade.in - want) < 1e-6 && !one.trade.full && one.basket === base.basket, "a share of what the customer sells, less what serving them costs");
  const many = E.rates(dealing(s, ...[1, 2, 3].map((n) => sells(n, 1e9))), 1, "deals"), own = base.rev - base.cogs;
  assert.ok(Math.abs(many.trade.in / own - P.CAP) < 1e-9 && many.trade.full && Math.abs(many.net - base.net - own * P.CAP) < 1);
  assert.equal(E.rates(dealing(s, sells(1, 1e4, { on: 0 })), 1, "deals").net, base.net, "it rests");
  assert.ok(E.calm(dealing(s, sells(1, 1e4))).net === E.calm(s).net && E.valueOf(dealing(s, sells(1, 1e4))) === E.valueOf(s), "what the company is worth is its own work");
  const gone = (x) => { const c = copy(x); return E.act(c, ["away", 7200]).cash; }; assert.ok(gone(dealing(s, sells(1, 1e5))) > gone(s) * 1.02, "also while nobody is there");
  const buys = dealing(s, trade("farms", "kitchen", { rate: P.within(0, "farms", "kitchen") })), up = D.brings(s, trade("farms", "kitchen", { rate: P.within(0, "farms", "kitchen") })).all;
  assert.ok(up > 0 && Math.abs(E.rates(buys, 1, "deals").net - base.net - up) < 1e-6, "what was promised is what comes");
  const team = mid({ team: [5, 5, 1, 1, 1] }); assert.ok(E.levelCost(dealing({ ...team, biz: "home" }, trade("skilling", "home")), "team", 0) < E.levelCost({ ...team, biz: "home" }, "team", 0));
  const dark = hit("power"), sun = (biz) => dealing(mid({ env: dark }), trade(biz, "farms")); assert.ok(E.calamities(sun("solar"))[0].eased && !E.calamities(sun("semis"))[0].eased, "a friend with solar panels");
  assert.ok(E.opener(buys, "delhi") && !E.opener(buys, "leh") && !E.opener(dealing(s, trade("farms", "kitchen", { on: 0 })), "delhi"));
  assert.ok(E.calamities(mid({ env: dark, boosts: [["want", 1, 1e9, "Surya", "solar"]] }))[0].eased, "also in a deal from before");
});
test("deals from before 2026-12-30 run until their end", () => {
  const s = mid({ cash: 1e9 }), was = E.rates(s).net; E.act(s, ["mail", { does: [["deal", 1], ["contract", { id: "x", name: "Haan Ji", biz: "ai", days: 7, does: [["want", 1.1]], fee: 0 }]] }]);
  assert.ok(E.rates(s).net > was && s.tot.deals === 1 && E.dealsOf(run(s, 7 * DAY - 1)).length === 1 && E.dealsOf(run(s, 1)).length === 0 && s.deals.length === 0);
  s.t += 5 - (s.t % 5) - 1; E.step(s); assert.ok(s.me.badges.includes("synergy"));
});

test("haggling: every startup of the game signs something that is good for both, and what they name themselves they take", () => {
  const day = 20820, seen = new Set();
  for (const r of rivalsAt(day)) for (const buys of [1, 0]) {
    const other = BUSINESS_IDS.find((x) => (buys ? P.slotOf(x, r.biz) : P.slotOf(r.biz, x))), [seller, buyer] = buys ? [r.biz, other] : [other, r.biz], m = D.mood(r, day), last = D.lastPrice(r, other, buys, m.temper), u = P.usual(seller, buyer);
    assert.deepEqual(m, D.mood(r, day)); assert.ok(m.gross > 1000 && m.rev > m.gross && Math.abs(E.priceOf(m.gross) / r.value - 1) < 0.01 && last <= u && last > u * P.SERVE * 1.5, r.name);
    seen.add(m.temper);
    const cheeky = P.within(buys ? 0 : 1, seller, buyer), [say, rate] = D.haggle(cheeky, last, buys, 3);
    assert.ok(["near", "far"].includes(say) && D.haggle(last, last, buys, 1)[0] === "yes" && D.haggle(cheeky, last, buys, 1)[0] === "no" && D.haggle(rate, last, buys, 1)[0] === "yes" && rate <= P.within(1, seller, buyer), `${r.name}: ${say}`);
  }
  assert.deepEqual([...seen].sort(), [0, 1, 2]);
});

test("hiring is luck: finding somebody has its price, who comes is a surprise, and letting somebody go costs again", () => {
  const people = [];
  for (let seed = 1; seed < 80; seed++) for (const h of [0, 1, 2, 3, 4]) {
    const s = kitchen({ seed, stage: 5, cash: 1e9, hired: h + 1 }), cost = E.searchCost(s, h), r = E.act(s, ["head", h, 1]);
    assert.ok(r.hired && r.level === 1 && s.cash === 1e9 - cost && E.act(copy(s), ["head", h, 1]).level === 2);
    people.push(s.staff[h]);
  }
  const marks = (j) => people.map((p) => p[j]), mean = (a) => a.reduce((x, y) => x + y) / a.length, pay = (k) => mean(people.filter((p) => p[0] === k).map((p) => p[3]));
  for (const j of [0, 1, 2]) { assert.deepEqual([...new Set(marks(j))].sort(), [1, 2, 3, 4, 5]); assert.ok(mean(marks(j)) > 2.6 && mean(marks(j)) < 3.2, `${mean(marks(j))}`); }
  assert.ok(pay(5) > pay(3) && pay(3) > pay(1), "the better, the dearer"); assert.ok(new Set(marks(4)).size > 200, "faces and names");
  for (let seed = 1; seed < 40; seed++) { const s = kitchen({ seed, cash: 1e3 }); E.act(s, ["head", 0, 1]); assert.ok(s.staff[0][0] >= 3, "the very first one can do the job"); }
  assert.equal(E.act(kitchen({ cash: 10 }), ["head", 0, 1]), null); assert.equal(E.act(kitchen({ cash: 1e6 }), ["head", 0, 2]), null);
  // skills count: how much is made, how well trouble is kept away, what training and the salary cost
  const with_ = (staff, more) => mid({ staff: { 0: staff }, ...more }), cap = (s) => E.calm(s).lines[0].cap;
  assert.ok(cap(with_([5, 3, 3, 1])) > cap(with_([3, 3, 3, 1])) && cap(with_([3, 3, 3, 1])) > cap(with_([1, 3, 3, 1])) * 1.2);
  assert.ok(E.guard(with_([3, 5, 3, 1]), "strike") >= E.guard(with_([3, 1, 3, 1]), "strike") && E.guard(mid({ staff: { 3: [3, 5, 3, 1] }, team: [1, 0, 0, 20, 0] }), "breakdown") > E.guard(mid({ staff: { 3: [3, 1, 3, 1] }, team: [1, 0, 0, 20, 0] }), "breakdown") + 0.1);
  assert.ok(E.levelCost(with_([3, 3, 5, 1]), "team", 0) < E.levelCost(with_([3, 3, 1, 1]), "team", 0) && E.calm(with_([3, 3, 3, 0.6])).pay < E.calm(with_([3, 3, 3, 1.2])).pay);
  // a bad one is let go: a day's salary, a part of what the department has learned, and the search again
  const s = with_([1, 1, 1, 1], { hired: 3, cash: 1e8 }), level = s.team[0], notice = E.noticePay(s, 0);
  assert.equal(notice, Math.ceil(E.wage(0, level, 1) * NOTICE));
  assert.deepEqual(E.act(s, ["fire", 0]), { gone: 0 }); assert.ok(s.cash === 1e8 - notice && s.team[0] === 0 && E.working(s) && !s.staff[0], "the place stays open meanwhile");
  assert.equal(E.act(s, ["fire", 0]), null);
  assert.equal(E.act(s, ["head", 0, 1]).level, Math.ceil(level * 0.8)); assert.notDeepEqual(s.staff[0], [1, 1, 1, 1]);
  assert.equal(s.cash, 1e8 - notice - E.searchCost(s, 0));
  const broke = mid({ cash: -100 }); assert.ok(E.act(broke, ["fire", 0]) && broke.cash < -100, "also when there is no money left");
});

test("prices, moods and banks: what the owner turns arrives in the books", () => {
  const s = mid(), r = E.calm(s), dear = mid({ env: env({ goods: { ...NORMAL.goods, milk: 1.5 } }) }), other = mid({ env: env({ goods: { ...NORMAL.goods, metal: 3 } }) });
  assert.ok(E.calm(dear).cogs > r.cogs * 1.1 && E.calm(dear).net < r.net && E.calm(other).net === r.net, "a kitchen needs milk and no steel");
  const less = mid({ env: env({ want: { mumbai: 0.5 } }) }), least = mid({ env: env({ want: { all: 0.5 } }) }), fit = mid({ env: env({ want: { cabs: 0.5, delhi: 0.5, north: 0.3 } }) });
  assert.ok(E.calm(less).want < r.want && E.calm(least).want < E.calm(less).want && E.calm(fit).want === r.want);
  assert.ok(Math.abs(E.calm(least).ads - r.ads) < 1 && E.calm(least).ads / E.calm(least).paid > r.ads / r.paid * 1.5, "the posters cost the same and bring fewer people");
  const shut = mid({ env: env({ bank: { ...NORMAL.bank, open: 0 } }) }), big = mid({ env: env({ bank: { ...NORMAL.bank, hours: 60, fee: 0.2, days: 5 } }) });
  assert.ok(E.loanSum(shut) === 0 && !E.act(shut, ["loan"]) && Math.abs(E.loanSum(big) / E.loanSum(s) - 2) < 0.01);
  const n = E.act(big, ["loan"]).cash; assert.ok(Math.abs(big.loan.owe - n * 1.2) < 1 && Math.abs(big.loan.edi * 5 - big.loan.owe) < 1);
  // everything at its worst at once is hard, but whoever has a reserve gets through it
  const poor = mid({ cash: 1e8, env: env({ issues: 4, want: { all: 0.3 }, goods: Object.fromEntries(GOODS.map((g) => [g.id, 3])), bank: { ...NORMAL.bank, open: 0 }, now: ["flood", "power", "crash"].map((what, k) => ({ id: "w" + k, kind: "calamity", what, at: "all", force: 3 })) }) });
  run(poor, 3000); assert.ok(E.live(poor).net < 0 && poor.cash < 1e8 && !poor.over && E.act(poor, ["tap", 5]).cash > 0);
  E.act(poor, ["env", env({ n: 9 })]); poor.bad = []; run(poor, 600); assert.ok(poor.cash > 0 && E.calm(poor).net > 0, "when it is over the money comes back");
});

test("nonsense from a browser is refused and never pays", () => {
  const s = run(kitchen({ stage: 9, team: [20, 20, 20, 20, 20], line: [50, 50, 50, 50, 50, 5], cash: 1e6 }), 5), before = copy(s);
  const odd = [undefined, null, -1, 1.5, 99, "0", "constructor", "__proto__", {}, [], NaN, Infinity, true, 1e9];
  const kinds = ["line", "chan", "head", "fire", "less", "pause", "up", "price", "paper", "city", "goal", "ask", "ev", "auto", "gift", "mail", "seen", "away", "exit", "tap", "env", "mend", "call", "ease", "safe", "renew", "nothing", "__proto__", "toString"];
  let cash = s.cash;
  for (const kind of kinds) for (const x of odd) for (const y of [undefined, -5, 1.5, "1", null, {}]) {
    const c = copy(before);
    const r = E.act(c, [kind, x, y, x]);
    assert.ok(Number.isFinite(c.cash) && c.cash >= 0, `${kind} ${String(x)}`);
    if (r && !["away", "tap", "exit", "seen", "auto", "gift", "price", "head", "less"].includes(kind)) assert.ok(c.cash <= cash + 1 || kind === "goal", `${kind} ${JSON.stringify([x, y])}`);
  }
  assert.equal(E.act(copy(before), ["tap", 13]), null);
  const c = copy(before);
  assert.ok(E.act(c, ["tap", 12]) && !E.act(c, ["tap", 1]), "once a second");
});

test("the fund: what a founder shows is what is in their books, and a round changes the company", () => {
  const s = play({ biz: "skincare", days: 1, who: "casual", seed: 4 }).s;
  for (const { id, now } of F.SHOW) for (const how of F.hows(s, id)) { const x = F.slide(s, id, how); assert.ok(Math.abs(x.now - now(s)) < 0.01 && (how !== "chart" || (x.list.length === s.days.length && x.list.every((p) => p.length === 2 && Number.isFinite(p[1])))) && (how !== "growth" || Number.isFinite(x.was)), `${id} ${how}`); }
  assert.deepEqual([F.hows(s, "rev"), F.hows(s, "star"), F.hows(kitchen({}), "rev")], [["number", "chart", "growth"], ["number"], ["number"]]);
  assert.equal(F.priceOfPart(1e7, 0.1), 1e6);
  // asked for, which is all the goal needs; then a yes arrives: a part of the shares, a tenth of the money in the bank, the rest is spent on growing
  const x = mid({ t: 10, crew: { 2: ["abc", 0, 0.2] }, holders: [["old", 0.1]], own: 0.7 }), was = E.calm(x), value = Math.round(E.valueOf(x)), cash = x.cash;
  assert.ok(!E.goalOf(x, { round: 0 }).done && E.act(x, ["ask"]) && E.goalOf(x, { round: 0 }).done);
  E.act(x, ["mail", { does: [["round", value * 0.1, 0.1, 2, value]] }]);
  assert.ok(Math.abs(x.own - 0.63) < 1e-9 && Math.abs(x.crew[2][2] - 0.18) < 1e-9 && Math.abs(x.holders[0][1] - 0.09) < 1e-9 && x.rounds.length === 1 && Math.abs(x.cash - cash - value * 0.01) < 2);
  assert.ok(E.calm(x).want > was.want && E.calm(x).lines[0].cap > was.lines[0].cap && E.goalOf(Object.assign(copy(x), { asked: null }), { round: 0 }).done);
  assert.equal(E.act(mid({ papers: [] }), ["ask"]), null, "only a registered company has shares");
  // or the fund buys all of it
  const y = mid({ own: 0.5, crew: { 2: ["abc", 0, 0.5] } }); E.act(y, ["mail", { does: [["sold", 1e8]] }]);
  assert.ok(y.over.how === "fund" && Math.abs(y.over.stake - ((1e8 + y.cash) / 2) * (1 - T.GAINS)) < 2 && y.over.tax === T.gainTax(y.over.stake + y.over.tax) && y.over.pays[0][1] === y.over.stake);
});

test("the way is clear: every stage has goals on several pages, and everything is open from the start", () => {
  for (const st of STAGES) assert.ok(st.goals.length >= 3 && st.goals.length <= 4, st.id);
  const rich = kitchen({ cash: 1e15 });
  for (const move of [...LINES.map((_, i) => ["line", i, 1]), ...CHANNELS.map((_, i) => ["chan", i, 1]), ...HEADS.map((_, i) => ["head", i, 1]), ...PAPERS.map((_, i) => ["paper", i]), ["office"], ["price", 0]]) assert.ok(E.act(rich, move), move.join(" "));
  assert.equal(PRICES[2].is, 0);
  assert.ok(ROUNDS.length === 5 && D.OPEN === 1);
});

test("the pace: something to do all the time at first, and years ahead of you later", () => {
  const p = play({ biz: "kitchen", days: 16, who: "casual", seed: 3 }), at = (k) => p.start.find((x) => x.stage === k);
  assert.ok(at(1).min < 2.5, `first customers after ${at(1).min} minutes`);
  assert.ok(at(3).min > 8 && at(3).min < 30, `the Angel stage after ${at(3).min} minutes`);
  assert.ok(at(7).day > 1 && at(7).day < 6, `a unicorn on day ${at(7).day}`);
  assert.ok(at(9).day > 7, `the stock exchange not before day ${at(9).day}`);
  const first = play({ biz: "farms", days: 0.1, who: "casual", seed: 3 });
  assert.ok(first.longest[0] <= 90, `never more than ${first.longest[0]} seconds with nothing to buy`);
});

test("fair: no business and no home city is the easy one", () => {
  const gross = (o) => [1, 2, 3].reduce((n, seed) => n + E.calm(play({ days: 4.5, who: "casual", seed, ...o }).s).gross / 3, 0); // three games each: luck evens out. Everything doubles in about half a day, so far apart is the quickest from the slowest
  const all = BUSINESS_IDS.map((biz) => gross({ biz })), homes = ["mumbai", "leh", "patna", "imphal"].map((city) => gross({ biz: "events", city }));
  for (const list of [all, homes]) assert.ok(Math.max(...list) / Math.min(...list) < 2.5, list.map((n) => Math.round(n / 1e4)).join(" "));
});

test("ringing the bell: the startup ends, what the founder is known for stays and helps the next one", () => {
  const s = kitchen({ stage: 9, done: [0, 1, 2, 3], team: [30, 20, 20, 20, 20], line: [300, 200, 200, 100, 80, 50], chan: [50, 50, 50, 40, 40, 30, 20, 10], own: 0.5, cash: 1e9 });
  const r = E.act(s, ["exit", "ipo"]);
  assert.ok(r.rep > 0 && s.over && s.me.exits.length === 1);
  assert.equal(E.act(s, ["tap", 1]), null, "it is over");
  const next = E.create({ biz: "fitness", name: "Next", city: "goa", seed: 1, me: s.me });
  assert.ok(next.me.badges.includes("exit"));
  const plain = E.create({ biz: "fitness", name: "Next", city: "goa", seed: 1 });
  Object.assign(next, { city: "pune", at: ["pune"] }); Object.assign(plain, { city: "pune", at: ["pune"] });
  assert.ok(E.calm(next).gross > E.calm(plain).gross);
  assert.equal(E.act(kitchen({ stage: 2 }), ["exit", "sold"]), null, "nobody buys an idea");
  const sale = (more) => E.act(mid({ cash: 0, ...more }), ["exit", "sold"]).stake; assert.ok(sale() > 0 && Math.abs(sale({ red: 5, cash: 0 }) / sale() - 0.7) < 0.001 && sale({ loan: { sum: 1e6, owe: 1e6, edi: 1 } }) - sale() + 1e6 * (1 - T.GAINS) < 2, "whoever has to sell gets less, and debts are paid first");
  // money nobody has earned is nobody's own after a sale either, whoever buys; a loan is not taken off twice; what was earned is theirs
  for (const end of [["exit", "sold"], ["mail", { does: [["sold", 5e6, "bought", "abc"]] }]]) { const over = (more) => { const x = mid(more); E.act(x, end); return x.over; };
    const none = over({ cash: 0, outside: 0 }).stake; assert.equal(over({ cash: 9e8, outside: 9e8 }).stake, none); assert.equal(over({ cash: 9e8, outside: 9e8 }).bank, 9e8); assert.equal(over({ cash: 9e8, outside: 4e8 }).stake, none + 5e8 * (1 - T.GAINS));
    assert.equal(over({ cash: 1e6, outside: 1e6, loan: { sum: 1e6, owe: 1e6, edi: 1 } }).stake, over({ cash: 0, outside: 0, loan: null }).stake); }
  assert.ok(HOUR * 24 === DAY);
});

test("a co-founder: they work for a part of the company, earn it over a year of the game, and keep what they have earned", () => {
  const s = kitchen({ stage: 5, t: 10, team: [10, 6, 3, 0, 0], line: [40, 20, 5, 0, 0, 0], chan: [20, 5, 0, 0, 0, 0, 0, 0], cash: 1e7 }), before = E.calm(s), join = (h, part, id = "abc") => E.act(s, ["mail", { does: [["hire", h, id, part]] }]), year = VESTING * MONTH * DAY;
  assert.ok(join(1, 0.125));
  assert.deepEqual([s.team[1], s.crew[1], s.own, s.staff[1]], [6, ["abc", 10, 0.125], 0.875, undefined]);
  assert.ok(E.calm(s).heads < before.heads && E.wageOf(s, 1) === 0 && E.personOf(s, 1).does > 1, "no salary");
  assert.equal(E.act(s, ["fire", 1]), null, "a co-founder is no employee");
  assert.ok(E.act(s, ["head", 1, 1]) && s.team[1] === 7);
  join(3, 0.05, "def"); assert.equal(s.team[3], 1, "a department that was empty is run now");
  s.t += year / 4; assert.ok(Math.abs(E.vested(s, 1) - 0.125 / 4) < 1e-9);
  assert.ok(E.act(s, ["mail", { does: [["quit", 1]] }]));
  assert.ok(s.team[1] === 0 && s.left[1] === 6 && !s.crew[1] && Math.abs(s.holders[0][1] - 0.03125) < 1e-9 && Math.abs(s.own - (0.875 - 0.05 + 0.09375)) < 1e-9, "a quarter of the year, a quarter of the part");
  join(1, 0.1); s.t += year * 2; assert.ok(Math.abs(E.vested(s, 1) - 0.1) < 1e-9, "never more than all of it");
  E.act(s, ["mail", { does: [["quit", 1, 5]] }]); assert.ok(s.left[1] === 5 && s.holders.length === 1 && Math.abs(s.holders[0][1] - 0.13125) < 1e-9, "the same person, one line");
  const all = s.own + s.holders[0][1] + s.crew[3][2]; assert.ok(Math.abs(all - 1) < 1e-9, "all parts together are the company");
  join(1, 5); assert.ok(s.own > 0, "the founder never gives away the last bit");
  const sold = E.act(s, ["exit", "sold"]); assert.ok(sold.pays.length === 3 && Math.abs(sold.stake + sold.tax + sold.pays.reduce((n, p) => n + p[1] + p[2], 0) - (sold.value + s.cash)) < 4, "sold: everybody gets their part, and what is in the bank goes with it");
  for (const [h, move, yes] of [[1, ["chan", 0, 1], true], [1, ["line", 0, 1], false], [0, ["line", 0, 1], true], [0, ["less", 0, 1], true], [3, ["price", 0], true], [4, ["head", 0, 1], true], [4, ["fire", 0], true], [1, ["fire", 0], false], [2, ["paper", 1], true], [0, ["auto", 0, 1], true], [0, ["auto", 1, 1], false], [2, ["tap", 1], true], [2, ["stage"], false], [4, ["ask"], false], [4, ["exit", "ipo"], false], [0, ["mail", "x"], false], [0, ["away", 9], false]]) assert.equal(E.may(h, move), yes, `${h} ${move}`);
});

test("whoever played before the rules changed keeps what they have, only the team is hired anew", () => {
  const { games, guest } = JSON.parse(fs.readFileSync(new URL("world-v1.json", import.meta.url), "utf8"));
  assert.equal(games.length, 3);
  for (const { game, was } of games) {
    const old = copy(game), s = renew(copy(game)), r = E.calm(s), name = `${s.biz} ${s.stage}`;
    for (const k of ["biz", "name", "city", "t", "cash", "line", "chan", "off", "ups", "papers", "at", "price", "office", "stage", "done", "rounds", "own", "loan", "boosts", "deals", "bad", "today", "days", "months", "tot", "me"]) assert.deepEqual(s[k], old[k], `${name}: ${k}`);
    assert.ok(s.v === VERSION && renew(s) === s && !("who" in s));
    assert.deepEqual(s.old, old.team.flatMap((n, h) => (n ? [h] : []))); old.team.forEach((n, h) => { if (!old.crew[h]) assert.deepEqual([s.team[h], s.left[h]], [0, n || undefined]); });
    assert.ok(r.net > 0, `${name}: without anybody it still earns`); { const x = copy(s); assert.equal(E.act(x, ["away", 5 * 86400]).cash, 0); assert.equal(x.cash, s.cash, "and nothing happens while they are away"); }
    for (const h in old.crew) { assert.deepEqual(s.crew[h], [old.crew[h][0], old.crew[h][2], 0, old.crew[h][3]]); E.act(s, ["mail", { does: [["quit", Number(h), s.team[h]]] }]); }
    const { cash } = s; for (const h of [...s.old]) assert.equal(E.act(s, ["head", h, 1]).level, old.team[h], `${name}: the department knows what it knew`);
    assert.ok(s.cash === cash && s.old.length === 0 && E.act(s, ["fire", 0]) && E.searchCost(s, 0) > 0, "startsy pays for finding them once");
    const usual = Object.assign(copy(s), { team: [...old.team], staff: {}, crew: {} }); assert.ok(E.valueOf(usual) > was.value * 0.9 && E.calm(usual).net > 0, `${name}: ${E.valueOf(usual) / was.value}`);
  }
  // begun without an account, played further with the new rules, and only then saved: the server plays it all again
  const { biz, seed, moves, to, was } = guest, parts = [[[...moves, [to - moves.reduce((n, m) => n + m[0] + (m[1] === "away" ? m[2] : 0), 0), "renew", was.cash, was.line, was.chan], [3, "tap", 2]], to + 5]]; let s = E.create({ biz, name: "Guest", city: "pune", seed });
  assert.ok(isOld(parts) && !isOld([[[[1, "tap", 1]], 5]])); s.before = 1;
  for (const [log, end] of parts) { const cut = []; let t = 0, from = 0; log.forEach((m, i) => { t += m[0] + (m[1] === "away" ? m[2] : 0); if (i - from >= 300 || i === log.length - 1) { cut.push([log.slice(from, i + 1), i === log.length - 1 ? end : t]); from = i + 1; } }); for (const [part, x] of cut) assert.ok(E.replay(s, part, x, asBefore, true)); }
  assert.ok(s.v === VERSION && !s.before && s.team.every((n) => !n) && s.stage === was.stage && s.rounds.length === was.rounds && s.cash >= was.cash && s.cash < was.cash + E.calm(s).net / 6, `${s.stage} ${s.rounds.length} ${s.cash}`);
  assert.deepEqual([s.line, s.chan, [...s.old].map((h) => s.left[h])], [was.line, was.chan, was.team.filter(Boolean)]);
});

test("a present that falls from the sky holds the same, whenever it is caught: with two players the second is never quite the same", () => {
  const s = kitchen({ stage: 3, line: [30, 10, 0, 0, 0, 0], team: [5, 0, 0, 0, 0] });
  for (let i = 0; i < 300 && !s.drop; i++) E.step(s);
  assert.ok(s.drop);
  const later = copy(s); run(later, 3);
  assert.equal(E.act(s, ["catch"]).boost, E.act(later, ["catch"]).boost);
});

test("Dot's tips can be switched off, and then start again from the beginning", () => {
  const s = kitchen({});
  for (const key of ["p-world", "quiet"]) assert.ok(E.act(s, ["seen", key]));
  assert.equal(E.act(s, ["seen", "quiet"]), null, "once is enough");
  assert.ok(E.act(s, ["seen", "again"]));
  assert.deepEqual(s.seen, []);
});

test("a founder's own money: a dividend leaves the bills of eight hours in the company, and what it has not earned, and only a company in the red gets any of it back", () => {
  const { s } = play({ biz: "kitchen", days: 2 });
  Object.assign(s, { own: 0.7, crew: { 1: ["mira", s.t, 0.2] }, holders: [["ravi", 0.05]], cash: 0, outside: 0 }); s.cash = E.billsOf(copy(s)) * 108;
  const { cash } = s, had = E.purseOf(s.me), more = s.today[E.BOOK.more];
  for (const bad of [["take", 0], ["take", -1], ["take", 1.5], ["take"], ["put"]]) assert.equal(E.act(copy(s), bad), null, JSON.stringify(bad));
  const owed = T.incomeTax(s.me, Math.floor(Math.floor(E.payable(s) / 2) * 0.7)), { taken, mine, tax } = E.act(s, ["take", Math.floor(E.payable(s) / 2)]); assert.ok(tax > 0 && tax === owed && s.me.tax === tax);
  assert.ok(Math.abs(taken / (cash * (50 / 108)) - 1) < 0.01 && s.cash === cash - taken && s.today[E.BOOK.more] === more - taken);
  assert.deepEqual([mine, E.purseOf(s.me) - had, s.owed], [Math.floor(taken * 0.7) - tax, mine, { mira: Math.floor(taken * 0.2), ravi: Math.floor(taken * 0.05) }], "the rest belongs to the fund");
  E.act(s, ["take", 1e15]); assert.ok(E.payable(s) <= 1 && s.owed.mira > taken * 0.2);
  assert.deepEqual([[0.5, 0.3, 0.2], [0.4, 0.4, 0.2], [0.3, 0.5, 0.2], [0.2, 0.4, 0.4]].map(([own, a, b]) => E.leader({ own, crew: { 1: ["a", 0, a], 3: ["b", 0, b] } })), [-1, -1, 1, -1]); assert.equal(E.leader({ own: 1, crew: {} }), -1);
  s.cash = -1000; const own = E.purseOf(s.me), back = E.act(s, ["put"]).put;
  assert.ok(Math.abs(s.cash - Math.min(own - 1000, E.billsOf(s) * 8)) < 2 && E.purseOf(s.me) === own - back);
  assert.equal(E.act({ ...copy(s), cash: 5 }, ["put"]), null, "nobody buys their way up");
  assert.equal(E.act(kitchen({ cash: 1e6, outside: 0 }), ["take", 3]), null, "there is no company yet");
});

test("a payout is set aside while the others answer: nothing can spend it, it is paid in full or comes back, and no sale or bankruptcy loses it", () => {
  const { s } = play({ biz: "kitchen", days: 2 }), bill = E.billsOf(s); assert.equal(E.act(copy(s), ["hold", 1]), null, "on your own there is nobody to wait for");
  Object.assign(s, { own: 0.7, crew: { 2: ["mira", s.t, 0.2] }, holders: [["ravi", 0.1]], cash: bill * 100, outside: bill * 10, loan: null });
  const sum = E.payable(s), was = copy(s), worth = [E.valueOf(s), E.fortune(s), E.owes(s)], more = s.today[E.BOOK.more];
  for (const bad of [0, -1, 1.5, sum + 1, undefined]) assert.equal(E.act(copy(s), ["hold", bad]), null, String(bad));
  assert.ok(E.act(s, ["hold", sum])); assert.deepEqual([s.held, s.cash, s.outside, s.today[E.BOOK.more]], [sum, was.cash - sum, was.outside, more - sum]); assert.equal(E.act(copy(s), ["hold", 1]), null, "one at a time");
  assert.deepEqual([E.valueOf(s), E.fortune(s), E.owes(s)], worth, "worth as much as before"); assert.notEqual(E.mark(s), E.mark(Object.assign(copy(s), { held: 0 })));
  // the heads buy by themselves, levels are bought, bills are paid: what is set aside stays
  const busy = copy(s); busy.team = [20, 20, 1, 1, 1]; busy.auto = [1, 1]; while (E.act(busy, ["line", 0, 1])); run(busy, 300); assert.equal(busy.held, sum);
  const paid = E.act(busy, ["take", 1]); assert.deepEqual([paid.taken, paid.mine + paid.tax, busy.held, busy.owed], [sum, Math.floor(sum * 0.7), 0, { mira: Math.floor(sum * 0.2), ravi: Math.floor(sum * 0.1) }], "all of it, however little is left in the bank");
  const again = copy(s); assert.equal(E.act(again, ["free"]).back, sum); assert.ok(Math.abs(again.cash - was.cash) < 1e-6 && again.outside === was.outside && E.payable(again) === sum && again.held === 0); assert.equal(E.act(again, ["free"]), null);
  // over while it is set aside: the same as without
  for (const end of [["exit", "sold"], ["mail", { does: [["sold", 5e6, "fund"]] }]]) { const a = copy(s), b = copy(was); E.act(a, end); E.act(b, end); assert.ok(a.over && a.held === 0); assert.deepEqual([a.over.stake, a.over.pays], [b.over.stake, b.over.pays]); }
  const poor = Object.assign(copy(s), { cash: -1e7 }), rich = Object.assign(copy(was), { cash: -1e7 + sum }); poor.cash = -2 * E.brinkOf(poor); rich.cash = poor.cash + sum; const debt = -poor.cash; E.step(poor); assert.equal(poor.over.how, "broke"); assert.ok(poor.held === 0 && poor.over.debts <= debt - sum + bill);
});

test("only what a company has earned can be paid out: not the fund's money, not a loan, not the founder's own, not what levels bring that are sold again", () => {
  const { s } = play({ biz: "kitchen", days: 2 }); s.outside = 0; s.loan = null; s.cash = E.billsOf(s) * 20;
  const could = E.payable(s), then = (...moves) => { const c = copy(s); for (const m of moves) assert.ok(E.act(c, m), JSON.stringify(m)); return c; }, near = (a, b) => assert.ok(Math.abs(a - b) <= 2, JSON.stringify([a, b]));
  assert.ok(could > 0);
  const big = E.billsOf(s) * 1000, funded = then(["mail", { does: [["round", big * 10, 0, 1, 1e9]] }]); assert.ok(funded.cash > s.cash + big * 0.9);
  near(E.payable(funded), s.cash); // the bills of eight hours stay out of the fund's money, so all that was earned is free
  const lent = then(["loan"]); assert.ok(lent.cash > s.cash && E.payable(lent) <= s.cash); near(lent.outside, lent.loan.sum);
  const back = then(["loan"]); back.cash += 1e9; assert.ok(E.act(back, ["repay"])); assert.equal(back.outside, 0, "paid back out of the same money");
  const sold = then(["less", 0, 5]); near(sold.outside, sold.cash - s.cash);
  const twice = copy(funded); while (E.act(twice, ["line", 0, 1])); const had = Math.max(E.payable(twice), twice.cash - twice.outside); E.act(twice, ["less", 0, 50]); assert.ok(E.payable(twice) <= had + 1, "buying and selling makes nothing");
  const rescued = Object.assign(copy(s), { cash: -1000 }); rescued.me.purse = 1e12; E.act(rescued, ["put"]); assert.ok(rescued.outside > 0 && E.payable(rescued) === 0);
  const own = E.create({ biz: "kitchen", name: "Own", city: "pune", me: { purse: 5000 }, capital: 5000 }); assert.equal(own.outside, 5000);
  // what is spent uses it up first, and sales are earned
  const later = run(copy(funded), 100); assert.ok(later.outside < funded.outside && E.payable(later) > E.payable(funded));
  // a startup from before this was counted: its rounds and its loan, at most what is there; the same for the browser and the server
  const old = Object.assign(copy(s), { rounds: [[3000, 0.1, 30000, 1, 1, 0.1]], loan: { sum: 100, owe: 50, edi: 1 }, cash: E.billsOf(s) * 9 + 350 }); delete old.outside;
  const poor = Object.assign(copy(old), { cash: 200 }); assert.equal(E.payable(poor), 0);
  assert.equal(E.payable(Object.assign(copy(old), { rounds: [[1e15, 0.1, 1e16, 1, 1, 0.1]] })), 0); assert.ok(E.payable(old) > 0);
  const a = run(copy(old), 50), b = copy(old); assert.ok(E.replay(b, [], b.t + 50)); assert.ok(a.outside < 351 && E.mark(a) === E.mark(b));
});

test("things to buy: every one has its pictures, boats need a harbour, one is cheaper every week, and they stay after a bankruptcy", () => {
  const art = new URL("../../website/", import.meta.url), at = JSON.parse(fs.readFileSync(new URL("src/world/art/life.json", art), "utf8"));
  for (const x of L.LIFE) assert.ok(at[x.id] && fs.existsSync(new URL(`public/world/life/${x.id}.png`, art)) && L.KINDS[x.kind] && x.say.length < 48, x.id);
  assert.equal(new Set(L.LIFE.map((x) => x.id)).size, L.LIFE.length);
  for (const kind of Object.keys(L.KINDS)) { const all = L.LIFE.filter((x) => x.kind === kind).map((x) => x.price); assert.deepEqual(all, [...all].sort((a, b) => a - b), kind); }
  const weeks = Array.from({ length: 40 }, (_, i) => L.weekly(20815 + 7 * i)); // 20815: a Monday
  assert.ok(new Set(weeks).size > 12 && L.weekly(20815) === L.weekly(20821) && weeks.every((id) => L.thing(id).kind !== "gifts") && L.costOf(L.thing(weeks[0]), 20815) === L.thing(weeks[0]).price * 0.8 && L.costOf(L.thing(weeks[0])) === L.thing(weeks[0]).price);
  for (const [kind, n] of [["cars", 15], ["luxury", 13], ["ultra", 5]]) { const all = L.LIFE.filter((x) => x.kind === kind); assert.ok(all.length === n && all.every((x) => L.drives(x) && at[x.id][5] === 1 && L.taxRate(x) === (kind === "cars" ? 0.18 : 0.4)), kind); }
  const s = kitchen({ me: { ...kitchen().me, purse: 2e10 } });
  for (const bad of [["buy", "cycle", "atlantis", 0], ["buy", "sail", "pune", 0], ["buy", "hut", "delhi", 0], ["buy", "yacht", "mumbai", 8], ["buy", "big", "mumbai", 0], ["buy", "tank", "pune", 0], ["buy", "constructor", "pune", 0], ["sell", 0]]) assert.equal(E.act(s, bad), null, JSON.stringify(bad));
  for (const [id, city] of [["zip", "pune"], ["sail", "mumbai"], ["villa", "panaji"], ["school", "pune"]]) assert.equal(E.act(s, ["buy", id, city, 3]).paid, L.thing(id).price, id);
  assert.equal(E.act(s, ["sell", s.me.things.findIndex((x) => x[0] === "school")]), null, "a gift stays");
  const purse = E.purseOf(s.me); assert.equal(E.act(s, ["sell", 1]).got, 12e7 * 0.7); assert.ok(E.purseOf(s.me) === purse + 12e7 * 0.7 && !s.me.things.some((x) => x[0] === "sail"));
  run(s, 6); assert.ok(["wheels", "patron"].every((b) => s.me.badges.includes(b)) && !s.me.badges.includes("island"));
  Object.assign(s, { cash: -2 * E.brinkOf(s), left: { 0: 1 } }); run(s, 2); assert.equal(s.over?.how, "broke");
  const next = E.create({ biz: "kitchen", name: "Again", city: "pune", me: copy(s.me) }); assert.ok(next.me.things.length === s.me.things.length && E.purseOf(next.me) > 1e10 && E.fortune(next) >= E.purseOf(next.me) + L.wealth(next.me));
});

test("a company that was bought: its profit counts, its people cost their part, and it makes the whole worth more", () => {
  const { s } = play({ biz: "kitchen", days: 3 }), was = E.calm(s), worth = E.valueOf(s); s.cash = 5e8;
  E.act(s, ["mail", { does: [["firm", "x", "Meter Up", "cabs", "delhi", was.gross / 2, 1e8]] }]);
  const r = E.calm(s);
  assert.ok(Math.abs(r.gross / was.gross - 1.5) < 1e-9 && Math.abs((r.net - was.net) / (was.gross / 2) - 0.35) < 1e-9 && E.valueOf(s) > worth * 1.5 && s.cash === 4e8 && s.today[E.BOOK.capex] >= 1e8);
  E.act(s, ["mail", { does: [["sold", 9e8, "bought", "y"]] }]); assert.deepEqual([s.over.how, s.over.by, s.over.value], ["bought", "y", 9e8]);
});

test("what an answer to a surprise brings is said in all: what came, what it cost, and the time it lasts", () => {
  const base = play({ biz: "payments", days: 2, who: "casual", seed: 7 }).s; let seen = 0;
  EVENTS.forEach((e, i) => e.options.forEach((o, k) => { for (const seed of [1, 2, 3]) {
    const s = copy(base); Object.assign(s, { cash: E.worthOf(s, 1e5), ev: [i, s.t + 60, seed * 97], boosts: [], bad: [], auto: [0, 0] });
    const was = s.cash, cost = o.costs ? E.worthOf(s, o.costs) : 0, r = E.act(s, ["ev", k]); assert.ok(r, o.label); seen++;
    assert.ok(Math.abs(s.cash - was - r.cash + r.cost) < 1 && r.total === r.cash - r.cost + r.later && r.cost === cost, o.label);
    const does = (r.lucky ? o.does : o.else) || [], lifts = does.filter((d) => d[0] === "boost"); assert.equal(r.secs, Math.max(0, ...lifts.map((d) => d[3])));
    if (lifts.length === 1 && lifts[0][1] !== "star") { const [, kind, m, secs] = lifts[0], net = (b) => E.rates({ ...s, boosts: b }).net; assert.ok(Math.abs(r.later - ((net([[kind, m, 1e12, ""]]) - net([])) * secs) / 60) < 2, o.label); }
  } }));
  assert.ok(seen > 400);
});

test("executives who buy by themselves spend a part of the profit, never what came all at once, and say what they bought", () => {
  const s = Object.assign(play({ biz: "payments", days: 3, who: "casual", seed: 7 }).s, { evAt: 1e12, dropAt: 1e12, badAt: 1e12, ev: null, boosts: [], bad: [], bought: [], budget: 0, team: [20, 20, 1, 1, 1], auto: [1, 1] }), bills = E.billsOf(s);
  s.cash = bills * E.KEEP + 1; const gift = E.worthOf(s, 480); s.cash += gift;
  let earned = 0; const start = s.cash; for (let n = 0; n < 60; n++) { earned += Math.max(0, E.live(s).net) / 60; E.step(s); }
  const spent = s.bought.reduce((n, x) => n + x[3], 0);
  assert.ok(E.calm(s).net > 0 && s.cash >= start - 1 && spent <= earned * 0.51, "the money that came at once is still there");
  run(s, 1500); assert.ok(s.bought.length && s.bought.every(([h, i, n, paid, t]) => h < 2 && i >= 0 && n > 0 && paid > 0 && t <= s.t) && s.bought.length <= 8);
  const poor = Object.assign(copy(s), { cash: E.billsOf(s) * 2, budget: 1e12 }), lines = [...poor.line]; E.step(poor); run(poor, 3); assert.ok(poor.budget === 0 && String(poor.line) === String(lines), "the bills of the next hours stay in the bank");
  E.act(s, ["auto", 0, 0]); E.act(s, ["auto", 1, 0]); assert.equal(s.budget, 0);
});

test("a part of the company changes hands: from the fund, from somebody who has left, from a co-founder, always paid from somebody's own account", () => {
  const year = VESTING * MONTH * DAY, s = kitchen({ t: year / 2, own: 0.5, me: { ...kitchen({}).me, purse: 1000 }, crew: { 1: ["mira", 0, 0.2] }, holders: [["ravi", 0.1]] }), sale = (...x) => E.act(s, ["mail", { does: [["stake", ...x]] }]), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`), all = () => near(s.own + E.fundPart(s) + E.partOf(s, "mira") + E.partOf(s, "ravi"), 1);
  near(E.fundPart(s), 0.2); near(E.sellable(s, "mira"), 0.1); near(E.sellable(s, "ravi"), 0.1);
  assert.equal(sale(null, 0.1, 1001), null, "more than is on the account"); assert.equal(sale("mira", 0.11, 1), null, "more than they have earned"); assert.equal(s.me.purse, 1000);
  assert.ok(sale(null, 0.1, 400)); near(s.own, 0.6); near(E.fundPart(s), 0.1); assert.deepEqual([s.me.purse, s.parts], [600, undefined]); all();
  assert.ok(sale("ravi", 0.1, 200)); assert.deepEqual([s.me.purse, s.parts, s.holders], [400, { ravi: 200 }, []]); all();
  assert.ok(sale("mira", 0.04, 100)); near(s.crew[1][2], 0.16); near(E.vested(s, 1), 0.06); s.t = year * 2; near(E.vested(s, 1), 0.16); s.t = year / 2; all();
  assert.ok(sale("mira", 0.06, 0)); near(E.vested(s, 1), 0); E.act(s, ["mail", { does: [["quit", 1]] }]); assert.equal(s.holders.length, 0); near(s.own, 0.9); all();
  // a co-founder buys: it is theirs for good, and counts when somebody asks who owns the most
  const c = kitchen({ own: 0.4, crew: { 0: ["mira", 0, 0.35], 1: ["ravi", 0, 0.1] }, t: year }); assert.equal(E.leader(c), -1); assert.ok(E.act(c, ["mail", { does: [["stake", "ravi", 0.1, 50, "mira"]] }]));
  near(E.partOf(c, "mira"), 0.45); assert.deepEqual([E.leader(c), c.parts], [0, { ravi: 50 }]);
});
test("what others pay goes by the highest worth of the last days, until it is three days old and has been played for an hour", () => {
  const s = E.create({ biz: "kitchen", name: "Pan", city: "surat" }); Object.assign(s, { line: [30, 20, 0, 0, 0, 0], chan: [10, 5, 0, 0, 0, 0, 0, 0], team: [5, 5, 0, 0, 0], cash: 1e12, stage: 2 });
  const go = (n) => { for (let i = 0; i < n; i++) E.step(s); }; go(30);
  const was = E.valueOf(s); assert.ok(Math.abs(E.fairOf(s) / was - 1) < 0.01);
  E.act(s, ["pause", 0]); E.act(s, ["pause", 1]); const low = E.valueOf(s); assert.ok(low < was * 0.7, `${low} of ${was}`); go(60); assert.ok(E.fairOf(s) >= was * 0.99);
  E.act(s, ["away", 4 * 86400]); go(60); assert.ok(E.fairOf(s) >= was * 0.99, "being away is not enough");
  go(3700); assert.ok(E.fairOf(s) < was * 0.9, "it really is worth less now"); assert.ok(s.top.length < 20);
});

test("taxes: a quarter of the profit from the S Tax number on, none for six months with the certificate, and steps, gains and shop prices for the founder", () => {
  const YEARLY = MONTH * DAY, s = mid({ cash: 1e9, stage: 5 }), at = (papers, t, more) => { const c = copy(Object.assign(copy(s), { papers, t, ...more })); return [E.calm(c), c]; };
  const [free] = at([[0, 1]], 100), [taxed, c] = at([[0, 1], [1, 5]], 100); assert.ok(free.net > 0 && free.tax === 0 && Math.abs(taxed.tax - free.net * T.COMPANY) < 1e-6 && Math.abs(taxed.net + taxed.tax - free.net) < 1e-6);
  const was = [c.cash, E.billsOf(c)]; E.step(c); assert.ok(c.today[E.BOOK.tax] > 0 && Math.abs(c.tot.tax - c.today[E.BOOK.tax]) < 1e-9 && Math.abs(c.cash - was[0] - E.netOf(c.today)) < 1e-3); assert.ok(Math.abs(was[1] - (free.gross - free.net)) < 1e-6, "tax is no bill that can ruin anybody");
  const loss = at([[1, 5]], 100, { chan: [150, 150, 150, 0, 0, 0, 0, 0] })[0]; assert.ok(loss.net < 0 && loss.tax === 0);
  // the certificate: free until its sixth month is over, to the second, and from the day of the new rules for a startup from before
  const cert = [[1, 5], [2, 50]], end = 50 + 6 * YEARLY, [, d] = at(cert, end - 1); assert.deepEqual([E.taxOf(d).part, E.calm(d).tax, E.taxOf(d).until], [0, 0, end]); E.step(d); assert.ok(E.calm(d).tax > 0);
  assert.equal(E.taxOf(at(cert, end + 5, { taxFrom: 1000 })[1]).part, 0);
  const old = at(cert, end + 5)[1]; old.v = 5; delete old.tot.tax; old.today.length = 8; old.month.length = 8; old.days = [[1, 9, 1, 1, 1, 1, 1, 0, 0]]; renew(old); assert.deepEqual([old.v, old.taxFrom, E.taxOf(old).part], [VERSION, old.t, 0]); old.papers = [[1, 5]]; run(copy(old), 10); const o = copy(old); run(o, DAY + 5); assert.ok(o.month.concat(o.today).every(Number.isFinite) && E.netOf(o.days[0].slice(1)) === 4);
  // what one is paid: nothing on the first 12 lakh, and many small payouts cost as much as one
  const me = { purse: 0 }, once = { purse: 0 }; assert.deepEqual(T.paidOut(me, 12e5), { got: 12e5, tax: 0 }); assert.equal(T.paidOut(me, 4e5).tax, 6e4); assert.equal(T.paidOut(me, 4e5).tax, 8e4); assert.equal(T.paidOut(me, 14e5).tax, 1e5 + 3e5); T.paidOut(once, 34e5); assert.deepEqual([me.purse, me.tax, me.income], [once.purse, once.tax, once.income]);
  // gains: only above what a company cost; a bankruptcy pays none
  const sold = (more) => E.act(copy(Object.assign(copy(s), { cash: 0, outside: 0, ...more })), ["exit", "sold"]), a = sold(), b = sold({ paid: Math.floor(a.value / 2) }), worse = sold({ paid: a.value * 2 }); assert.ok(a.tax === T.gainTax(a.value) && Math.abs(b.tax * 2 - a.tax) < 2 && !worse.tax && worse.stake === a.value);
  // S Tax is part of a price, and nothing on a gift for a city
  const rich = { purse: 1e13 }; L.buy(rich, "auto", "pune", 0, 1); assert.equal(rich.tax, Math.round((rich.things[0][3] * 0.05) / 1.05)); const before = rich.tax; L.buy(rich, "school", "pune", 0, 1); assert.equal(rich.tax, before); L.buy(rich, "sport", "pune", 0, 1); assert.ok(rich.tax > before);
});

test("a present: it leaves the giver, costs whoever gets it nothing, and can't be sold or passed on", () => {
  const to = "a".repeat(24), s = kitchen({ me: { ...kitchen().me, purse: 1e10 } }); for (const id of ["cycle", "school", "flat"]) assert.ok(E.act(s, ["buy", id, "pune", 1, 7]));
  for (const bad of [[0, "nobody", 7], [0, to], [1, to, 7], [9, to, 7], [0.5, to, 7]]) assert.equal(E.act(s, ["send", ...bad]), null, JSON.stringify(bad)); // a gift to a city stays there
  const flat = copy(s.me.things[2]); assert.ok(E.act(s, ["send", 2, to, 7])); assert.deepEqual([s.gave, s.me.things.length, s.me.given], [[[to, flat]], 2, 1]);
  const got = [flat[0], flat[1], flat[2], 0, 7, "Meera"], other = kitchen(); E.act(other, ["mail", { does: [["thing", got]] }]); assert.deepEqual(other.me.things, [got]); assert.equal(L.wealth(other.me), 0); assert.equal(E.act(other, ["sell", 0]), null); assert.equal(E.act(other, ["send", 0, to, 7]), null);
  s.me.purse = 1e10; for (let i = 0; i < 12; i++) E.act(s, ["buy", "cycle", "pune", 1, 7]); let n = 0; while (E.act(s, ["send", s.me.things.length - 1, to, 7])) n++; assert.equal(n, L.GIVES - 1, "so many a day"); assert.ok(E.act(s, ["send", s.me.things.length - 1, to, 8]));
  // a company bought with one's own money is paid from there, and not by the company
  const { cash } = s, had = E.purseOf(s.me); E.act(s, ["mail", { does: [["firm", "x", "Tiny", "cabs", "pune", 0, 5e6, 0, 1]] }]); assert.deepEqual([s.cash, E.purseOf(s.me), s.firms.length], [cash, had - 5e6, 0]);
});
