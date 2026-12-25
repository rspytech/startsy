// startsy world on the server (docs/WORLD.md, 3.12): what may never leave it, who may change it, money that adds up, offers,
// jobs and ideas that can't be cheated, a server that slept, and a world that is the same after saving and loading.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { cameBack } from "../src/services/world/control.js";
import { startServer } from "./helpers.mjs";

const PORT = 5490, KOTA = 12, PUNE = 6;
let s;
const T = {}, S = {};
const side = async (p) => (await fetch(`http://localhost:${PORT + 1}${p}`)).json();
const secret = /^(need|ok|got|purse|biz|open|thrift|wary|hurt|chatty|loyal|showy|know|links|seed|yes|value|worth|net|upi|right|fits)$/;
const seen = []; // every answer a player got, for the test about secrets
let calls = 0;
async function call(who, method, p, body) { // every second call goes the way the website takes: the whole game behind one address
  const direct = { method, token: T[who], ...(method === "POST" ? { body: body || {} } : {}) }, one = { method: "POST", token: T[who], body: { path: p, method, body } };
  const r = calls++ % 2 && p.startsWith("/world") ? await s.api("/w", one) : await s.api(p, direct);
  if (who !== "owner") seen.push([p, r.data]);
  return r;
}
const get = async (who, p) => { const r = await call(who, "GET", p); assert.equal(r.status, 200, `${p}: ${JSON.stringify(r.data)}`); return r.data; };
const post = async (who, p, body, status = 200) => { const r = await call(who, "POST", p, body); assert.equal(r.status, status, `${p}: ${JSON.stringify(r.data)}`); return r.data; };
const card = (who, home = KOTA, path = "found") => post(who, "/world/player", { home, path }, 201);
const read = (who, name = "Hostel tiffin", place = KOTA, twist = "") => post(who, "/world/ideas/read", { name, place, twist });
async function open(who, name, idea, place) { const r = await read(who, idea, place); S[who] = (await post(who, "/world/startups", { readingId: r.readingId, name }, 201)).id; return S[who]; }
const page = (who, id = S[who]) => get(who, `/world/startups/${id}`);
async function play(who, id) { // plays the three moments, always the first choices
  for (let i = 0; i < 6; i++) {
    const m = (await get(who, `/world/jobs/${id}`)).moments.find((x) => !x.done);
    if (!m) return;
    await post(who, `/world/jobs/${id}/moment`, { n: m.n, chosen: m.choices.slice(0, m.pick).map((c) => c.id) });
  }
}
const jobOf = async (who) => (await get(who, "/world")).job;

before(async () => {
  s = await startServer({ port: PORT });
  const people = { asha: "founder1@example.com", ravi: "founder2@example.com", zoya: "founder3@example.com", dev: "founder5@example.com", bina: "builder1@example.com", kabir: "builder2@example.com", guest: "founder6@example.com", owner: "rajaschaudhari9@gmail.com" };
  await Promise.all(Object.entries(people).map(async ([k, e]) => { T[k] = (await s.login(e)).accessToken; }));
});
after(() => s?.stop());

test("signing in and a finished profile come first, then a player card", async () => {
  assert.equal((await s.api("/world")).status, 401);
  const w = await get("asha", "/world");
  assert.equal(w.player, null);
  assert.ok(w.town.people.length > 30 && w.places.length === 46 && w.prices.length === 9);
  const r = await read("asha");
  assert.equal((await call("asha", "POST", "/world/startups", { readingId: r.readingId, name: "Too Early" })).status, 428);
  assert.equal((await get("asha", "/world/ideas")).player, false);
  await card("asha");
  assert.deepEqual((await get("asha", "/world")).player, { home: KOTA, path: "found", look: "", toured: false });
  await post("asha", "/world/player/tour", { done: true });
  assert.equal((await get("asha", "/world")).player.toured, true);
  assert.equal((await call("asha", "POST", "/world/player", { home: 99, path: "found" })).status, 400);
});

test("one address for the whole game, and for nothing else", async () => {
  const w = (body, token = T.asha) => s.api("/w", { method: "POST", token, body });
  for (const p of ["/world/ideas", "/world?town=6", "/world/people/12"]) assert.deepEqual((await w({ path: p, method: "GET" })).data, (await s.api(p, { token: T.asha })).data, p);
  assert.equal((await w({ path: "/world", method: "GET" }, null)).status, 401);
  assert.equal((await w({ path: "/world/startups", method: "POST", body: {} })).status, 400, "checked like any other call");
  for (const bad of [{ path: "/me", method: "GET" }, { path: "/worlds", method: "GET" }, { path: "/admin/world", method: "GET" }, { path: "/world", method: "DELETE" }, { method: "GET" }, {}]) assert.equal((await w(bad)).status, 400, JSON.stringify(bad));
  assert.equal((await w({ path: "/world/../me", method: "GET" })).status, 404);
  assert.equal((await s.api("/w", { token: T.asha })).status, 404);
});

test("an idea is read by ten people, and only its founder can open it, once", async () => {
  const ideas = await get("asha", "/world/ideas");
  assert.equal(ideas.industries.length, 12);
  assert.equal(ideas.industries.flatMap((i) => i.ideas).length, 60);
  assert.equal(ideas.kinds, undefined, "own ideas are closed at first");
  const r = await read("asha", "Hostel tiffin", KOTA, "cheaper");
  assert.equal(r.ten.length, 10);
  assert.ok(r.ten.every((p) => p.says && p.short && p.place === "Kota"));
  assert.equal(r.sale.reduce((x, p) => x + p.amount, 0) >= r.price - 4, true, "one sale's money is all accounted for");
  await card("ravi");
  assert.equal((await call("ravi", "POST", "/world/startups", { readingId: r.readingId, name: "Not Mine" })).status, 410);
  for (const bad of ["x", "www.maa.in", "call 9876543210"]) assert.equal((await call("asha", "POST", "/world/startups", { readingId: r.readingId, name: bad })).status, 400, bad);
  S.asha = (await post("asha", "/world/startups", { readingId: r.readingId, name: "Maa Tiffin" }, 201)).id;
  const r2 = await read("asha");
  assert.equal((await call("asha", "POST", "/world/startups", { readingId: r2.readingId, name: "Second" })).status, 409, "one startup at a time");
  await open("ravi", "Kota Riders", "Parcel riders", KOTA);
  const r3 = await read("zoya");
  await card("zoya", PUNE);
  assert.equal((await call("zoya", "POST", "/world/startups", { readingId: r3.readingId, name: "maa tiffin" })).status, 409, "names are taken once");
});

test("a job: three moments, and money that is not spent stays in the company", async () => {
  const before = (await page("asha")).full;
  assert.equal(before.cash, 430000);
  const dry = await post("asha", `/world/startups/${S.asha}/moves`, { kind: "build", dry: true });
  assert.ok(dry.plan.money > 0 && dry.plan.days === 7);
  assert.equal((await page("asha")).full.jobs.length, 0, "a look at the plan starts nothing");
  await post("asha", `/world/startups/${S.asha}/moves`, { kind: "build", money: 7000 });
  assert.equal((await page("asha")).full.free, 423000);
  assert.equal((await call("asha", "POST", `/world/startups/${S.asha}/moves`, { kind: "build" })).status, 409, "one job at a time");
  const { id, todo } = await jobOf("asha");
  assert.equal(todo, 3, "three moments wait");
  assert.equal((await call("ravi", "GET", `/world/jobs/${id}`)).status, 403);
  assert.equal((await call("ravi", "POST", `/world/jobs/${id}/moment`, { n: 0, chosen: ["food"] })).status, 403);
  const first = (await get("asha", `/world/jobs/${id}`)).moments[0];
  assert.equal((await call("asha", "POST", `/world/jobs/${id}/moment`, { n: 0, chosen: ["nonsense", "food"] })).status, 400);
  assert.equal((await call("asha", "POST", `/world/jobs/${id}/moment`, { n: 0, chosen: [first.choices[0].id] })).status, 400, "two are asked for");
  await play("asha", id);
  assert.ok((await get("asha", `/world/jobs/${id}`)).moments.every((m) => m.done && m.said));
  assert.equal((await jobOf("asha")).todo, 0, "nothing left to decide");
  await side("/world-days?n=2");
  await post("asha", `/world/jobs/${id}/cancel`);
  const now = (await page("asha")).full;
  assert.equal(now.free, now.cash, "nothing is promised any more");
  assert.ok(now.cash > 425000 && now.cash < 430000, `two days of work were paid, the rest stayed: ${now.cash}`);
});

test("two things at once can't spend the same rupee", async () => {
  await post("asha", `/world/startups/${S.asha}/helper`, { on: true });
  const { free } = (await page("asha")).full, money = Math.floor(free * 0.7);
  const both = await Promise.all(["me", "helper"].map((hands) => call("asha", "POST", `/world/startups/${S.asha}/moves`, { kind: "build", days: 21, money, hands })));
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  const job = (await page("asha")).full.jobs.find((j) => j.status === "working");
  await post("asha", `/world/jobs/${job.id}/cancel`);
  await post("asha", `/world/startups/${S.asha}/helper`, { on: false });
});

test("days pass: work ends, the startup opens, people talk, and the money lines add up", async () => {
  for (const who of ["asha", "ravi"]) { await post(who, `/world/startups/${S[who]}/moves`, { kind: "build", days: 10 }); await play(who, (await jobOf(who)).id); }
  assert.equal((await call("asha", "POST", `/world/startups/${S.asha}/launch`)).status, 409, "not ready yet");
  await side("/world-days?n=11"); // ten, and the extra day for what three people said
  for (const who of ["asha", "ravi"]) await post(who, `/world/startups/${S[who]}/launch`);
  for (let i = 0; i < 5; i++) {
    for (const who of ["asha", "ravi"]) { await post(who, `/world/startups/${S[who]}/moves`, { kind: i % 2 ? "build" : "tell", ...(i % 2 ? {} : { via: "campus", money: 9000 }) }); await play(who, (await jobOf(who)).id); }
    await side("/world-days?n=9");
  }
  const w = await get("asha", "/world");
  assert.ok(w.away.days >= 7, "what happened while they were away");
  assert.ok(w.news.length && w.street.length, "news and the street");
  await post("asha", `/world/startups/${S.asha}/loan`, { take: 20000 }); // closes the books, so the last line is today's
  const { full } = await page("asha"), lines = [...full.money].reverse();
  for (let i = 1; i < lines.length; i++) assert.equal(lines[i - 1].balance + lines[i].amount, lines[i].balance, `${lines[i].text} on ${lines[i].date}`);
  assert.equal(lines.at(-1).balance, full.cash);
  assert.equal(full.bank.left, 20000);
  assert.equal((await call("asha", "POST", `/world/startups/${S.asha}/loan`, { take: 5000000 })).status, 200, "the bank gives what it can");
  assert.ok((await page("asha")).full.bank.left <= 100001 || full.sales30 > 50000);
  await post("asha", `/world/startups/${S.asha}/price`, { price: full.priceRange[0] });
  assert.equal((await call("asha", "POST", `/world/startups/${S.asha}/price`, { price: full.priceRange[0] - 1 })).status, 409, "once a week");
});

test("work starts with what suits its founder: a length for their visits, a tenth of the money, the place used last", async () => {
  const usual = async () => { const { full } = await page("ravi"), tell = full.moves.find((m) => m.kind === "tell"); return { full, tell }; };
  const a = await usual();
  assert.ok(a.full.via && a.full.channels.some((c) => c.id === a.full.via), "the place of the last telling");
  assert.deepEqual([a.full.usualDays, a.tell.days], [6, 6], "they were here a day or two ago");
  assert.ok(a.tell.money >= 1000 && a.tell.money <= Math.max(1000, a.full.free / 10) && a.tell.money <= 12000 && a.tell.money % 1000 === 0, `${a.tell.money} of ${a.full.free}`);
  const { plan } = await post("ravi", `/world/startups/${S.ravi}/moves`, { kind: "tell", via: a.full.via, days: 6, who: { likes: true }, dry: true });
  assert.ok(plan.money <= a.tell.money && plan.reach > 0, "never more than the people there can hear");
  const names = Object.fromEntries(a.full.channels.map((c) => [c.id, c.name.toLowerCase()])), last = a.full.jobs.find((j) => j.kind === "tell");
  assert.equal(last.title.toLowerCase(), `tell people: ${names[a.full.via]}`, "its name follows the place chosen on the way");
  assert.ok(Math.abs(new Date(plan.readyAt) - Date.now() - (6 * 864e5) / 14) < 2 * 864e5 / 14, "ready in about ten hours");
  await side("/world-days?n=9");
  const b = await usual();
  assert.deepEqual([b.full.usualDays, b.tell.days], [12, 12], "the work was long done: they come once a day");
});

test("talking: six people a day, true answers go into the notebook", async () => {
  const { town } = await get("asha", `/world/town/${KOTA}`), ids = town.people.map((p) => p[0]);
  assert.equal((await call("guest", "POST", `/world/people/${ids[0]}/talk`, { kind: "life" })).status, 428, "a player card first");
  for (const id of ids.slice(0, 6)) await post("asha", `/world/people/${id}/talk`, { kind: "life" });
  assert.equal((await call("asha", "POST", `/world/people/${ids[7]}/talk`, { kind: "life" })).status, 409);
  const p = await post("asha", `/world/people/${ids[0]}/talk`, { kind: "opinion" });
  assert.equal(p.talk.length, 2);
  assert.equal(p.left, 0);
  assert.notEqual(p.state, "", "they are not a stranger any more");
  const again = await post("asha", `/world/people/${ids[0]}/talk`, { kind: "life" });
  assert.equal(again.talk.length, 2, "asked twice, answered once");
  const notes = await get("asha", `/world/startups/${S.asha}/notebook`);
  assert.equal(notes.talks.length, 6);
  assert.equal((await call("ravi", "GET", `/world/startups/${S.asha}/notebook`)).status, 403);
  await get("asha", "/world/lights");
});

test("a team: asking, a seat, a chat, a job for a builder, and an offer that can be taken only once", async () => {
  await card("bina", PUNE, "join");
  await card("kabir", PUNE, "join");
  await post("bina", `/world/startups/${S.asha}/join`, { text: "I can cook and count" }, 201);
  assert.ok((await get("asha", "/world/offers")).offers.some((o) => o.kind === "join" && o.text === "I can cook and count"));
  await post("asha", `/world/startups/${S.asha}/seats`, { username: "builder1", title: "Kitchen lead", pay: 9000, shares: 10 });
  assert.equal((await call("ravi", "POST", `/world/startups/${S.asha}/seats`, { username: "builder2", title: "Spy", pay: 0, shares: 0 })).status, 403);
  const { offers } = await get("bina", "/world/offers"), seat = offers.find((o) => o.kind === "seat");
  assert.equal((await call("kabir", "POST", `/world/offers/${seat.id}/accept`)).status, 404, "not theirs");
  const twice = await Promise.all([1, 2].map(() => call("bina", "POST", `/world/offers/${seat.id}/accept`)));
  assert.deepEqual(twice.map((r) => r.status).sort(), [200, 409]);
  const p = await page("asha");
  assert.equal(p.full.team.length, 1);
  assert.equal(p.full.shares.total, 111111, "ten percent of the company after the grant");
  assert.equal(p.full.team[0].earned, 0, "shares are earned month by month");
  assert.ok(p.chatId);
  await post("asha", `/world/startups/${S.asha}/moves`, { kind: "build", hands: p.full.team[0].userId, title: "A new stove" });
  const { job } = await get("bina", "/world");
  assert.equal(job.title, "A new stove");
  await play("bina", job.id);
  const chat = await get("bina", `/chats/${p.chatId}/messages`);
  assert.ok(chat.messages.some((m) => m.card?.type === "job" && m.card.id === job.id && m.body.includes("gave")));
  assert.equal((await call("asha", "POST", `/chats/${p.chatId}/members`, { usernames: ["builder2"] })).status, 403, "the chat follows the team");
  assert.ok((await get("bina", "/notifications")).notifications.some((n) => n.type === "world_job" && n.worldId === S.asha));
  await side("/world-days?n=8");
  assert.ok((await get("bina", `/chats/${p.chatId}/messages`)).messages.some((m) => m.card?.type === "result"));
  const mine = (await get("asha", "/world/builders")).builders.find((b) => b.user.username === "builder1");
  assert.equal(mine.jobs, 1);
  assert.ok(mine.quality > 25);
});

test("an open job is paid when it is done, and nobody hires themselves", async () => {
  await post("asha", `/world/startups/${S.asha}/moves`, { kind: "build", days: 3, money: 2000, hands: "open", fee: 4000, title: "Fix the menu" });
  const { free, cash } = (await page("asha")).full;
  assert.ok(Math.abs(cash - free - 6000) <= 1, "work and fee are put aside (whole rupees, so one may be rounded away)");
  const job = (await get("kabir", "/world/jobs")).jobs.find((j) => j.title === "Fix the menu");
  assert.equal((await call("asha", "POST", `/world/jobs/${job.id}/take`)).status, 403, "a founder isn't a builder here");
  assert.equal((await call("bina", "POST", `/world/jobs/${job.id}/take`)).status, 409, "she is in the team");
  assert.deepEqual([(await get("bina", `/world/jobs/${job.id}`)).inTeam, (await get("kabir", `/world/jobs/${job.id}`)).inTeam], [true, false], "so the page doesn't offer it to her");
  const race = await Promise.all([1, 2].map(() => call("kabir", "POST", `/world/jobs/${job.id}/take`)));
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
  await play("kabir", job.id);
  await side("/world-days?n=4");
  const { full, chatId } = await page("asha");
  assert.ok(full.money.some((l) => l.amount === -4000 && l.text.startsWith("Fee for")));
  assert.equal(full.jobs.find((j) => j.title === "Fix the menu").status, "done");
  assert.ok((await get("bina", `/chats/${chatId}/messages`)).messages.some((m) => /^Done by .+: Fix the menu\. /.test(m.body)), "the team hears of it in its chat");
});

test("startups supply each other, and either side can end it", async () => {
  assert.equal((await call("zoya", "POST", "/world/supply", { buyerId: S.asha, sellerId: S.ravi, basic: "road" })).status, 403);
  await post("asha", "/world/supply", { buyerId: S.asha, sellerId: S.ravi, basic: "road" }, 201);
  const { offers } = await get("ravi", "/world/offers");
  await post("ravi", `/world/offers/${offers[0].id}/accept`);
  assert.equal((await page("asha")).full.supplies.find((x) => x.id === "road").from.name, "Kota Riders");
  assert.deepEqual((await page("ravi")).gives.buyers.map((b) => b.name), ["Maa Tiffin"]);
  await post("ravi", "/world/supply/end", { buyerId: S.asha, basic: "road" });
  assert.equal((await page("asha")).full.supplies.find((x) => x.id === "road").from, null);
});

test("the fund: asking, a counter offer, money and shares", async () => {
  await post("asha", `/world/startups/${S.asha}/fund`, { amount: 100000, shares: 5, text: "A second kitchen" });
  assert.equal((await call("asha", "POST", `/world/startups/${S.asha}/fund`, { amount: 100000, shares: 5 })).status, 409);
  assert.equal((await call("ravi", "GET", "/admin/world/fund")).status, 403);
  let f = await get("owner", "/admin/world/fund");
  assert.equal(f.asks.length, 1);
  assert.ok(f.startups.find((x) => x.id === S.asha).cash > 0);
  await post("owner", "/admin/world/fund/offer", { startupId: S.asha, amount: 80000, shares: 10, later: { amount: 50000, customers: 100000, days: 10 } }, 201);
  const money = (await get("asha", "/world/offers")).offers.find((o) => o.kind === "money");
  await post("asha", `/world/offers/${money.id}/counter`, { amount: 80000, shares: 6 }, 201);
  assert.equal((await call("asha", "POST", `/world/offers/${money.id}/accept`)).status, 409, "it was answered");
  f = await get("owner", "/admin/world/fund");
  const before = (await page("asha")).full;
  await post("owner", `/world/offers/${f.asks.find((o) => o.isCounter).id}/accept`);
  const now = (await page("asha")).full;
  assert.equal(now.cash, before.cash + 80000);
  assert.ok(now.shares.fund > before.shares.fund && now.later.amount === 50000);
  assert.equal((await get("owner", "/admin/world/fund")).left, 5000000 - 130000);
  await side("/world-days?n=12");
  assert.equal((await get("owner", "/admin/world/fund")).left, 5000000 - 80000, "the target was missed, so the second part went back");
});

test("only the owner changes the world; a change can be tried, applied and taken back", async () => {
  for (const [method, p, body] of [["GET", "/admin/world"], ["POST", "/admin/world/apply", { change: { type: "dials", values: { trust: 2 } } }], ["POST", "/admin/world/pause", { paused: true }], ["GET", "/admin/world/people/1"], ["POST", "/admin/world/ideas", { own: true }]]) assert.equal((await call("asha", method, p, body)).status, 403, p);
  const w = await get("owner", "/admin/world"), total = w.people.total;
  const change = { type: "add", n: 150, who: { job: "student", place: KOTA } };
  assert.equal((await post("owner", "/admin/world/line", { change })).line, "150 students moved to Kota.");
  await post("owner", "/admin/world/try", { change }, 202);
  let t;
  do { await new Promise((r) => setTimeout(r, 100)); t = (await get("owner", "/admin/world/try")).trying; } while (!t.result && !t.error);
  assert.equal(t.error, "");
  assert.ok(t.result.some((x) => x.name === "Maa Tiffin" && x.customers.length === 2));
  assert.equal((await get("owner", "/admin/world")).people.total, total, "trying changes nothing");
  let now = await post("owner", "/admin/world/apply", { change });
  assert.equal(now.people.total, total + 150);
  assert.equal((await get("asha", "/world")).news[0].text, "150 students moved to Kota.");
  now = await post("owner", `/admin/world/undo/${now.log[0].id}`);
  assert.equal(now.people.total, total);
  assert.equal((await call("owner", "POST", `/admin/world/undo/${now.log[0].id}`)).status, 409, "only once");
  now = await post("owner", "/admin/world/apply", { change: { type: "remove", n: 40, who: { job: "farmer" } } });
  assert.equal(now.people.total, total - 40);
  assert.equal((await post("owner", `/admin/world/undo/${now.log[0].id}`)).people.total, total, "they come home");
  now = await post("owner", "/admin/world/apply", { change: { type: "basics", values: { fuel: { price: 1.5 }, phone: { works: 0 } } }, line: "Petrol is dear today" });
  assert.equal(now.basics.find((b) => b.id === "fuel").price, 150);
  const seenByAll = await get("asha", "/world");
  assert.equal(seenByAll.news[0].text, "Petrol is dear today", "in the owner's words");
  assert.equal(seenByAll.prices.find((b) => b.id === "fuel").up, 1);
  await post("owner", `/admin/world/undo/${now.log[0].id}`);
  assert.equal((await get("asha", "/world")).prices.find((b) => b.id === "fuel").price, 100);
  await post("owner", "/admin/world/apply", { change: { type: "event", name: "Exam month", days: 30, places: [KOTA], lift: { learn: 1.3 } } });
  assert.ok((await get("asha", "/world")).town.festivals.includes("Exam month"));
  assert.equal((await get("asha", "/world")).news[0].text, "Exam month has begun in Kota.");
  const person = await get("owner", `/admin/world/people/${(await get("owner", "/admin/world/people?place=12&job=student")).people[0].id}`);
  assert.ok(person.values.need.food >= 0);
  await post("owner", "/admin/world/apply", { change: { type: "person", id: person.person.id, set: { need: { food: 0.9 }, purse: 5000 } } });
  assert.deepEqual([(await get("owner", `/admin/world/people/${person.person.id}`)).values].map((v) => [v.need.food, v.purse])[0], [0.9, 5000]);
  assert.equal((await call("owner", "POST", "/admin/world/apply", { change: { type: "dials", values: { trust: 9 } } })).status, 400);
  const { dials } = await get("owner", "/admin/world");
  now = await post("owner", "/admin/world/apply", { change: { type: "dials", values: Object.fromEntries(dials.map((d) => [d.id, d.high])) } });
  assert.ok(now.log[0].text.length > 60 && now.log[0].text.length <= 160 && now.log[0].text.endsWith("."), "a line that fits, however much changes");
  await post("owner", "/admin/world/apply", { change: { type: "basics", values: Object.fromEntries(now.basics.map((b) => [b.id, { price: 2, works: 0 }])) }, line: (await post("owner", "/admin/world/line", { change: { type: "basics", values: Object.fromEntries(now.basics.map((b) => [b.id, { price: 2, works: 0 }])) } })).line });
  for (const l of (await get("owner", "/admin/world")).log.slice(0, 2)) await post("owner", `/admin/world/undo/${l.id}`);
  const young = (await get("owner", "/admin/world/people?from=18&to=25")).people;
  assert.ok(young.length && young.every((a) => a.age >= 18 && a.age <= 25));
  now = await post("owner", "/admin/world/apply", { change: { type: "remove", ids: [person.person.id] } });
  assert.deepEqual([now.log[0].text, now.people.total], ["One person left Kota.", total - 1]);
  await post("owner", `/admin/world/undo/${now.log[0].id}`);
});

test("a hidden idea can't be opened, and an own idea only when the switch is on", async () => {
  const own = { what: "A reading room that stays open all night", industry: "learn", kind: "place", needs: ["learn", "calm"], price: 40, uses: 12, replaces: "some", known: "some", online: false };
  assert.equal((await call("zoya", "POST", "/world/ideas/read", { own, place: PUNE })).status, 403);
  await post("owner", "/admin/world/ideas", { name: "Rent a nani", on: false });
  assert.equal((await call("zoya", "POST", "/world/ideas/read", { name: "Rent a nani", place: PUNE })).status, 404);
  assert.ok(!(await get("zoya", "/world/ideas")).industries.some((i) => i.ideas.some((x) => x.name === "Rent a nani")));
  await post("owner", "/admin/world/ideas", { own: true });
  assert.equal((await get("zoya", "/world/ideas")).needs.length, 25);
  const r = await post("zoya", "/world/ideas/read", { own, place: PUNE });
  assert.equal(r.ten.length, 10);
  assert.equal((await call("zoya", "POST", "/world/ideas/read", { own: { ...own, what: "Visit www.spam.in now" }, place: PUNE })).status, 400);
  S.zoya = (await post("zoya", "/world/startups", { readingId: r.readingId, name: "Night Room" }, 201)).id;
  assert.equal((await page("zoya")).line, own.what);
  await post("owner", "/admin/world/ideas", { add: { ...own, name: "Night reading room" } });
  assert.ok((await get("dev", "/world/ideas")).industries.find((i) => i.id === "learn").ideas.some((x) => x.name === "Night reading room"));
});

test("a reported name can be taken away", async () => {
  assert.equal((await call("zoya", "POST", "/reports", { targetType: "world", targetId: S.zoya })).status, 400, "not your own");
  await post("asha", "/reports", { targetType: "world", targetId: S.zoya, reason: "Rude" }, 201);
  const { worlds } = await get("owner", "/admin/queue");
  assert.deepEqual([worlds.length, worlds[0].title, worlds[0].reports[0]], [1, "Night Room", "Rude"]);
  assert.equal(worlds[0].body, "A reading room that stays open all night", "their own words, to judge them");
  const onBoards = async () => JSON.stringify(await get("asha", "/world/boards")).includes("Night Room");
  assert.ok(await onBoards(), "the first of its kind stands on a board");
  await post("owner", `/admin/worlds/${S.zoya}/status`, { status: "removed" });
  const p = await page("zoya");
  assert.match(p.name, /^Startup [a-f0-9]{4}$/);
  assert.ok(!(await get("asha", "/world")).news.some((n) => n.text.includes("Night Room")));
  assert.ok(!(await onBoards()), "gone from the boards at once, although they are kept for a minute");
  assert.equal((await get("owner", "/admin/queue")).worlds.length, 0);
});

test("what is kept in memory while people play is what the database holds", async () => {
  await post("asha", `/world/startups/${S.asha}/moves`, { kind: "tell", via: "pamphlets", days: 5, money: 2000 });
  const mine = await jobOf("asha"), first = (await get("asha", `/world/jobs/${mine.id}`)).moments[0], [person] = (await get("asha", `/world/startups/${S.asha}/notebook`)).talks;
  await post("asha", `/world/jobs/${mine.id}/moment`, { n: first.n, chosen: first.choices.slice(0, first.pick).map((c) => c.id) });
  await post("kabir", `/world/startups/${S.asha}/join`, { text: "Still here" }, 201);
  const pages = () => Promise.all([["asha", "/world"], ["asha", `/world/startups/${S.asha}`], ["asha", `/world/startups/${S.asha}/notebook`], ["asha", `/world/jobs/${mine.id}`], ["asha", `/world/people/${person.who.id}`], ["asha", "/world/offers"], ["asha", "/world/lights"], ["asha", "/world/builders"], ["bina", "/world/jobs"], ["kabir", `/world/startups/${S.asha}`], ["kabir", "/world"]].map(async ([who, p]) => { const d = await get(who, p); d.states?.sort?.((a, b) => a[0] - b[0]); return d; })); // the order of the lights on the map means nothing
  await pages(); // the first look says what happened since the last one
  const now = await pages();
  assert.deepEqual(await side("/world-reload"), { same: true });
  assert.deepEqual(await pages(), now, "the same after everything was read from the database again");
});

test("closing: five lines, a last month's pay, the seats end, and a rest before the next one", async () => {
  const before = (await page("asha")).full.team.length;
  assert.equal(before, 1);
  const p = await post("asha", `/world/startups/${S.asha}/close`, { lastPay: true });
  assert.equal(p.status, "closed");
  assert.equal(p.final.lines.length, 5);
  assert.ok(p.final.past.length > 5);
  assert.equal((await get("ravi", `/world/startups/${S.asha}`)).final.past, undefined, "the numbers stay with the team");
  const hers = await get("bina", `/world/startups/${S.asha}`);
  assert.ok(hers.team.some((t) => t.isMe) && hers.final.past.length > 5, "who built it stays on the page, and sees how it went");
  const w = await get("asha", "/world");
  assert.equal(w.mine, null);
  assert.equal(w.last.name, "Maa Tiffin");
  assert.equal((await get("bina", "/world")).teams.length, 0);
  const r = await read("asha");
  assert.equal((await call("asha", "POST", "/world/startups", { readingId: r.readingId, name: "Too Soon" })).status, 409);
  assert.ok((await get("bina", "/notifications")).notifications.some((n) => n.text.includes("has closed")));
});

test("Home shows the world without waiting for it", async () => {
  const mine = await get("ravi", "/home"), other = await get("guest", "/home");
  assert.equal(mine.world.mine.name, "Kota Riders");
  assert.equal(other.world.playing, false);
  assert.ok(other.world.news.length && other.world.players >= 5);
  assert.ok(mine.leaders, "the Android app still gets its top 3");
});

test("a sleeping server catches up, and a saved world is the same when it is loaded", async () => {
  const day = (await get("ravi", "/world")).day, slept = await side("/world-asleep?hours=20");
  assert.ok(slept.lived >= 11 && slept.lived <= 13, `20 hours are about 12 days: ${slept.lived}`);
  assert.equal((await get("ravi", "/world")).day, day + slept.lived);
  assert.deepEqual(await side("/world-reload"), { same: true });
  await post("owner", "/admin/world/pause", { paused: true });
  assert.equal((await side("/world-asleep?hours=20")).lived, 0, "a paused world stands still");
  await post("owner", "/admin/world/pause", { paused: false });
});

test("the owner sees whether the first founders come back in their first week", async () => {
  const at = new Date("2026-12-25T20:00:00Z"); // half past one at night on the 26th in India
  const look = (days, now) => cameBack(at, days, +new Date(now));
  assert.deepEqual(look(["2026-12-26"], "2026-12-26T10:00:00Z"), { back: 0, on: true }, "the first day is no return");
  assert.deepEqual(look(["2026-12-26", "2026-12-27", "2026-12-27", "2026-12-30", "2027-01-01"], "2027-01-01T10:00:00Z"), { back: 3, on: true });
  assert.deepEqual(look(["2026-12-27", "2027-01-02", "2027-01-05"], "2027-01-03T10:00:00Z"), { back: 1, on: false }, "the second week doesn't count");
  let first = (await get("owner", "/admin/world")).first;
  assert.ok(first.length >= 3 && first.length <= 10 && first.every((x) => x.back === 0 && x.on), JSON.stringify(first));
  await side("/world-older?days=1"); // they opened yesterday, so today is a day they came back
  await get("ravi", "/world");
  first = (await get("owner", "/admin/world")).first;
  assert.ok(first.some((x) => x.back === 1 && x.on), JSON.stringify(first));
  await side("/world-older?days=7");
  assert.ok((await get("owner", "/admin/world")).first.every((x) => !x.on));
});

test("a deleted account takes its startup along", async () => {
  for (const x of (await get("zoya", "/world/boards")).valuable) assert.ok((await page("zoya", x.id)).customers > 0, `${x.name} has customers, or it is not on the board`);
  const users = (await get("owner", "/admin/users?q=founder2")).users, id = users.find((u) => u.username === "founder2").id;
  assert.equal((await s.api(`/admin/users/${id}`, { method: "DELETE", token: T.owner, body: { confirm: "founder2@example.com" } })).status, 200);
  const p = await page("zoya", S.ravi);
  assert.equal(p.status, "closed");
  assert.equal(p.name, "A startup of a deleted member");
  assert.ok(!(await get("zoya", "/world/boards")).valuable.some((x) => x.id === S.ravi));
});

test("nothing about what people want, earn or think ever left the server", () => {
  assert.ok(seen.length > 150);
  const walk = (x, at, p) => {
    if (Array.isArray(x)) return x.forEach((y, i) => walk(y, `${at}[${i}]`, p));
    if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) { if (secret.test(k) && !allowed(at, k)) assert.fail(`${p} sends ${at}.${k}`); walk(v, `${at}.${k}`, p); }
    return undefined;
  };
  // The same words for harmless things: whether a job or a shop is open, how many startups are, the startup's own phone rules, a board's number.
  const allowed = (at, k) => (at === "" && k === "ok") || (k === "open" && !/person|who|ten|people|staff|quotes/.test(at)) || (["net", "upi"].includes(k) && at === ".full") || (k === "value" && /^\.(valuable|loved|work|builders)\[\d+\]$/.test(at));
  for (const [p, data] of seen) if (p.startsWith("/world")) walk(data, "", p);
});
