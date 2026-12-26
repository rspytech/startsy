// Security checks added 2026-12-10: a copied refresh token signs out that sign-in everywhere, and one account
// cannot be guessed at from many addresses.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";
import { inTurn, lightHash, samePassword, strengthen } from "../src/services/passwords.js";

let s;
// Grace 0: a swapped refresh token that comes back is looked at closely at once (live: after one minute).
before(async () => { s = await startServer({ port: 5380, env: { REFRESH_REUSE_GRACE_MS: "0", CODE_LIMITS: "on" } }); });
after(() => s?.stop());

const swap = async (refreshToken) => { await new Promise((ok) => setTimeout(ok, 20)); const { status, data } = await s.api("/auth/refresh", { method: "POST", body: { refreshToken } }); return [status, data.refreshToken]; };
test("a copied refresh token signs out every device of that sign-in", async () => {
  const [t, other] = [await s.login("founder4@example.com"), await s.login("founder4@example.com")];
  const [, second] = await swap(t.refreshToken), [, third] = await swap(second);
  assert.equal((await swap(t.refreshToken))[0], 401, "the one after it is in use: this is a copy");
  assert.equal((await swap(third))[0], 401, "and the newest one stops working too");
  assert.equal((await swap(other.refreshToken))[0], 200, "a separate sign-in is not affected");
});

test("a page closed before its new refresh token arrived stays signed in, and a thief in that moment is found", async () => {
  const t = await s.login("founder5@example.com"), [, lost] = await swap(t.refreshToken);
  await swap(t.refreshToken); // lost again
  const [status, next] = await swap(t.refreshToken);
  assert.equal(status, 200, "nobody has used the ones that got lost");
  const [ok, newest] = await swap(next);
  assert.equal(ok, 200);
  assert.equal((await swap(lost))[0], 401, "whoever has this one is somebody else");
  assert.equal((await swap(newest))[0], 401, "so all of this sign-in ends");
});

test("30 wrong passwords from different addresses lock that account's login for an hour", async () => {
  const email = "founder5@example.com";
  for (let i = 0; i < 30; i++) {
    const r = await s.api("/auth/login", { method: "POST", body: { email, password: "wrong-" + i }, headers: { "cf-connecting-ip": `10.0.${i}.1` } });
    assert.equal(r.status, 401);
  }
  const r = await s.api("/auth/login", { method: "POST", body: { email, password: "Test@12345" }, headers: { "cf-connecting-ip": "10.9.9.9" } });
  assert.equal(r.status, 429);
  const someoneElse = await s.api("/auth/login", { method: "POST", body: { email: "founder6@example.com", password: "Test@12345" }, headers: { "cf-connecting-ip": "10.9.9.9" } });
  assert.equal(someoneElse.status, 200, "other accounts are not affected");
});

test("password checks take turns, and one that fails doesn't stop the next", async () => {
  let now = 0, most = 0;
  const job = (fails) => inTurn(async () => {
    most = Math.max(most, ++now);
    await new Promise((ok) => setTimeout(ok, 5));
    now--;
    if (fails) throw new Error("no");
    return "done";
  });
  const all = await Promise.allSettled([job(), job(true), job(), job()]);
  assert.equal(most, 1, "never two at once");
  assert.deepEqual(all.map((r) => r.value), ["done", undefined, "done", "done"]);
});

test("a new password is stored light and works at once; the strong one follows", async () => {
  const both = (hash) => Promise.all([samePassword("Test@12345", hash), samePassword("test@12345", hash)]);
  const light = await lightHash("Test@12345");
  assert.deepEqual(await both(light), [true, false]);
  strengthen("fails", "Test@12345", light, () => { throw new Error("made up: the database did not answer"); });
  const strong = await new Promise((save) => strengthen("works", "Test@12345", light, save));
  assert.match(strong, /^\$2b\$11\$/);
  assert.deepEqual(await both(strong), [true, false]);
  await strengthen("strong already", "Test@12345", strong, () => assert.fail("nothing to do"));
  assert.equal(await samePassword("Test@12345"), false, "no account");
});

test("a wrong email and a wrong password get the same answer", async () => {
  const a = await s.api("/auth/login", { method: "POST", body: { email: "nobody-here@example.com", password: "Test@12345" } });
  const b = await s.api("/auth/login", { method: "POST", body: { email: "founder7@example.com", password: "nope-nope1" } });
  assert.equal(a.status, 401);
  assert.deepEqual(a.data, b.data);
});
