// Admin control over members and the beta feedback (2026-12-20).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";

const PORT = 5390;
let s, owner;
before(async () => {
  s = await startServer({ port: PORT });
  owner = await s.login("rajaschaudhari9@gmail.com");
});
after(() => s?.stop());
const as = (who) => (p, method = "GET", body) => s.api(p, { method, body, token: who.accessToken });
const find = async (email) => (await as(owner)(`/admin/users?q=${encodeURIComponent(email)}`)).data.users[0];

test("owner makes an admin; that admin can manage members but not admins, roles, deletion or emails", async () => {
  const o = as(owner);
  const target = await find("founder1@example.com");
  const helper = await s.login("founder1@example.com");
  const a = as(helper);
  assert.equal((await a("/admin/metrics")).status, 403);
  assert.equal((await a(`/admin/users/${target.id}/admin`, "POST", { admin: true })).status, 403, "can't promote yourself");
  assert.equal((await a("/me", "PATCH", { adminRole: true })).status, 400, "not a profile field");
  assert.equal((await o(`/admin/users/${target.id}/admin`, "POST", { admin: true })).data.isAdmin, true);

  assert.equal((await a("/admin/metrics")).status, 200, "works at once");
  const me = (await a("/me")).data.user;
  assert.deepEqual([me.isAdmin, me.isOwner], [true, false]);
  const other = await find("builder1@example.com");
  const boss = await find("rajaschaudhari9@gmail.com");
  assert.equal((await a(`/admin/users/${other.id}/admin`, "POST", { admin: true })).status, 403);
  assert.equal((await a(`/admin/users/${other.id}`, "DELETE", { confirm: "builder1@example.com" })).status, 403);
  assert.equal((await a("/admin/emails")).status, 403);
  for (const [p, m, b] of [["/ban", "POST", { banned: true }], ["/signout", "POST"], ["", "PATCH", { name: "X" }], ["/admin", "POST", { admin: false }]]) {
    assert.equal((await a(`/admin/users/${boss.id}${p}`, m, b)).status, 403, `the owner is safe: ${m} ${p}`);
    assert.equal((await o(`/admin/users/${boss.id}${p}`, m, b)).status, 400, `not yourself: ${m} ${p}`);
  }
  // a second admin is off limits to the first
  await o(`/admin/users/${other.id}/admin`, "POST", { admin: true });
  assert.equal((await a(`/admin/users/${other.id}/ban`, "POST", { banned: true })).status, 403);
  assert.deepEqual((await o("/admin/users?filter=admin")).data.users.map((u) => u.email).sort(), ["builder1@example.com", "founder1@example.com", "rajaschaudhari9@gmail.com"]);
  for (const id of [target.id, other.id]) await o(`/admin/users/${id}/admin`, "POST", { admin: false });
  assert.equal((await a("/admin/metrics")).status, 403, "taken away at once");
});

test("see a member, edit the profile, suspend, sign out", async () => {
  const o = as(owner);
  const u = await find("builder2@example.com");
  const d = (await o(`/admin/users/${u.id}`)).data;
  assert.equal(d.user.email, "builder2@example.com");
  assert.ok("posts" in d.stats && Array.isArray(d.recent) && !JSON.stringify(d).includes("passwordHash"));
  assert.equal((await o(`/admin/users/${u.id}`, "PATCH", { name: "New Name", city: "Pune" })).data.user.city, "Pune");
  assert.equal((await o(`/admin/users/${u.id}`, "PATCH", { username: "founder1" })).status, 409);
  assert.equal((await o(`/admin/users/${u.id}`, "PATCH", { email: "x@y.z" })).status, 400);

  const them = await s.login("builder2@example.com");
  await o(`/admin/users/${u.id}/signout`, "POST");
  assert.equal((await s.api("/auth/refresh", { method: "POST", body: { refreshToken: them.refreshToken } })).status, 401);
  await o(`/admin/users/${u.id}/ban`, "POST", { banned: true });
  assert.equal((await as(them)("/me")).status, 401);
  assert.equal((await o("/admin/users?filter=suspended")).data.total, 1);
  await o(`/admin/users/${u.id}/ban`, "POST", { banned: false });
  assert.ok((await s.login("builder2@example.com")).accessToken);
});

test("delete a member: posts, follows and counts go, the HQ passes on, the email is free again", async () => {
  const o = as(owner);
  const gone = await s.login("founder3@example.com");
  const mate = await s.login("builder3@example.com");
  const g = as(gone);
  const m = as(mate);
  const u = await find("founder3@example.com");
  const post = (await m("/posts", "POST", { type: "post", body: "Hello from a mate" })).data.post;
  await g(`/posts/${post.id}/vote`, "POST");
  await g(`/posts/${post.id}/comments`, "POST", { body: "Nice" });
  await g("/users/builder3/follow", "POST");
  const mine = (await g("/posts", "POST", { type: "post", body: "To be deleted" })).data.post;
  const hq = (await g("/hq", "POST", { name: "Passing On" })).data.hq;
  assert.ok(hq?.id, "HQ made");
  assert.ok((await g(`/hq/${hq.id}/members`, "POST", { username: "builder3" })).status < 300);
  assert.equal((await m(`/hq/${hq.id}/accept`, "POST")).status, 200);

  assert.equal((await o(`/admin/users/${u.id}`, "DELETE", { confirm: "wrong" })).status, 400);
  const del = await o(`/admin/users/${u.id}`, "DELETE", { confirm: "Founder3@example.com" });
  assert.equal(del.status, 200, JSON.stringify(del.data));

  assert.equal((await g("/me")).status, 401);
  assert.equal((await o(`/admin/users/${u.id}`)).status, 404);
  assert.equal((await o("/admin/users?q=founder3")).data.total, 0);
  assert.equal((await m(`/posts/${mine.id}`)).status, 404);
  const after = (await m(`/posts/${post.id}`)).data.post;
  assert.deepEqual([after.upvoteCount, after.commentCount], [0, 0]);
  const passed = await m(`/hq/${hq.id}`);
  assert.equal(passed.status, 200);
  assert.match(JSON.stringify(passed.data), /"owner"/, "the teammate now runs it");
  assert.equal((await s.api("/auth/login", { method: "POST", body: { email: "founder3@example.com", password: "Test@12345" } })).status, 401);
  assert.equal((await s.api("/auth/start", { method: "POST", body: { email: "founder3@example.com" } })).status, 200);
  assert.ok(await s.code("founder3@example.com"), "can join again");
});

test("feedback: only listed choices, optional text; admins see it and resolve it", async () => {
  const o = as(owner);
  const m = as(await s.login("builder4@example.com"));
  assert.equal((await s.api("/feedback", { method: "POST", body: { kind: "issue", area: "feed", detail: "photo" } })).status, 401);
  const opts = (await m("/feedback/options")).data.options;
  assert.ok(opts.issue.length >= 5 && opts.suggestion[0].details.length >= 4);
  assert.equal((await m("/feedback", "POST", { kind: "issue", area: "feed", detail: "photo" })).status, 201, "text is optional");
  assert.equal((await m("/feedback", "POST", { kind: "suggestion", area: "hq", detail: "new_feature", text: "A <b>calendar</b>", device: "phone" })).status, 201);
  for (const bad of [{ kind: "rant", area: "feed", detail: "photo" }, { kind: "issue", area: "feed", detail: "no_code" }, { kind: "issue", area: "feed" }, { kind: "issue", area: "feed", detail: "photo", text: "x".repeat(1501) }])
    assert.equal((await m("/feedback", "POST", bad)).status, 400);
  assert.equal((await m("/admin/feedback")).status, 403);

  const list = (await o("/admin/feedback")).data;
  assert.equal(list.counts.open, 2);
  assert.equal((await o("/admin/metrics")).data.openFeedback, 2);
  const issue = list.feedback.find((f) => f.kind === "issue");
  assert.equal(issue.detail, "A photo won't upload or looks wrong");
  assert.equal(issue.user.username, "builder4");
  assert.equal(list.feedback.find((f) => f.kind === "suggestion").text, "A calendar");
  await o(`/admin/feedback/${issue.id}/status`, "POST", { status: "resolved" });
  const done = (await o("/admin/feedback?status=resolved")).data;
  assert.deepEqual([done.counts.open, done.feedback.length, done.feedback[0].id], [1, 1, issue.id]);
  await o(`/admin/feedback/${issue.id}/status`, "POST", { status: "open" });
  assert.equal((await o("/admin/feedback?kind=issue")).data.feedback.length, 1);
});
