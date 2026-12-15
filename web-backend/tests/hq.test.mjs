// Integration tests for HQ (My Startup): who can do what, team chat kept in step with the team (including the
// live "you were removed" message), limits, and the whole flow: set up -> invite -> join -> assign -> submit with
// GitHub + Figma links -> ship -> Ship Log and report.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { io } from "socket.io-client";
import { startServer } from "./helpers.mjs";

const PORT = 5340;
let s;
const t = {};
before(async () => {
  s = await startServer({ port: PORT });
  for (const u of ["founder0", "founder1", "founder2", "founder3", "builder1", "builder2", "builder3", "builder4", "builder6"]) t[u] = (await s.login(`${u}@example.com`)).accessToken;
});
after(() => s?.stop());

const api = (who, path, opts = {}) => s.api(path, { ...opts, token: who ? t[who] : undefined });
const post = (who, path, body) => api(who, path, { method: "POST", body: body || {} });
let hq;

test("set up: founders only, one HQ each; the team chat is made with it", async () => {
  assert.equal((await post("builder1", "/hq", { name: "Not Mine" })).status, 403, "builders can't");
  const r = await post("founder0", "/hq", { name: "Hostel Hub", oneLiner: "Rooms near campus", stage: "prototype" });
  assert.equal(r.status, 201);
  hq = r.data.hq;
  assert.ok(hq.chatId);
  assert.equal(hq.week, 1);
  assert.equal((await post("founder0", "/hq", { name: "Second" })).status, 409, "one HQ per founder");
  const chat = await api("founder0", `/chats/${hq.chatId}`);
  assert.equal(chat.status, 200);
  assert.equal(chat.data.chat.startupId, hq.id);
});

test("add by username = invitation; joining puts them in the team chat", async () => {
  let r = await post("founder0", `/hq/${hq.id}/members`, { username: "builder1", title: "CTO" });
  assert.equal(r.status, 201);
  assert.equal((await api("builder1", `/hq/${hq.id}`)).status, 403, "invited is not yet on the team");
  const mine = await api("builder1", "/hq/mine");
  assert.equal(mine.data.invites[0].hq.id, hq.id);
  assert.equal(mine.data.invites[0].title, "CTO");
  assert.equal((await post("builder1", `/hq/${hq.id}/accept`)).status, 200);
  r = await api("builder1", `/hq/${hq.id}`);
  assert.equal(r.status, 200);
  assert.equal(r.data.me.canManage, false);
  assert.equal((await api("builder1", `/chats/${hq.chatId}`)).status, 200, "in the chat");

  const link = await post("founder0", `/hq/${hq.id}/invites`);
  assert.equal(link.status, 201);
  const token = link.data.url.split("/hq/join/")[1];
  assert.equal((await api("builder2", `/hq/invites/${token}`)).data.hq.name, "Hostel Hub");
  assert.equal((await post("builder2", "/hq/join", { token })).status, 200);
  assert.equal((await api("builder2", `/chats/${hq.chatId}`)).status, 200);
  assert.equal((await post("builder2", "/hq/join", { token: "x".repeat(30) })).status, 404, "bad link");
});

test("permission matrix: outsider, member and founder", async () => {
  const outsider = ["get", `/hq/${hq.id}`], items = ["get", `/hq/${hq.id}/items`];
  for (const [, path] of [outsider, items, ["get", `/hq/${hq.id}/shipped`], ["get", `/hq/${hq.id}/reports`]]) assert.equal((await api("builder3", path)).status, 403, `outsider ${path}`);
  assert.equal((await post("builder3", `/hq/${hq.id}/items`, { title: "Sneaky" })).status, 403);
  // member (builder1) can read, can't manage
  assert.equal((await api("builder1", `/hq/${hq.id}/items`)).status, 200);
  for (const [path, body] of [[`/hq/${hq.id}/items`, { title: "Mine now" }], [`/hq/${hq.id}/members`, { username: "builder3" }], [`/hq/${hq.id}/invites`, {}], [`/hq/${hq.id}/reports`, {}]])
    assert.equal((await post("builder1", path, body)).status, 403, `member ${path}`);
  assert.equal((await api("builder1", `/hq/${hq.id}/reports`)).status, 403);
  assert.equal((await api("builder1", `/hq/${hq.id}`, { method: "PATCH", body: { goal: "x" } })).status, 403);
  // the team chat's members can only change through HQ
  assert.equal((await api("founder0", `/chats/${hq.chatId}/members/builder2`, { method: "DELETE" })).status, 403);
  assert.equal((await api("builder1", `/chats/${hq.chatId}/members/builder1`, { method: "DELETE" })).status, 403, "can't leave the chat on its own");
  // the founder can't be removed
  const me = (await api("founder0", `/hq/${hq.id}`)).data.team.find((m) => m.username === "founder0");
  assert.equal((await api("founder0", `/hq/${hq.id}/members/${me.id}`, { method: "DELETE" })).status, 400);
});

test("whole flow: assign -> submit with GitHub + Figma -> changes -> ship -> Ship Log and report", async () => {
  const b1 = (await api("founder0", `/hq/${hq.id}`)).data.team.find((m) => m.username === "builder1");
  assert.equal((await api("founder0", `/hq/${hq.id}`, { method: "PATCH", body: { goal: "Ship the landing page" } })).status, 200);
  let r = await post("founder0", `/hq/${hq.id}/items`, { title: "Landing page v1", brief: "Hero + signup", assigneeIds: [b1.id], dueAt: new Date(Date.now() + 2 * 864e5).toISOString(), priority: "high" });
  assert.equal(r.status, 201);
  const item = r.data.item;
  assert.equal((await post("founder0", `/hq/${hq.id}/items`, { title: "Outsider job", assigneeIds: [(await s.login("builder3@example.com")).user?.id || "0".repeat(24)] })).status, 400, "only team members can be assigned");
  assert.ok((await api("builder1", "/notifications")).data.notifications.some((n) => n.type === "hq_assigned" && n.itemId === item.id));
  assert.equal((await api("builder1", `/hq/${hq.id}/items?mine=1`)).data.items.length, 1);

  assert.equal((await api("builder1", `/hq/${hq.id}/items/${item.id}`, { method: "PATCH", body: { status: "doing" } })).status, 200);
  assert.equal((await api("builder1", `/hq/${hq.id}/items/${item.id}`, { method: "PATCH", body: { title: "Renamed" } })).status, 403, "only the founder edits");
  assert.equal((await post("builder2", `/hq/${hq.id}/items/${item.id}/submit`, { body: "not mine" })).status, 403, "not assigned");
  assert.equal((await post("builder1", `/hq/${hq.id}/items/${item.id}/submit`, { links: ["https://127.0.0.1/admin"] })).status, 400, "private link refused");
  assert.equal((await post("builder1", `/hq/${hq.id}/items/${item.id}/submit`, { files: [{ url: "https://evil.example/x.png", title: "x", kind: "image" }] })).status, 400, "files must be our uploads");

  r = await post("builder1", `/hq/${hq.id}/items/${item.id}/submit`, { body: "**Done.** Hero and signup form.", links: ["https://github.com/rspytech/startsy/pull/12", "https://www.figma.com/design/abc123/Landing"] });
  assert.equal(r.status, 201);
  let detail = await api("founder0", `/hq/${hq.id}/items/${item.id}`);
  assert.equal(detail.data.item.status, "in_review");
  assert.deepEqual(detail.data.submissions[0].attachments.map((a) => a.provider), ["github", "figma"]);
  assert.ok((await api("founder0", "/notifications")).data.notifications.some((n) => n.type === "hq_review"));

  assert.equal((await post("builder1", `/hq/${hq.id}/items/${item.id}/review`, { action: "ship" })).status, 403, "members can't ship");
  assert.equal((await post("founder0", `/hq/${hq.id}/items/${item.id}/review`, { action: "changes" })).status, 400, "changes need a comment");
  assert.equal((await post("founder0", `/hq/${hq.id}/items/${item.id}/review`, { action: "changes", comment: "Make the button bigger" })).data.status, "doing");
  assert.ok((await api("builder1", "/notifications")).data.notifications.some((n) => n.type === "hq_changes"));
  await post("builder1", `/hq/${hq.id}/items/${item.id}/submit`, { body: "Bigger button." });
  assert.equal((await post("founder0", `/hq/${hq.id}/items/${item.id}/review`, { action: "ship" })).data.status, "shipped");

  const log = await api("builder2", `/hq/${hq.id}/shipped`);
  assert.equal(log.data.items[0].title, "Landing page v1");
  const msgs = await api("founder0", `/chats/${hq.chatId}/messages`);
  const lines = msgs.data.messages.map((m) => m.body).join("\n");
  assert.match(lines, /joined as CTO/);
  assert.match(lines, /Build Week 1 goal: Ship the landing page/);
  assert.match(lines, /shipped "Landing page v1"/);
  const rep = await post("founder0", `/hq/${hq.id}/reports`);
  assert.equal(rep.status, 201);
  assert.equal(rep.data.report.data.shipped[0].title, "Landing page v1");
  assert.equal(rep.data.report.data.goalMet, true);
  assert.equal(rep.data.report.data.members.find((m) => m.username === "builder1").shipped, 1);
  const stats = (await api("founder0", `/hq/${hq.id}`)).data.stats;
  assert.deepEqual([stats.shipped, stats.weekShipped, stats.weekTotal], [1, 1, 1]);
});

test("no due date stays no due date (null, empty or left out), and a date can be added and cleared", async () => {
  // Found 2026-12-15: null was turned into 1 January 1970, so undated items showed "Overdue · 1 Jan".
  for (const dueAt of [null, "", undefined]) {
    const r = await post("founder0", `/hq/${hq.id}/items`, { title: `No date ${JSON.stringify(dueAt)}`, ...(dueAt === undefined ? {} : { dueAt }) });
    assert.equal(r.status, 201, `create with dueAt ${JSON.stringify(dueAt)}`);
    assert.equal(r.data.item.dueAt, null, `dueAt ${JSON.stringify(dueAt)} is stored as no date`);
  }
  const when = new Date(Date.now() + 3 * 864e5).toISOString();
  const made = await post("founder0", `/hq/${hq.id}/items`, { title: "With a date", dueAt: when });
  assert.equal(new Date(made.data.item.dueAt).toISOString(), when);
  const id = made.data.item.id;
  const cleared = await api("founder0", `/hq/${hq.id}/items/${id}`, { method: "PATCH", body: { dueAt: null } });
  assert.equal(cleared.status, 200);
  assert.equal(cleared.data.item.dueAt, null, "a date can be cleared");
  assert.equal((await post("founder0", `/hq/${hq.id}/items`, { title: "Bad date", dueAt: "not a date" })).status, 400);
});

test("profile cards: visitors see the public part, team members also see the numbers", async () => {
  const visitor = await s.api("/users/founder0/hq");
  assert.equal(visitor.data.cards[0].hq.name, "Hostel Hub");
  assert.equal(visitor.data.cards[0].viewer, "visitor");
  assert.equal(visitor.data.cards[0].stats, undefined);
  assert.equal(visitor.data.cards[0].hq.chatId, undefined);
  assert.equal(visitor.data.cards[0].shippedCount, 1);
  const member = await api("builder1", "/users/builder1/hq");
  assert.equal(member.data.cards[0].title, "CTO");
  assert.equal(member.data.cards[0].viewer, "member");
  assert.ok(member.data.cards[0].stats);
});

test("removing someone: 403 everywhere and out of the chat within a second (live)", async () => {
  const socket = io(`http://localhost:${PORT}`, { path: "/web/v1/live", auth: { token: t.builder2 }, transports: ["websocket"], reconnection: false });
  const events = [];
  socket.onAny((name, data) => events.push({ name, data, at: Date.now() }));
  await new Promise((res, rej) => { socket.on("connect", res); socket.on("connect_error", rej); });
  const b2 = (await api("founder0", `/hq/${hq.id}`)).data.team.find((m) => m.username === "builder2");
  const start = Date.now();
  assert.equal((await api("founder0", `/hq/${hq.id}/members/${b2.id}`, { method: "DELETE" })).status, 200);
  while (!events.some((e) => e.name === "chat:removed") && Date.now() - start < 1000) await new Promise((r) => setTimeout(r, 20));
  const kicked = events.find((e) => e.name === "chat:removed");
  assert.ok(kicked && kicked.data.chatId === hq.chatId && kicked.at - start < 1000, "told within 1 s");
  socket.close();
  for (const path of [`/hq/${hq.id}`, `/hq/${hq.id}/items`, `/hq/${hq.id}/shipped`]) assert.equal((await api("builder2", path)).status, 403, path);
  assert.equal((await api("builder2", `/chats/${hq.chatId}`)).status, 404, "gone from the chat");
  assert.equal((await api("builder2", `/chats/${hq.chatId}/messages`)).status, 404);
  assert.ok((await api("builder2", "/notifications")).data.notifications.some((n) => n.type === "hq_removed"));
  // leaving works the same way
  const b1 = (await api("builder1", `/hq/${hq.id}`)).data.team.find((m) => m.username === "builder1");
  assert.equal((await api("builder1", `/hq/${hq.id}/members/${b1.id}`, { method: "DELETE" })).status, 200);
  assert.equal((await api("builder1", `/hq/${hq.id}`)).status, 403);
});

test("limits: a builder can be on 3 teams at most", async () => {
  for (const f of ["founder1", "founder2", "founder3"]) {
    const h = (await post(f, "/hq", { name: `Team of ${f}` })).data.hq;
    const token = (await post(f, `/hq/${h.id}/invites`)).data.url.split("/hq/join/")[1];
    assert.equal((await post("builder4", "/hq/join", { token })).status, 200, `team ${f}`);
  }
  const fourth = (await post("founder0", `/hq/${hq.id}/invites`)).data.url.split("/hq/join/")[1];
  const r = await post("builder4", "/hq/join", { token: fourth });
  assert.equal(r.status, 400, "fourth team refused");
  assert.match(r.data.error, /3 teams at most/);
  assert.equal((await post("builder6", "/hq/join", { token: fourth })).data.hq.name, "Hostel Hub", "the link still works for others");
});
