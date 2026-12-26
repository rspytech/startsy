// The levels game on /search (routes/play.js), the level tags and people search.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";
import { QUESTIONS, ROUND, PASS } from "../src/config/play.js";

let s, founder, builder, both, owner;
before(async () => {
  s = await startServer({ port: 5430 });
  [founder, builder, both, owner] = await Promise.all(["founder1@example.com", "builder1@example.com", "founder4@example.com", "rajaschaudhari9@gmail.com"].map(async (e) => (await s.login(e)).accessToken));
});
after(() => s?.stop());
const get = async (p, token) => (await s.api(p, { token })).data;
const send = (p, token, body) => s.api(p, { method: "POST", token, body });

// The right option is the first one in config/play.js; find where the server put it.
const rightPick = (track, level, q) => q.options.indexOf(QUESTIONS[track][level].find((x) => x.ask === q.ask).options[0]);

async function round(token, track, level, wrong = 0) {
  const start = await send("/play/start", token, { track, level });
  assert.equal(start.status, 201, JSON.stringify(start.data));
  let last;
  for (const [i, q] of start.data.questions.entries()) {
    const good = rightPick(track, level, q);
    const pick = i < wrong ? (good + 1) % 4 : good;
    last = await send(`/play/${start.data.id}/answer`, token, { pick });
    assert.equal(last.status, 200);
    assert.equal(last.data.right, i >= wrong);
    assert.equal(last.data.correct, good);
    assert.ok(last.data.why);
  }
  return { start: start.data, result: last.data.result };
}

test("a round has five situations without answers, and every round is a new set", async () => {
  const sets = [];
  for (let i = 0; i < 3; i++) sets.push((await round(builder, "builder", 1, 3)).start);
  const asked = sets.flatMap((x) => x.questions.map((q) => q.ask));
  assert.equal(asked.length, 3 * ROUND);
  assert.equal(new Set(asked).size, asked.length, "three rounds, no situation twice");
  assert.ok(!JSON.stringify(sets[0]).includes("why"));
  assert.equal((await get("/me", builder)).user.levels.builder, 0, "1 of 5 does not pass");
});

test("levels open one after another, and only for your own role", async () => {
  assert.equal((await send("/play/start", founder, { track: "founder", level: 2 })).status, 403);
  assert.equal((await send("/play/start", founder, { track: "builder", level: 1 })).status, 403);
  const { result } = await round(founder, "founder", 1, ROUND - PASS);
  assert.equal(result.passed, true);
  assert.equal(result.newLevel, 1);
  assert.ok(result.points >= PASS * 10 && result.gained === result.xp);
  assert.equal(result.place.rank, 1);
  assert.equal((await send("/play/start", founder, { track: "founder", level: 2 })).status, 201);
  assert.equal((await send("/play/start", founder, { track: "founder", level: 3 })).status, 403);
  const me = (await get("/play", founder));
  assert.deepEqual(me.tracks, ["founder"]);
  assert.equal(me.levels.founder, 1);
  assert.deepEqual((await get("/play", both)).tracks, ["founder", "builder"]);
});

test("answers can't be sent twice, out of turn or by someone else", async () => {
  const start = (await send("/play/start", owner, { track: "founder", level: 1 })).data;
  assert.equal((await send(`/play/${start.id}/answer`, founder, { pick: 0 })).status, 404);
  await Promise.all([0, 1].map(() => send(`/play/${start.id}/answer`, owner, { pick: 0 })));
  const left = ROUND - 1;
  for (let i = 0; i < left; i++) await send(`/play/${start.id}/answer`, owner, { pick: 0 });
  assert.equal((await send(`/play/${start.id}/answer`, owner, { pick: 0 })).status, 409);
});

test("the tag, the ranking and the top 3 in the feed", async () => {
  await round(both, "builder", 1);
  await round(both, "builder", 2);
  const card = (await get("/users/founder4", builder)).user;
  assert.deepEqual([card.levels.builder, card.levels.founder], [2, 0]);
  const board = await get("/play/board?track=builder", builder);
  assert.equal(board.top[0].user.username, "founder4");
  assert.equal(board.top[0].level, 2);
  assert.equal(board.me, null, "builder1 never passed anything");
  assert.ok(!JSON.stringify(board).includes("email"));
  const home = await get("/home", builder);
  assert.equal(home.leaders.builder[0].user.username, "founder4");
  assert.equal(home.leaders.founder[0].user.username, "founder1");
  assert.ok(home.leaders.founder.length <= 3);
  const post = (await send("/posts", both, { type: "question", title: "Who is levelling up this week?" })).data.post;
  assert.equal(post.author.levels.builder, 2);
});

test("one role from now on: whoever switches leaves the other ranking, and finds the points again after switching back", async () => {
  const pick = (role) => s.api("/me", { method: "PATCH", token: both, body: { roles: [role] } });
  const place = async () => (await get("/play/board?track=builder", both)).me;
  assert.equal((await place()).level, 2, "has both roles from before, nothing is taken away");
  assert.deepEqual((await pick("founder")).data.user.roles, ["founder"]);
  assert.equal(await place(), null);
  assert.equal((await send("/play/start", both, { track: "builder", level: 1 })).status, 403);
  assert.deepEqual((await pick("builder")).data.user.roles, ["builder"]);
  assert.equal((await place()).level, 2);
});

test("people search", async () => {
  assert.equal((await s.api("/users/search?q=founder", {})).status, 401);
  assert.equal((await s.api("/users/search?q=f", { token: builder })).status, 400);
  const found = (await get("/users/search?q=test founder", builder)).people;
  assert.ok(found.length > 0 && found.every((u) => /founder/i.test(u.name + u.username)));
  assert.ok(!found.some((u) => u.username === "builder1"));
  assert.ok(!JSON.stringify(found).includes("@example.com"));
  assert.equal((await get("/users/search?q=.*", builder)).people.length, 0, "typed text is not a pattern");
  await send("/users/founder2/follow", builder);
  assert.equal((await get("/users/search?q=founder2", builder)).people[0].following, true);
});
