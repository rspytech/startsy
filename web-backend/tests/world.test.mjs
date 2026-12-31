// startsy world on the server: opening a startup, the browser's moves played again and checked, a server that stops in between, two
// devices, starting over, and what players do for each other. The rules of the game themselves: tests/world-engine.test.mjs.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { io } from "socket.io-client";
import { startServer } from "./helpers.mjs";
import { act, around, calm, cityCost, create, mark, partOf, purseOf, rates, sellable, shares, step, tradesOf, fairOf, valueOf, vested, payable } from "../src/world/engine.js";
import { usual, within } from "../src/world/supply.js";
import { costOf, thing } from "../src/world/life.js";
import { DAY, MONTH, VERSION, VESTING } from "../src/world/numbers.js";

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
    async open() { const r = (await call("/world/open", { sid })).data; start(r.game, r.rev); if (r.game) me.hear(r); return r; },
    hear(r) { if (r.env && !me.deaf) me.do("env", r.env); }, // what has changed around the startup
    async start(more) { const r = await call("/world/start", { sid, biz: "kitchen", name: "Kadak Corner", city: "pune", hue: 2, ...more }); if (r.status === 200) { start(r.data.game, r.data.rev); me.hear(r.data); } return r; },
    wait(n) { for (let i = 0; i < n; i++) step(me.s); },
    do(...move) { const wait = me.s.t - me.last, r = act(me.s, move[0] === "mail" ? ["mail", move[1]] : move); if (r) { me.log.push([wait, move[0], ...(move[0] === "mail" ? [move[1].id] : move[0] === "env" ? [move[1].n] : move.slice(1))]); me.last = me.s.t; } return r; },
    pack() { me.parts.push([me.log, me.s.t, mark(me.s)]); me.log = []; me.last = me.s.t; },
    async sync(change = {}) {
      me.pack();
      const r = (await call("/world/sync", { sid, v: VERSION, rev: me.rev, parts: me.parts, ...change })).data;
      if (r.reset) start(r.game, r.rev); else if (r.rev !== undefined) Object.assign(me, { rev: r.rev, parts: [] });
      if (me.s) me.hear(r);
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
  assert.equal((await A.start({ city: "atlantis" })).status, 400); assert.match((await A.start({ capital: 10000 })).data.error, /don't have that much/);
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
  assert.equal((await as(a)("/world/sync", { sid: "phone1", v: VERSION, rev, parts: sent })).data.rev, rev + 1);
  assert.equal((await as(a)("/world/sync", { sid: "phone1", v: VERSION, rev, parts: sent })).data.rev, rev + 1, "sent twice, played once");
  await door("/world-restart?crash=1"); // the last part is gone
  A.wait(5); A.do("tap", 2);
  A.pack();
  let r = (await as(a)("/world/sync", { sid: "phone1", v: VERSION, rev: rev + 1, parts: [A.parts[1]] })).data;
  assert.equal(r.again, rev);
  r = (await as(a)("/world/sync", { sid: "phone1", v: VERSION, rev, parts: A.parts })).data;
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
  const town = (await as(b)("/world/town?city=pune")).data.list, street = JSON.stringify((await as(null)("/world/town?city=pune")).data); // the same city as a living town
  assert.equal(town.find((x) => x.name === "Kadak Corner").username, "founder1");
  assert.ok(town.length <= 50 && town.every((x) => x.city === "pune"));
  assert.ok(street.includes("Kadak Corner") && !street.includes("founder1") && !street.includes("Test Founder"));
  assert.equal((await as(b)("/world/town?city=atlantis")).status, 400);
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

test("a deal: offered, changed, signed, another share, and the end", async () => {
  const aId = await idOf(a), bId = await idOf(b), deal = (who, body) => as(who)("/world/deal", body), reply = (who, body) => as(who)("/world/deal/answer", body), use = { id: bId, buys: true, rate: 0.03 };
  assert.match((await deal(a, use)).data.error, /Hire somebody first/);
  await Promise.all([door("/world-play?email=founder1@example.com&days=0.3&name=Kadak Corner"), door("/world-play?email=founder2@example.com&days=0.3&biz=packaging&name=Dabba Works")]);
  const list = (await as(a)("/world/partners")).data, table = (await as(a)(`/world/deal/${bId}`)).data, normal = usual("packaging", "kitchen");
  assert.ok(list.suppliers.packaging[0].id === bId && list.suppliers.packaging[0].username === "founder2" && list.suppliers.farms.every((x) => x.game) && list.room === 10 && Object.keys(list.suppliers).length === 5);
  assert.ok(table.buy.slot === "packaging" && !table.buy.no && table.sell.slot === "perk" && table.rev > 0 && table.most > 0);
  for (const bad of [{ ...use, rate: "2" }, { ...use, rate: -1 }, { ...use, buys: undefined }, { ...use, note: "see www.spam.in" }, { ...use, days: 3 }]) assert.equal((await deal(a, bad)).status, 400, JSON.stringify(bad));
  assert.equal((await deal(a, { ...use, id: aId })).status, 400, "not with yourself");
  const plays = async (who, sid) => (await as(who)("/world/open", { sid })).data.mate, now = await plays(a, "phone1"); // who plays right now, for the sign over the picture
  assert.deepEqual([now.id, now.name, now.username, now.city], [bId, "Dabba Works", "founder2", "pune"]);
  assert.equal((await deal(a, { ...use, note: "Your boxes are lovely" })).status, 200);
  assert.match((await deal(a, use)).data.error, /haven't answered/);
  assert.match((await deal(b, { id: aId, buys: false, rate: 0.03 })).data.error, /made you an offer/);
  assert.ok((await plays(a, "phone1"))?.id !== bId && (await plays(b, "phone2"))?.id !== aId, "not somebody with an offer on the table");

  const B = browser(b, "phone2"), first = (await B.open()).asked.find((x) => x.kind === "deal");
  assert.deepEqual([first.who.name, first.buys, first.slot, first.rate, first.note], ["Kadak Corner", 0, "packaging", 0.03, "Your boxes are lovely"], "the same from the other side");
  assert.equal((await reply(b, { id: first.id, how: "change", rate: 0.03 })).status, 400, "nothing changed");
  assert.equal((await reply(b, { id: first.id, how: "change" })).status, 400);
  assert.equal((await reply(b, { id: first.id, how: "change", rate: 0.9 })).status, 200);
  assert.equal((await reply(b, { id: first.id, how: "yes" })).status, 404, "it is their turn");
  const A = browser(a, "phone1"), open = await A.open(), back = open.asked.find((x) => x.kind === "deal"), top = within(1, "packaging", "kitchen");
  assert.deepEqual([back.rate, back.was, back.buys, open.sent], [top, 0.03, 1, []]); assert.ok(top < normal * 1.41, "nobody can give away money with a deal");

  const { letter } = (await reply(a, { id: back.id, how: "yes" })).data, net = calm(A.s).net;
  assert.ok(letter.does.length === 1 && letter.does[0][1] === 1 && letter.deal.name === "Dabba Works" && letter.deal.buys === 1);
  await A.sync(); const [x] = tradesOf(A.s);
  assert.ok(x.id === bId && x.on === 1 && x.rate === top && calm(A.s).net === net, "it runs at once"); A.do("mail", letter); assert.ok(A.s.tot.deals === 1 && !(await A.sync()).reset, "the server agrees about it");
  await B.open(); const [y] = tradesOf(B.s), revB = tradesOf(B.s)[0].rev; assert.ok(y.buys === 0 && y.c === x.c && revB > 0 && rates(B.s, 1, "deals").trade.in > 0 && B.s.env.trade.length === 1);
  assert.ok((await as(b)("/world/open", { sid: "phone2" })).data.letters.some((l) => l.kind === "deal" && l.deal.buys === 0));
  assert.match((await deal(a, use)).data.error, /already/);
  assert.ok((await as(b)("/notifications")).data.notifications.some((n) => n.type === "world_deal" && /said yes/.test(n.text)));

  // another share: the other one has to agree. Then the end, a real day before
  assert.equal((await as(a)("/world/deal/price", { c: x.c, rate: normal })).status, 200);
  const wish = (await B.open()).asked.find((q) => q.kind === "deal"); assert.ok(wish.c === x.c && wish.was === top);
  assert.equal((await reply(b, { id: wish.id, how: "yes" })).data.done, true);
  await A.open(); assert.equal(tradesOf(A.s)[0].rate, normal); await A.sync();
  assert.equal((await as(c)("/world/deal/end", { c: x.c })).status, 404, "somebody else's");
  const { to } = (await as(b)("/world/deal/end", { c: x.c })).data; assert.ok(Math.abs(to - Date.now() - 864e5) < 5000);
  assert.equal((await as(a)("/world/deal/end", { c: x.c })).status, 400, "once");
  await A.sync(); assert.ok(tradesOf(A.s)[0].on === 1 && tradesOf(A.s)[0].to === to); assert.ok(!(await A.sync()).reset);
  await door("/world-restart"); await A.open(); assert.equal(tradesOf(A.s)[0].c, x.c, "it is still there after a restart of the server");
  await door(`/world-deals?email=founder1@example.com`); await A.sync(); await A.sync(); assert.equal(tradesOf(A.s).length, 0, "over"); assert.ok(!(await A.sync()).reset);
});

test("a deal somebody doesn't want, one with a startup run by the game, and a partner who closes", async () => {
  const d = await s.login("founder3@example.com"), dId = await idOf(d);
  await door("/world-play?email=founder3@example.com&days=0.3&biz=studio&name=Reel Deal");
  assert.equal((await as(d)("/world/deal", { id: await idOf(b), buys: true, rate: 0.03 })).status, 400, "no use for boxes");
  assert.equal((await as(a)("/world/deal", { id: dId, buys: false, rate: 0.03 })).status, 200);
  const D = browser(d, "phone4"), one = (await D.open()).asked[0];
  assert.equal((await as(d)("/world/deal/answer", { id: one.id, how: "no", note: "Maybe later" })).status, 200);
  assert.equal((await as(d)("/world/deal/answer", { id: one.id, how: "yes" })).status, 404);
  assert.ok((await as(a)("/world/open", { sid: "phone1" })).data.sent.some((x) => x.to === dId && x.no));

  const { suppliers, customers } = (await as(d)("/world/partners")).data, r = suppliers.events.find((x) => x.game), table = (await as(d)(`/world/deal/${r.id}`)).data;
  assert.ok(table.temper && table.buy.left === 3 && customers.filter((x) => x.game).length === 2);
  const no = (await as(d)("/world/deal", { id: r.id, buys: true, rate: 0 })).data;
  assert.ok(["near", "far"].includes(no.say) && no.left === 2 && no.rate > 0, JSON.stringify(no));
  const { letter, say } = (await as(d)("/world/deal", { id: r.id, buys: true, rate: no.rate })).data;
  assert.ok(say === "yes" && letter.from === null && letter.deal.name === r.name && letter.deal.game, "what they have named themselves they sign");
  await D.sync(); D.do("mail", letter); assert.ok(tradesOf(D.s)[0].id === r.id && !(await D.sync()).reset);
  const sell = async (x) => { let r = { rate: 1 }; for (let i = 0; i < 3 && !r.letter && !r.error; i++) r = (await as(d)("/world/deal", { id: x.id, buys: false, rate: r.rate })).data; return r; };
  assert.ok((await sell(customers.find((x) => x.game))).letter); assert.match((await sell(customers.findLast((x) => x.game))).error, /at a time/);
  assert.ok(!(await as(d)("/world/partners")).data.customers.some((x) => x.game));
  for (const id of ["game-atlantis", "game-..", "nobody"]) assert.ok((await as(d)(`/world/deal/${id}`)).status === 404 && [400, 404].includes((await as(d)("/world/deal", { id, buys: true, rate: 0.03 })).status), id);
  // the ones run by the game go home after three offers
  const e = await s.login("founder4@example.com"); await door("/world-play?email=founder4@example.com&days=0.3&biz=pets&name=Paw Post");
  const x = (await as(e)("/world/partners")).data.suppliers.farms.find((x) => x.game), says = [];
  for (let i = 0; i < 4; i++) says.push((await as(e)("/world/deal", { id: x.id, buys: true, rate: 0 })).data);
  assert.deepEqual(says.map((x) => x.left ?? x.error), [2, 1, 0, "They have gone home for today. Come back tomorrow."]);
  // who closes takes nobody along: the deal is over, and the other one hears of it
  assert.equal((await as(d)("/world/deal", { id: await idOf(e), buys: false, rate: 0.03 })).status, 400); // pets need no ads
  assert.equal((await as(e)("/world/deal", { id: dId, buys: false, rate: 0.03 })).status, 200);
  await D.open(); assert.equal((await as(d)("/world/deal/answer", { id: (await D.open()).asked[0].id, how: "yes" })).status, 200);
  await D.sync(); assert.equal(tradesOf(D.s).length, 3);
  assert.equal((await as(e)("/world/over", { how: "erase" })).status, 200);
  await D.sync(); await D.sync(); assert.equal(tradesOf(D.s).length, 2); assert.ok(!(await D.sync()).reset);
  assert.ok((await as(d)("/notifications")).data.notifications.some((n) => n.type === "world_deal" && /Paw Post is closed/.test(n.text)));
  assert.equal((await as(d)("/world/over", { how: "erase" })).status, 200);
});

test("a partner opens the city they are at home in at half the price, and hears of it; buying a franchise back is nobody's news", async () => {
  const [me, them] = await Promise.all(["founder8@example.com", "founder9@example.com"].map((e) => s.login(e))), myId = await idOf(me), P = browser(me, "phone8"), Q = browser(them, "phone9");
  await door("/world-play?email=founder8@example.com&days=2.5&name=Masala Lab&cash=500000000"); await door("/world-play?email=founder9@example.com&days=1&biz=packaging&city=nagpur&name=Box Baba");
  await door("/world-older?email=founder8@example.com&seconds=14400");
  assert.equal((await as(me)("/world/deal", { id: await idOf(them), buys: true, rate: 0.03 })).status, 200);
  assert.equal((await as(them)("/world/deal/answer", { id: (await Q.open()).asked[0].id, how: "yes" })).status, 200);
  const signed = (await P.open()).letters.find((l) => l.kind === "deal"), paid = (id, way) => { const cash = P.s.cash; return P.do("city", id, way) && cash - P.s.cash; }, full = cityCost(P.s, "nagpur");
  P.do("away", 14000); P.do("mail", signed); assert.equal(paid("nagpur", 2), Math.ceil(full / 2)); const place = ["leh", "patna", "ranchi", "mysuru", "surat"].find((x) => !P.s.at.includes(x)); assert.equal(P.do("city", place, 2), null, "they are at home in one city");
  const half = cityCost(P.s, place); assert.equal(paid(place, 1), Math.ceil(half / 2)); assert.equal(paid(place, 3), Math.ceil(half * 0.6));
  assert.ok(!(await P.sync()).reset && !P.s.franchise.includes(place), "the server agrees about all of it");
  const { letters, news } = await Q.open(), guide = letters.filter((l) => l.kind === "guide");
  assert.deepEqual([guide.length, guide[0].from, guide[0].does], [1, myId, [["secs", 900]]]); assert.ok(Q.do("mail", guide[0]).cash > 0 && !(await Q.sync()).reset);
  assert.deepEqual(news.filter((x) => x.id === myId && x.kind === "city").map((x) => x.what), [place], "two in a row are one piece of news");
  assert.ok((await as(them)("/notifications")).data.notifications.some((n) => n.text === "Masala Lab opened a branch in your city with your help. Something is waiting for you in startsy world."));
  for (const who of [me, them]) assert.equal((await as(who)("/world/over", { how: "erase" })).status, 200);
});

test("blocked people can't reach each other here either", async () => {
  const f = await s.login("founder5@example.com"), fId = (await as(f)("/me")).data.user.id, t = { buys: false, rate: 0.03 }; // an offer goes with whoever made it
  await door("/world-play?email=founder5@example.com&days=0.3&biz=fitness&name=Gym Raat");
  const aId = (await as(a)("/me")).data.user.id;
  assert.equal((await as(f)("/world/deal", { id: aId, ...t })).status, 200);
  await s.api("/users/founder5/block", { method: "POST", token: a.accessToken });
  assert.deepEqual([(await as(a)("/world/open", { sid: "phone1" })).data.asked, (await as(f)("/world/open", { sid: "phone6" })).data.sent], [[], []]);
  assert.equal((await as(a)("/world/deal", { id: fId, buys: true, rate: 0.03 })).status, 404);
  assert.ok((await as(a)("/world/open", { sid: "phone1" })).data.mate?.id !== fId && !(await as(f)("/world/open", { sid: "phone6" })).data.mate?.id?.includes(aId));
  assert.ok((await as(b)("/world/ranks?of=now")).data.list.some((x) => x.id === fId), "whoever plays right now, for whoever may see them");
  await as(f)("/world/over", { how: "erase" });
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
  const r = await C.start({ biz: "sneakers", name: "Solemate", city: "surat", guest: { seed: 77, parts: [[[...log.slice(0, 50), [0, "city", "mumbai"], [0, "mail", "x"], ...log.slice(50)], guest.t, "from a page with older rules"], [[[0, "tap", 2]], guest.t, "invented"]] } });
  assert.equal(r.data.game.t, 200);
  assert.deepEqual(r.data.game.at, ["surat"]);
  assert.equal(Math.round(r.data.game.cash), Math.round(guest.cash));
  assert.equal(r.data.game.name, "Solemate");
});

test("bankrupt before there was an account: what is left for the founder comes along, and they open the next one with it", async () => {
  const guest = create({ biz: "sneakers", name: "Sole", city: "surat", seed: 78 }), log = [];
  let last = 0;
  const go = (...m) => { if (act(guest, m)) { log.push([guest.t - last, ...m]); last = guest.t; return true; } };
  while (!guest.over && guest.t < 6000) { step(guest); const h = guest.team.slice(0, 3).indexOf(0); if (h < 0) while (go("chan", 0, 1)); else if (go("tap", 8) && !go(...(guest.line[0] < 5 ? ["line", 0, 1] : ["head", h, 1]))) continue; } // three executives, and more posters than they can pay
  assert.equal(guest.over?.how, "broke");
  const G = browser(await s.login("founder6@example.com"), "phone4"), r = await G.start({ biz: "sneakers", name: "Solemate", city: "surat", guest: { seed: 78, parts: [[log, guest.t, "x"]] } });
  assert.deepEqual([r.status, r.data.game, r.data.me.purse, r.data.me.exits.at(-1).how], [200, null, guest.over.stake, "broke"]);
  assert.equal((await G.start({ capital: 10000 })).data.game.cash, 10000);
  await as(await s.login("founder6@example.com"))("/world/over", { how: "erase" });
});

const deck = { show: [["net", "number"], ["rev", "chart"], ["margin", "growth"]], sum: 7654321, part: 10, use: 1, note: "Chai at <b>every</b> station in Pune." };
test("the fund: a founder shows some numbers and names a price, and only the owner of startsy answers", async () => {
  await door("/world-play?email=founder1@example.com&days=1&name=Kadak Corner"); await A.open(); A.wait(1); await A.sync();
  for (const bad of [{ show: [] }, { show: [["net", "number"], ["net", "chart"], ["rev", "chart"], ["cash", "number"]] }, { show: [["secrets", "number"]] }, { show: [["net", "poem"]] }, { show: [["cash", "chart"]] }, { part: 0 }, { part: 101 }, { sum: 0 }, { sum: 1.5 }, { price: 1 }, { use: 7 }, { note: "x".repeat(301) }]) assert.equal((await as(a)("/world/fund", { ...deck, ...bad })).status, 400, JSON.stringify(bad));
  const { data: { fund }, status } = await as(a)("/world/fund", deck), { value } = fund;
  assert.equal(status, 200); assert.ok(A.do("ask"), "which is all the goal needs");
  assert.deepEqual([fund.status, fund.sum, fund.part, fund.note, fund.show.map((x) => [x.what, x.how])], ["open", 7654321, 0.1, "Chai at every station in Pune.", deck.show]);
  assert.ok(fund.show[1].list.length === A.s.days.length && Math.abs(value / valueOf(A.s) - 1) < 0.1 && Math.abs(fund.show[0].now / (24 * calm(A.s).net) - 1) < 0.2, "from the books of the startup, not from the browser");
  assert.match((await as(a)("/world/fund", deck)).data.error, /still reading/);
  assert.equal((await as(a)("/admin/world/fund")).status, 403);
  const ask = (await as(owner)("/admin/world/fund")).data.asks[0], reply = (body, who = owner) => as(who)(`/admin/world/fund/${ask.id}`, body);
  assert.deepEqual([ask.status, ask.sum, ask.show.length, ask.who.username], ["open", fund.sum, 3, "founder1"]);
  assert.ok((await as(owner)("/notifications")).data.notifications.some((n) => n.type === "world_fund" && n.actor && /Kadak Corner/.test(n.text)), "the owner hears about it");
  assert.equal((await reply({ how: "yes" }, a)).status, 403);
  for (const bad of [{ how: "maybe" }, { how: "offer" }, { how: "offer", sum: 1e6 }, { how: "offer", sum: 1e6, part: 101 }, { how: "yes", note: "x".repeat(401) }]) assert.equal((await reply(bad)).status, 400, JSON.stringify(bad));
  assert.equal((await reply({ how: "yes" })).data.fund.status, "yes");
  assert.equal((await reply({ how: "yes" })).status, 404);
  assert.ok(!(await A.sync()).reset);
  const letter = (await A.open()).letters.find((l) => l.kind === "fund"), { cash, own } = A.s;
  assert.deepEqual(letter.does, [["round", fund.sum, 0.1, 1, value]]);
  A.do("mail", letter); assert.ok(!(await A.sync()).reset);
  assert.ok(A.s.rounds.length === 1 && Math.abs(A.s.own - own * 0.9) < 1e-9 && A.s.cash > cash && valueOf(A.s) > value, "a tenth of the money is in the bank, the rest is spent on growing");
  assert.match((await as(a)("/world/fund", deck)).data.error, /One round in every stage/);
});

test("the fund says no, and why; or it has another idea, up to buying the whole company", async () => {
  await door("/world-play?email=founder2@example.com&days=1&biz=packaging&name=Dabba Works");
  const bId = await idOf(b), ask = () => as(b)("/world/fund", { ...deck, show: [["served", "number"]], note: undefined }), reply = (body) => as(owner)(`/admin/world/fund/${bId}`, body), open = async () => (await as(b)("/world/open", { sid: "phone2" })).data;
  assert.equal((await ask()).status, 200);
  assert.equal((await reply({ how: "no", note: "Good margins.\nCome back when you are in <b>three</b> cities." })).status, 200);
  const no = await open(), letter = no.letters.find((l) => l.kind === "fund");
  assert.deepEqual([letter.what, letter.does, letter.note, no.fund.status], ["no", [], "Good margins.\nCome back when you are in three cities.", "no"]);
  assert.match((await ask()).data.error, /Ask again tomorrow/);
  // another offer: the founder says no to the first one, and yes to the second, which is for everything
  const offered = async (sum, part) => { await door("/world-play?email=founder2@example.com&days=1&biz=packaging&name=Dabba Works"); assert.equal((await ask()).status, 200); assert.equal((await reply({ how: "offer", sum, part, note: "This much." })).status, 200); return (await open()).asked.find((x) => x.kind === "fund"); };
  const small = await offered(500000, 12.5); assert.deepEqual([small.sum, small.part, small.words], [500000, 0.125, "This much."]);
  assert.match((await ask()).data.error, /made you an offer/);
  assert.equal((await as(a)("/world/fund/answer", { id: small.id, how: "yes" })).status, 404, "nobody else can answer it");
  assert.deepEqual((await as(b)("/world/fund/answer", { id: small.id, how: "no" })).data, {}); assert.equal((await open()).fund.status, "refused");
  // back and forth: the founder answers with numbers of their own, as often as it takes
  const first = await offered(400000, 20), counter = (id, more) => as(b)("/world/fund/answer", { id, how: "offer", ...more });
  for (const bad of [{}, { sum: 5e5 }, { sum: 5e5, part: 101 }, { sum: 0, part: 5 }]) assert.equal((await counter(first.id, bad)).status, 400, JSON.stringify(bad));
  const { fund: again } = (await counter(first.id, { sum: 600000, part: 7.5, note: "Our rating is up." })).data;
  assert.deepEqual([again.status, again.sum, again.part, again.note, again.talk], ["open", 600000, 0.075, "Our rating is up.", [[0, 7654321, 0.1, ""], [1, 400000, 0.2, "This much."], [0, 600000, 0.075, "Our rating is up."]]]);
  assert.equal((await counter(first.id, { sum: 5e5, part: 5 })).status, 404, "one answer to every offer"); assert.ok(!(await open()).asked.some((x) => x.kind === "fund"));
  assert.ok((await as(owner)("/notifications")).data.notifications.some((n) => n.type === "world_fund" && /Dabba Works answers the startsy fund: 6\sL S bills for 7\.5%/.test(n.text)), "the owner hears of it");
  assert.equal((await reply({ how: "offer", sum: 500000, part: 8 })).status, 200); const second = (await open()).asked.find((x) => x.kind === "fund"); assert.deepEqual([second.sum, second.talk.length], [500000, 4]);
  assert.equal((await counter(second.id, { sum: 550000, part: 8 })).status, 200); assert.equal((await reply({ how: "yes" })).data.fund.status, "yes");
  assert.deepEqual((await open()).letters.find((l) => l.kind === "fund" && l.what === "yes").does[0].slice(0, 3), ["round", 550000, 0.08], "the last numbers count");
  const all = await offered(90000000, 100), taken = (await as(b)("/world/fund/answer", { id: all.id, how: "yes" })).data.letter;
  assert.deepEqual(taken.does, [["sold", 90000000]]);
  const B = browser(b, "phone2"); await B.open(); const money = B.s.cash - B.s.outside; B.do("mail", taken); assert.ok(B.s.over.how === "fund" && Math.abs(B.s.over.stake + B.s.over.tax - 90000000 - money) < 2 && B.s.over.tax > 0);
  const { stake } = B.s.over; assert.ok(!(await B.sync()).reset); const { me } = await B.open(); assert.ok(me.purse === stake && me.exits.at(-1).how === "fund");
  // and their own money can go into the next one
  const next = (await B.start({ biz: "cabs", name: "Second Company", capital: 10000 })).data.game; assert.deepEqual([next.cash, next.me.purse], [10000, me.purse - 10000]);
  assert.equal((await as(b)("/world/over", { how: "erase" })).status, 200); await door("/world-play?email=founder2@example.com&days=1&biz=packaging&name=Dabba Works");
});

test("the owner turns the world, and every game hears of it", async () => {
  const turn = (c, who = owner) => as(who)("/admin/world/change", c);
  await door("/world-older?email=founder1@example.com&seconds=60"); await A.open();
  assert.equal((await turn({ kind: "goods", what: "metal", x: 2 }, a)).status, 403);
  for (const bad of [{ kind: "goods", what: "metal", x: 9 }, { kind: "goods", what: "constructor", x: 1 }, { kind: "bank", what: "fee", x: 2 }, { kind: "dial", what: "hard", x: 3 }, { kind: "want", what: "atlantis", x: 1.5 }, { kind: "calamity", what: "flood", at: "pune" }, { kind: "issue", what: "fire", at: "kitchens", minutes: 9 }]) assert.equal((await turn(bad)).status, 400, JSON.stringify(bad));
  const usual = around(A.s).goods.milk, r = await turn({ kind: "goods", what: "milk", x: 2 });
  assert.equal(r.status, 200);
  A.wait(1);
  assert.ok((await A.sync()).env, "it comes with the next answer");
  assert.equal(Math.round((around(A.s).goods.milk / usual) * 10), 20);
  A.wait(1);
  const calm = await A.sync();
  assert.ok(!calm.reset && !calm.env, "both know now");
  // a flood in Pune, and it is over when the owner says so
  await turn({ kind: "calamity", what: "flood", at: "pune", force: 2, minutes: 30, title: "The river is in town" });
  A.wait(1); await A.sync();
  const flood = around(A.s).now.find((x) => x.kind === "calamity" && x.at === "pune");
  assert.equal(flood.title, "The river is in town");
  assert.equal((await turn({ kind: "want", what: "all", x: 1.5 })).data.log[0].kind, "want");
  assert.equal((await as(owner)(`/admin/world/change/${flood.id}/end`, {})).status, 200);
  assert.equal((await as(owner)(`/admin/world/change/${flood.id}/end`, {})).status, 404);
  A.wait(1); await A.sync();
  assert.ok(!around(A.s).now.some((x) => x.id === flood.id) && around(A.s).want.all === 1.5);
  // trouble for one startup only
  const aId = (await as(a)("/me")).data.user.id;
  await turn({ kind: "issue", what: "theft", at: aId, minutes: 30 });
  A.wait(1); await A.sync();
  assert.ok(A.s.bad.some((x) => x.k === "theft"));
  assert.ok(!JSON.stringify((await as(b)("/world/open", { sid: "phone2" })).data.env || {}).includes(aId));
  assert.ok(!JSON.stringify((await as(null)("/world/now")).data.env).includes(aId));
  A.wait(1);
  assert.ok(!(await A.sync()).reset);
  // a browser can't make up how things are, and can't look away for long either
  A.log = [[0, "env", Date.now() - 5000]];
  assert.ok((await A.sync()).reset);
  A.deaf = true;
  await turn({ kind: "goods", what: "milk", x: 3 });
  A.wait(1);
  assert.ok((await A.sync()).env);
  await door("/world-older?email=founder1@example.com&seconds=200");
  A.wait(1);
  const told = await A.sync();
  assert.ok(told.reset && told.game.env.goods.milk > usual * 2);
  A.deaf = false;
});

test("the neighbours: who makes packaging in Pune makes it cheaper there", async () => {
  await door("/world-restart");
  await A.open(); A.wait(1); await A.sync();
  await new Promise((ok) => setTimeout(ok, 200));
  A.wait(1); await A.sync();
  assert.ok(around(A.s).made.pune.includes("paper"));
});

test("a present from startsy reaches everybody who plays, once", async () => {
  assert.equal((await as(owner)("/admin/world/present", { kind: "boost", text: "Happy new year from startsy" })).status, 200);
  const has = async () => (await as(a)("/world/open", { sid: "phone1" })).data.letters.filter((l) => l.kind === "present").length;
  assert.equal(await has(), 1);
  assert.equal(await has(), 1);
});

test("the owner's numbers, a reported name, and starting over", async () => {
  await door("/world-restart");
  const w = (await as(owner)("/admin/world")).data, row = w.list.find((x) => x.name === "Kadak Corner");
  assert.ok(row.rev > 0 && row.spend > 0 && row.cash > 0 && row.play > 0);
  assert.equal((await as(owner)(`/admin/world/startup/${row.who.id}`)).data.game.name, "Kadak Corner");
  assert.equal((await as(owner)("/admin/world/startup/nonsense")).status, 404);
  assert.equal((await as(a)(`/admin/world/startup/${row.who.id}`)).status, 403);
  assert.ok(!("rev" in (await as(b)("/world/s/founder1")).data));
  assert.equal(w.players, 9); // everybody who has ever opened one, the five from the deals and the bankrupt one included
  assert.ok(Array.isArray(w.news));
  assert.equal(w.stages[0].n, 9);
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
  assert.ok((await A.open()).me.badges.length >= badges);
  assert.ok((await A.start({ name: "Second Try" })).data.game.me.badges.length >= badges);
  await as(a)("/world/over", { how: "erase" });
  assert.deepEqual((await A.start({ name: "Third Try" })).data.game.me.badges, []);
});

test("two who do the same in one city split its customers: a better price gets more, and the other one hears of it", async () => {
  for (const [who, name] of [["founder4", "Chai One"], ["founder5", "Chai Two"]]) { await door(`/world-play?email=${who}@example.com&biz=studio&city=leh&days=2&cash=1000000000&name=${encodeURIComponent(name)}`); await door(`/world-older?email=${who}@example.com&seconds=60`); } // room for the seconds they play here
  const [one, two] = await Promise.all(["founder4@example.com", "founder5@example.com"].map((e) => s.login(e))), O = browser(one, "tab111"), T = browser(two, "tab222"), again = async () => { for (const X of [O, T, O, T, O, T, O, T]) { X.wait(1); await X.sync(); } };
  await O.open(); await T.open(); for (const X of [O, T]) { X.do("price", 2); for (const i of [0, 1, 2, 3]) X.do("line", i, 40); } await again(); await again();
  const of = (X) => shares(X.s).find((x) => x.city === "leh");
  assert.ok(Math.abs(of(O).share - 0.5) < 0.05 && Math.abs(of(O).share + of(T).share - 1) < 0.05 && of(O).name === "Chai Two" && of(T).name === "Chai One");
  assert.ok(O.do("price", 0)); assert.ok(of(O).share > 0.6, "at once, before the server knows");
  O.wait(1); await O.sync(); await again();
  assert.ok(of(O).share > of(T).share + 0.02 && Math.abs(of(O).share + of(T).share - 1) < 0.04, `${of(O).share} ${of(T).share}`);
  const { list } = (await as(one)("/world/market?city=leh")).data;
  assert.deepEqual(list.map((x) => [x.name, x.price]), [["Chai One", 0], ["Chai Two", 2]]); assert.equal(list[1].username, (await as(two)("/me")).data.user.username);
  assert.deepEqual((await as(one)("/world/market?city=pune")).data.list, []); assert.equal((await as(null)("/world/market?city=leh")).status, 401);
  assert.ok((await as(two)("/notifications")).data.notifications.some((n) => n.type === "world_rival" && /^Chai One gets more customers in Leh than Chai Two now\.$/.test(n.text)));
  await door("/world-older?email=founder4@example.com&seconds=300000&gone=1");
  T.wait(1); await T.sync();
  assert.equal(of(T), undefined, "a startup nobody plays any more takes nobody's customers");
});

// A browser in a startup that several people play: it follows the list of what has happened, tells what its player does, and has the server's game at any moment.
const sockets = [];
after(() => sockets.forEach((x) => x.close()));
async function live(who, sid) {
  const me = { s: null, n: 0, k: 0, heard: [] }, until = (t) => { while (me.s.t < t) step(me.s); };
  const socket = io(`http://localhost:${port}`, { path: "/web/v1/live", auth: { token: who.accessToken }, transports: ["websocket"], reconnection: false });
  sockets.push(socket);
  await new Promise((ok, no) => { socket.on("connect", ok); socket.on("connect_error", no); });
  socket.on("crew", ({ log }) => { for (const [n, t, seat, , ...move] of log) { if (!me.s || n <= me.n) continue; assert.equal(n, me.n + 1, "nothing is missing"); me.n = n; until(t); act(me.s, move); me.heard.push([seat, ...move]); } });
  return Object.assign(me, {
    async open() { const r = (await as(who)("/world/open", { sid })).data; Object.assign(me, { s: r.game, n: r.n, heard: [] }); return r; },
    async do(...moves) {
      const r = await socket.timeout(4000).emitWithAck("play", { sid, moves: moves.map((m) => [++me.k, ...m]) });
      if (r.n === me.n && r.t >= me.s.t) { until(r.t); assert.equal(mark(me.s), r.mark, "both have the same startup"); } // else something newer has arrived together with the answer
      return r;
    },
    with(other) { until(other.s.t); return me; },
    here: () => socket.timeout(4000).emitWithAck("play", { sid, since: Date.now() - 1000 }),
  });
}
const idOf = async (who) => (await as(who)("/me")).data.user.id;
const sendOff = async (who, mail, id) => { // whoever owns the most parts with a co-founder: with enough on their own account, for the price they see
  await door(`/world-purse?email=${mail}&sum=1e15`);
  const { game } = (await as(who)("/world/open", { sid: "sendoffwin" })).data;
  return as(who)("/world/job/end", { id, price: Math.round(fairOf(game) * sellable(game, id)) });
};

test("a co-founder: a part of the company, whatever number both agree on, and then both run the same startup", async () => {
  await door("/world-play?email=founder6@example.com&biz=studio&days=0.5&name=Chai Shai");
  const [boss, pal, other] = await Promise.all(["founder6@example.com", "builder3@example.com", "founder0@example.com"].map((e) => s.login(e))), palId = await idOf(pal), bossId = await idOf(boss);
  const people = async (who, q = "") => (await as(who)(`/world/people${q}`)).data, all = await people(boss), row = all.list.find((x) => x.id === palId);
  assert.ok(row.skills.length && row.username === "builder3" && !row.asked && row.works === null && !row.near && ["founder", "builder"].every((role) => all.list.some((x) => x.roles.includes(role))), "founders and builders");
  await s.api("/users/builder3/follow", { method: "POST", token: boss.accessToken }); const first = (await people(boss)).list[0]; assert.ok(first.id === palId && first.near, "whom they follow comes first");
  assert.ok((await people(boss, `?q=${encodeURIComponent(row.skills[0])}`)).list.every((x) => x.skills.includes(row.skills[0])));
  assert.deepEqual(await people(boss, "?q=nobodyhasthisskill"), { more: false, list: [] });
  assert.equal((await as(null)("/world/people")).status, 401);
  for (const [bad, status] of [[{ id: palId, h: 9, share: 10 }, 400], [{ id: palId, h: 1, share: 0 }, 400], [{ id: palId, h: 1, share: 100 }, 400], [{ id: palId, h: 1, share: 99.5 }, 400], [{ id: palId, h: 1 }, 400], [{ id: bossId, h: 1, share: 10 }, 404]]) assert.equal((await as(boss)("/world/job", bad)).status, status, JSON.stringify(bad));
  assert.equal((await as(pal)("/world/job", { id: await idOf(other), h: 0, share: 10 })).status, 404, "who runs nothing can't ask anybody");
  assert.equal((await as(boss)("/world/job", { id: palId, h: 1, share: 12.5 })).status, 200);
  assert.match((await as(boss)("/world/job", { id: palId, h: 0, share: 5 })).data.error, /haven't answered/);
  assert.equal((await people(boss)).list.find((x) => x.id === palId).asked, "open");
  const askedNow = async (who, sid) => (await as(who)("/world/open", { sid })).data.asked, [ask] = await askedNow(pal, "palwin1");
  assert.deepEqual([ask.kind, ask.h, ask.share, ask.who.name], ["job", 1, 0.125, "Chai Shai"]);
  assert.match((await as(pal)("/notifications")).data.notifications[0].text, /wants you as a co-founder of Chai Shai in startsy world: 12\.5% of the company, and you run marketing\./);
  // to and fro, while the founder is playing: any number both of them like
  const F = browser(boss, "bosswin"), reply = (who, id, how, share) => as(who)("/world/job/answer", { id, how, ...(share && { share }) });
  await F.open();
  for (const share of [undefined, 12.5, 99.5, -3]) assert.equal((await reply(pal, ask.id, "share", share)).status, 400, String(share));
  assert.equal((await reply(pal, ask.id, "share", 33.3)).status, 200); assert.equal((await reply(pal, ask.id, "yes")).status, 404, "answered once");
  F.wait(1); const [back] = (await F.sync()).asked; assert.deepEqual([back.kind, back.share, back.was, back.who.username], ["share", 0.333, 0.125, "builder3"]);
  assert.equal((await reply(boss, back.id, "share", 17)).status, 200); const [again] = await askedNow(pal, "palwin1"); assert.deepEqual([again.kind, again.share, again.was], ["job", 0.17, 0.333]);
  assert.equal((await reply(pal, again.id, "share", 20)).status, 200); F.wait(1); F.do("tap", 7);
  const taps = F.s.tot.taps, last = (await askedNow(boss, "bosswin")).find((x) => x.kind === "share");
  assert.equal((await reply(boss, last.id, "yes")).status, 200);
  assert.ok((await F.sync()).moved, "from now on the server's game counts");
  // both at once
  const B = await live(boss, "bosswin"), P = await live(pal, "palwin2"), mine = await B.open(), theirs = await P.open();
  assert.ok(B.s.tot.taps >= taps, "what the founder did in the last seconds is not lost");
  assert.deepEqual([mine.seat, theirs.seat, theirs.crew.map((x) => x.username), theirs.game.crew[1][0], theirs.game.crew[1][2], Math.round(theirs.game.own * 1000)], [-1, 1, ["founder6", "builder3"], palId, 0.2, 800]);
  assert.deepEqual(theirs.letters, []);
  await P.do(["pause", 0], ["tap", 5]);
  await B.do(["price", 3]);
  await Promise.all([P.do(["tap", 9]), B.do(["tap", 12]), P.do(["pause", 1]), B.do(["pause", 2])]);
  await P.do(["tap", 1]); await B.do(["tap", 1]);
  await new Promise((ok) => setTimeout(ok, 100)); B.with(P); P.with(B);
  assert.deepEqual([P.s.price, mark(P.s)], [3, mark(B.s)]);
  assert.ok(B.heard.some((x) => x[0] === 1 && x[1] === "pause") && P.heard.some((x) => x[0] === -1 && x[1] === "price"), "each hears what the other one does");
  // whoever runs marketing can't do everything, nobody taps a thousand times, and nobody makes up a letter
  const before = JSON.stringify([P.s.line, P.s.price, P.s.own, P.s.tot.taps]);
  await P.do(["price", 0], ["line", 0, 1], ["ask"], ["stage"], ["exit", "sold"], ["fire", 0], ["gift", day], ["mail", "nonsense"], ["env", Date.now()], ["away", 500], ["tap", 1e6]);
  const now = JSON.parse(before), more = P.s.tot.taps - now[3]; now[3] += more;
  assert.deepEqual([P.s.line, P.s.price, P.s.own, P.s.tot.taps], now); assert.ok(more <= 120 && !P.s.over);
  assert.ok((await P.here()).here.includes(bossId));
  // an open window elsewhere takes over, and nobody is in two startups
  const second = await live(pal, "palwin3"); await second.open();
  assert.ok((await P.do(["tap", 1])).elsewhere);
  assert.match((await as(pal)("/world/start", { sid: "palwin3", biz: "cabs", name: "My Own", city: "pune", hue: 1 })).data.error, /One job at a time/);
  assert.match((await as(boss)("/world/job", { id: palId, h: 0, share: 5 })).data.error, /work for somebody/);
  const profile = (await as(other)("/users/builder3")).data.world;
  assert.deepEqual([profile.name, profile.job, profile.at], ["Chai Shai", "Co-founder", "founder6"]);
  assert.deepEqual((await as(other)("/world/s/founder6")).data.crew.map((x) => [x.job, x.username]), [["Co-founder, marketing", "builder3"]]);
  assert.deepEqual((await as(null)("/world/s/founder6")).data.crew, []);
  // a new server: both open it again and nothing is gone
  await door("/world-restart");
  assert.ok((await second.do(["tap", 1])).moved);
  assert.equal((await second.open()).seat, 1); await B.open();
  // half of the year they have to stay goes by, then they leave: half of their part is theirs, the rest goes back to the founder
  const year = VESTING * MONTH * DAY;
  await door(`/world-older?email=founder6@example.com&seconds=${Math.round(year / 2)}`);
  const { report } = await second.open(), part = vested(second.s, 1);
  assert.ok(report.secs > 3500 && Number.isFinite(report.cash) && part > 0.09 && part < 0.11, JSON.stringify([report, part]));
  assert.equal((await as(other)("/world/job/end", {})).status, 404);
  assert.equal((await as(pal)("/world/job/end", {})).status, 200);
  await new Promise((ok) => setTimeout(ok, 200));
  assert.ok(!B.s.crew[1] && B.s.team[1] === 0 && B.s.left[1] > 0 && B.s.holders[0][0] === palId && Math.abs(B.s.holders[0][1] - part) < 0.001 && Math.abs(B.s.own + B.s.holders[0][1] - 1) < 1e-9, "the job is open again");
  assert.ok((await second.do(["tap", 1])).moved);
  const free = (await as(pal)("/world/open", { sid: "palwin3" })).data;
  assert.equal(free.game, null); assert.deepEqual([free.me.jobs[0].name, free.me.jobs[0].h], ["Chai Shai", 1]); assert.ok(Math.abs(free.me.jobs[0].part - part) < 0.001);
  const alone = await F.open(); assert.equal(alone.seat, undefined); F.wait(1); assert.ok(!(await F.sync()).reset);
  // the company is sold: whoever has left still gets the part they had earned
  assert.equal((await as(boss)("/world/over", { how: "restart" })).status, 200);
  const rich = (await as(pal)("/world/open", { sid: "palwin3" })).data.me; assert.ok(rich.purse > 0);
  assert.match((await as(pal)("/notifications")).data.notifications[0].text, /^Chai Shai is over\. The part you still had of it brought you [\d,.]+/);
  const own = (await as(boss)("/world/open", { sid: "bosswin" })).data.me; assert.ok(Math.abs(rich.purse / own.purse - part / (1 - part)) < 0.02, "each by their part");
});

test("no moonlighting: a startup of one's own sleeps while one is a co-founder elsewhere, and that ends with the startup", async () => {
  await Promise.all([door("/world-play?email=founder7@example.com&days=3&biz=cabs&name=Rani Rides"), door("/world-play?email=builder4@example.com&days=1&biz=pets&city=leh&name=Own Thing")]);
  const [boss, pal, third] = await Promise.all(["founder7@example.com", "builder4@example.com", "builder6@example.com"].map((e) => s.login(e))), [palId, thirdId] = [await idOf(pal), await idOf(third)];
  const hire = async (who, id, h) => { assert.equal((await as(boss)("/world/job", { id, h, share: 10 })).status, 200); const { asked } = (await as(who)("/world/open", { sid: "anywin1" })).data; return as(who)("/world/job/answer", { id: asked.at(-1).id, how: "yes" }); };
  const own = (await as(pal)("/world/open", { sid: "anywin1" })).data.game;
  assert.equal((await hire(pal, palId, 0)).status, 200);
  assert.equal((await as(boss)("/world/s/builder4")).data.works.name, "Rani Rides", "their own startup is off the map");
  assert.ok(!JSON.stringify((await as(boss)("/world/map")).data).includes("Own Thing"));
  assert.equal((await as(pal)("/world/open", { sid: "anywin1" })).data.game.name, "Rani Rides");
  assert.equal((await as(pal)("/world/over", { how: "erase" })).status, 409); assert.equal((await as(pal)("/world/name", { name: "Mine" })).status, 404);
  // whoever has people can't join somebody else, and one department has one co-founder
  assert.equal((await as(boss)("/world/job", { id: thirdId, h: 0, share: 5 })).status, 400);
  assert.equal((await hire(third, thirdId, 1)).status, 200);
  assert.equal((await as(boss)("/world/open", { sid: "anywin2" })).data.crew.length, 3);
  assert.equal((await sendOff(boss, "founder7@example.com", thirdId)).status, 200);
  assert.match((await as(third)("/notifications")).data.notifications[0].text, /^Rani Rides goes on without you/);
  // the startup is sold: the other one is free with their part of the money, and their own one goes on where it stopped
  assert.equal((await as(boss)("/world/over", { how: "restart" })).status, 200);
  assert.match((await as(pal)("/notifications")).data.notifications[0].text, /^Rani Rides has been sold, and your part of it brought you [\d,.]+/);
  const awake = (await as(pal)("/world/open", { sid: "anywin1" })).data; assert.ok(awake.game.me.purse > 0);
  // a no counts for some days, and whoever has people of their own keeps the question until they are free to take it
  await door("/world-play?email=founder3@example.com&days=1&biz=pets&name=Sheru and Co");
  const asker = await s.login("founder3@example.com"), offerTo = (h) => as(asker)("/world/job", { id: palId, h, share: 10 }), askedNow = async () => (await as(pal)("/world/open", { sid: "anywin1" })).data.asked, row = async () => (await as(asker)("/world/people")).data.list.find((x) => x.id === palId).asked;
  assert.equal((await offerTo(0)).status, 200); assert.equal(await row(), "open");
  assert.equal((await as(pal)("/world/job", { id: thirdId, h: 0, share: 10 })).status, 200);
  const { asked: [ask] } = (await as(third)("/world/open", { sid: "anywin3" })).data; assert.equal((await as(third)("/world/job/answer", { id: ask.id, how: "yes" })).status, 200);
  const [mine] = await askedNow();
  assert.match((await as(pal)("/world/job/answer", { id: mine.id, how: "yes" })).data.error, /People work for you/); assert.equal((await askedNow()).length, 1);
  assert.equal((await sendOff(pal, "builder4@example.com", thirdId)).status, 200);
  assert.equal((await as(pal)("/world/job/answer", { id: mine.id, how: "no" })).status, 200);
  assert.equal(await row(), "no"); assert.match((await offerTo(1)).data.error, /just said no/);
  assert.equal(awake.game.name, "Own Thing"); assert.ok(awake.game.t === own.t && awake.age - own.t <= 2, "no time went by for it");
  assert.equal((await as(boss)("/world/s/builder4")).data.name, "Own Thing");
  // blocking somebody ends it too, and so does deleting an account
  await door("/world-play?email=founder7@example.com&days=3&biz=cabs&name=Rani Rides");
  assert.equal((await hire(pal, palId, 0)).status, 200); assert.equal((await hire(third, thirdId, 1)).status, 200);
  await s.api("/users/builder4/block", { method: "POST", token: boss.accessToken });
  assert.equal((await as(pal)("/world/open", { sid: "anywin1" })).data.game.name, "Own Thing");
  assert.ok(!(await as(boss)("/world/people")).data.list.some((x) => x.id === palId));
  assert.equal((await s.api(`/admin/users/${thirdId}`, { method: "DELETE", token: owner.accessToken, body: { confirm: "builder6@example.com" } })).status, 200);
  assert.equal((await as(boss)("/world/open", { sid: "anywin2" })).data.seat, undefined, "alone again");
});

test("bankrupt: the company is sold in a hurry and the debts go first; whoever owns a part gets it, and everybody can begin again", async () => {
  const [boss, pal] = await Promise.all(["founder9@example.com", "builder8@example.com"].map((e) => s.login(e))), open = async (who, sid) => (await as(who)("/world/open", { sid })).data;
  await door("/world-play?email=founder9@example.com&days=1&biz=cabs&name=Meter Down&cash=-2000000");
  assert.equal((await as(boss)("/world/job", { id: await idOf(pal), h: 2, share: 25 })).status, 200); assert.equal((await as(pal)("/world/job/answer", { id: (await open(pal, "brokewin1")).asked[0].id, how: "yes" })).status, 200);
  const B = await live(boss, "brokewin2"), worth = Math.round(valueOf((await B.open()).game));
  for (let i = 0, r = {}; i < 40 && !r.k === !r.n; i++) { // eight hours below zero, and it is over: an answer that doesn't say how the startup looks
    if (r.busy) await new Promise((ok) => setTimeout(ok, 500)); else await door("/world-older?email=founder9@example.com&seconds=40");
    r = await B.do(["tap", 1]);
  }
  const mine = await open(boss, "brokewin2"), theirs = await open(pal, "brokewin1"), end = mine.me.exits.at(-1);
  assert.ok(!mine.game && !theirs.game && end.how === "broke" && end.value > worth * 0.3 && end.value < worth * 0.5 && end.stake < end.value * 0.75, JSON.stringify([worth, end]));
  assert.ok(mine.me.purse === end.stake && Math.abs(theirs.me.purse * 3 - end.stake) < 4, "three quarters and one quarter of what is left");
  assert.match((await as(pal)("/notifications")).data.notifications[0].text, /^Meter Down is bankrupt\. After the debts, your part brought you [\d,.]+/);
  const next = browser(boss, "brokewin4"); await next.open(); assert.equal((await next.start({ name: "Meter Up", capital: 10000 })).data.game.cash, 10000);
  await as(boss)("/world/over", { how: "erase" });
});

test("the day the rules change: everybody keeps what they have, whoever worked for a salary is free, and a page from before loses nothing", async () => {
  const { games, guest } = JSON.parse(readFileSync(new URL("world-v1.json", import.meta.url), "utf8")), [boss, pal, new1] = await Promise.all(["founder8@example.com", "builder2@example.com", "builder7@example.com"].map((e) => s.login(e))); // the third has never played
  await door("/world-old?email=founder8@example.com&n=1&crew=builder2@example.com");
  assert.deepEqual((await as(boss)("/world/sync", { sid: "oldpage", v: 1, rev: 5, parts: [[[[1, "tap", 1]], games[1].game.t + 1, "x"]] })).data, { version: VERSION, other: true }, "it is told to load the new one, and nothing else happens");
  const X = browser(boss, "newpage"), open = await X.open(), was = games[1].game;
  assert.equal(open.seat, undefined, "alone again");
  assert.deepEqual([X.s.line, X.s.chan, X.s.stage, X.s.at, X.s.rounds, X.s.me.badges, X.s.papers, X.s.team, X.s.crew], [was.line, was.chan, was.stage, was.at, was.rounds, was.me.badges, was.papers, [0, 0, 0, 0, 0], {}]); assert.ok(X.s.cash >= was.cash);
  const { cash } = X.s; assert.deepEqual([X.do("head", 0, 1).level, X.do("head", 1, 1).level, X.s.cash], [was.team[0], was.team[1], cash], "startsy finds somebody for both of them, and they go on from where it was");
  X.wait(1); assert.ok(!(await X.sync()).reset); assert.equal(X.do("head", 2, 1) && X.s.old.length, 0);
  const free = (await as(pal)("/world/open", { sid: "newpage2" })).data;
  assert.deepEqual([free.game, free.me.jobs[0].name, free.me.jobs[0].earned], [null, was.name, 50000]); assert.equal(free.me.earned, 50000);
  assert.match((await as(pal)("/notifications")).data.notifications[0].text, /nobody works for a salary any more\. You are free again/); assert.match((await as(boss)("/notifications")).data.notifications[0].text, /has left .+\. Ask them to be your co-founder\.$/);
  // begun without an account, before; the account comes only now
  const { moves, to, was: had } = guest, time = moves.reduce((n, m) => n + m[0] + (m[1] === "away" ? m[2] : 0), 0), G = browser(new1, "newpage3");
  const r = await G.start({ biz: guest.biz, name: "From before", guest: { seed: guest.seed, parts: [[[...moves, [to - time, "renew", had.cash, had.line, had.chan], [3, "tap", 2]], to + 5, "x"]] } });
  assert.deepEqual([r.status, G.s.stage, G.s.line, G.s.chan, G.s.rounds.length, G.s.team, G.s.before], [200, had.stage, had.line, had.chan, had.rounds, [0, 0, 0, 0, 0], undefined]);
  G.do("head", 0, 1); G.wait(1); assert.ok(!(await G.sync()).reset);
  for (const who of [boss, new1]) await as(who)("/world/over", { how: "erase" });
});

test("own money: a dividend reaches everybody who owns a part, what they buy stands in the city for all to see, and the richest are ranked", async () => {
  const [boss, pal] = await Promise.all(["founder7@example.com", "builder9@example.com"].map((e) => s.login(e))), open = async (who, sid) => (await as(who)("/world/open", { sid })).data, palId = await idOf(pal), bossId = await idOf(boss);
  await door("/world-play?email=founder7@example.com&days=2&biz=cabs&name=Meter On&cash=900000000");
  assert.match((await as(pal)("/world/life", { do: ["buy", "cycle", "kochi", 1] })).data.error, /doesn't have enough/);
  await as(boss)("/world/job", { id: palId, h: 1, share: 20 }); await as(pal)("/world/job/answer", { id: (await open(pal, "ownwin1")).asked[0].id, how: "yes" });
  const B = await live(boss, "ownwin2"); await B.open(); const first = B.s.cash; await B.do(["take", 5e8]); assert.ok(B.s.cash >= first, "not without the other one");
  await as(boss)("/world/pay", { sum: 5e8 }); await as(pal)("/world/pay/answer", { id: (await open(pal, "ownwin1")).pay.id, how: "yes" }); await B.open();
  const had = (await open(pal, "ownwin1")).me, mine = B.s.me.income, theirs = had.income; assert.ok(mine > 1e8 && had.purse + had.tax === theirs && had.tax > theirs * 0.2 && Math.abs(theirs / mine - 0.2 / B.s.own) < 0.001, JSON.stringify([mine, theirs]));
  await B.do(["buy", "house", "kochi", 2], ["buy", "play", "kochi", 0], ["buy", "heli", "kochi", 0, 1]); // the last with a week long gone: refused
  const got = (await as(pal)("/world/life", { do: ["buy", "speed", "kochi", 4] })).data.me; assert.deepEqual(got.things.map((x) => x.slice(0, 4)), [["speed", "kochi", 4, costOf(thing("speed"), Math.floor((Date.now() + 5.5 * 36e5) / 864e5))]]);
  for (const bad of [["buy", "speed", "atlantis", 4], ["buy", "speed", "kochi", 9], ["take", 1], ["sell", -1]]) assert.equal((await as(pal)("/world/life", { do: bad })).status, 400);
  assert.equal((await as(boss)("/world/life", { do: ["buy", "cycle", "kochi", 1] })).status, 409, "whoever runs a startup buys in it");
  const { things } = (await as(a)("/world/town?city=kochi")).data; assert.deepEqual(things, [["play", 0, bossId, "founder7", things[0][4]], ["house", 2, bossId, "founder7", things[0][4]], ["speed", 4, palId, "builder9", things[2][4]]]);
  assert.deepEqual((await as(null)("/world/town?city=kochi")).data.things[0], ["play", 0, bossId]);
  await new Promise((ok) => setTimeout(ok, 15_100)); // rankings are worked out every fifteen seconds
  const rich = (await as(pal)("/world/rich")).data, at = (id) => rich.list.findIndex((x) => x.id === id); assert.ok(at(bossId) >= 0 && at(palId) > at(bossId) && rich.place === at(palId) + 1 && rich.list[at(palId)].best[0] === "speed" && rich.list[at(palId)].worth > theirs, JSON.stringify(rich.list.slice(0, 5)));
  assert.equal((await as(null)("/world/rich")).status, 401);
  const finest = things.reduce((x, y) => (thing(y[0]).price > thing(x[0]).price ? y : x)); // the map of India shows the dearest thing of a city, with a name for members only
  assert.deepEqual((await as(a)("/world/map")).data.cities.kochi.life, finest.slice(0, 4)); assert.deepEqual((await as(null)("/world/map")).data.cities.kochi.life, finest.slice(0, 3));
  assert.deepEqual((await as(pal)("/world/s/founder7")).data.rich.things, [["play", "kochi", 0], ["house", "kochi", 2]]); assert.deepEqual((await as(null)("/world/s/founder7")).data.rich, { things: [["play", "kochi", 0], ["house", "kochi", 2]] }, "a visitor without an account sees what they own, not what they are worth");
  await door("/world-restart"); assert.deepEqual((await as(a)("/world/town?city=kochi")).data.things.length, 3, "kept");
  await as(boss)("/world/over", { how: "erase" });
});

test("paying out together: everybody has to agree, everybody gets their part once, and only the biggest part removes somebody", async () => {
  const mail = "founder5@example.com", [boss, pal, third, other] = await Promise.all([mail, "builder0@example.com", "builder7@example.com", "founder0@example.com"].map((e) => s.login(e))), [bossId, palId, thirdId] = await Promise.all([boss, pal, third].map(idOf));
  const open = async (who, sid) => (await as(who)("/world/open", { sid })).data, last = async (who) => (await as(who)("/notifications")).data.notifications[0].text, reply = (who, id, how) => as(who)("/world/pay/answer", { id, how }), pay = (who, sum) => as(who)("/world/pay", { sum });
  const cash = 900000000, play = () => door(`/world-play?email=${mail}&days=2&biz=cabs&name=Till Two&cash=${cash}`);
  await play(); await open(boss, "paywin1"); assert.match((await pay(boss, 1000)).data.error, /on your own/);
  await door(`/world-crew?email=${mail}&crew=builder0@example.com&h=1&part=20`); await door(`/world-crew?email=${mail}&crew=builder7@example.com&h=2&part=10`);
  const B = await live(boss, "paywin1"), P = await live(pal, "paywin2"), T = await live(third, "paywin3"); for (const x of [B, P, T]) await x.open();
  for (const x of [B, P]) { const had = x.s.cash; await x.do(["take", 1e6]); assert.ok(x.s.cash >= had, "no browser pays anything out by itself"); }
  assert.equal((await as(null)("/world/pay", { sum: 5 })).status, 401); for (const sum of [0, -5, 1.5, "all"]) assert.equal((await pay(pal, sum)).status, 400);
  assert.match((await pay(pal, 1e12)).data.error, /Not more than .+ S bills can be paid out/); assert.equal((await pay(other, 1000)).status >= 400, true);
  // a co-founder asks, the founder says no
  assert.equal((await pay(pal, 1e8)).status, 200); assert.match((await pay(third, 1e8)).data.error, /One payout at a time/);
  let p = (await open(boss, "paywin1")).pay; assert.deepEqual([p.sum, p.by, p.yes], [1e8, palId, [palId]]);
  assert.match(await last(boss), /wants to pay out .+ from Till Two\. You would get/); assert.ok((await open(third, "paywin3")).asked.some((x) => x.kind === "pay" && x.id === p.id));
  assert.equal((await reply(other, p.id, "yes")).status, 404); assert.equal((await reply(third, "nothing", "yes")).status, 404);
  assert.equal((await reply(third, p.id, "yes")).status, 200); assert.equal((await reply(boss, p.id, "no")).status, 200);
  assert.match(await last(pal), /said no\. .+ S bills are back in Till Two/); let now = await open(third, "paywin3"); assert.deepEqual([now.pay, now.asked, purseOf(now.me)], [null, [], 0]); assert.equal((await reply(third, p.id, "yes")).status, 404);
  // taken back; and after a day without an answer it is over. A restart keeps it
  await pay(third, 1e8); p = (await open(boss, "paywin1")).pay; await reply(third, p.id, "no"); assert.match(await last(boss), /took the payout back/); assert.equal((await open(boss, "paywin1")).pay, null);
  const all = payable((await open(boss, "paywin1")).game); assert.equal((await pay(third, Math.floor(all * 1.005))).status, 200, "a moment ago it was a little more"); p = (await open(boss, "paywin1")).pay; assert.ok(p.sum <= all && p.sum > all * 0.99); await reply(third, p.id, "no"); assert.equal((await pay(third, Math.floor(all * 1.05))).status, 400);
  for (const x of [B, P, T]) x.s = null; // after a restart a page opens the game anew
  const books = async () => { const { cash, held } = (await open(boss, "paywin1")).game; return [cash, held || 0]; }, [free] = await books();
  await pay(boss, 1e8); const [less, held] = await books(); assert.ok(held === 1e8 && less < free - 0.9e8, "set aside at once"); await door("/world-restart"); assert.equal((await books())[1], 1e8, "a restart keeps it"); assert.equal((await open(pal, "paywin2")).pay.sum, 1e8); await door(`/world-older?email=${mail}&seconds=90000`); assert.equal((await open(pal, "paywin2")).pay, null); assert.match(await last(boss), /Nobody answered in time\. .+ are back in Till Two/); assert.ok((await books())[1] === 0 && (await books())[0] > less + 0.9e8, "back in the company");
  // the last yes, two at the same moment: paid once, to each by their part
  await pay(boss, 1e8); p = (await open(pal, "paywin2")).pay; assert.equal(purseOf((await open(boss, "paywin1")).game.me), 0);
  assert.equal((await reply(pal, p.id, "yes")).status, 200); assert.equal(purseOf((await open(pal, "paywin2")).me), 0, "one is missing");
  assert.deepEqual((await Promise.all([reply(third, p.id, "yes"), reply(third, p.id, "yes")])).map((r) => r.status).sort(), [200, 404]);
  const [x, y, z] = [(await open(boss, "paywin1")).game.me, (await open(pal, "paywin2")).me, (await open(third, "paywin3")).me].map((m) => m.income);
  assert.deepEqual([x, y, z].map((n) => Math.round(n / 1e6)), [60, 20, 10], "a tenth belongs to the fund"); assert.equal((await books())[1], 0);
  // who may remove whom
  assert.equal((await as(pal)("/world/job/end", { id: thirdId })).status, 403); assert.equal((await as(other)("/world/job/end", { id: thirdId })).status, 404);
  await pay(boss, 1e6); assert.equal((await sendOff(boss, mail, thirdId)).status, 200); now = await open(pal, "paywin2"); assert.deepEqual([now.pay, now.asked.length, now.crew.length], [null, 0, 2], "somebody has gone, so the request has too"); assert.equal((await books())[1], 0);
  // sold while it is set aside: everybody gets their part of it with the rest
  await pay(boss, 1e8); const mine = purseOf((await open(pal, "paywin2")).me); await as(boss)("/world/over", { how: "restart" }); now = await open(pal, "paywin2"); assert.ok(!now.game && !now.pay && !now.asked.length && purseOf(now.me) > mine + 1e8 * 0.19 * 0.7); await play();
  await as(boss)("/world/over", { how: "erase" });
  await play(); await door(`/world-crew?email=${mail}&crew=builder0@example.com&h=1&part=60`); await door(`/world-crew?email=${mail}&crew=builder7@example.com&h=2&part=10`);
  assert.equal((await as(boss)("/world/job/end", { id: thirdId })).status, 403); assert.equal((await as(pal)("/world/job/end", { id: bossId })).status, 403); assert.equal((await as(third)("/world/job/end", { id: palId })).status, 403);
  assert.equal((await sendOff(pal, "builder0@example.com", thirdId)).status, 200); assert.match(await last(boss), /owns the most of Till Two, has bought the part of .+ and parted ways with them/); assert.equal((await open(third, "paywin3")).game, null);
  await door(`/world-crew?email=${mail}&crew=builder7@example.com&h=2&part=10`); assert.equal((await as(third)("/world/job/end", {})).status, 200, "leaving is up to everybody");
  await as(boss)("/world/over", { how: "erase" });
  await play(); await door(`/world-crew?email=${mail}&crew=builder0@example.com&h=1&part=45`); assert.equal((await sendOff(boss, mail, palId)).status, 200, "the same part: the founder");
  await as(boss)("/world/over", { how: "erase" });
});

test("a founder buys back parts of the company with their own money: from the fund, from a co-founder who stays, one who has to go, and one who has left", async () => {
  const mail = "founder8@example.com", [boss, pal, owner2] = await Promise.all([mail, "builder9@example.com", "founder2@example.com"].map((e) => s.login(e))), palId = await idOf(pal), year = VESTING * MONTH * DAY;
  const open = async (who, sid) => (await as(who)("/world/open", { sid })).data, purse = (sum) => door(`/world-purse?email=${mail}&sum=${sum}`), last = async (who) => (await as(who)("/notifications")).data.notifications[0].text, stake = (sum, part, id) => as(boss)("/world/stake", { sum, part, ...(id && { id }) }), answer = (who, id, how, more) => as(who)("/world/stake/answer", { id, how, ...more });
  await door(`/world-play?email=${mail}&days=2&biz=pets&name=Sheru Co`); await door(`/world-crew?email=${mail}&crew=builder9@example.com&h=2&part=20`); await door(`/world-older?email=${mail}&seconds=${Math.round(year / 2)}`);
  let g = (await open(boss, "stakewin1")).game; const owned = g.own, half = sellable(g, palId); assert.ok(half > 0.05 && half < 0.2);
  const poor = purseOf((await open(pal, "stakewin2")).me);
  // a co-founder stays: too much, too poor, not theirs, no, another number, yes
  await purse(1e6); assert.match((await stake(1e5, 19.9, palId)).data.error, /They can sell .+% at most/); assert.match((await stake(1e7, 5, palId)).data.error, /on your own account/); assert.ok((await as(pal)("/world/stake", { id: await idOf(owner2), sum: 1, part: 1 })).status >= 400);
  assert.equal((await stake(1e5, 5, palId)).status, 200); assert.match((await stake(1e5, 5, palId)).data.error, /One offer at a time/);
  let a = (await open(pal, "stakewin2")).asked.find((x) => x.kind === "stake"); assert.deepEqual([a.sum, a.part], [1e5, 0.05]); assert.equal((await answer(boss, a.id, "yes")).status, 404);
  assert.equal((await answer(pal, a.id, "no")).status, 200); assert.match(await last(boss), /keeps their part of Sheru Co/);
  await stake(1e5, 5, palId); a = (await open(pal, "stakewin2")).asked.find((x) => x.kind === "stake"); assert.equal((await answer(pal, a.id, "offer", { sum: 1e5, part: 5 })).status, 400);
  assert.equal((await answer(pal, a.id, "offer", { sum: 4e5, part: 5 })).status, 200); a = (await open(boss, "stakewin1")).asked.find((x) => x.kind === "stakeback"); assert.deepEqual([a.sum, a.was], [4e5, [1e5, 0.05]]);
  assert.equal((await answer(boss, a.id, "yes")).status, 200); assert.equal((await answer(boss, a.id, "yes")).status, 404);
  g = (await open(boss, "stakewin1")).game; assert.deepEqual([Math.round(purseOf(g.me)), Math.round((g.own - owned) * 1000), Math.round(partOf(g, palId) * 1000)], [6e5, 50, 150]); assert.equal(Math.round(purseOf((await open(pal, "stakewin2")).me) - poor), 3.5e5, "paid once, less the tax on a gain");
  // whoever has to go is bought out, or stays
  await purse(0); const no = await as(boss)("/world/job/end", { id: palId, price: 1e15 }); assert.equal(no.status, 400); assert.match(no.data.error, /Parting ways costs .+ You have 0 S bills/); assert.equal((await open(boss, "stakewin1")).crew.length, 2);
  await purse(1e15); assert.equal((await as(boss)("/world/job/end", { id: palId, price: 1 })).status, 409, "dearer than they have seen");
  const had = purseOf((await open(pal, "stakewin2")).me); assert.equal((await sendOff(boss, mail, palId)).status, 200); const free = await open(pal, "stakewin2"); g = (await open(boss, "stakewin1")).game;
  assert.ok(!free.game && purseOf(free.me) > had && !g.holders?.length && Math.abs(g.own - owned - 0.2) < 1e-6, "nothing is left of their part"); assert.ok(Math.abs((1e15 - purseOf(g.me)) * 0.875 - (purseOf(free.me) - had)) < 2, "what one pays the other gets, less the tax"); assert.match(await last(pal), /goes on without you\. Your part of it was bought for/);
  // whoever leaves keeps what they have earned, and may sell it later: the founder plays alone, so their own browser pays
  await door(`/world-crew?email=${mail}&crew=builder9@example.com&h=2&part=20`); await open(boss, "stakewin1"); await door(`/world-older?email=${mail}&seconds=${Math.round(year / 2)}`); await open(boss, "stakewin1"); assert.equal((await as(pal)("/world/job/end", {})).status, 200);
  const B = browser(boss, "stakewin3"), x = await B.open(), kept = partOf(B.s, palId); assert.ok(kept > 0.05 && x.owners[0].id === palId && x.owners[0].name); await stake(7e5, Math.floor(kept * 1000) / 10, palId);
  a = (await open(pal, "stakewin2")).asked.find((y) => y.kind === "stake"); assert.equal((await answer(pal, a.id, "yes")).status, 200);
  const l = (await B.open()).letters.find((y) => y.kind === "stake"), rich = purseOf(B.s.me), was = purseOf((await open(pal, "stakewin2")).me); assert.ok(B.do("mail", l)); assert.ok(!(await B.sync()).reset); assert.equal(rich - purseOf(B.s.me), 7e5); assert.equal(purseOf((await open(pal, "stakewin2")).me) - was, 612500);
  // the startsy fund: more than it owns; then a tenth, for a counter offer
  assert.match((await stake(1e5, 99)).data.error, /owns .+% of your company/);
  await B.open();
  assert.equal((await stake(1e5, 10)).status, 200); assert.match((await stake(1e5, 10)).data.error, /still reading/);
  const bid = (await as(owner)("/admin/world/fund")).data.asks.find((y) => y.name === "Sheru Co"), admin = (body) => as(owner)(`/admin/world/fund/${bid.id}`, body); assert.ok(bid.buy && bid.status === "open");
  assert.match((await admin({ how: "offer", sum: 3e5, part: 90 })).data.error, /owns .+% of it/); assert.equal((await admin({ how: "offer", sum: 3e5, part: 10 })).status, 200);
  const back = (await B.open()).asked.find((y) => y.kind === "fund"); assert.ok(back.buy); assert.equal((await as(boss)("/world/fund/answer", { id: back.id, how: "offer", sum: 2e5, part: 10 })).status, 200);
  assert.equal((await admin({ how: "yes" })).status, 200); const deed = (await B.open()).letters.find((y) => y.kind === "fund"), before = [B.s.own, purseOf(B.s.me), B.s.cash]; assert.ok(B.do("mail", deed)); assert.ok(!(await B.sync()).reset);
  assert.deepEqual([Math.round((B.s.own - before[0]) * 1000), before[1] - purseOf(B.s.me), B.s.cash === before[2]], [100, 2e5, true]);
  await as(boss)("/world/over", { how: "erase" });
});

test("a founder buys another one's company: too little, too much, another price, a yes, and it is theirs to run and to pay", async () => {
  const [big, tiny] = await Promise.all(["founder3@example.com", "founder4@example.com"].map((e) => s.login(e))), [bigId, tinyId] = await Promise.all([big, tiny].map(idOf));
  await door("/world-play?email=founder3@example.com&days=4&biz=kitchen&name=Big Pan&cash=9000000000"); await door("/world-play?email=founder4@example.com&days=1&biz=cabs&name=Tiny Cab");
  const B = browser(big, "firmwin1"), T = browser(tiny, "firmwin2"); await T.open(); await B.open();
  const { list, can, waits } = (await as(big)("/world/firms")).data, row = list.find((x) => x.id === tinyId), offer = (who, id, price, note) => as(who)("/world/firm", { id, price, ...(note && { note }) }), reply = (who, id, how, price, note) => as(who)("/world/firm/answer", { id, how, ...(price && { price }), ...(note && { note }) });
  assert.ok(Math.abs(row.least - row.value / 2) < 2 && row.by && can > 8e9 && waits === null && !list.some((x) => x.id === bigId));
  const poor = (await as(tiny)("/world/firms")).data, far = poor.list.find((x) => x.id === bigId); assert.ok(far.least > poor.can, "a company they can't pay shows too, with what it costs"); assert.match((await offer(tiny, bigId, far.value)).data.error, /it can spend/); assert.match((await offer(big, bigId, 1e6)).data.error, /yours already/);
  const worth = row.value; for (const wrong of [Math.floor(worth * 0.4), Math.ceil(worth * 3.2)]) { const r = await offer(big, tinyId, wrong); assert.match(String(r.data.error), /Name a price between/, JSON.stringify([worth, wrong, r])); }
  assert.equal((await offer(big, tinyId, worth, "Your cabs, my kitchens.")).status, 200); assert.match((await offer(big, tinyId, worth)).data.error, /One offer at a time/);
  // taken back, and another one made: an owner who has seen it hears of it, whoever hasn't finds nothing
  const retract = (who) => as(who)("/world/firm/back", {}), told = async () => (await as(tiny)("/notifications")).data.notifications.filter((n) => /Tiny Cab/.test(n.text)).map((n) => n.text);
  const first = (await T.open()).asked.find((x) => x.kind === "buy"); assert.equal((await retract(tiny)).status, 404, "only whoever offered"); assert.equal((await retract(big)).status, 200); assert.equal((await retract(big)).status, 404);
  assert.deepEqual([(await T.open()).asked.length, (await as(big)("/world/firms")).data.waits, await told()], [0, null, []]); assert.equal((await reply(tiny, first.id, "yes")).status, 404, "too late for a yes");
  assert.equal((await offer(big, tinyId, row.least)).status, 200); await as(tiny)("/notifications/read", {}); await retract(big); assert.ok((await told()).some((x) => /took back their offer for Tiny Cab/.test(x)));
  assert.equal((await offer(big, tinyId, worth)).status, 200); await reply(tiny, (await T.open()).asked.find((x) => x.kind === "buy").id, "price", worth * 2); assert.equal((await retract(big)).status, 200); assert.ok(!(await B.open()).asked.length, "also after they named another price");
  assert.equal((await offer(big, tinyId, worth, "Your cabs, my kitchens.")).status, 200);
  let ask = (await T.open()).asked.find((x) => x.kind === "buy"); assert.deepEqual([ask.price, ask.who.name], [worth, "Big Pan"]); assert.deepEqual(ask.talk, [[0, worth, "Your cabs, my kitchens."]]);
  assert.ok((await as(tiny)("/notifications")).data.notifications.some((n) => /Your cabs, my kitchens/.test(n.text)));
  assert.match((await reply(tiny, ask.id, "price", worth)).data.error, /on the table/); assert.equal((await reply(tiny, ask.id, "price", worth, "What happens to my drivers?")).status, 200); // only words
  const word = (await B.open()).asked.find((x) => x.kind === "sell"); assert.deepEqual(word.talk.at(-1), [1, worth, "What happens to my drivers?"]); await reply(big, word.id, "price", worth, "They all stay."); ask = (await T.open()).asked.find((x) => x.kind === "buy"); assert.equal(ask.talk.length, 3);
  assert.equal((await reply(tiny, ask.id, "price", worth * 2)).status, 200); assert.equal((await reply(tiny, ask.id, "yes")).status, 404);
  const back = (await B.open()).asked.find((x) => x.kind === "sell"); assert.deepEqual([back.price, back.was, (await as(big)("/world/firms")).data.waits], [worth * 2, worth, { id: tinyId, price: worth * 2, mine: true }]);
  await reply(big, back.id, "price", Math.round(worth * 1.5)); ask = (await T.open()).asked.find((x) => x.kind === "buy"); assert.equal(ask.price, Math.round(worth * 1.5));
  assert.equal((await reply(tiny, ask.id, "yes")).status, 200);
  const letter = (await T.open()).letters.find((l) => l.kind === "buy"); T.do("mail", letter); await T.sync(); // the seller plays: their own browser closes the company
  const end = (await as(tiny)("/world/open", { sid: "firmwin2" })).data; assert.ok(!end.game && end.me.exits.at(-1).how === "bought" && end.me.purse + end.me.tax >= ask.price, JSON.stringify(end.me.exits));
  const mine = (await B.open()).letters.find((l) => l.kind === "firm"), { cash } = B.s, { gross } = calm(B.s), swap = (id) => as(big)("/world/switch", { id });
  let cab = (await B.open()).garage[0]; assert.equal(cab.name, "Tiny Cab"); assert.match((await swap(cab.id)).data.error, /Open it first/);
  B.do("mail", mine); assert.ok(!(await B.sync()).reset); assert.ok(B.s.cash === cash - ask.price && calm(B.s).gross === gross, "its profit goes into its own bank" + JSON.stringify([B.s.cash, cash, ask.price, calm(B.s).gross, gross]));
  // and now they run it: with their own name and money, an empty bank, no loan. The other one waits
  const pan = [B.s.cash, B.s.me.rep || 0, purseOf(B.s.me)]; assert.equal((await swap(cab.id)).status, 200); let now = await B.open();
  assert.ok(B.s.name === "Tiny Cab" && B.s.cash < 1e6 && !B.s.loan && B.s.own === now.garage[0].own && calm(B.s).gross > 0 && now.garage.length === 1 && now.garage[0].name === "Big Pan");
  B.wait(1); assert.ok(!(await B.sync()).reset); await door("/world-older?email=founder3@example.com&seconds=4000"); now = await B.open(); B.do("away", 3900); await B.sync();
  assert.ok((await as(tiny)("/world/firms")).status === 404 && (await as(null)("/world/map")).data, "nobody else is disturbed");
  if (payable(B.s) > 10) { const has = purseOf(B.s.me), sum = Math.floor(payable(B.s) / 2); B.do("take", sum); assert.ok(!(await B.sync()).reset); assert.equal(purseOf(B.s.me), has + Math.floor(sum * B.s.own), "money out of a bought company"); }
  const rep = B.s.me.rep || 0, rich = purseOf(B.s.me); assert.equal((await swap(now.garage[0].id)).status, 200); now = await B.open(); assert.deepEqual([B.s.name, B.s.me.rep || 0, purseOf(B.s.me), now.garage[0].name], ["Big Pan", rep, rich, "Tiny Cab"]); assert.ok(B.s.cash >= pan[0]);
  await door("/world-restart"); now = await B.open(); assert.deepEqual([B.s.name, now.garage.map((x) => x.name)], ["Big Pan", ["Tiny Cab"]]);
  // the startups of the game are for sale at a fixed price
  const own = (await as(big)("/world/firms")).data.list.find((x) => x.game && x.stage === 3 && x.biz !== "kitchen"); // milk is very dear since an earlier test
  assert.match((await offer(big, own.id, own.value - 1)).data.error, /costs/); assert.equal((await offer(big, own.id, own.value)).status, 200);
  assert.ok(!(await as(big)("/world/firms")).data.list.some((x) => x.id === own.id)); now = await B.open(); B.do("mail", now.letters.find((l) => l.kind === "firm")); assert.ok(!(await B.sync()).reset);
  assert.equal((await swap(now.garage.find((x) => x.name === own.name).id)).status, 200); await B.open(); assert.ok(B.s.name === own.name && calm(B.s).net > 0 && valueOf(B.s) <= own.value * 1.01); B.wait(2); assert.ok(!(await B.sync()).reset);
  // and one whose founder isn't there: it changes hands at once
  await door("/world-play?email=founder4@example.com&days=1&biz=cabs&name=Tiny Two"); await door("/world-older?email=founder4@example.com&seconds=600&gone=1");
  assert.equal((await swap((await B.open()).garage.find((x) => x.name === "Big Pan").id)).status, 200); await B.open();
  const two = (await as(big)("/world/firms")).data.list.find((x) => x.id === tinyId); assert.equal((await offer(big, tinyId, two.value)).status, 200);
  ask = (await as(tiny)("/world/open", { sid: "firmwin3" })).data.asked.find((x) => x.kind === "buy"); assert.equal((await reply(tiny, ask.id, "no")).status, 200);
  assert.ok((await as(big)("/notifications")).data.notifications.some((n) => /Tiny Two is not for sale/.test(n.text)));
  await as(big)("/world/over", { how: "erase" }); await as(tiny)("/world/over", { how: "erase" });
});

test("a founder goes to another company, and the co-founders play on in the one they left", async () => {
  const [boss, pal] = await Promise.all(["founder7@example.com", "builder7@example.com"].map((e) => s.login(e))), bossId = await idOf(boss), open = async (who, sid) => (await as(who)("/world/open", { sid })).data;
  await door("/world-play?email=founder7@example.com&days=3&biz=kitchen&name=Two Pots&cash=9000000000"); const B = browser(boss, "gowin1"); let now = await B.open();
  const buy = (await as(boss)("/world/firms")).data.list.find((x) => x.game && x.stage === 2); await as(boss)("/world/firm", { id: buy.id, price: buy.value }); now = await B.open(); B.do("mail", now.letters.find((l) => l.kind === "firm")); await B.sync();
  await door("/world-crew?email=founder7@example.com&crew=builder7@example.com&h=1&part=0.2"); now = await open(boss, "gowin1"); assert.equal(now.crew.length, 2); assert.equal((await open(pal, "gowin2")).game.name, "Two Pots");
  const swap = async (id) => { const r = await as(boss)("/world/switch", { id }); assert.equal(r.status, 200, JSON.stringify(r.data)); return open(boss, "gowin1"); };
  now = await swap(now.garage[0].id); assert.ok(now.game.name === buy.name && !now.crew && now.garage[0].name === "Two Pots" && now.garage[0].crew);
  let theirs = await open(pal, "gowin2"); assert.ok(theirs.game.name === "Two Pots" && theirs.seat === 1 && theirs.crew[0].id === bossId, "the co-founder plays on");
  const at = theirs.game.t, live = io(`http://localhost:${port}`, { path: "/web/v1/live", auth: { token: pal.accessToken }, transports: ["websocket"] }); await new Promise((ok) => live.on("connect", ok));
  const told = await live.emitWithAck("play", { sid: "gowin2", since: 0, moves: [[1, "tap", 5]] }); assert.ok(told.n > theirs.n && told.t >= at, JSON.stringify(told)); live.close();
  // all companies of a founder stand on the map and in the rankings, also the parted one; only the one they play can be bought, and no list knows its record
  const pots = { id: `${bossId}-${now.garage[0].id}`, of: now.garage[0].id }, ranks = (await as(null)("/world/ranks?of=india")).data.list, row = ranks.find((x) => x.name === "Two Pots"); assert.deepEqual([row?.id, row?.of, row?.username], [pots.id, pots.of, undefined]); assert.ok(ranks.some((x) => x.id === bossId && x.name === buy.name) && !ranks.some((x) => x.id === buy.id));
  assert.equal((await as(owner)(`/world/town?city=${row.city}`)).data.list.find((x) => x.id === pots.id).username, "founder7"); assert.ok(!JSON.stringify((await as(owner)("/world/firms")).data).includes("Two Pots"));
  const page = (await as(owner)(`/world/s/founder7?c=${pots.of}`)).data; assert.deepEqual([page.name, page.waits, page.isMine, page.who.username], ["Two Pots", buy.name, false, "founder7"]);
  // a payout: asked for by the co-founder, agreed to by the founder from their other company
  if (payable(theirs.game) > 100) {
    const sum = Math.min(1e6, payable(theirs.game)), before = purseOf(now.game.me); assert.equal((await as(pal)("/world/pay", { sum })).status, 200); const ask = (await open(boss, "gowin1")).asked.find((x) => x.kind === "pay"); assert.ok(ask);
    assert.equal((await as(boss)("/world/pay/answer", { id: ask.id, how: "yes" })).status, 200); now = await open(boss, "gowin1"); for (const l of now.letters.filter((x) => x.kind === "part")) { await B.open(); B.do("mail", l); await B.sync(); } now = await open(boss, "gowin1"); assert.ok(purseOf(now.game.me) > before, "the founder's part reaches them");
  }
  await door("/world-restart"); theirs = await open(pal, "gowin2"); assert.equal(theirs.game.name, "Two Pots");
  const purse = purseOf((await open(boss, "gowin1")).game.me); now = await swap(now.garage[0].id); assert.ok(now.game.name === "Two Pots" && now.crew.length === 2 && purseOf(now.game.me) === purse && now.game.own < 1); theirs = await open(pal, "gowin2"); assert.ok(theirs.game.name === "Two Pots" && theirs.crew.some((x) => x.id === bossId));
  // away again, and the co-founder leaves meanwhile
  now = await swap(now.garage[0].id); assert.equal((await as(pal)("/world/job/end", {})).status, 200); assert.ok(!(await open(pal, "gowin2")).seat); now = await swap(now.garage[0].id); assert.ok(now.game.name === "Two Pots" && !now.crew);
  await as(boss)("/world/over", { how: "erase" }); await as(pal)("/world/over", { how: "erase" });
});

test("money nobody has earned stays with the companies: buying one with it and selling that one makes nobody rich", async () => {
  const who = await s.login("founder8@example.com"), W = browser(who, "lentwin1"), swap = async (name) => { const { garage } = await W.open(); assert.equal((await as(who)("/world/switch", { id: garage.find((x) => x.name === name).id })).status, 200); return W.open(); };
  const buy = async () => { const c = (await as(who)("/world/firms")).data.list.find((x) => x.game && x.stage === 2 && x.biz !== "kitchen"); assert.equal((await as(who)("/world/firm", { id: c.id, price: c.value })).status, 200); return c; };
  const fresh = async (outside) => { await door("/world-play?email=founder8@example.com&days=3&biz=cabs&name=Payer&cash=900000000"); await W.open(); await door(`/world-outside?email=founder8@example.com&sum=${outside}`); await W.open(); };
  for (const lent of [9e8, 0]) { // all of it from the fund, then all of it earned
    await fresh(lent); const c = await buy(), l = (await W.open()).letters.find((x) => x.kind === "firm"), free = payable(W.s), cost = l.does[0][6]; assert.equal(l.does[0][7], lent ? cost : 0);
    W.do("mail", l); assert.ok(!(await W.sync()).reset); if (lent) assert.ok(payable(W.s) <= free, "nothing became free by buying");
    await swap(c.name); const purse = purseOf(W.s.me), { own } = W.s, worth = valueOf(W.s); assert.equal(W.s.lent?.n || 0, lent ? cost : 0);
    const end = W.do("exit", "sold"); assert.equal(end.back || 0, lent ? Math.min(cost, end.back) : 0); await W.sync();
    let now = await W.open(); const got = purseOf(now.me) - purse;
    if (lent) assert.ok(end.back > 0 && got <= Math.max(0, worth + 1000 - end.back) * own + 1, `${got} of ${worth}`); else assert.ok(got > worth * own * 0.9, "what was earned is theirs");
    now = await swap("Payer"); if (lent) { assert.ok(W.s.cash > 9e8 - cost + end.back - 1e6 && payable(W.s) <= free + 1e6, "it is in the bank of the one that paid, and still nobody's own"); assert.ok(!now.letters.some((x) => x.kind === "back")); }
    await as(who)("/world/over", { how: "erase" });
  }
  // a crafted browser: more money of the fund comes in between buying and opening the letter
  await fresh(0); await buy(); await W.open(); const l = W.s && (await W.open()).letters.find((x) => x.kind === "firm"); await door("/world-outside?email=founder8@example.com&sum=500000000"); await W.open(); W.do("mail", l); assert.ok(W.s.outside > 4.9e8, "that money is still not earned"); 
  await as(who)("/world/over", { how: "erase" });
  // another founder is paid with earned money only: not with the fund's, not when they agreed before and it was spent since
  const pal = await s.login("founder9@example.com"), palId = (await as(pal)("/me")).data.user.id; await door("/world-play?email=founder9@example.com&days=2&biz=pets&name=Pal&cash=1000"); await fresh(9e8);
  const see = async () => (await as(who)("/world/firms")).data, seen = await see(), row = seen.list.find((x) => x.id === palId), bid = () => as(who)("/world/firm", { id: palId, price: row.least });
  assert.ok(seen.can > row.least && seen.earned < row.least, JSON.stringify([seen.can, seen.earned, row.least])); assert.match((await bid()).data.error, /Only earned money/);
  await door("/world-outside?email=founder8@example.com&sum=0"); assert.ok((await see()).earned >= row.least); assert.equal((await bid()).status, 200);
  await door("/world-outside?email=founder8@example.com&sum=900000000"); const offer = (await as(pal)("/world/open", { sid: "palwin01" })).data.asked.find((x) => x.kind === "buy");
  assert.equal((await as(pal)("/world/firm/answer", { id: offer.id, how: "yes" })).status, 409); assert.ok((await as(pal)("/world/open", { sid: "palwin01" })).data.game, "it is still theirs");
  for (const x of [who, pal]) await as(x)("/world/over", { how: "erase" });
});

test("co-founders have to agree before a company is bought or sold, on both sides", async () => {
  const [boss, pal, other, mate] = await Promise.all(["founder3@example.com", "builder3@example.com", "founder4@example.com", "builder4@example.com"].map((e) => s.login(e))), otherId = await idOf(other);
  const open = async (who, sid) => (await as(who)("/world/open", { sid })).data, reply = (who, id, how, price) => as(who)("/world/firm/answer", { id, how, ...(price && { price }) }), votes = async (who, sid) => (await open(who, sid)).asked.filter((x) => x.kind === "vote");
  await door("/world-play?email=founder3@example.com&days=4&biz=kitchen&name=Vote Pan&cash=9000000000"); await door("/world-outside?email=founder3@example.com&sum=0"); await door("/world-play?email=founder4@example.com&days=1&biz=cabs&name=Vote Cab");
  await door("/world-crew?email=founder3@example.com&crew=builder3@example.com&h=1&part=20"); await door("/world-crew?email=founder4@example.com&crew=builder4@example.com&h=1&part=10");
  await open(boss, "votewin1"); await open(pal, "votewin2"); await open(other, "votewin3"); await open(mate, "votewin4");
  // one that is run by the game
  const list = async () => (await as(boss)("/world/firms")).data.list, game = (await list()).find((x) => x.game && x.stage === 2 && x.biz !== "kitchen"), buy = () => as(boss)("/world/firm", { id: game.id, price: game.value });
  assert.equal((await buy()).data.waits, true); assert.match((await buy()).data.error, /One at a time/); let now = await open(boss, "votewin1"); assert.ok(!now.garage.length && !now.letters.length, JSON.stringify([now.garage, now.letters]));
  let [v] = await votes(pal, "votewin2"); assert.ok(v.buys && v.name === game.name && v.price === game.value); assert.equal((await votes(mate, "votewin4")).length, 0);
  assert.equal((await reply(mate, v.id, "yes")).status, 404, "nobody else's vote"); assert.equal((await reply(pal, v.id, "no")).status, 200); now = await open(boss, "votewin1"); assert.ok(!now.garage.length && !now.asked.length);
  assert.equal((await buy()).data.waits, true); [v] = await votes(pal, "votewin2"); await reply(boss, (await open(boss, "votewin1")).asked[0].id, "no"); assert.equal((await votes(pal, "votewin2")).length, 0, "taken back"); assert.equal((await reply(pal, v.id, "yes")).status, 404);
  await buy(); [v] = await votes(pal, "votewin2"); assert.equal((await reply(pal, v.id, "yes")).status, 200); now = await open(boss, "votewin1"); assert.deepEqual([now.garage.length, now.letters.filter((l) => l.kind === "firm").length], [1, 1]);
  // another founder's: everybody of both companies
  const row = (await list()).find((x) => x.id === otherId), bid = async () => { assert.equal((await as(boss)("/world/firm", { id: otherId, price: row.value })).status, 200); return (await open(other, "votewin3")).asked.find((x) => x.kind === "buy"); };
  let ask = await bid(); assert.equal((await reply(other, ask.id, "yes")).data.waits, true); assert.equal((await open(other, "votewin3")).game.name, "Vote Cab");
  [v] = await votes(mate, "votewin4"); assert.ok(!v.buys && v.gets > 0 && v.gets < row.value); assert.equal((await reply(mate, v.id, "no")).status, 200); assert.ok((await open(other, "votewin3")).game); assert.equal((await votes(pal, "votewin2")).length, 0, "nobody is asked any more");
  ask = await bid(); await reply(other, ask.id, "yes"); [v] = await votes(mate, "votewin4"); assert.equal((await as(boss)("/world/firm/back", {})).status, 200); assert.deepEqual([(await votes(mate, "votewin4")).length, (await votes(pal, "votewin2")).length], [0, 0], "taken back while they are asked"); assert.equal((await reply(mate, v.id, "yes")).status, 404);
  ask = await bid(); await reply(other, ask.id, "yes"); assert.equal((await reply(other, ask.id, "yes")).data.waits, true); const [m, p] = [await votes(mate, "votewin4"), await votes(pal, "votewin2")]; assert.deepEqual([m.length, p.length], [1, 1], "asked once");
  assert.equal((await reply(pal, p[0].id, "yes")).status, 200); assert.ok((await open(other, "votewin3")).game, "one is missing"); assert.equal((await reply(mate, m[0].id, "yes")).status, 200);
  now = await open(other, "votewin3"); assert.ok(!now.game && now.me.exits.at(-1).how === "bought"); now = await open(boss, "votewin1"); assert.ok(now.garage.some((x) => x.name === "Vote Cab")); assert.ok(!(await open(mate, "votewin4")).crew);
  for (const x of [boss, other]) await as(x)("/world/over", { how: "erase" });
});

test("pausing marketing makes nobody cheaper: neither a company nor the part of a co-founder", async () => {
  const [boss, pal, buyer] = await Promise.all(["founder3@example.com", "builder3@example.com", "founder4@example.com"].map((e) => s.login(e))), [bossId, palId] = await Promise.all([boss, pal].map(idOf)), year = 12 * 30 * 24 * 3600;
  await door("/world-play?email=founder3@example.com&days=3&biz=kitchen&name=Quiet Pan"); await door("/world-play?email=founder4@example.com&days=1&biz=cabs&name=Any Cab");
  const Q = browser(boss, "quietwn1"); await Q.open(); await door("/world-older?email=founder3@example.com&seconds=70"); Q.wait(31); assert.ok(!(await Q.sync()).reset); const was = valueOf(Q.s), seen = async () => (await as(buyer)("/world/firms")).data.list.find((x) => x.id === bossId).value, full = await seen();
  Q.s.chan.forEach((n, j) => n && Q.do("pause", j)); Q.wait(31); assert.ok(!(await Q.sync()).reset); assert.ok(valueOf(Q.s) < was * 0.5, `${valueOf(Q.s)} of ${was}`); assert.ok(await seen() >= full * 0.99, "a buyer sees what it was worth");
  assert.match((await as(buyer)("/world/firm", { id: bossId, price: Math.ceil(valueOf(Q.s) * 0.6) })).data.error, /Name a price between|it can spend/);
  await door("/world-crew?email=founder3@example.com&crew=builder3@example.com&h=1&part=20"); await as(boss)("/world/open", { sid: "quietwn1" }); await door(`/world-older?email=founder3@example.com&seconds=${year / 60}`);
  const { game } = (await as(boss)("/world/open", { sid: "quietwn1" })).data, low = Math.round(valueOf(game) * sellable(game, palId)); await door("/world-purse?email=founder3@example.com&sum=1000000000000000");
  assert.equal((await as(boss)("/world/job/end", { id: palId, price: low })).status, 409, "that is not enough"); assert.equal((await as(boss)("/world/job/end", { id: palId, price: Math.round(fairOf(game) * sellable(game, palId)) })).status, 200);
  for (const x of [boss, buyer]) await as(x)("/world/over", { how: "erase" });
});

test("a deleted member leaves the world at once", async () => {
  const cId = (await as(c)("/me")).data.user.id, inTown = async () => JSON.stringify((await as(b)("/world/town?city=surat")).data).includes("Solemate");
  assert.ok(await inTown());
  assert.equal((await s.api(`/admin/users/${cId}`, { method: "DELETE", token: owner.accessToken, body: { confirm: "builder1@example.com" } })).status, 200);
  assert.ok(!JSON.stringify((await as(b)("/world/map")).data.cities.surat || {}).includes("Solemate"));
  assert.ok(!(await inTown()), "also out of the town that was already in the server's memory");
});

test("a present reaches another player, and a company bought with one's own money belongs to its buyer alone", async () => {
  const [boss, pal, other] = await Promise.all(["founder3@example.com", "builder3@example.com", "founder4@example.com"].map((e) => s.login(e))), palId = await idOf(pal), otherId = await idOf(other), open = async (who, sid) => (await as(who)("/world/open", { sid })).data;
  for (const [mail, name] of [["founder3", "Gift Pan"], ["founder4", "Gift Cab"]]) { await door(`/world-play?email=${mail}@example.com&days=2&biz=${mail === "founder3" ? "kitchen" : "cabs"}&name=${name}`); await door(`/world-purse?email=${mail}@example.com&sum=${mail === "founder3" ? 1e12 : 0}`); }
  const B = browser(boss, "giftwin1"); await B.open(); const day = Math.floor((Date.now() + 5.5 * 36e5) / 864e5);
  // to somebody who runs a startup it comes as a letter, to somebody who doesn't at once
  assert.ok(B.do("buy", "house", "kochi", 2) && B.do("buy", "cycle", "pune", 1) && B.do("buy", "tree", "pune", 1)); assert.ok(B.do("send", 0, otherId, day)); assert.ok(B.do("send", 0, palId, day)); assert.ok(B.do("send", 0, "f".repeat(24), day)); assert.ok(!(await B.sync()).reset);
  const mine = (await open(pal, "giftwin2")).me.things.at(-1); assert.deepEqual([mine[0], mine[1], mine[3]], ["cycle", "pune", 0]); assert.ok(mine[5]); assert.match((await as(pal)("/notifications")).data.notifications[0].text, /gave you a present in startsy world: Bicycle/);
  const C = browser(other, "giftwin3"), l = (await C.open()).letters.find((x) => x.kind === "thing"); assert.ok(C.do("mail", l) && C.s.me.things.at(-1)[0] === "house"); assert.ok(!(await C.sync()).reset);
  const back = (await B.open()).letters.find((x) => x.kind === "return"); assert.ok(B.do("mail", back) && B.s.me.things[0][0] === "tree" && B.s.me.things[0][3] > 0, "nobody there: it comes back as it was"); await B.sync();
  assert.equal((await as(pal)("/world/life", { do: ["send", 0, otherId] })).status, 400, "a present is kept");
  // with one's own money: the company that is played pays nothing, no co-founder is asked, and nobody else owns a part of it
  await door("/world-crew?email=founder3@example.com&crew=builder3@example.com&h=1&part=20"); let now = await open(boss, "giftwin1"); const { cash, me } = now.game, game = (await as(boss)("/world/firms")).data; assert.equal(game.mine, Math.floor(purseOf(me)));
  const cheap = game.list.find((x) => x.game && x.stage === 2); assert.ok(!(await as(boss)("/world/firm", { id: cheap.id, price: cheap.value, own: true })).data.waits); now = await open(boss, "giftwin1"); assert.equal(now.garage[0].own, 1);
  // it has one owner now, whatever they call it: nobody meets the game's own one any more, also after the server was started again
  const seen = async () => { const map = (await as(null)("/world/map")).data, lists = JSON.stringify([(await as(other)("/world/firms")).data.list, (await as(null)("/world/ranks?of=india")).data.list, (await as(null)(`/world/ranks?of=city&city=${cheap.city}`)).data.list]); return [map.gone.includes(cheap.id), lists.includes(`"${cheap.id}"`)]; };
  assert.deepEqual(await seen(), [true, false]); await door("/world-restart"); assert.deepEqual(await seen(), [true, false]); assert.equal((await as(other)("/world/firm", { id: cheap.id, price: cheap.value, own: true })).status, 404);
  const deed = now.letters.find((x) => x.kind === "firm"), price = deed.does[0][6]; assert.deepEqual(deed.does[0].slice(7), [0, 1]);
  const W = await live(boss, "giftwin4"); await W.open(); await W.do(["mail", deed.id]); assert.ok(Math.abs(purseOf(W.s.me) - (purseOf(me) - price)) < 1 && W.s.cash > cash - price / 2);
  // another founder's: they say yes, get their money, and their company is the buyer's
  await door("/world-older?email=founder4@example.com&seconds=120"); const x = (await as(boss)("/world/firms")).data.list.find((y) => y.id === otherId); assert.equal((await as(boss)("/world/firm", { id: otherId, price: x.value, own: true })).status, 200);
  const ask = (await open(other, "giftwin3")).asked.find((y) => y.kind === "buy"); assert.ok(ask.own); await as(other)("/world/firm/answer", { id: ask.id, how: "yes" }); const sold = (await open(other, "giftwin3")).letters.find((y) => y.kind === "buy"); if (sold) { await C.open(); C.do("mail", sold); await C.sync(); }
  now = await open(boss, "giftwin1"); assert.ok(now.garage.some((y) => y.name === "Gift Cab" && y.own === 1), JSON.stringify(now.garage)); const got = (await open(other, "giftwin3")).me; assert.ok(got.purse > x.value * 0.5 && got.tax > 0);
  for (const who of [boss, other]) await as(who)("/world/over", { how: "erase" });
  assert.equal((await as(null)("/world/map")).data.gone.includes(cheap.id), false, "its owner has started over: the game runs it again");
});
