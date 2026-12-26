// The short-term memory (services/cache.js) must never show old news, limits count people rather than shared
// addresses, and the app's update notice.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";

let s, a, b, owner;
before(async () => {
  s = await startServer({ port: 5420, env: { RATE_LIMIT_PER_MIN: "120" } });
  [a, b, owner] = await Promise.all(["founder1@example.com", "builder1@example.com", "rajaschaudhari9@gmail.com"].map(async (e) => (await s.login(e)).accessToken));
});
after(() => s?.stop());
const get = async (p, token) => (await s.api(p, { token })).data;
const send = (method, p, token, body) => s.api(p, { method, token, body });

test("changes show at once to everyone", async () => {
  await Promise.all([get("/posts", a), get("/posts", b), get("/posts/waiting", b)]);
  const post = (await send("POST", "/posts", a, { type: "question", title: "Is this shown right away?" })).data.post;
  assert.equal((await get("/posts", b)).posts[0].id, post.id);
  assert.ok((await get("/posts/waiting", b)).posts.some((p) => p.id === post.id));
  assert.ok(!(await get("/posts/waiting", a)).posts.some((p) => p.id === post.id), "never your own");

  await send("POST", `/posts/${post.id}/vote`, b);
  const seen = async (t) => (await get("/posts", t)).posts.find((p) => p.id === post.id);
  assert.deepEqual([(await seen(b)).upvoteCount, (await seen(b)).viewerVoted, (await seen(a)).viewerVoted], [1, true, false]);

  await send("PATCH", "/me", a, { name: "New Name" });
  assert.equal((await get("/me", a)).user.name, "New Name");
  assert.equal((await seen(b)).author.name, "New Name");

  await send("DELETE", `/posts/${post.id}`, a);
  assert.equal(await seen(b), undefined);
});

test("a block and a suspension work at once", async () => {
  const c = await s.login("builder2@example.com");
  const post = (await send("POST", "/posts", c.accessToken, { type: "question", title: "Anyone in Pune this week?" })).data.post;
  assert.ok((await get("/posts/waiting", b)).posts.some((p) => p.id === post.id));
  await send("POST", "/users/builder2/block", b);
  assert.ok(!(await get("/posts/waiting", b)).posts.some((p) => p.id === post.id));
  const id = (await get("/admin/users?q=builder2", owner)).users[0].id;
  assert.equal((await s.api("/me", { token: c.accessToken })).status, 200);
  assert.equal((await send("POST", `/admin/users/${id}/ban`, owner, { banned: true })).status, 200);
  assert.equal((await s.api("/me", { token: c.accessToken })).status, 401);
  await send("POST", `/admin/users/${id}/ban`, owner, { banned: false });
  assert.equal((await s.api("/me", { token: c.accessToken })).status, 200);
});

test("the unread number matches the list", async () => {
  const me = (await s.login("builder1@example.com")).accessToken;
  const list = await get("/notifications", me);
  assert.equal((await get("/notifications/unread", me)).unread, list.unread);
  assert.equal((await s.api("/notifications/unread")).status, 401);
});

test("the app's update notice: the owner sets it, anyone can read it", async () => {
  assert.equal((await get("/app/version")).version, "");
  const update = { version: "1.1.0", url: "https://example.com/startsy.apk", notes: "Faster feed\n<b>New login</b>" };
  assert.equal((await send("PUT", "/admin/app", a, update)).status, 403);
  for (const bad of [{ version: "newest" }, { url: "http://example.com/a.apk" }, { url: "javascript:alert(1)" }, { url: "" }]) assert.equal((await send("PUT", "/admin/app", owner, { ...update, ...bad })).status, 400);
  assert.equal((await send("PUT", "/admin/app", owner, update)).status, 200);
  const now = await get("/app/version");
  assert.deepEqual([now.version, now.url, now.notes], ["1.1.0", update.url, "Faster feed\nNew login"]);
  await send("PUT", "/admin/app", owner, { version: "", url: "", notes: "" });
  assert.equal((await get("/app/version")).version, "");
});

test("one busy person does not use up the limit of others on the same network", async () => {
  const busy = (await s.login("founder3@example.com")).accessToken;
  const answers = await Promise.all(Array.from({ length: 130 }, () => s.api("/me", { token: busy })));
  assert.ok(answers.some((x) => x.status === 429));
  assert.equal((await s.api("/me", { token: a })).status, 200);
  assert.equal((await s.api("/topics")).status, 200);
});

test("the Community page in one answer says the same as its parts", async () => {
  const home = await get("/home?checklist=1", a);
  const [feed, pinned, topics, waiting, suggested, checklist, notes, chats, fBoard, bBoard, world] = await Promise.all(
    ["/posts", "/posts/pinned", "/topics", "/posts/waiting", "/users/suggested", "/me/checklist", "/notifications/unread", "/chats/unread", "/play/board?track=founder", "/play/board?track=builder", "/world/card"].map((p) => get(p, a))
  );
  const leaders = { founder: fBoard.top.slice(0, 3), builder: bBoard.top.slice(0, 3) };
  assert.deepEqual(home, { feed, pinned, topics, waiting, suggested, checklist, leaders, world, unread: { notifications: notes.unread, chats: chats.unread } });
  assert.deepEqual(await get("/me/unread", a), home.unread);
  const questions = await get("/home?type=question", a);
  assert.ok(questions.feed.posts.length && questions.feed.posts.every((p) => p.type === "question"));
  assert.equal(questions.checklist, undefined);
  assert.equal((await s.api("/home")).status, 401);
  assert.equal((await s.api("/me/unread")).status, 401);
});

test("whoever comes back gets everything about them in one call, and it is what the parts say", async () => {
  const [me, friend] = await Promise.all(["founder8@example.com", "builder8@example.com"].map(async (e) => (await s.login(e)).accessToken));
  await send("POST", "/users/builder8/follow", me);
  await send("POST", "/users/founder8/follow", friend);
  await send("POST", "/users/builder7/follow", me);
  await send("POST", "/users/builder9/block", me);
  const theirs = (await send("POST", "/posts", friend, { type: "question", title: "Who fixes sewing machines in Pune?" })).data.post;
  await send("POST", `/posts/${theirs.id}/vote`, me);
  const mine = (await send("POST", "/posts", me, { type: "question", title: "Is it worth renting a shop?" })).data.post;
  await send("POST", `/posts/${mine.id}/comments`, friend, { body: "Try a stall first." });
  const chat = (await send("POST", "/chats/direct", friend, { username: "founder8" })).data.chat;
  assert.equal((await send("POST", `/chats/${chat.id}/messages`, friend, { body: "Are you free on Sunday?" })).status, 201);
  assert.equal((await send("POST", "/world/start", me, { sid: "phone1", biz: "kitchen", name: "Sunday Chai", city: "pune", hue: 1 })).status, 200);
  const parts = ["/home?checklist=1", "/posts?following=1", "/me", "/me/unread", "/users/suggested", "/posts/waiting", "/world/card"], look = () => Promise.all(parts.map((p) => get(p, me)));
  await look();
  const now = await look();
  assert.ok(now[0].feed.posts.find((p) => p.id === theirs.id).viewerVoted && !now[0].feed.posts.find((p) => p.id === mine.id).viewerVoted);
  assert.deepEqual([now[1].posts.length > 0, now[3].chats, now[3].notifications > 0, now[6].mine.name], [true, 1, true, "Sunday Chai"]);
  assert.ok(!now[4].people.some((u) => ["builder7", "builder8", "builder9"].includes(u.username)));
  await fetch("http://localhost:5421/forget");
  assert.deepEqual(await look(), now);
});

test("signing in brings your own profile along, and only yours", async () => {
  const session = await s.login("builder3@example.com");
  const me = (await get("/me", session.accessToken)).user;
  assert.deepEqual(session.user, me);
  const again = (await send("POST", "/auth/refresh", undefined, { refreshToken: session.refreshToken })).data;
  assert.deepEqual(again.user, me);
  assert.ok(!JSON.stringify(again).includes("passwordHash"));
  assert.equal((await s.login("rajaschaudhari9@gmail.com")).user.isAdmin, true);
});
