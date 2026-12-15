// Tests for the 2026-12-10 work: the site's own visit counter (POST /events), the admin Insights numbers and
// the "Waiting for a reply" list.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";

// Loading the server's files for the small unit checks below needs these set (nothing connects to a database here).
Object.assign(process.env, { NODE_ENV: "test", MONGODB_URI: "mongodb://unused", WEB_JWT_SECRET: "x".repeat(40) });
const { pagePattern } = await import("../src/routes/events.js");
const { sourceName } = await import("../src/services/insights.js");

const PORT = 5370;
let s, admin, member;
before(async () => {
  s = await startServer({ port: PORT });
  admin = (await s.login("rajaschaudhari9@gmail.com")).accessToken;
  member = (await s.login("founder2@example.com")).accessToken;
});
after(() => s?.stop());

const send = (body, token) => s.api("/events", { method: "POST", body, token });
const insights = async (q = "") => (await s.api(`/admin/insights${q}`, { token: admin })).data;

test("page addresses are stored without usernames, post ids or chat ids", () => {
  assert.equal(pagePattern("/u/asha"), "/u/:username");
  assert.equal(pagePattern("/u/asha/followers"), "/u/:username/followers");
  assert.equal(pagePattern("/post/6b1abe73ff8e85d551660418?x=1"), "/post/:id");
  assert.equal(pagePattern("/messages/abc123"), "/messages/:chat");
  assert.equal(pagePattern("/messages/new-group"), "/messages/new-group");
  assert.equal(pagePattern("/hq/join/tok123"), "/hq/join/:invite");
  assert.equal(pagePattern("/hq/abc/items/def"), "/hq/:id/items/:item");
  assert.equal(pagePattern("/hq/new"), "/hq/new");
  assert.equal(pagePattern("/"), "/");
  assert.equal(pagePattern("/weird path<script>"), "/other");
});

test("where visitors come from: known sites get a plain name", () => {
  assert.equal(sourceName(""), "Direct");
  assert.equal(sourceName("l.instagram.com"), "Instagram");
  assert.equal(sourceName("www.linkedin.com"), "LinkedIn");
  assert.equal(sourceName("t.co"), "X (Twitter)");
  assert.equal(sourceName("whatsapp"), "WhatsApp");
  assert.equal(sourceName("news.ycombinator.com"), "news.ycombinator.com");
});

test("visit counter: visitors are counted, bad batches refused, admins never counted", async () => {
  const visit = { visitorId: "visitor-test-0001", sessionId: "s1", source: "l.instagram.com", device: "phone", events: [
    { name: "view", path: "/" },
    { name: "feature", path: "/", props: { name: "seen", section: "join_buttons" } },
    { name: "click", path: "/", props: { cta: "intro_founder" } },
    { name: "view", path: "/u/asharao" },
    { name: "signup", path: "/signup", props: { step: "code_sent" } },
  ] };
  assert.equal((await send(visit)).status, 204);

  // refused: unknown event, too many events, a bad visitor id, unknown fields, an expired login is still a visit
  assert.equal((await send({ ...visit, events: [{ name: "purchase", path: "/" }] })).status, 400);
  assert.equal((await send({ ...visit, events: Array(26).fill({ name: "view", path: "/" }) })).status, 400);
  assert.equal((await send({ ...visit, visitorId: "x" })).status, 400);
  assert.equal((await send({ ...visit, email: "a@b.c" })).status, 400);
  assert.equal((await send({ ...visit, visitorId: "visitor-test-0002", events: [{ name: "view", path: "/blog" }] }, "expired.or.bad")).status, 204);

  // the admin's own visits are accepted quietly and not stored
  assert.equal((await send({ ...visit, visitorId: "visitor-admin-001", events: [{ name: "view", path: "/terms" }] }, admin)).status, 204);

  // a member's visit is tied to the member (counts as an active member today)
  assert.equal((await send({ ...visit, visitorId: "visitor-member-01", events: [{ name: "view", path: "/home" }] }, member)).status, 204);

  const d = await insights("?days=7");
  assert.equal(d.range.days, 7);
  assert.equal(d.headline.visitors.n, 3, "two visitors and one member, not the admin");
  assert.ok(d.pages.some((p) => p.path === "/u/:username"));
  assert.ok(!d.pages.some((p) => p.path.includes("asharao")));
  assert.ok(!d.pages.some((p) => p.path === "/terms"), "admin page view not stored");
  assert.equal(d.funnel[0].n, 3);
  assert.equal(d.funnel.find((f) => f.key === "code_sent").n, 1);
  assert.equal(d.funnel.find((f) => f.key === "join").n, 1);
  assert.equal(d.sources.find((x) => x.source === "Instagram").visitors, 3);
  assert.equal(d.devices.phone, 3);
  assert.equal(d.ctas.find((c) => c.cta === "intro_founder").label, "Join as a Founder");
  assert.equal(d.daily.at(-1).activeMembers, 1);
  assert.equal(d.landing.sections.find((x) => x.key === "join_buttons").all, 100);
  // the dashboard: one visitor opened the home page and pressed "Join as a Founder"; nobody reached the end yet
  assert.equal(d.dash.visitors.n, 3);
  assert.equal(d.dash.opened.n, 1);
  assert.equal(d.dash.bottom.n, 0);
  assert.equal(d.dash.pressed.n, 1);
  assert.deepEqual(d.dash.waysIn.map((w) => w.n), [1, 0, 0, 0]);
  assert.equal(d.dash.daily.length, 7);
  assert.equal(d.dash.daily.at(-1).opened, 1);
});

test("dashboard: scrolling to the end counts once per person; any action makes a member active", async () => {
  const before = (await insights("?days=7")).dash;
  const visit = { visitorId: "visitor-test-0003", sessionId: "s3", source: "", device: "desktop", events: [
    { name: "view", path: "/" },
    { name: "feature", path: "/", props: { name: "seen", section: "page_end" } },
    { name: "feature", path: "/", props: { name: "seen", section: "page_end" } },
    { name: "click", path: "/", props: { cta: "nav_login" } },
    { name: "click", path: "/", props: { cta: "nav_login" } },
  ] };
  assert.equal((await send(visit)).status, 204);
  const someone = await s.login("builder7@example.com");
  await s.api("/posts", { method: "POST", token: someone.accessToken, body: { type: "question", title: "Anyone in Pune?", body: "Looking for a co-founder." } });
  const d = (await insights("?days=7")).dash;
  assert.equal(d.opened.n, before.opened.n + 1);
  assert.equal(d.bottom.n, before.bottom.n + 1);
  assert.equal(d.pressed.n, before.pressed.n + 1);
  assert.equal(d.waysIn.find((w) => w.key === "login").n, 1);
  assert.ok(d.active.n >= 1 && d.activeBy.find((a) => a.key === "posted").n >= 1);
  assert.ok(d.daily.at(-1).active >= 1);
  assert.equal(d.members.founder + d.members.builder + d.members.both + d.members.noRole, d.members.n);
});

test("insights: admin only, any other period falls back to 30 days, every part present", async () => {
  assert.equal((await s.api("/admin/insights", { token: member })).status, 403);
  assert.equal((await s.api("/admin/insights")).status, 401);
  const d = await insights("?days=5");
  assert.equal(d.range.days, 30);
  assert.equal(d.daily.length, 30);
  for (const k of ["headline", "funnel", "sources", "devices", "landing", "ctas", "pages", "firstSteps", "features", "composer", "retention", "topPosts", "waiting", "problems", "notes"]) assert.ok(k in d, k);
  assert.equal(d.retention.length, 8);
  assert.ok(d.headline.members.n >= 20, "seeded members counted, admin left out");
});

test("waiting for a reply: a newcomer's unanswered intro shows for others, not for its author, and leaves once answered", async () => {
  const author = await s.login("builder4@example.com");
  const { post } = (await s.api("/posts", { method: "POST", token: author.accessToken, body: { type: "post", body: "Hi, I'm new here and looking for a team." } })).data;
  const seen = (await s.api("/posts/waiting", { token: member })).data.posts;
  assert.ok(seen.some((p) => p.id === post.id && p.newcomer && p.author.username));
  const own = (await s.api("/posts/waiting", { token: author.accessToken })).data.posts;
  assert.ok(!own.some((p) => p.id === post.id), "not your own");
  await s.api(`/posts/${post.id}/comments`, { method: "POST", token: member, body: { body: "Welcome." } });
  const after = (await s.api("/posts/waiting", { token: member })).data.posts;
  assert.ok(!after.some((p) => p.id === post.id));
  assert.equal((await s.api("/posts/waiting")).status, 401);
});
