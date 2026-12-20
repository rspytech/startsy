// The home-page game: marking on the server, one counted game per person, the ranking, names, practice games.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";
import { QUESTIONS, nameAllowed } from "../src/config/game.js";

const RIGHT = QUESTIONS.map((q) => q.right);
const wrong = (n) => RIGHT.map((a, i) => (i < n ? (a + 1) % 4 : a)); // n wrong answers
const who = (n) => `player-number-${String(n).padStart(4, "0")}`;
let s;
before(async () => { s = await startServer({ port: 5390, env: { GAME_MIN_MS: "0" } }); });
after(() => s?.stop());
const post = (p, body, token) => s.api(p, { method: "POST", body, token });
async function play(player, answers, name = "Player") {
  const { data } = await post("/game/start", { player, name });
  const done = (await post(`/game/${data.id}/finish`, { player, answers })).data;
  return done;
}

test("the situations are complete and the right call is not always in the same place", () => {
  assert.equal(QUESTIONS.length, 7);
  for (const q of QUESTIONS) {
    assert.equal(q.options.length, 4, q.topic);
    q.options.forEach((o, i) => assert.equal(!!o.then, i !== q.right, `${q.topic}: every wrong call says what would happen`));
  }
  assert.equal(new Set(RIGHT).size, 4);
});

test("starting a game never gives the answers away", async () => {
  const r = await post("/game/start", { player: who(1), name: "One" });
  assert.equal(r.status, 201);
  assert.equal(r.data.questions.length, 7);
  assert.deepEqual(Object.keys(r.data.questions[0]).sort(), ["ask", "options", "story", "topic"]);
  assert.equal(typeof r.data.questions[0].options[0], "string");
  for (const q of QUESTIONS) assert.ok(!JSON.stringify(r.data).includes(q.how.slice(0, 40)));
});

test("a finished game is marked, taught and counted once", async () => {
  const { data } = await post("/game/start", { player: who(2), name: "Two" });
  assert.equal((await post(`/game/${data.id}/finish`, { player: who(2), answers: [0, 1] })).status, 400);
  assert.equal((await post(`/game/${data.id}/finish`, { player: who(3), answers: RIGHT })).status, 404, "someone else's game");
  const r = (await post(`/game/${data.id}/finish`, { player: who(2), answers: wrong(2) })).data;
  assert.equal(r.score, 5);
  assert.equal(r.counted, true);
  assert.equal(r.played, 1);
  assert.equal(r.lessons[0].right, RIGHT[0]);
  assert.ok(r.lessons[0].then && r.lessons[0].how && r.lessons[0].rule);
  assert.equal(r.lessons[6].then, "", "a right call has nothing to correct");
  const twice = (await post(`/game/${data.id}/finish`, { player: who(2), answers: RIGHT })).data;
  assert.equal(twice.score, 5, "answers can't be changed afterwards");
  const again = await play(who(2), RIGHT);
  assert.equal(again.score, 7);
  assert.equal(again.counted, false, "a second game is practice");
  assert.equal(again.canRank, false);
  assert.equal(again.played, 1);
  assert.equal((await post(`/game/${again.id}/name`, { player: who(2), name: "Second try" })).status, 404);
});

test("the ranking: right calls first, then time; only named players; admins can take a name off", async () => {
  await play(who(10), wrong(1), "Asha");
  await play(who(11), RIGHT, "Ravi K");
  await play(who(12), wrong(3), "Kabir");
  const mine = await play(who(13), wrong(1), "Zoya");
  const { data } = await s.api("/game");
  assert.equal(data.played, 5);
  assert.deepEqual(data.top.map((t) => t.name).slice(0, 1), ["Ravi K"]);
  assert.deepEqual(data.top.map((t) => t.name).sort(), ["Asha", "Kabir", "Ravi K", "Two", "Zoya"]);
  assert.deepEqual(Object.keys(data.top[0]).sort(), ["id", "ms", "name", "score"]);

  const off = await post(`/game/${mine.id}/name`, { player: who(13), name: "" });
  assert.equal(off.data.top.length, 4, "you can take your own name off");
  const asha = data.top.find((t) => t.name === "Asha").id;
  assert.equal((await post(`/admin/game/${asha}/hide-name`, {}, (await s.login("founder0@example.com")).accessToken)).status, 403);
  const admin = (await s.login("rajaschaudhari9@gmail.com")).accessToken;
  assert.deepEqual((await post(`/admin/game/${asha}/hide-name`, {}, admin)).data.top.map((t) => t.name), ["Ravi K", "Two", "Kabir"]);
});

test("a name is needed to play: no links, numbers to call, tags or rude words", async () => {
  assert.equal((await post("/game/start", { player: who(20) })).data.error, "Type your name to play.");
  for (const name of ["", "  ", "x", "a".repeat(21), "buy.com", "9876543210", "Fuck you", "<b></b>@", "startsy"]) {
    assert.equal((await post("/game/start", { player: who(20), name })).status, 400, name);
  }
  assert.equal((await play(who(20), RIGHT, "  Meera   Iyer ")).name, "Meera Iyer");
  for (const name of ["आशा", "José", "D'Souza", "Dorothy", "Shital"]) assert.ok(nameAllowed(name), name);
});

test("two finishes at the same moment still count one person", async () => {
  const ids = await Promise.all([1, 2, 3].map(async () => (await post("/game/start", { player: who(30), name: "Thirty" })).data.id));
  const done = await Promise.all(ids.map((id) => post(`/game/${id}/finish`, { player: who(30), answers: RIGHT })));
  assert.equal(done.filter((d) => d.data.counted).length, 1);
});

test("a first game that was too quick to read is counted, but not ranked", async () => {
  const slow = await startServer({ port: 5392, env: { GAME_MIN_MS: "15000" } });
  try {
    const go = (p, body) => slow.api(p, { method: "POST", body });
    const { data } = await go("/game/start", { player: who(40), name: "Speedy" });
    const r = (await go(`/game/${data.id}/finish`, { player: who(40), answers: RIGHT })).data;
    assert.deepEqual([r.counted, r.canRank, r.name, r.played, r.top.length], [true, false, "", 1, 0]);
    assert.equal((await go(`/game/${data.id}/name`, { player: who(40), name: "Speedy" })).status, 404);
  } finally { slow.stop(); }
});
