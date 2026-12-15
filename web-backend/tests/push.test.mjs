// Phone notifications for the startsy app (services/push.js, routes/push.js): registering a phone, what is sent
// for follows, comments and chat messages, what is not (upvotes, your own actions), and stopping on log out.
// The test server keeps pushes in memory and shows them at http://localhost:<PORT+1>/pushes.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";

const PORT = 5360;
let s;
const t = {};
const PHONE_A = "ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]";
const PHONE_B = "ExponentPushToken[bbbbbbbbbbbbbbbbbbbbbb]";
before(async () => {
  s = await startServer({ port: PORT });
  for (const u of ["founder0", "founder1", "builder1"]) t[u] = (await s.login(`${u}@example.com`)).accessToken;
});
after(() => s?.stop());

const api = (who, path, opts = {}) => s.api(path, { ...opts, token: who ? t[who] : undefined });
const post = (who, path, body) => api(who, path, { method: "POST", body: body || {} });
const pushes = async () => (await (await fetch(`http://localhost:${PORT + 1}/pushes`)).json()).pushes;
const settle = () => new Promise((r) => setTimeout(r, 300)); // pushes are sent after the answer
const to = async (token) => (await pushes()).filter((p) => p.to === token);

test("registering: only real Expo tokens, a token belongs to one account, needs a login", async () => {
  assert.equal((await post(null, "/me/push-token", { token: PHONE_A })).status, 401);
  assert.equal((await post("founder0", "/me/push-token", { token: "hello" })).status, 400);
  assert.equal((await post("founder0", "/me/push-token", { token: PHONE_A })).status, 200);
  assert.equal((await post("founder1", "/me/push-token", { token: PHONE_B })).status, 200);
  // The same phone logs in to another account: it moves there.
  assert.equal((await post("builder1", "/me/push-token", { token: PHONE_A })).status, 200);
  assert.equal((await post("founder0", "/me/push-token", { token: PHONE_A })).status, 200);
  const me = await api("founder0", "/me");
  assert.equal(me.data.user.pushTokens, undefined, "tokens are never sent out");
});

test("a new follower and a comment reach the phone; upvotes and your own actions do not", async () => {
  const before = (await to(PHONE_A)).length;
  await post("founder1", "/users/founder0/follow");
  await settle();
  let mine = (await to(PHONE_A)).slice(before);
  assert.equal(mine.length, 1);
  assert.match(mine[0].title, /started following you/);
  assert.equal(mine[0].data.kind, "notification");
  assert.equal(mine[0].data.username, "founder1");

  const p = await post("founder0", "/posts", { type: "post", body: "Looking for a designer for my campus app." });
  assert.equal(p.status, 201);
  const id = p.data.post.id;
  await post("founder1", `/posts/${id}/vote`);
  await post("founder0", `/posts/${id}/comments`, { body: "Commenting on my own post" });
  await post("founder1", `/posts/${id}/comments`, { body: "I can help with the design" });
  await settle();
  mine = (await to(PHONE_A)).slice(before + 1);
  assert.equal(mine.length, 1, "only the other person's comment, not the upvote or my own comment");
  assert.match(mine[0].title, /commented on your post/);
  assert.equal(mine[0].data.postId, id);
  assert.equal(mine[0].body, "Looking for a designer for my campus app.");
});

test("a chat message reaches the other person's phone, not the sender's", async () => {
  await post("founder0", "/users/founder1/follow"); // mutual follows can message
  const chat = await post("founder0", "/chats/direct", { username: "founder1" });
  assert.equal(chat.status, 200);
  const beforeA = (await to(PHONE_A)).length;
  const beforeB = (await to(PHONE_B)).length;
  assert.equal((await post("founder0", `/chats/${chat.data.chat.id}/messages`, { body: "Hi, free to talk tomorrow?" })).status, 201);
  await settle();
  const got = (await to(PHONE_B)).slice(beforeB);
  assert.equal(got.length, 1);
  assert.equal(got[0].body, "Hi, free to talk tomorrow?");
  assert.deepEqual(got[0].data, { kind: "message", chatId: chat.data.chat.id });
  assert.equal((await to(PHONE_A)).length, beforeA, "the sender's phone gets nothing");
});

test("after log out the phone gets nothing", async () => {
  assert.equal((await api("founder1", "/me/push-token", { method: "DELETE", body: { token: PHONE_B } })).status, 200);
  const before = (await to(PHONE_B)).length;
  await api("founder0", "/users/founder1/follow", { method: "DELETE" });
  await post("founder0", "/users/founder1/follow");
  await settle();
  assert.equal((await to(PHONE_B)).length, before);
});
