// Integration tests for the 2026-12-06 audit work: code-sending limits, sign-in wording, public preview,
// people to follow, first-login checklist, pinned posts, notification emails (console driver).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";

const PORT = 5330;
let s;
before(async () => { s = await startServer({ port: PORT, env: { EMAIL_NOTIFICATIONS: "on", CODE_LIMITS: "on" } }); });
after(() => s?.stop());
const side = async (p) => (await fetch(`http://localhost:${PORT + 1}${p}`)).json();

test("code emails: one every 30 s per email, same answer whether or not the email has an account", async () => {
  for (const email of ["brand-new@example.com", "founder0@example.com"]) {
    const a = await s.api("/auth/start", { method: "POST", body: { email } });
    assert.equal(a.status, 200);
    const b = await s.api("/auth/start", { method: "POST", body: { email } });
    assert.equal(b.status, 429, email);
    assert.match(b.data.error, /30 seconds/);
  }
  const f = await s.api("/auth/forgot", { method: "POST", body: { email: "brand-new@example.com" } });
  assert.equal(f.status, 200, "forgot has its own counter");
});

test("sign-in wording: visitor vs expired login", async () => {
  assert.equal((await s.api("/me")).data.error, "Please sign in.");
  assert.equal((await s.api("/me", { token: "expired.or.bad" })).data.error, "Please sign in again.");
});

test("public preview: no sign-in, first name + role only, anonymous stays anonymous", async () => {
  const r = await s.api("/public/preview");
  assert.equal(r.status, 200);
  assert.ok(r.data.posts.length > 0 && r.data.posts.length <= 5);
  for (const p of r.data.posts) {
    assert.ok(!("username" in (p.author || {})) && !("avatarUrl" in (p.author || {})) && !("id" in (p.author || {})));
    if (p.author) assert.match(p.author.firstName, /^\S+$/);
    assert.ok(["post", "question"].includes(p.type));
  }
  assert.equal(typeof r.data.joinedThisWeek.founders, "number");
  const anon = r.data.posts.find((p) => p.type === "question" && p.author === null);
  if (anon) assert.equal(anon.author, null);
});

test("people to follow, checklist and pinned posts", async () => {
  const me = await s.login("builder0@example.com");
  const sug = await s.api("/users/suggested", { token: me.accessToken });
  assert.equal(sug.status, 200);
  assert.ok(sug.data.people.length > 0 && sug.data.people.length <= 6);
  assert.ok(!sug.data.people.some((p) => p.username === "builder0"));
  assert.ok(sug.data.people[0].roles.includes("founder"), "a builder is shown founders first");

  let cl = await s.api("/me/checklist", { token: me.accessToken });
  assert.equal(cl.data.steps.followed, false);
  for (const u of sug.data.people.slice(0, 3)) await s.api(`/users/${u.username}/follow`, { method: "POST", token: me.accessToken });
  cl = await s.api("/me/checklist", { token: me.accessToken });
  assert.equal(cl.data.steps.followed, true);
  assert.equal((await s.api("/users/suggested", { token: me.accessToken })).data.people.some((p) => p.username === sug.data.people[0].username), false, "followed people drop out");

  const admin = await s.login("rajaschaudhari9@gmail.com");
  const feed = (await s.api("/posts?limit=5", { token: admin.accessToken })).data.posts;
  assert.equal((await s.api(`/admin/posts/${feed[0].id}/pin`, { method: "POST", token: me.accessToken, body: { pinned: true } })).status, 403);
  for (const p of feed.slice(0, 3)) assert.equal((await s.api(`/admin/posts/${p.id}/pin`, { method: "POST", token: admin.accessToken, body: { pinned: true } })).status, 200);
  assert.equal((await s.api(`/admin/posts/${feed[3].id}/pin`, { method: "POST", token: admin.accessToken, body: { pinned: true } })).status, 400, "3 at most");
  const pinned = await s.api("/posts/pinned", { token: me.accessToken });
  assert.equal(pinned.data.posts.length, 3);
  assert.ok(pinned.data.posts.every((p) => p.pinned));
  await s.api(`/admin/posts/${feed[0].id}/pin`, { method: "POST", token: admin.accessToken, body: { pinned: false } });
  assert.equal((await s.api("/posts/pinned", { token: me.accessToken })).data.posts.length, 2);
});

test("notification emails: grouped follow email, settings, one-click unsubscribe", async () => {
  const target = await s.login("builder5@example.com");
  for (const who of ["founder1", "founder2"]) {
    const t = await s.login(`${who}@example.com`);
    assert.equal((await s.api("/users/builder5/follow", { method: "POST", token: t.accessToken })).status, 200);
  }
  const prefs = await s.api("/me/email-prefs", { token: target.accessToken });
  assert.equal(prefs.data.enabled, true);
  assert.equal(prefs.data.prefs.follow, "instant");

  const run = await side(`/run-emails?now=${new Date(Date.now() + 60_000).toISOString()}`);
  assert.ok(run.sent >= 1, JSON.stringify(run));
  const mails = (await side("/emails")).emails.filter((m) => m.to === "builder5@example.com");
  assert.equal(mails.length, 1, "two follows, one email");
  assert.match(mails[0].subject, /Test Founder \d and Test Founder \d followed you/);
  assert.match(mails[0].headers["List-Unsubscribe"], /^<http.+\/web\/v1\/email\/unsubscribe\?t=.+>$/);
  assert.ok(!mails[0].html.includes("<script"));

  const again = await side(`/run-emails?now=${new Date(Date.now() + 120_000).toISOString()}`);
  assert.equal((await side("/emails")).emails.filter((m) => m.to === "builder5@example.com").length, 1, "not sent twice " + JSON.stringify(again));

  const token = decodeURIComponent(mails[0].text.match(/unsubscribe\?t=([^\s]+)/)[1]);
  const un = await s.api(`/email/unsubscribe?t=${encodeURIComponent(token)}`, { method: "POST" });
  assert.equal(un.status, 200);
  assert.match(un.data.message, /new follower emails/);
  assert.equal((await s.api("/me/email-prefs", { token: target.accessToken })).data.prefs.follow, "off");
  assert.equal((await s.api("/email/unsubscribe?t=forged", { method: "POST" })).status, 400);

  const patch = await s.api("/me/email-prefs", { method: "PATCH", token: target.accessToken, body: { activity: "daily" } });
  assert.equal(patch.data.prefs.activity, "daily");
  assert.equal((await s.api("/me/email-prefs", { method: "PATCH", token: target.accessToken, body: { weekly: "off" } })).status, 400, "nothing can be muted in settings");
  const { choices } = (await s.api("/me/email-prefs", { token: target.accessToken })).data;
  assert.deepEqual([choices.weekly, choices.follow], [["on"], ["instant", "off"]], "off only shows for the kind they unsubscribed from");
  assert.equal((await s.api("/me/email-prefs", { method: "PATCH", token: target.accessToken, body: { upvotes: "instant" } })).status, 400, "upvotes can't be instant");
});
