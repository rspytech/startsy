// startsy world on the server: opening a startup, the browser's moves played again and checked, a server that stops in between, two
// devices, starting over, and what players do for each other. The rules of the game themselves: tests/world-engine.test.mjs.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";
import { act, create, mark, step } from "../src/world/engine.js";

const port = 5394;
let s, a, b, c, owner;
const door = async (p) => (await fetch(`http://localhost:${port + 1}${p}`)).json();
const as = (who) => (path, body) => s.api(path, { method: body ? "POST" : "GET", token: who?.accessToken, body });
const day = Math.floor((Date.now() + 5.5 * 36e5) / 864e5);

// A browser: plays with the same rules and keeps its moves until the server has them.
function browser(who, sid) {
  const call = as(who), me = { sid, rev: 0, log: [], parts: [], s: null, last: 0 };
  const start = (g, rev) => Object.assign(me, { s: g, rev, log: [], parts: [], last: g?.t ?? 0 });
  return Object.assign(me, {
    async open() { const r = (await call("/world/open", { sid })).data; start(r.game, r.rev); return r; },
    async start(more) { const r = await call("/world/start", { sid, biz: "chai", name: "Kadak Corner", city: "pune", hue: 2, ...more }); if (r.status === 200) start(r.data.game, r.data.rev); return r; },
    wait(n) { for (let i = 0; i < n; i++) step(me.s); },
    do(...move) { const r = act(me.s, move[0] === "mail" ? ["mail", move[1]] : move); if (r) { me.log.push([me.s.t - me.last, move[0], ...(move[0] === "mail" ? [move[1].id] : move.slice(1))]); me.last = me.s.t; } return r; },
    pack() { me.parts.push([me.log, me.s.t, mark(me.s)]); me.log = []; me.last = me.s.t; },
    async sync(change = {}) {
      me.pack();
      const r = (await call("/world/sync", { sid, v: 1, rev: me.rev, parts: me.parts, ...change })).data;
      if (r.reset) start(r.game, r.rev); else if (r.rev !== undefined) Object.assign(me, { rev: r.rev, parts: [] });
      return r;
    },
  });
}

before(async () => {
  s = await startServer({ port });
  [a, b, c] = await Promise.all(["founder1@example.com", "founder2@example.com", "builder1@example.com"].map((e) => s.login(e)));
  owner = await s.login("rajaschaudhari9@gmail.com");
});
after(() => s.stop());

let A;
test("a startup is opened once, with a decent name", async () => {
  A = browser(a, "phone1");
  assert.equal((await A.open()).game, null);
  assert.equal((await as(null)("/world/open", { sid: "phone1" })).status, 401);
  for (const name of ["x", "www.spam.in", "call 9876543210", "shit co"]) assert.equal((await A.start({ name })).status, 400, name);
  assert.equal((await A.start({ city: "atlantis" })).status, 400);
  const r = await A.start();
  assert.equal(r.status, 200);
  assert.equal(r.data.game.name, "Kadak Corner");
  assert.equal(r.data.game.stage, 0);
  assert.equal((await A.start()).status, 409);
});

test("the moves of a browser are played again and kept; what can't have happened is not", async () => {
  A.wait(3);
  assert.ok(A.do("tap", 3).cash > 0);
  A.wait(1);
  let r = await A.sync();
  assert.equal(r.rev, A.rev);
  assert.ok(!r.reset && !r.game, "a short answer when both agree");
  // from the future: the startup is only seconds old
  A.wait(600);
  r = await A.sync();
  assert.ok(r.reset, "nobody can play faster than the clock");
  assert.equal(A.s.t, 4);
  // money out of nothing
  await door("/world-older?email=founder1@example.com&seconds=3000");
  A.s.cash += 1e9;
  assert.ok((await A.sync()).reset);
  assert.ok(A.s.cash < 1000);
  // a letter nobody wrote, and the gift of another day
  A.log = [[0, "mail", "nonsense"]];
  assert.ok((await A.sync()).reset);
  A.log = [[0, "gift", day + 1]];
  assert.ok((await A.sync()).reset);
  // honest play goes on
  A.wait(30); A.do("tap", 5); A.wait(1); A.do("tap", 6); A.do("line", 0, 1);
  r = await A.sync();
  assert.ok(!r.reset);
  assert.equal((await A.open()).game.line[0], 2);
});

test("a server that stops loses nothing: the browser sends again what was not saved", async () => {
  A.wait(5); A.do("tap", 4);
  assert.ok((await A.sync()).rev);
  await door("/world-restart"); // saved
  A.wait(5); A.do("tap", 4); A.wait(1);
  const rev = A.rev, cash = A.s.cash;
  A.pack();
  const sent = [...A.parts];
  assert.equal((await as(a)("/world/sync", { sid: "phone1", v: 1, rev, parts: sent })).data.rev, rev + 1);
  assert.equal((await as(a)("/world/sync", { sid: "phone1", v: 1, rev, parts: sent })).data.rev, rev + 1, "sent twice, played once");
  await door("/world-restart?crash=1"); // the last part is gone
  A.wait(5); A.do("tap", 2);
  A.pack();
  let r = (await as(a)("/world/sync", { sid: "phone1", v: 1, rev: rev + 1, parts: [A.parts[1]] })).data;
  assert.equal(r.again, rev);
  r = (await as(a)("/world/sync", { sid: "phone1", v: 1, rev, parts: A.parts })).data;
  assert.equal(r.rev, rev + 2);
  const now = (await A.open()).game;
  assert.ok(now.cash > cash);
});

test("one device plays at a time, and other rules are noticed", async () => {
  const other = browser(a, "laptop1");
  await other.open();
  assert.ok((await A.sync()).elsewhere);
  other.wait(2);
  assert.ok(!(await other.sync()).elsewhere);
  await A.open();
  assert.equal((await A.sync({ v: 99 })).other, true);
});

test("everybody sees the startup, visitors without the founder's name", async () => {
  const map = (await as(b)("/world/map")).data, seen = map.cities.pune.top.find((x) => x.name === "Kadak Corner");
  assert.equal(seen.username, "founder1");
  const guest = await as(null)("/world/map"), text = JSON.stringify(guest.data);
  assert.equal(guest.status, 200);
  assert.ok(text.includes("Kadak Corner") && !text.includes("founder1") && !text.includes("Test Founder"));
  const page = (await as(b)("/world/s/founder1")).data;
  assert.equal(page.name, "Kadak Corner");
  assert.equal(page.isMine, false);
  assert.ok(!("cash" in page), "nobody sees the bank account of somebody else");
  assert.ok(!JSON.stringify((await as(null)("/world/s/founder1")).data).includes("Test Founder"));
  assert.equal((await as(b)("/users/founder1")).data.world.name, "Kadak Corner");
  assert.equal((await as(b)("/users/founder2")).data.world, null);
  const home = (await as(a)("/home")).data.world;
  assert.equal(home.mine.name, "Kadak Corner");
  const ranks = (await as(a)("/world/ranks?of=india")).data;
  assert.ok(ranks.place > 1 && ranks.list[0].game, "few real startups: the ones run by the game are there to overtake");
  assert.equal((await as(a)("/world/ranks?of=week")).data.place, 1);
});

test("a friend who comes through an invitation: both get a head start; nobody can invite themselves", async () => {
  assert.equal((await as(a)("/world/invite", { id: String((await as(a)("/me")).data.user.id) })).status, 400);
  const bId = (await as(b)("/me")).data.user.id;
  assert.equal((await as(a)("/world/invite", { id: bId })).status, 200);
  assert.equal((await as(a)("/world/invite", { id: bId })).status, 400, "once a week");
  assert.match((await as(b)("/notifications")).data.notifications[0].text, /wants you in startsy world/);
  const B = browser(b, "phone2");
  await B.open();
  const r = await B.start({ name: "Meter Down", biz: "cabs", city: "pune", by: "founder1" });
  assert.equal(r.data.letters.length, 1);
  B.wait(1);
  assert.ok(B.do("mail", r.data.letters[0]));
  assert.equal(B.s.me.friends, 1);
  const after = await B.sync();
  assert.ok(!after.reset && after.letters.length === 0);
  const mine = await A.open();
  assert.equal(mine.letters[0].kind, "friend");
  assert.equal(mine.letters[0].who.username, "founder2");
  A.do("mail", mine.letters[0]);
  assert.ok(!(await A.sync()).reset);
  A.log = [[0, "mail", mine.letters[0].id]];
  assert.ok((await A.sync()).reset, "a letter is opened once");
});

test("cheers: once a day, and both get something", async () => {
  const bId = (await as(b)("/me")).data.user.id;
  assert.equal((await as(c)("/world/cheer", { id: bId })).status, 200);
  assert.equal((await as(c)("/world/cheer", { id: bId })).status, 400);
  assert.equal((await as(b)("/world/cheer", { id: bId })).status, 400);
  assert.ok((await as(b)("/world/open", { sid: "phone2" })).data.letters.some((l) => l.kind === "cheer" && l.who.username === "builder1"));
});

test("a deal needs both, from the third stage on", async () => {
  const aId = (await as(a)("/me")).data.user.id, bId = (await as(b)("/me")).data.user.id;
  assert.match((await as(a)("/world/deal", { id: bId, kind: "promo" })).data.error, /third stage/);
  await Promise.all([door("/world-play?email=founder1@example.com&days=0.3&name=Kadak Corner"), door("/world-play?email=founder2@example.com&days=0.3&biz=cabs&name=Meter Down")]);
  assert.equal((await as(a)("/world/deal", { id: bId, kind: "supply" })).status, 200);
  assert.equal((await as(a)("/world/deal", { id: bId, kind: "promo" })).status, 400);
  const open = (await as(b)("/world/open", { sid: "phone2" })).data, ask = open.asked[0];
  assert.equal(ask.who.name, "Kadak Corner");
  const yes = (await as(b)("/world/deal/answer", { id: ask.id, yes: true })).data;
  assert.deepEqual(yes.letter.does[1].slice(0, 3), ["boost", "want", 1.15]);
  const mine = (await as(a)("/world/open", { sid: "phone1" })).data.letters.find((l) => l.kind === "deal");
  assert.deepEqual(mine.does[1].slice(0, 3), ["boost", "cogs", 0.9]);
  assert.equal((await as(b)("/world/deal/answer", { id: ask.id, yes: true })).status, 404);
  assert.equal((await as(b)("/world/deal", { id: aId, kind: "promo" })).status, 400, "one deal a day with the same startup");
});

test("blocked people can't reach each other here either", async () => {
  await s.api("/users/builder1/block", { method: "POST", token: b.accessToken });
  const bId = (await as(b)("/me")).data.user.id;
  assert.equal((await as(c)("/world/s/founder2")).status, 404);
  assert.equal((await as(c)("/world/invite", { id: bId })).status, 404);
});

test("begun without an account: what a visitor played is theirs, what they made up is not", async () => {
  const guest = create({ biz: "sneakers", name: "Sole", city: "surat", seed: 77 }), log = [];
  let last = 0;
  for (let i = 0; i < 200; i++) { step(guest); if (act(guest, ["tap", 2])) { log.push([guest.t - last, "tap", 2]); last = guest.t; } if (act(guest, ["line", 0, 1])) log.push([0, "line", 0, 1]); }
  const C = browser(c, "phone3");
  const r = await C.start({ biz: "sneakers", name: "Solemate", city: "surat", guest: { seed: 77, parts: [[log, guest.t, mark(guest)], [[[0, "tap", 2]], guest.t, "invented"]] } });
  assert.equal(r.data.game.t, 200);
  assert.equal(Math.round(r.data.game.cash), Math.round(guest.cash));
  assert.equal(r.data.game.name, "Solemate");
});

test("the fund: a pitch, the owner's answer, and only the owner may give one", async () => {
  await door("/world-play?email=founder1@example.com&days=1&name=Kadak Corner");
  assert.equal((await as(a)("/world/fund", { text: "Chai at every station in Pune." })).status, 200);
  assert.equal((await as(a)("/world/fund", { text: "And one more pitch." })).status, 400);
  assert.equal((await as(a)("/admin/world/fund")).status, 403);
  await new Promise((ok) => setTimeout(ok, 4500)); // it is saved within seconds
  const ask = (await as(owner)("/admin/world/fund")).data.asks[0];
  assert.equal(ask.status, "open");
  assert.equal((await as(owner)(`/admin/world/fund/${ask.id}`, { size: "small" })).status, 200);
  assert.equal((await as(owner)(`/admin/world/fund/${ask.id}`, { size: "small" })).status, 404);
  const letter = (await as(a)("/world/open", { sid: "phone1" })).data.letters.find((l) => l.kind === "fund");
  assert.equal(letter.does[0][0], "fund");
});

test("a present from startsy reaches everybody who plays, once", async () => {
  assert.equal((await as(owner)("/admin/world/present", { kind: "boost", text: "Happy new year from startsy" })).status, 200);
  const has = async () => (await as(a)("/world/open", { sid: "phone1" })).data.letters.filter((l) => l.kind === "present").length;
  assert.equal(await has(), 1);
  assert.equal(await has(), 1);
});

test("the owner's numbers, a reported name, and starting over", async () => {
  const w = (await as(owner)("/admin/world")).data;
  assert.equal(w.players, 3);
  assert.equal(w.stages[0].n, 3);
  const aId = (await as(a)("/me")).data.user.id;
  assert.equal((await as(c)("/reports", { targetType: "world", targetId: aId, reason: "rude" })).status, 201);
  assert.equal((await as(owner)("/admin/queue")).data.worlds[0].title, "Kadak Corner");
  assert.equal((await as(owner)(`/admin/worlds/${aId}/status`, { status: "removed" })).status, 200);
  assert.equal((await as(b)("/world/s/founder1")).data.name, "Unnamed startup");
  // starting over: the startup goes, what the founder is known for stays
  await A.open();
  const badges = A.s.me.badges.length;
  assert.ok(badges > 0);
  assert.equal((await as(a)("/world/over", { how: "restart" })).status, 200);
  assert.ok((await A.sync()).none);
  assert.ok((await as(b)("/world/s/founder1")).data.gone);
  assert.equal((await A.open()).me.badges.length, badges);
  assert.equal((await A.start({ name: "Second Try" })).data.game.me.badges.length, badges);
  await as(a)("/world/over", { how: "erase" });
  assert.deepEqual((await A.start({ name: "Third Try" })).data.game.me.badges, []);
});

test("a deleted member leaves the world at once", async () => {
  const cId = (await as(c)("/me")).data.user.id;
  assert.equal((await s.api(`/admin/users/${cId}`, { method: "DELETE", token: owner.accessToken, body: { confirm: "builder1@example.com" } })).status, 200);
  assert.ok(!JSON.stringify((await as(b)("/world/map")).data.cities.surat || {}).includes("Solemate"));
});
