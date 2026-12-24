// Profile reminders (2026-12-21): off until the owner switches them on; up to three per person who stopped before the
// profile step; they stop once the profile is done or the person unsubscribes; they share the team's daily limit.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";

const PORT = 5440;
const DAY = 864e5;
const T0 = Date.now();
let s, owner;
before(async () => {
  s = await startServer({ port: PORT, env: { SUMMARY_PER_DAY: "2" } });
  owner = (await s.login("rajaschaudhari9@gmail.com")).accessToken;
});
after(() => s?.stop());
const side = async (p) => (await fetch(`http://localhost:${PORT + 1}${p}`)).json();
const call = (p, method = "GET", body, token = owner) => s.api(p, { method, body, token });
const run = (days) => side(`/run-profile?now=${new Date(T0 + days * DAY).toISOString()}`);
const mailsTo = async (to) => (await side("/emails")).emails.filter((m) => m.to === to && !m.subject.startsWith("Test"));

async function account(email) {
  await s.api("/auth/start", { method: "POST", body: { email } });
  const proof = (await s.api("/auth/verify", { method: "POST", body: { email, code: await s.code(email) } })).data.emailProof;
  return (await s.api("/auth/set-password", { method: "POST", body: { emailProof: proof, password: "Halfway123" } })).data.accessToken;
}

test("off until the owner switches it on; owner only", async () => {
  await account("halfway1@example.com");
  assert.deepEqual(await run(2), { off: true });
  const other = (await s.login("builder7@example.com")).accessToken;
  for (const [p, m, b] of [["", "GET"], ["/profile", "POST", { on: true }], ["/profile/test", "POST", { nudge: 1 }]]) assert.equal((await call(`/admin/emails${p}`, m, b, other)).status, 403);
  const page = (await call("/admin/emails")).data.profile;
  assert.equal(page.on, false);
  assert.equal(page.incomplete, 1);
  assert.match(page.preview.html, /Finish my profile/);
  assert.equal((await call("/admin/emails/profile/test", "POST", { nudge: 3 })).status, 200);
  const [mail] = (await side("/emails")).emails.filter((m) => m.to === "rajaschaudhari9@gmail.com");
  assert.match(mail.subject, /^Test: Last reminder/);
});

test("up to three, spaced out; finishing the profile or unsubscribing stops them; the daily limit is shared", async () => {
  const late = await account("halfway2@example.com");
  await account("halfway3@example.com");
  assert.equal((await call("/admin/emails/profile", "POST", { on: true })).status, 200);

  assert.deepEqual(await run(0.5), { sent: 0, failed: 0 }, "nobody before a day has passed");
  const first = await run(1.1);
  assert.equal(first.sent, 2, "the daily limit is 2 here");
  assert.deepEqual(await run(1.2), { sent: 0, failed: 0, waiting: true });
  assert.equal((await run(2.2)).sent, 1, "the third the next day");

  const [mail, ...more] = await mailsTo("halfway1@example.com");
  assert.equal(more.length, 0);
  assert.equal(mail.from, "teamstartsy@gmail.com");
  assert.equal(mail.subject, "Your startsy profile is one step away");
  for (const part of [/Finish my profile/, /login\?utm_source=email&amp;utm_medium=email&amp;utm_campaign=profile1/, /What&#39;s waiting for you|What's waiting for you/, /Already on startsy/, /Unsubscribe from these reminders/]) assert.match(mail.html, part);
  assert.ok(!/!/.test(mail.subject + mail.text.replace(/https?:\S+/g, "")), "no exclamation marks");

  // halfway2 finishes the profile; halfway3 unsubscribes
  assert.equal((await call("/me", "PATCH", { name: "Half Way", username: "halfway2", roles: ["builder"], college: "IIT Bombay" }, late)).status, 200);
  const [three] = await mailsTo("halfway3@example.com");
  const token = decodeURIComponent(three.text.match(/unsubscribe\?t=([^\s]+)/)[1]);
  assert.match((await s.api("/email/unsubscribe", { method: "POST", body: { t: token } })).data.message, /finish your profile/);
  assert.ok(!("profile" in (await call("/me/email-prefs", "GET", undefined, late)).data.prefs), "not a setting");

  assert.equal((await run(4)).sent, 0, "3 days after the first, not yet");
  assert.equal((await run(4.2)).sent, 1);
  assert.equal((await mailsTo("halfway1@example.com")).length, 2);
  assert.equal((await mailsTo("halfway2@example.com")).length, 1, "finished: no more");
  assert.equal((await mailsTo("halfway3@example.com")).length, 1, "unsubscribed: no more");
  assert.equal((await run(11.3)).sent, 1);
  const third = (await mailsTo("halfway1@example.com")).at(-1);
  assert.equal(third.subject, "Last reminder: finish your startsy profile");
  assert.match(third.html, /This is the last reminder/);
  assert.equal((await run(40)).sent, 0, "three at most");

  const page = (await call("/admin/emails")).data.profile;
  assert.equal(page.reminded, 3);
  assert.equal(page.finished, 1);
  assert.equal(page.optedOut, 1);
  assert.equal(page.incomplete, 2, "halfway1 and halfway3 still haven't finished");
  await call("/admin/emails/profile", "POST", { on: false });
  assert.deepEqual(await run(50), { off: true });
});
