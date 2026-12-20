// The "While you were away" emails (2026-12-20): who gets one, what is in it, how often.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";

const PORT = 5400;
const DAY = 864e5;
let s, owner;
before(async () => {
  s = await startServer({ port: PORT });
  owner = (await s.login("rajaschaudhari9@gmail.com")).accessToken;
});
after(() => s?.stop());
const side = async (p) => (await fetch(`http://localhost:${PORT + 1}${p}`)).json();
const call = (p, method = "GET", body, token = owner) => s.api(p, { method, body, token });
// Midday in India, `days` from today, so the 9:00-21:00 rule never depends on when the test runs.
const noon = (days) => new Date(Math.floor((Date.now() + 5.5 * 36e5) / DAY) * DAY + 12 * 36e5 - 5.5 * 36e5 + days * DAY);
const run = (at) => side(`/run-away?now=${at.toISOString()}`);
const mailsTo = async (to) => (await side("/emails")).emails.filter((m) => m.to === to);
const last = (email, at) => side(`/last-active?email=${email}&at=${at.toISOString()}`);

test("off until the owner switches it on; nobody who was here lately; night hours are quiet", async () => {
  assert.deepEqual(await run(noon(5)), { off: true });
  assert.equal((await call("/admin/emails/away", "POST", { enabled: true })).data.enabled, true);
  assert.deepEqual(await run(new Date(+noon(5) + 12 * 36e5)), { night: true });
  assert.equal((await run(noon(1))).sent, 0, "everyone was here yesterday");
});

test("the email: followers, upvotes, comments and new posts; anonymous stays anonymous; once a week", async () => {
  const me = await s.login("builder5@example.com");
  const post = (await call("/posts", "POST", { type: "post", body: "Looking for a **founder** <b>to join</b>" }, me.accessToken)).data.post;
  await last("builder5@example.com", new Date(Date.now() - 60_000));
  const friend = (await s.login("founder5@example.com")).accessToken;
  await call("/users/builder5/follow", "POST", undefined, friend);
  await call(`/posts/${post.id}/vote`, "POST", undefined, friend);
  await call(`/posts/${post.id}/comments`, "POST", { body: "Let's talk" }, friend);
  await call("/posts", "POST", { type: "question", title: "How do I find a <i>designer</i>", body: "", anonymous: true }, friend);
  const blocked = await s.login("founder6@example.com");
  await call("/users/builder5/follow", "POST", undefined, blocked.accessToken);
  await call("/users/founder6/block", "POST", undefined, me.accessToken);
  await last("builder5@example.com", new Date(Date.now() - 60_000));

  // someone who opted out
  const out = await s.login("builder6@example.com");
  assert.equal((await call("/me/email-prefs", "PATCH", { away: "off" }, out.accessToken)).data.prefs.away, "off");

  const report = await run(noon(5));
  assert.ok(report.sent > 1 && !report.failed, JSON.stringify(report));
  const [mail, ...more] = await mailsTo("builder5@example.com");
  assert.equal(more.length, 0);
  assert.equal(mail.from, "teamstartsy@gmail.com");
  assert.match(mail.subject, /followed you on startsy/);
  for (const part of [/They followed you/, /On your posts/, /1 upvote from/, /Let&#39;s talk|Let's talk/, /New on startsy/, /Asked anonymously/, /utm_campaign=away/, /Unsubscribe/]) assert.match(mail.html, part);
  assert.ok(!/<b>to join|<i>designer|\*\*/.test(mail.html), "no stray HTML or markdown");
  assert.equal((mail.html.match(/See profile/g) || []).length, 1, "a blocked person is left out");
  assert.match(mail.text, /Unsubscribe from these: http/);
  assert.equal((await mailsTo("builder6@example.com")).length, 0);

  assert.equal((await run(noon(6))).sent, 0, "not again the next day");
  const token = decodeURIComponent(mail.text.match(/unsubscribe\?t=([^\s]+)/)[1]);
  assert.match((await s.api("/email/unsubscribe", { method: "POST", body: { t: token } })).data.message, /away/);
  assert.equal((await call("/me/email-prefs", "GET", undefined, (await s.login("builder5@example.com")).accessToken)).data.prefs.away, "off");
});

test("nothing new, no email", async () => {
  const before = (await mailsTo("builder8@example.com")).length;
  const r = await run(noon(20)); // two weeks later, and nobody did anything since the first email
  assert.equal(r.sent, 0, JSON.stringify(r));
  assert.ok(r.nothingNew > 1);
  assert.equal((await mailsTo("builder8@example.com")).length, before);
});

test("the owner's page: preview, test email only to themselves", async () => {
  const d = (await call("/admin/emails")).data;
  assert.equal(d.enabled, true);
  assert.equal(d.teamEmail, "teamstartsy@gmail.com");
  assert.match(d.preview.html, /startsy/);
  assert.equal((await call("/admin/emails/test", "POST")).data.to, "rajaschaudhari9@gmail.com");
  assert.match((await side("/emails")).emails.at(-1).subject, /^Test: /);
  assert.equal((await call("/admin/emails", "GET", undefined, (await s.login("builder7@example.com")).accessToken)).status, 403);
});
