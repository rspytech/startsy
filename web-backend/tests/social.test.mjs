// Tests for following, blocking and chat (node --test). Own server on port 5330 with a fresh in-memory database.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { io } from "socket.io-client";
import { startServer } from "./helpers.mjs";

let s;
const t = {};
before(async () => {
  s = await startServer({ port: 5330 });
  for (const n of ["founder0", "founder1", "founder2", "founder3", "builder0", "builder1", "builder2", "builder3", "builder4"])
    t[n] = (await s.login(`${n}@example.com`)).accessToken;
  t.admin = (await s.login("rajaschaudhari9@gmail.com")).accessToken;
});
after(() => s?.stop());

const follow = (a, b) => s.api(`/users/${b}/follow`, { method: "POST", token: t[a] });
const mutual = async (a, b) => { await follow(a, b); await follow(b, a); };

// Opens a live connection as `who` and collects every event it receives.
function live(who, token = t[who]) {
  const events = [];
  const socket = io("http://localhost:5330", { path: "/web/v1/live", auth: { token }, transports: ["websocket"], reconnection: false });
  socket.onAny((name, data) => events.push({ name, data }));
  const ready = new Promise((resolve, reject) => {
    socket.on("connect", resolve);
    socket.on("connect_error", reject);
  });
  const waitFor = async (pred, ms = 5000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const e = events.find(pred);
      if (e) return e;
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error("no matching live event; got " + JSON.stringify(events.map((e) => e.name)));
  };
  return { socket, events, ready, waitFor };
}

test("follow, unfollow, counts, notification, followers list, Following feed", async () => {
  assert.equal((await follow("founder0", "founder0")).status, 400, "can't follow yourself");
  assert.equal((await s.api("/users/nobodyhere/follow", { method: "POST", token: t.founder0 })).status, 404);
  let r = await follow("founder0", "founder1");
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.social, { followerCount: 1, followingCount: 0, viewerFollows: true, followsViewer: false, viewerBlocked: false, canMessage: false });
  assert.equal((await follow("founder0", "founder1")).status, 200, "double click is fine");
  r = await s.api("/users/founder1", { token: t.founder1 });
  assert.deepEqual(r.data.social, { followerCount: 1, followingCount: 0 }, "own profile: just counts");
  const n = await s.api("/notifications", { token: t.founder1 });
  assert.equal(n.data.notifications[0].type, "follow");
  assert.equal(n.data.notifications[0].actor.username, "founder0");
  r = await s.api("/users/founder1/followers", { token: t.founder2 });
  assert.deepEqual(r.data.users.map((u) => u.username), ["founder0"]);
  assert.equal(r.data.users[0].email, undefined, "no emails in lists");
  r = await s.api("/users/founder0/following", { token: t.founder2 });
  assert.deepEqual(r.data.users.map((u) => u.username), ["founder1"]);

  // Following feed: only posts by people founder0 follows, never anonymous ones.
  await s.api("/posts", { method: "POST", token: t.founder1, body: { type: "post", body: "From founder1 for followers" } });
  await s.api("/posts", { method: "POST", token: t.founder1, body: { type: "question", title: "Anonymous from founder1?", anonymous: true } });
  r = await s.api("/posts?following=1", { token: t.founder0 });
  assert.ok(r.data.posts.length > 0);
  assert.ok(r.data.posts.every((p) => p.author?.username === "founder1"), "only followed authors");
  assert.ok(!r.data.posts.some((p) => p.anonymous), "no anonymous posts");
  assert.equal((await s.api("/posts?following=1", { token: t.founder3 })).data.posts.length, 0, "following nobody: empty");

  r = await s.api("/users/founder1/follow", { method: "DELETE", token: t.founder0 });
  assert.equal(r.data.social.followerCount, 0);
  await follow("founder0", "founder1");
  assert.equal((await s.api("/notifications", { token: t.founder1 })).data.notifications.filter((x) => x.type === "follow").length, 1, "re-follow does not notify twice");
});

test("one-to-one chat needs a mutual follow; live delivery; unread and read", async () => {
  let r = await s.api("/chats/direct", { method: "POST", token: t.founder2, body: { username: "founder3" } });
  assert.equal(r.status, 403, "not following each other");
  await follow("founder2", "founder3");
  assert.equal((await s.api("/chats/direct", { method: "POST", token: t.founder2, body: { username: "founder3" } })).status, 403, "one-way is not enough");
  await follow("founder3", "founder2");
  assert.equal((await s.api("/users/founder3", { token: t.founder2 })).data.social.canMessage, true);
  assert.deepEqual((await s.api("/me/contacts", { token: t.founder2 })).data.users.map((u) => u.username), ["founder3"]);

  r = await s.api("/chats/direct", { method: "POST", token: t.founder2, body: { username: "founder3" } });
  assert.equal(r.status, 200);
  const chatId = r.data.chat.id;
  assert.equal(r.data.chat.name, "Test Founder 3");
  const again = await s.api("/chats/direct", { method: "POST", token: t.founder3, body: { username: "founder2" } });
  assert.equal(again.data.chat.id, chatId, "one chat per pair");

  const l3 = live("founder3");
  await l3.ready;
  r = await s.api(`/chats/${chatId}/messages`, { method: "POST", token: t.founder2, body: { body: "Hi <b>there</b>" } });
  assert.equal(r.status, 201);
  assert.equal(r.data.message.body, "Hi there", "HTML dropped");
  assert.equal(r.data.message.isMine, true);
  const ev = await l3.waitFor((e) => e.name === "message");
  assert.equal(ev.data.chatId, chatId);
  assert.equal(ev.data.message.body, "Hi there");
  assert.equal(ev.data.message.isMine, false, "shaped for the receiver");
  l3.socket.close();

  assert.equal((await s.api(`/chats/${chatId}/messages`, { method: "POST", token: t.founder2, body: { body: "   " } })).status, 400, "empty refused");
  assert.equal((await s.api(`/chats/${chatId}/messages`, { method: "POST", token: t.founder2, body: { body: "x".repeat(2001) } })).status, 400, "too long refused");

  assert.equal((await s.api("/chats/unread", { token: t.founder3 })).data.unread, 1);
  assert.equal((await s.api("/chats/unread", { token: t.founder2 })).data.unread, 0, "own message is not unread");
  r = await s.api("/chats", { token: t.founder3 });
  assert.equal(r.data.chats[0].lastMessage.body, "Hi there");
  assert.equal(r.data.chats[0].unread, true);
  await s.api(`/chats/${chatId}/read`, { method: "POST", token: t.founder3 });
  assert.equal((await s.api("/chats/unread", { token: t.founder3 })).data.unread, 0);

  // Outsiders can't see or post.
  assert.equal((await s.api(`/chats/${chatId}`, { token: t.founder0 })).status, 404);
  assert.equal((await s.api(`/chats/${chatId}/messages`, { token: t.founder0 })).status, 404);
  assert.equal((await s.api(`/chats/${chatId}/messages`, { method: "POST", token: t.founder0, body: { body: "hi" } })).status, 404);

  // Paging back and catching up.
  for (let i = 0; i < 45; i++) await s.api(`/chats/${chatId}/messages`, { method: "POST", token: t.founder3, body: { body: `m${i}` } });
  r = await s.api(`/chats/${chatId}/messages`, { token: t.founder2 });
  assert.equal(r.data.messages.length, 40);
  assert.equal(r.data.hasMore, true);
  assert.equal(r.data.messages.at(-1).body, "m44", "newest last");
  const older = await s.api(`/chats/${chatId}/messages?before=${r.data.messages[0].id}`, { token: t.founder2 });
  assert.equal(older.data.hasMore, false);
  assert.equal(older.data.messages[0].body, "Hi there");
  const newer = await s.api(`/chats/${chatId}/messages?after=${r.data.messages.at(-3).id}`, { token: t.founder2 });
  assert.deepEqual(newer.data.messages.map((m) => m.body), ["m43", "m44"]);

  // Unfollowing stops new messages; the chat stays readable.
  await s.api("/users/founder2/follow", { method: "DELETE", token: t.founder3 });
  assert.equal((await s.api(`/chats/${chatId}/messages`, { method: "POST", token: t.founder2, body: { body: "still there?" } })).status, 403);
  assert.equal((await s.api(`/chats/${chatId}`, { token: t.founder2 })).data.chat.canSend, false);
  assert.equal((await s.api(`/chats/${chatId}/messages`, { token: t.founder2 })).status, 200);
});

test("live connection needs a valid login", async () => {
  await assert.rejects(live("x", "garbage").ready);
  await assert.rejects(live("x", "").ready);
});

test("groups: create, rename, add, remove, leave, owner hand-over", async () => {
  await mutual("builder0", "builder1");
  await mutual("builder0", "builder2");
  await mutual("builder0", "builder3");
  let r = await s.api("/chats/groups", { method: "POST", token: t.builder0, body: { name: "Hackathon team", usernames: ["builder1", "builder4"] } });
  assert.equal(r.status, 400, "builder4 is not a mutual follow");
  assert.match(r.data.error, /follow each other/);
  assert.equal((await s.api("/chats/groups", { method: "POST", token: t.builder0, body: { name: "", usernames: ["builder1"] } })).status, 400, "needs a name");
  assert.equal((await s.api("/chats/groups", { method: "POST", token: t.builder0, body: { name: "Solo", usernames: [] } })).status, 400, "needs someone");

  const l1 = live("builder1");
  await l1.ready;
  r = await s.api("/chats/groups", { method: "POST", token: t.builder0, body: { name: "Hackathon <i>team</i>", usernames: ["builder1", "builder2"] } });
  assert.equal(r.status, 201);
  const g = r.data.chat;
  assert.equal(g.name, "Hackathon team");
  assert.equal(g.isOwner, true);
  assert.equal(g.members.length, 3);
  await l1.waitFor((e) => e.name === "chat" && e.data.chat.id === g.id);
  const sys = await l1.waitFor((e) => e.name === "message" && e.data.chatId === g.id);
  assert.equal(sys.data.message.kind, "system");
  assert.match(sys.data.message.body, /created the group/);

  // Any member (even not mutual with others) can talk in the group.
  r = await s.api(`/chats/${g.id}/messages`, { method: "POST", token: t.builder1, body: { body: "Hello team" } });
  assert.equal(r.status, 201);
  assert.equal((await s.api(`/chats/${g.id}`, { method: "PATCH", token: t.builder1, body: { name: "Mine now" } })).status, 403, "only the owner renames");
  r = await s.api(`/chats/${g.id}`, { method: "PATCH", token: t.builder0, body: { name: "Team Rocket" } });
  assert.equal(r.data.chat.name, "Team Rocket");
  assert.equal((await s.api(`/chats/${g.id}/members`, { method: "POST", token: t.builder1, body: { usernames: ["builder3"] } })).status, 403, "only the owner adds");
  r = await s.api(`/chats/${g.id}/members`, { method: "POST", token: t.builder0, body: { usernames: ["builder3"] } });
  assert.equal(r.data.chat.members.length, 4);
  // A new member sees messages from when they joined, not before.
  const seen = (await s.api(`/chats/${g.id}/messages`, { token: t.builder3 })).data.messages.map((m) => m.body);
  assert.ok(!seen.includes("Hello team"));
  assert.ok(seen.some((b) => /added/.test(b)));

  assert.equal((await s.api(`/chats/${g.id}/members/builder0`, { method: "DELETE", token: t.builder1 })).status, 403, "members can't remove others");
  r = await s.api(`/chats/${g.id}/members/builder2`, { method: "DELETE", token: t.builder0 });
  assert.equal(r.status, 200);
  assert.equal((await s.api(`/chats/${g.id}`, { token: t.builder2 })).status, 404, "removed: chat gone");
  assert.ok(!(await s.api("/chats", { token: t.builder2 })).data.chats.some((c) => c.id === g.id));

  await l1.waitFor((e) => e.name === "message" && /removed/.test(e.data.message.body));
  l1.socket.close();

  // The owner leaves: the longest-standing member (builder1) becomes owner.
  r = await s.api(`/chats/${g.id}/members/builder0`, { method: "DELETE", token: t.builder0 });
  assert.equal(r.status, 200);
  r = await s.api(`/chats/${g.id}`, { token: t.builder1 });
  assert.equal(r.data.chat.isOwner, true);
  assert.equal(r.data.chat.members.length, 2);
  assert.equal((await s.api(`/chats/${g.id}/members/builder3`, { method: "DELETE", token: t.builder3 })).status, 200, "anyone can leave");
});

test("delete own message, report a message, admin removes it", async () => {
  await mutual("founder0", "founder2");
  const chatId = (await s.api("/chats/direct", { method: "POST", token: t.founder0, body: { username: "founder2" } })).data.chat.id;
  const mine = (await s.api(`/chats/${chatId}/messages`, { method: "POST", token: t.founder0, body: { body: "oops wrong chat" } })).data.message;
  assert.equal((await s.api(`/messages/${mine.id}`, { method: "DELETE", token: t.founder2 })).status, 403, "not your message");
  assert.equal((await s.api(`/messages/${mine.id}`, { method: "DELETE", token: t.founder0 })).status, 200);
  let msgs = (await s.api(`/chats/${chatId}/messages`, { token: t.founder2 })).data.messages;
  const gone = msgs.find((m) => m.id === mine.id);
  assert.equal(gone.status, "deleted");
  assert.equal(gone.body, "", "deleted text is not sent");
  assert.equal((await s.api("/chats", { token: t.founder2 })).data.chats.find((c) => c.id === chatId).lastMessage.kind, "deleted");

  const rude = (await s.api(`/chats/${chatId}/messages`, { method: "POST", token: t.founder0, body: { body: "rude words" } })).data.message;
  assert.equal((await s.api("/reports", { method: "POST", token: t.founder0, body: { targetType: "message", targetId: rude.id } })).status, 400, "not your own");
  assert.equal((await s.api("/reports", { method: "POST", token: t.builder1, body: { targetType: "message", targetId: rude.id } })).status, 404, "only chat members");
  assert.equal((await s.api("/reports", { method: "POST", token: t.founder2, body: { targetType: "message", targetId: rude.id, reason: "rude" } })).status, 201);
  assert.equal((await s.api("/reports", { method: "POST", token: t.founder2, body: { targetType: "message", targetId: rude.id } })).data.alreadyReported, true);

  const q = await s.api("/admin/queue", { token: t.admin });
  const item = q.data.messages.find((m) => m.id === rude.id);
  assert.equal(item.body, "rude words");
  assert.equal(item.author.username, "founder0");
  assert.deepEqual(item.reports, ["rude"]);
  assert.equal((await s.api(`/admin/messages/${rude.id}/status`, { method: "POST", token: t.founder2, body: { status: "removed" } })).status, 403, "admins only");
  assert.equal((await s.api(`/admin/messages/${rude.id}/status`, { method: "POST", token: t.admin, body: { status: "removed" } })).status, 200);
  msgs = (await s.api(`/chats/${chatId}/messages`, { token: t.founder2 })).data.messages;
  assert.equal(msgs.find((m) => m.id === rude.id).status, "removed");
  assert.equal(msgs.find((m) => m.id === rude.id).body, "");
  assert.ok(!(await s.api("/admin/queue", { token: t.admin })).data.messages.some((m) => m.id === rude.id), "report closed");
  assert.equal((await s.api(`/admin/messages/${mine.id}/status`, { method: "POST", token: t.admin, body: { status: "visible" } })).status, 404, "a message its sender deleted stays deleted");
});

test("blocking ends follows and messaging, both ways", async () => {
  await mutual("founder1", "founder3");
  const chatId = (await s.api("/chats/direct", { method: "POST", token: t.founder1, body: { username: "founder3" } })).data.chat.id;
  let r = await s.api("/users/founder3/block", { method: "POST", token: t.founder1 });
  assert.equal(r.status, 200);
  assert.equal(r.data.social.viewerBlocked, true);
  assert.equal(r.data.social.viewerFollows, false, "follows removed");
  assert.equal((await follow("founder3", "founder1")).status, 403, "blocked person can't follow");
  assert.equal((await follow("founder1", "founder3")).status, 403, "blocker can't follow either until unblocking");
  assert.equal((await s.api(`/chats/${chatId}/messages`, { method: "POST", token: t.founder3, body: { body: "hello?" } })).status, 403);
  assert.ok(!(await s.api("/me/contacts", { token: t.founder3 })).data.users.some((u) => u.username === "founder1"));
  r = await s.api("/users/founder1", { token: t.founder3 });
  assert.equal(r.data.social.canMessage, false);
  assert.equal(r.data.social.viewerBlocked, false, "the blocked person is not told");
  r = await s.api("/users/founder3/block", { method: "DELETE", token: t.founder1 });
  assert.equal(r.data.social.viewerBlocked, false);
  assert.equal((await follow("founder1", "founder3")).status, 200, "after unblocking, following works again");
});

test("a ban closes the person's live connections", async () => {
  const token = (await s.login("builder9@example.com")).accessToken;
  const l = live("builder9", token);
  await l.ready;
  const closed = new Promise((resolve) => l.socket.on("disconnect", resolve));
  const users = (await s.api("/admin/users?q=builder9", { token: t.admin })).data.users;
  await s.api(`/admin/users/${users[0].id}/ban`, { method: "POST", token: t.admin, body: { banned: true } });
  await closed;
  await assert.rejects(live("builder9", token).ready, "and cannot reconnect");
});
