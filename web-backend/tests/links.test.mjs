// Trackable links (Admin -> Links) and the Insights day filter (2026-12-20).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";

const PORT = 5410;
let s, admin, member;
before(async () => {
  s = await startServer({ port: PORT });
  admin = (await s.login("rajaschaudhari9@gmail.com")).accessToken;
  member = (await s.login("founder2@example.com")).accessToken;
});
after(() => s?.stop());
const call = (p, method = "GET", body) => s.api(`/admin${p}`, { method, body, token: admin });
const visit = (visitorId, sessionId, campaign, events, token) =>
  s.api("/events", { method: "POST", token, body: { visitorId, sessionId, source: "instagram", medium: "bio", campaign, device: "phone", events } });

test("links: make one, tidy the tags, refuse other sites, admins only", async () => {
  assert.equal((await s.api("/admin/links", { token: member })).status, 403);
  const a = await call("/links", "POST", { name: "Insta bio, December", source: "Instagram ", medium: "Bio link" });
  assert.equal(a.status, 201);
  assert.match(a.data.link.url, /\/\?utm_source=instagram&utm_medium=bio-link&utm_campaign=insta-bio-december$/);
  const b = await call("/links", "POST", { name: "Insta bio, December", source: "instagram", path: "/signup" });
  assert.equal(b.data.link.campaign, "insta-bio-december-2", "same name, still its own link");
  assert.match(b.data.link.url, /\/signup\/\?utm_source/, "the final address, so no redirect");
  for (const path of ["//evil.com", "https://evil.com", "/a?b=c"]) assert.equal((await call("/links", "POST", { name: "Bad", source: "x", path })).status, 400, path);
  assert.equal((await call("/links", "POST", { name: "No source", source: "!!" })).status, 400);
  assert.notEqual((await call("/links", "POST", { name: "Away", source: "x" })).data.link.campaign, "away");
});

test("links: people, visits, Join presses and new members are counted per link", async () => {
  const { link } = (await call("/links", "POST", { name: "Campus poster", source: "poster" })).data;
  const open = [{ name: "view", path: "/" }];
  await visit("visitor-link-0001", "s1", link.campaign, [...open, { name: "click", path: "/", props: { cta: "intro_founder" } }]);
  await visit("visitor-link-0001", "s2", link.campaign, open); // the same person again
  await visit("visitor-link-0002", "s3", link.campaign, open);
  await visit("visitor-link-0003", "s4", "someone-elses", open);
  await visit("visitor-link-0004", "s5", link.campaign, open, member); // an old member opens it: a visitor, not a new member

  // the first visitor signs up later, without the link
  const email = "poster@example.com";
  await s.api("/auth/start", { method: "POST", body: { email } });
  const proof = (await s.api("/auth/verify", { method: "POST", body: { email, code: await s.code(email) } })).data;
  const joined = await s.api("/auth/set-password", { method: "POST", body: { emailProof: proof.emailProof, password: "Test@12345" } });
  assert.equal(joined.status, 201, JSON.stringify(joined.data));
  await visit("visitor-link-0001", "s6", "", [{ name: "view", path: "/home" }], joined.data.accessToken);

  const second = (await call("/links", "POST", { name: "Second poster", source: "poster" })).data.link;
  await visit("visitor-link-0002", "s7", second.campaign, open); // someone who used the first link too
  await visit("visitor-link-0005", "s8", second.campaign, open);
  const list = (await call("/links")).data;
  assert.equal(list.uniquePeople, 4, "each person once over all links");
  const l = list.links.find((x) => x.id === link.id);
  assert.deepEqual([l.visitors, l.visits, l.pressed, l.joined], [3, 4, 1, 1]);
  const one = (await call(`/links/${link.id}`)).data;
  assert.equal(one.daily.length, 30);
  assert.equal(one.daily.at(-1).visitors, 3);
  assert.equal(one.devices.phone, 3);
  const ins = (await call("/insights?days=7")).data.links;
  assert.deepEqual(ins.map((x) => [x.name, x.visitors, x.joined]), [["Campus poster", 3, 1], ["Second poster", 2, 0]]);

  assert.equal((await call(`/links/${link.id}`, "PATCH", { name: "Poster, gate 2" })).data.name, "Poster, gate 2");
  assert.equal((await call(`/links/${link.id}`, "DELETE")).status, 200);
  assert.equal((await call(`/links/${link.id}`)).status, 404);
});

test("insights: one day by the hour, a range by the day, bad dates refused", async () => {
  const key = (ms) => new Date(ms + 5.5 * 36e5).toISOString().slice(0, 10);
  const today = key(Date.now());
  const weekAgo = key(Date.now() - 6 * 864e5);
  const day = (await call(`/insights?from=${today}&to=${today}`)).data;
  assert.equal(day.range.hourly, true);
  assert.equal(day.range.days, 1);
  assert.equal(day.dash.daily[0].date, "00");
  assert.equal(day.dash.daily.length, new Date(Date.now() + 5.5 * 36e5).getUTCHours() + 1, "only the hours so far");
  assert.equal(day.dash.daily.reduce((a, d) => a + d.opened, 0) >= 3, true);
  const past = (await call(`/insights?from=${weekAgo}&to=${weekAgo}`)).data;
  assert.equal(past.dash.daily.length, 24);
  assert.equal(past.dash.opened.n, 0);
  const range = (await call(`/insights?from=${weekAgo}&to=${today}`)).data;
  assert.equal(range.dash.daily.length, 7);
  assert.equal(range.dash.daily[0].date, weekAgo);
  assert.ok(Array.isArray(range.dash.who));
  for (const q of ["from=2026-02-31&to=2026-03-01", "from=hello", `from=${today}&to=${weekAgo}`, "from=2099-01-01&to=2099-01-01", "from=2025-01-01&to=2025-12-31"])
    assert.equal((await call(`/insights?${q}`)).status, 400, q);
});
