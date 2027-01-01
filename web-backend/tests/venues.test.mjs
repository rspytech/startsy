// The attractions of startsy world (services/world/venues.js): a racing team bought, trained, raced and sold, by somebody with a startup and by somebody without one.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";
import * as R from "../src/world/venues.js";

const port = 5404, crore = 1e7;
let s, a, b;
const door = async (p) => (await fetch(`http://localhost:${port + 1}${p}`)).json();
const as = (who) => (path, body) => s.api(path, { method: body ? "POST" : "GET", token: who?.accessToken, body });
const does = (who, ...what) => as(who)("/world/venue", { id: "track", do: what });
before(async () => { s = await startServer({ port }); [a, b] = await Promise.all(["founder1@example.com", "builder1@example.com"].map((e) => s.login(e))); await door("/world-play?email=founder1@example.com&days=3&purse=10000000000"); await door("/world-purse?email=builder1@example.com&sum=10000000000"); });
after(() => s.stop());

test("a race follows from its seed and the answers, and a good answer is worth its seconds", () => {
  const field = R.VENUES.track.teams.map((t) => [t[0], t[5]]), q = { seed: 7, plan: "steady", field };
  assert.deepEqual(R.race("track", { ...q, said: [0, 1, 2] }), R.race("track", { ...q, said: [0, 1, 2] }));
  assert.deepEqual(R.race("track", { ...q, said: [0] }), R.race("track", { ...q, said: [0, 1] }).slice(0, 3)); // nothing that has happened changes any more
  assert.equal(R.race("track", { ...q, said: [] }).length, 2);
  for (const c of R.VENUES.track.cases) { const won = c.slice(1).map((x) => x[1]); assert.equal(won.filter((x) => x === Math.max(...won)).length, 1, c[0]); assert.ok(Math.max(...won) > 0 && Math.min(...won) < 0, c[0]); }
});
test("a match of two follows from its seed and the answers, and better answers win more of them", () => {
  for (const v of ["cricket", "football"]) {
    const wins = { best: 0, worst: 0 }, field = [["a", 50], ["b", 50]];
    for (const c of R.VENUES[v].cases) { const all = c.slice(1).map((x) => x[1]); assert.equal(all.filter((x) => x === Math.max(...all)).length, 1, c[0]); assert.ok(Math.max(...all) > 0 && Math.min(...all) < 0, c[0]); }
    for (let s = 1; s < 300; s++) for (const how in wins) {
      const q = { seed: s * 7919, plan: s % 2 ? "attack" : "steady", field, said: [] };
      for (let k = 0; k < 3; k++) { const all = R.askOf(v, q.seed, k).answers.map((x) => x[1]); q.said.push(all.indexOf(Math[how === "best" ? "max" : "min"](...all))); }
      const rows = R.duel(v, q), end = rows.at(-1); assert.equal(rows.length, 5); assert.deepEqual(rows.slice(0, 3), R.duel(v, { ...q, said: q.said.slice(0, 1) }));
      if (v === "cricket") { assert.ok(end.out <= 9); assert.ok(rows.slice(0, 4).every((r) => r.runs < R.targetOf(q))); } else for (const r of rows) assert.equal(new Set(r.when.map((w) => w[0])).size, r.when.length);
      wins[how] += R.wonBy(v, q, end) === 0 ? 1 : 0;
    }
    assert.ok(wins.best > wins.worst * 2, `${v} ${JSON.stringify(wins)}`);
  }
});
test("what a team earns: in form it pays, without matches it costs, and training is worth its price when sold", () => {
  const t = { team: "navy", put: 0, lv: [0, 0, 0, 0, 0], form: 1, formAt: 0, till: 0 };
  assert.ok(R.perDay("track", t, 0) > 0); assert.ok(R.perDay("track", t, 9 * R.DAY) < 0); assert.ok(R.earned("track", t, 2 * R.DAY) > 0);
  assert.equal(R.earned("track", t, 30 * R.DAY), R.earned("track", t, 30 * R.DAY)); assert.equal(R.weekOf(R.weekEnds(2900) - 1), 2900); assert.equal(R.weekOf(R.weekEnds(2900)), 2901);
});
test("a visitor sees the table, only members buy, and one team has one owner", async () => {
  const open = await as(null)("/world/venue?id=track");
  assert.equal(open.status, 200); assert.equal(open.data.table.length, 11); assert.equal(open.data.mine, null);
  assert.equal((await does(null, "buy", "mono")).status, 401);
  assert.equal((await does(b, "buy", "papaya", "Orange Army")).status, 200); // 780 crore of 1,000
  assert.equal((await does(a, "buy", "papaya")).status, 409);
  assert.match((await does(b, "buy", "mono")).data.error, /One racing team/);
  const r = await does(a, "buy", "navy", "Night Owls");
  assert.deepEqual(r.data.letter.does, [["purse", -7e9]]); assert.equal(r.data.mine.name, "Night Owls"); // with a startup the money goes through the game
  const row = (await as(a)("/world/venue?id=track")).data.table.find((t) => t.id === "papaya");
  assert.equal(row.name, "Orange Army"); assert.ok(row.username);
  assert.equal((await as(null)("/world/venue?id=track")).data.table.find((t) => t.id === "papaya").username, undefined); // names are for members
  for (const bad of [["name", "x"], ["name", "www.spam.in"], ["up", 77], ["start", "fly"], ["steal"]]) assert.equal((await does(b, ...bad)).status, 400, bad.join());
});
test("the same money can't be spent twice while a payment is on its way", async () => {
  assert.equal((await does(a, "up", 0)).status, 200);
  const cost = (await as(a)("/world/venue?id=track")).data.mine.costs; assert.ok(cost[0] > 0);
  await door("/world-purse?email=founder1@example.com&sum=7000000000"); // all of it is in the letter that hasn't been opened
  assert.match((await does(a, "up", 1)).data.error, /on your own account/);
});
test("training, a race with three decisions, the prize, and rest", async () => {
  const had = (await as(b)("/world/venue?id=track")).data, up = (await does(b, "up", 4)).data;
  assert.equal(up.mine.skills[4], had.mine.skills[4] + 3); assert.equal(up.me.purse, 1e10 - 780 * crore - had.mine.costs[4]); assert.ok(up.mine.costs[4] > had.mine.costs[4]);
  let x = (await does(b, "start", "attack")).data.mine.play, end;
  assert.equal(x.part, 0); assert.equal(x.rows.length, 2); assert.equal(x.ask.answers.length, 3); assert.equal(typeof x.ask.answers[0], "string"); // what an answer brings is not told before
  assert.equal(JSON.stringify((await as(b)("/world/venue?id=track")).data).includes("seed"), false);
  assert.equal((await does(b, "start", "steady")).status, 400); assert.equal((await does(b, "answer", 7)).status, 400);
  for (let n = 0; n < 3; n++) end = (await does(b, "answer", 0)).data;
  assert.ok(end.done.place >= 0 && end.done.place < 11); assert.equal(end.done.rows.length, 5); assert.equal(end.mine.played, 1); assert.equal(end.me.purse, up.me.purse + end.done.prize);
  assert.equal(end.table.find((t) => t.mine).points, end.done.points); assert.equal((await does(b, "answer", 0)).status, 400);
  for (let i = 0; i < 2; i++) { await does(b, "start", "steady"); for (let n = 0; n < 3; n++) await does(b, "answer", 1); }
  assert.match((await does(b, "start", "steady")).data.error, /rest/);
  await door("/world-team?email=builder1@example.com&id=track&hours=5"); assert.ok((await does(b, "start", "steady")).data.mine.play);
  for (let n = 0; n < 3; n++) await does(b, "answer", 1);
});
test("collecting, a restart, the founder's page, and a sale", async () => {
  await door("/world-team?email=builder1@example.com&id=track&hours=48");
  const was = (await as(b)("/world/venue?id=track")).data, got = (await does(b, "collect")).data;
  assert.ok(Math.abs(got.me.purse - was.me.purse - got.got) <= 1); assert.equal(Math.round(got.mine.till / 1e5), 0);
  await door("/world-restart");
  const back = (await as(b)("/world/venue?id=track")).data; assert.equal(back.mine.name, "Orange Army"); assert.equal(back.mine.lv[4], 1);
  assert.equal((await as(b)("/world/venues")).data.track.name, "Orange Army");
  const who = back.table.find((t) => t.mine).username; assert.deepEqual((await as(a)(`/world/s/${who}`)).data.rich.venues[0].slice(0, 3), ["track", "papaya", "Orange Army"]);
  const sold = (await does(b, "sell")).data; assert.equal(sold.mine, null); assert.equal(sold.got, Math.round(back.mine.worth * R.BACK)); assert.equal(sold.me.purse, back.me.purse + sold.got);
});
test("a cricket team: the next opponent is known, a match is played against it, and it stands beside other things one owns", async () => {
  const at = (...what) => as(b)("/world/venue", { id: "cricket", do: what }), got = (await at("buy", "teal")).data;
  assert.ok(got.mine.foe.name); assert.notEqual(got.mine.foe.id, "teal");
  const first = (await at("start", "steady")).data.mine.play; assert.equal(first.foe, got.mine.foe.id); assert.ok(first.target > 100); assert.equal(first.rows[0].runs, 0);
  let end; for (let n = 0; n < 3; n++) end = (await at("answer", 0)).data;
  assert.ok([0, 1, 2].includes(end.done.place)); assert.equal(end.done.points, [2, 1, 0][end.done.place]); assert.ok(end.done.prize > 0); assert.equal(end.mine.played, 1); assert.equal(end.done.foeName, first.foeName);
  await at("sell");
});
test("a casino: one owner for each house, a night with three decisions, and the guests go to whoever runs it well", async () => {
  const at = (who, ...what) => as(who)("/world/venue", { id: "casino", do: what });
  const all = JSON.stringify(R.VENUES.casino.cases); assert.doesNotMatch(all, /\bbet\b|jackpot|gambl/i);
  const r = (await at(b, "buy", "palms", "Chikki Court")).data; assert.equal(r.mine.name, "Chikki Court"); assert.equal(r.table.length, 6);
  let x = (await at(b, "start", "steady")).data; assert.equal(x.mine.play.rows[0].length, 6); assert.equal(JSON.stringify(x).includes("seed"), false);
  for (let n = 0; n < 3; n++) x = (await at(b, "answer", 0)).data;
  assert.ok(x.done.place >= 0 && x.done.place < 6); assert.equal(x.mine.played, 1);
  const wins = (pick) => { let n = 0; for (let seed = 1; seed < 400; seed++) { const p = { seed: seed * 7907, plan: "steady", said: [], field: [["palms", 50], ["ferry", 50], ["fort", 50], ["shell", 50], ["tower", 50], ["palace", 50]] }; for (let k = 0; k < 3; k++) { const v = R.askOf("casino", p.seed, k).answers.map((y) => y[1]); p.said.push(v.indexOf(pick(v))); } if (R.race("casino", p).at(-1)[0][0] === "palms") n++; } return n / 399; };
  assert.ok(wins((v) => Math.max(...v)) > 0.6); assert.ok(wins((v) => Math.min(...v)) < 0.05);
  assert.equal((await at(b, "sell")).data.mine, null);
});
test("the zoo: animals bought and named, tickets in proportion to their care, food, a young one, a sale, and what others see", async () => {
  const at = (who, ...what) => as(who)("/world/venue", { id: "zoo", do: what }), look = async (who) => (await as(who)("/world/venue?id=zoo")).data;
  assert.equal((await as(null)("/world/venue?id=zoo")).data.mine, null);
  for (const bad of [["take", "dragon"], ["take", "deer", "red"], ["buy", "deer"], ["open", 1], ["away", 9]]) assert.notEqual((await at(b, ...bad)).status, 200, bad.join());
  const was = (await look(b)).me.purse, one = (await at(b, "take", "zebra", null, "Streaky")).data;
  assert.equal(one.me.purse, was - 6 * crore); assert.equal(one.mine.list[0].name, "Streaky"); assert.equal(one.mine.day, 3e6); assert.equal(JSON.stringify(one).includes("seed"), false);
  await at(b, "take", "zebra");
  await door("/world-team?email=builder1@example.com&id=zoo&hours=48");
  const later = (await look(b)).mine; assert.ok(later.till > 6e6 && later.till < 12e6, String(later.till)); assert.ok(later.list[0].care < 0.75); assert.ok(later.day < 6e6);
  const fed = (await at(b, "feed")).data.mine; assert.ok(fed.list.every((x) => x.care > 0.99)); assert.ok(fed.till < 1000);
  await door("/world-team?email=builder1@example.com&id=zoo&hours=30");
  const young = await look(b); assert.equal(young.born.length, 1); assert.equal(young.mine.list.length, 3); assert.ok(young.mine.list[2].baby); assert.equal((await look(b)).born, undefined);
  assert.equal((await look(a)).here.zebra, 3); assert.ok((await look(a)).best[0].username);
  const before = (await look(b)).me.purse, sold = (await at(b, "away", 1)).data; assert.ok(sold.got === 4.8 * crore); assert.ok(sold.me.purse >= before + sold.got); assert.equal(sold.mine.list.length, 2);
  assert.ok((await as(b)("/world/venues")).data.zoo.name === "2 animals");
  await door("/world-restart"); assert.equal((await look(b)).mine.list.length, 2);
  await door("/world-team?email=builder1@example.com&id=zoo&hours=340"); await look(a); assert.equal((await look(b)).mine, null);
});
test("a team nobody looks after is sold after two weeks, and its owner gets the money", async () => {
  await does(b, "buy", "mono"); const before = (await as(b)("/world/venue?id=track")).data.me.purse;
  await door("/world-team?email=builder1@example.com&id=track&hours=340");
  await as(a)("/world/venue?id=track");
  const x = (await as(b)("/world/venue?id=track")).data; assert.equal(x.mine, null); assert.equal(x.me.purse, before + 180 * crore * R.BACK);
});
