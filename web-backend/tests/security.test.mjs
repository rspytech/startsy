// Security checks added 2026-12-10: a copied refresh token signs out that sign-in everywhere, and one account
// cannot be guessed at from many addresses.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";
import { hashPassword, inTurn, samePassword } from "../src/services/passwords.js";

let s;
// Grace 0: any reuse of a swapped refresh token counts as a stolen copy (live: after one minute).
before(async () => { s = await startServer({ port: 5380, env: { REFRESH_REUSE_GRACE_MS: "0", CODE_LIMITS: "on" } }); });
after(() => s?.stop());

test("a reused refresh token signs out every device of that sign-in", async () => {
  const t = await s.login("founder4@example.com");
  const fresh = await s.api("/auth/refresh", { method: "POST", body: { refreshToken: t.refreshToken } });
  assert.equal(fresh.status, 200);
  await new Promise((ok) => setTimeout(ok, 20));
  assert.equal((await s.api("/auth/refresh", { method: "POST", body: { refreshToken: t.refreshToken } })).status, 401, "the old token is refused");
  assert.equal((await s.api("/auth/refresh", { method: "POST", body: { refreshToken: fresh.data.refreshToken } })).status, 401, "and the newer one stops working too");
  const other = await s.login("founder4@example.com"); // a separate sign-in is not affected
  assert.equal((await s.api("/auth/refresh", { method: "POST", body: { refreshToken: other.refreshToken } })).status, 200);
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
  const hash = await hashPassword("Test@12345");
  assert.deepEqual(await Promise.all([samePassword("Test@12345", hash), samePassword("test@12345", hash)]), [true, false]);
});

test("a wrong email and a wrong password get the same answer", async () => {
  const a = await s.api("/auth/login", { method: "POST", body: { email: "nobody-here@example.com", password: "Test@12345" } });
  const b = await s.api("/auth/login", { method: "POST", body: { email: "founder7@example.com", password: "nope-nope1" } });
  assert.equal(a.status, 401);
  assert.deepEqual(a.data, b.data);
});
