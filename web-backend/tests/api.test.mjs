// Integration tests for the website's server (node --test). Each run uses a fresh in-memory database.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";

let s;
before(async () => { s = await startServer({ port: 5310 }); });
after(() => s?.stop());

const ADMIN = "rajaschaudhari9@gmail.com";

test("sign-up: email -> code -> password -> profile", async () => {
  const email = "newfounder@example.com";
  let r = await s.api("/auth/start", { method: "POST", body: { email } });
  assert.equal(r.status, 200);
  const code = await s.code(email);
  assert.match(code, /^\d{6}$/);
  r = await s.api("/auth/verify", { method: "POST", body: { email, code: code === "000000" ? "111111" : "000000" } });
  assert.equal(r.status, 400, "wrong code refused");
  r = await s.api("/auth/verify", { method: "POST", body: { email, code } });
  assert.equal(r.status, 200);
  r = await s.api("/auth/verify", { method: "POST", body: { email, code } });
  assert.equal(r.status, 400, "a code works once");
  const weak = await s.api("/auth/set-password", { method: "POST", body: { emailProof: "x", password: "short" } });
  assert.equal(weak.status, 400);
  r = await s.api("/auth/set-password", { method: "POST", body: { emailProof: (await s.api("/auth/start", { method: "POST", body: { email } }), "bad"), password: "Founder123" } });
  assert.equal(r.status, 400, "bad proof refused");
  // get a fresh proof
  await s.api("/auth/start", { method: "POST", body: { email } });
  const proof = (await s.api("/auth/verify", { method: "POST", body: { email, code: await s.code(email) } })).data.emailProof;
  r = await s.api("/auth/set-password", { method: "POST", body: { emailProof: proof, password: "Founder123" } });
  assert.equal(r.status, 201);
  const token = r.data.accessToken;
  let me = await s.api("/me", { token });
  assert.equal(me.data.user.profileComplete, false);
  assert.equal(me.data.user.isAdmin, false);
  assert.equal(me.data.user.email, email);
  r = await s.api("/me", { method: "PATCH", token, body: { username: "founder1", roles: ["founder"] } });
  assert.equal(r.status, 409, "taken username");
  r = await s.api("/me", { method: "PATCH", token, body: { username: "Bad Name!" } });
  assert.equal(r.status, 400);
  r = await s.api("/me", { method: "PATCH", token, body: { username: "newfounder", roles: ["founder", "builder"] } });
  assert.equal(r.status, 400, "founder or builder, never both");
  assert.match(r.data.error, /Pick one/);
  r = await s.api("/me", { method: "PATCH", token, body: { name: "New Founder", username: "newfounder", roles: ["founder"], college: "VJTI", founder: { startupName: "Acme", oneLiner: "We help", stage: "idea" }, builder: { skills: ["React"], hoursPerWeek: 10 } } });
  assert.equal(r.status, 200);
  assert.equal(r.data.user.profileComplete, true);
  assert.deepEqual(r.data.user.roles, ["founder"]);
  // the same email cannot sign up twice, and the answer does not say so
  r = await s.api("/auth/start", { method: "POST", body: { email } });
  assert.equal(r.status, 200);
});

test("login, refresh rotation, logout", async () => {
  const bad = await s.api("/auth/login", { method: "POST", body: { email: "founder2@example.com", password: "nope" } });
  assert.equal(bad.status, 401);
  const t = await s.login("founder2@example.com");
  let r = await s.api("/auth/refresh", { method: "POST", body: { refreshToken: t.refreshToken } });
  assert.equal(r.status, 200);
  const again = await s.api("/auth/refresh", { method: "POST", body: { refreshToken: t.refreshToken } });
  assert.equal(again.status, 200, "the page was reloaded before the answer came: still signed in");
  r = await s.api("/auth/logout", { method: "POST", body: { refreshToken: r.data.refreshToken } });
  assert.equal(r.status, 200);
  for (const old of [t.refreshToken, again.data.refreshToken]) assert.equal((await s.api("/auth/refresh", { method: "POST", body: { refreshToken: old } })).status, 401, "nothing of a sign-in outlives its log-out");
  assert.equal((await s.api("/me")).status, 401);
  assert.equal((await s.api("/me", { token: "garbage" })).status, 401);
});

test("forgot and reset password", async () => {
  const email = "builder3@example.com";
  let r = await s.api("/auth/forgot", { method: "POST", body: { email: "nobody@example.com" } });
  assert.equal(r.status, 200, "unknown email gets the same answer");
  r = await s.api("/auth/forgot", { method: "POST", body: { email } });
  assert.equal(r.status, 200);
  const old = await s.login(email);
  r = await s.api("/auth/reset", { method: "POST", body: { email, code: await s.code(email), password: "NewPass123" } });
  assert.equal(r.status, 200);
  assert.equal((await s.api("/auth/refresh", { method: "POST", body: { refreshToken: old.refreshToken } })).status, 401, "reset signs out every device");
  assert.equal((await s.api("/auth/login", { method: "POST", body: { email, password: "NewPass123" } })).status, 200);
});

test("posts: create all three types, feed filters, paging", async () => {
  const { accessToken: token } = await s.login("founder3@example.com");
  let r = await s.api("/posts", { method: "POST", token, body: { type: "post", body: "Hello <script>alert(1)</script>community", topic: "building" } });
  assert.equal(r.status, 201);
  assert.ok(!r.data.post.body.includes("<script>"), "HTML is removed");
  r = await s.api("/posts", { method: "POST", token, body: { type: "article", title: "Hi", body: "short" } });
  assert.equal(r.status, 400);
  r = await s.api("/posts", { method: "POST", token, body: { type: "article", title: "How we found users", body: "x".repeat(150), topic: "marketing" } });
  assert.equal(r.status, 201);
  assert.match(r.data.post.slug, /^how-we-found-users/);
  const pub = await s.api(`/articles/${r.data.post.slug}`);
  assert.equal(pub.status, 200, "articles are public");
  r = await s.api("/posts", { method: "POST", token, body: { type: "post", body: "x", topic: "not-a-topic" } });
  assert.equal(r.status, 400);
  r = await s.api("/posts", { method: "POST", token, body: { type: "post", body: "x", isOfficial: true } });
  assert.equal(r.data.post.isOfficial, false, "only admins make official articles");
  const page1 = await s.api("/posts?limit=20", { token });
  assert.equal(page1.data.posts.length, 20);
  assert.ok(page1.data.nextCursor);
  const page2 = await s.api(`/posts?limit=20&cursor=${encodeURIComponent(page1.data.nextCursor)}`, { token });
  const ids = new Set(page1.data.posts.map((p) => p.id));
  assert.ok(page2.data.posts.every((p) => !ids.has(p.id)), "no repeats across pages");
  const qs = await s.api("/posts?type=question", { token });
  assert.ok(qs.data.posts.every((p) => p.type === "question"));
  const top = await s.api("/posts?sort=top", { token });
  assert.ok(top.data.posts.every((p, i, a) => i === 0 || a[i - 1].upvoteCount >= p.upvoteCount));
  assert.equal((await s.api("/posts?limit=50", { token })).status, 400, "at most 20 per page");
  assert.equal((await s.api("/posts")).status, 401, "the feed needs a sign-in");
});

test("anonymous questions never reveal the author (except to admins)", async () => {
  const author = await s.login("founder4@example.com");
  const other = await s.login("builder4@example.com");
  const admin = await s.login(ADMIN);
  const r = await s.api("/posts", { method: "POST", token: author.accessToken, body: { type: "question", title: "Is it ok to drop out?", anonymous: true, topic: "campus" } });
  assert.equal(r.status, 201);
  const id = r.data.post.id;
  const seen = await s.api(`/posts/${id}`, { token: other.accessToken });
  assert.equal(seen.data.post.author, null);
  assert.ok(!JSON.stringify(seen.data).includes("founder4"));
  const feed = await s.api("/posts?type=question&limit=20", { token: other.accessToken });
  assert.ok(!JSON.stringify(feed.data.posts.find((p) => p.id === id)).includes("founder4"));
  const profile = await s.api("/posts?author=founder4", { token: other.accessToken });
  assert.ok(!profile.data.posts.some((p) => p.id === id), "not listed on the author's profile for others");
  const asAdmin = await s.api(`/posts/${id}`, { token: admin.accessToken });
  assert.equal(asAdmin.data.post.author.username, "founder4");
  // anonymous comment on the question
  const c = await s.api(`/posts/${id}/comments`, { method: "POST", token: other.accessToken, body: { body: "Talk to your parents first", anonymous: true } });
  assert.equal(c.status, 201);
  const list = await s.api(`/posts/${id}/comments`, { token: author.accessToken });
  assert.ok(!JSON.stringify(list.data).includes("builder4"));
  const notes = await s.api("/notifications", { token: author.accessToken });
  const n = notes.data.notifications.find((x) => x.type === "comment" && x.postId === id);
  assert.equal(n.actor, null, "notification hides an anonymous commenter");
});

test("votes, comments, notifications, ownership", async () => {
  const a = await s.login("founder5@example.com");
  const b = await s.login("builder5@example.com");
  const p = (await s.api("/posts", { method: "POST", token: a.accessToken, body: { type: "post", body: "Vote me" } })).data.post;
  let r = await s.api(`/posts/${p.id}/vote`, { method: "POST", token: b.accessToken });
  assert.deepEqual([r.data.voted, r.data.upvoteCount], [true, 1]);
  r = await s.api(`/posts/${p.id}/vote`, { method: "POST", token: b.accessToken });
  assert.deepEqual([r.data.voted, r.data.upvoteCount], [false, 0], "second click removes the vote");
  await s.api(`/posts/${p.id}/vote`, { method: "POST", token: b.accessToken });
  const c = (await s.api(`/posts/${p.id}/comments`, { method: "POST", token: b.accessToken, body: { body: "Nice" } })).data.comment;
  const reply = await s.api(`/posts/${p.id}/comments`, { method: "POST", token: a.accessToken, body: { body: "Thanks", parentId: c.id } });
  assert.equal(reply.data.comment.parentId, c.id);
  const na = await s.api("/notifications", { token: a.accessToken });
  assert.ok(na.data.notifications.some((n) => n.type === "upvote" && n.postId === p.id));
  assert.ok(na.data.notifications.some((n) => n.type === "comment" && n.actor?.username === "builder5"));
  const nb = await s.api("/notifications", { token: b.accessToken });
  assert.ok(nb.data.notifications.some((n) => n.type === "reply"));
  assert.ok(nb.data.unread > 0);
  await s.api("/notifications/read", { method: "POST", token: b.accessToken, body: {} });
  assert.equal((await s.api("/notifications", { token: b.accessToken })).data.unread, 0);
  assert.equal((await s.api(`/posts/${p.id}`, { method: "DELETE", token: b.accessToken })).status, 403, "can't delete someone else's post");
  assert.equal((await s.api(`/comments/${c.id}`, { method: "DELETE", token: a.accessToken })).status, 403);
  assert.equal((await s.api(`/comments/${c.id}`, { method: "DELETE", token: b.accessToken })).status, 200);
  assert.equal((await s.api(`/posts/${p.id}`, { method: "DELETE", token: a.accessToken })).status, 200);
  assert.equal((await s.api(`/posts/${p.id}`, { token: b.accessToken })).status, 404);
});

test("reports: 3 different people hide a post; admin restores or removes", async () => {
  const author = await s.login("founder6@example.com");
  const p = (await s.api("/posts", { method: "POST", token: author.accessToken, body: { type: "post", body: "Spammy thing" } })).data.post;
  assert.equal((await s.api("/reports", { method: "POST", token: author.accessToken, body: { targetType: "post", targetId: p.id } })).status, 400, "can't report yourself");
  for (const who of ["builder6@example.com", "builder7@example.com"]) {
    const t = (await s.login(who)).accessToken;
    await s.api("/reports", { method: "POST", token: t, body: { targetType: "post", targetId: p.id, reason: "spam" } });
    await s.api("/reports", { method: "POST", token: t, body: { targetType: "post", targetId: p.id, reason: "spam" } }); // twice counts once
  }
  const viewer = (await s.login("builder8@example.com")).accessToken;
  assert.equal((await s.api(`/posts/${p.id}`, { token: viewer })).status, 200, "2 reports: still visible");
  await s.api("/reports", { method: "POST", token: viewer, body: { targetType: "post", targetId: p.id, reason: "spam" } });
  assert.equal((await s.api(`/posts/${p.id}`, { token: viewer })).status, 404, "3 reports: hidden");
  const admin = (await s.login(ADMIN)).accessToken;
  const q = await s.api("/admin/queue", { token: admin });
  assert.ok(q.data.posts.some((x) => x.id === p.id && x.reports.length === 3));
  assert.equal((await s.api(`/admin/posts/${p.id}/status`, { method: "POST", token: admin, body: { status: "visible" } })).status, 200);
  assert.equal((await s.api(`/posts/${p.id}`, { token: viewer })).status, 200, "restored");
  await s.api(`/admin/posts/${p.id}/status`, { method: "POST", token: admin, body: { status: "removed" } });
  const n = await s.api("/notifications", { token: author.accessToken });
  assert.ok(n.data.notifications.some((x) => x.type === "moderation"));
});

test("admin: only the listed email; ban, metrics, topics, official", async () => {
  const notAdmin = (await s.login("notadmin@example.com")).accessToken;
  const user = (await s.login("founder7@example.com")).accessToken;
  for (const t of [notAdmin, user, undefined]) assert.ok([401, 403].includes((await s.api("/admin/metrics", { token: t })).status));
  const admin = (await s.login(ADMIN)).accessToken;
  assert.equal((await s.api("/me", { token: admin })).data.user.isAdmin, true);
  const m = await s.api("/admin/metrics", { token: admin });
  assert.equal(m.status, 200);
  assert.ok(m.data.users.total >= 22 && m.data.users.byRole.founder >= 10);
  const users = await s.api("/admin/users?q=founder8", { token: admin });
  const target = users.data.users[0];
  const victim = await s.login("founder8@example.com");
  assert.equal((await s.api(`/admin/users/${target.id}/ban`, { method: "POST", token: admin, body: { banned: true } })).status, 200);
  assert.equal((await s.api("/me", { token: victim.accessToken })).status, 401, "banned: signed out");
  assert.equal((await s.api("/auth/login", { method: "POST", body: { email: "founder8@example.com", password: "Test@12345" } })).status, 403);
  await s.api(`/admin/users/${target.id}/ban`, { method: "POST", token: admin, body: { banned: false } });
  assert.equal((await s.api("/admin/topics", { method: "POST", token: admin, body: { name: "Product" } })).status, 201);
  assert.ok((await s.api("/topics")).data.topics.some((t) => t.slug === "product"));
  const art = await s.api("/posts", { method: "POST", token: admin, body: { type: "article", title: "Welcome to startsy", body: "y".repeat(200), isOfficial: true } });
  assert.equal(art.data.post.isOfficial, true);
});

test("abuse limits: posting rate, body size, login attempts", async () => {
  const t = (await s.login("founder9@example.com")).accessToken;
  let last;
  for (let i = 0; i < 11; i++) last = await s.api("/posts", { method: "POST", token: t, body: { type: "post", body: `rate ${i}` } });
  assert.equal(last.status, 429, "11th post in an hour refused");
  const big = await s.api("/posts", { method: "POST", token: (await s.login("builder9@example.com")).accessToken, body: { type: "post", body: "x".repeat(150000) } });
  assert.equal(big.status, 413);
  let r;
  for (let i = 0; i < 11; i++) r = await s.api("/auth/login", { method: "POST", body: { email: "builder0@example.com", password: "wrong" } });
  assert.equal(r.status, 429, "11th login try in 15 minutes refused");
  assert.equal((await s.api("/posts/not-an-id", { token: t })).status, 404);
  assert.equal((await s.api("/me", { method: "PATCH", token: t, body: { isAdmin: true } })).status, 400, "unknown fields refused");
  assert.equal((await s.api("/me", { token: t })).data.user.isAdmin, false);
});

test("security headers and CORS", async () => {
  const ok = await s.api("/health", { headers: { Origin: "https://startsy.in" } });
  assert.equal(ok.headers.get("access-control-allow-origin"), "https://startsy.in");
  const bad = await s.api("/health", { headers: { Origin: "https://evil.example" } });
  assert.equal(bad.headers.get("access-control-allow-origin"), null);
  assert.equal(ok.headers.get("x-content-type-options"), "nosniff");
  assert.equal(ok.headers.get("x-powered-by"), null);
});
