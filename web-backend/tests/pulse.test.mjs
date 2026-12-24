// GET /public/pulse: the phone widget's totals. No sign-in needed, totals only, admins left out.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { io } from "socket.io-client";
import { startServer } from "./helpers.mjs";
import { ADMIN_EMAILS } from "../src/config/admins.js";

const PORT = 5480;
let s;
const sockets = [];
before(async () => { s = await startServer({ port: PORT }); });
after(() => { sockets.forEach((x) => x.close()); s?.stop(); });

const live = (token) => new Promise((resolve, reject) => {
  const socket = io(`http://localhost:${PORT}`, { path: "/web/v1/live", auth: { token }, transports: ["websocket"], reconnection: false });
  sockets.push(socket);
  socket.on("connect", resolve);
  socket.on("connect_error", reject);
});
const lastActive = (email, at) => fetch(`http://localhost:${PORT + 1}/last-active?email=${encodeURIComponent(email)}&at=${at.toISOString()}`);

// The answer is kept for a minute, so everything happens before the one call.
test("totals without a sign-in: a visitor counts once a day, admins are left out", async () => {
  const token = async (email) => (await s.login(email)).accessToken;
  const [owner, one, three] = [await token(ADMIN_EMAILS[0]), await token("founder1@example.com"), await token("founder3@example.com")];
  assert.ok(owner && one && three, "all can log in");
  const twoDaysAgo = new Date(Date.now() - 2 * 864e5);
  await lastActive("founder2@example.com", twoDaysAgo); // not here today
  await lastActive("founder3@example.com", twoDaysAgo); // here today: only their visit shows it
  const view = async (visitorId, who) =>
    assert.equal((await s.api("/events", { method: "POST", token: who, body: { visitorId, events: [{ name: "view", path: "/" }] } })).status, 204);
  await view("visitor-aaaa1111");
  await view("visitor-aaaa1111");
  await view("visitor-bbbb2222", three);
  await view("visitor-cccc3333", owner);
  await live(one);
  await live(one); // a second tab is the same person
  await live(owner);

  const { status, data } = await s.api("/public/pulse");
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(data).sort(), ["builders", "founders", "loggedInToday", "members", "newThisWeek", "onlineNow", "visitors"], "totals only");
  assert.equal(data.visitors.length, 7);
  assert.deepEqual(data.visitors[6], { date: new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10), n: 2 });
  assert.equal(data.members, (await s.api("/admin/metrics", { token: owner })).data.users.total - 1, "every member but the one admin");
  assert.equal(data.loggedInToday, data.members - 1, "everyone but founder2");
  assert.equal(data.onlineNow, 1);
  for (const k of ["newThisWeek", "founders", "builders"]) assert.ok(Number.isInteger(data[k]) && data[k] > 0, k);
});
