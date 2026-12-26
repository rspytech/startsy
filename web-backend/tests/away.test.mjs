// The activity summary emails (2026-12-20): sent only when the owner presses Send; who gets one, what is in it.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";

const PORT = 5400;
const DAY = 864e5;
let s, owner;
before(async () => {
  s = await startServer({ port: PORT, env: { SUMMARY_PER_DAY: "4" } });
  owner = (await s.login("rajaschaudhari9@gmail.com")).accessToken;
});
after(() => s?.stop());
const side = async (p) => (await fetch(`http://localhost:${PORT + 1}${p}`)).json();
const call = (p, method = "GET", body, token = owner) => s.api(p, { method, body, token });
const run = (at = new Date()) => side(`/run-away?now=${at.toISOString()}`);
const page = async () => (await call("/admin/emails")).data;
const until = async (ok) => { for (let i = 0; i < 100; i++) { const d = await page(); if (ok(d)) return d; await new Promise((r) => setTimeout(r, 100)); } throw new Error("took too long"); };
const mailsTo = async (to) => (await side("/emails")).emails.filter((m) => m.to === to);
const last = (email, at) => side(`/last-active?email=${email}&at=${at.toISOString()}`);

test("nothing goes out by itself; only the owner can send", async () => {
  assert.deepEqual(await run(new Date(Date.now() + 9 * DAY)), { off: true });
  const other = (await s.login("builder7@example.com")).accessToken;
  for (const [p, m, b] of [["", "GET"], ["/send", "POST", { to: "all" }], ["/stop", "POST"], ["/test", "POST"]]) assert.equal((await call(`/admin/emails${p}`, m, b, other)).status, 403);
  assert.equal((await call("/admin/emails/send", "POST", { to: "strangers" })).status, 400);
});

test("the email: followers, upvotes, comments and new posts; anonymous stays anonymous", async () => {
  const me = await s.login("builder5@example.com");
  const post = (await call("/posts", "POST", { type: "post", body: "Looking for a **founder** <b>to join</b>" }, me.accessToken)).data.post;
  const friend = (await s.login("founder5@example.com")).accessToken;
  await call("/users/builder5/follow", "POST", undefined, friend);
  await call(`/posts/${post.id}/vote`, "POST", undefined, friend);
  await call(`/posts/${post.id}/comments`, "POST", { body: "Let's talk" }, friend);
  await call("/posts", "POST", { type: "question", title: "How do I find a <i>designer</i>", body: "", anonymous: true }, friend);
  const blocked = await s.login("founder6@example.com");
  await call("/users/builder5/follow", "POST", undefined, blocked.accessToken);
  await call("/users/founder6/block", "POST", undefined, me.accessToken);

  // only builder5 has been away, and gets one
  await last("builder5@example.com", new Date(Date.now() - 4 * DAY));
  assert.equal((await page()).people.away, 1);
  assert.equal((await call("/admin/emails/send", "POST", { to: "away" })).status, 200);
  const d = await until((x) => !x.send);
  assert.equal(d.lastSend.sent, 1, JSON.stringify(d.lastSend));
  const [mail, ...more] = await mailsTo("builder5@example.com");
  assert.equal(more.length, 0);
  assert.equal(mail.from, "teamstartsy@gmail.com");
  assert.match(mail.subject, /startsy world is open/); // no startup yet: the announcement leads, once (away-world.test.mjs)
  for (const part of [/They followed you/, /On your posts/, /1 upvote from/, /Let&#39;s talk|Let's talk/, /New on startsy/, /Asked anonymously/, /utm_campaign=away/, /Unsubscribe/]) assert.match(mail.html, part);
  assert.ok(!/<b>to join|<i>designer|\*\*/.test(mail.html), "no stray HTML or markdown");
  assert.equal((mail.html.match(/See profile/g) || []).length, 1, "a blocked person is left out");
  assert.match(mail.text, /Unsubscribe from these: http/);
  assert.ok(!/settings/i.test(mail.html + mail.text), "no link to email settings");
  const token = decodeURIComponent(mail.text.match(/unsubscribe\?t=([^\s]+)/)[1]);
  assert.match((await s.api("/email/unsubscribe", { method: "POST", body: { t: token } })).data.message, /summary/);
  assert.equal((await call("/me/email-prefs", "GET", undefined, (await s.login("builder5@example.com")).accessToken)).data.prefs.away, "off");
});

test("unread direct messages: who and how many, never the words; read ones are left out", async () => {
  const [a, b, c] = await Promise.all(["builder8", "founder8", "founder7"].map((n) => s.login(`${n}@example.com`)));
  const ids = {};
  for (const [n, x] of [["founder8", b], ["founder7", c]]) {
    await call(`/users/${n}/follow`, "POST", undefined, a.accessToken);
    await call("/users/builder8/follow", "POST", undefined, x.accessToken);
    const r = await call("/chats/direct", "POST", { username: "builder8" }, x.accessToken);
    ids[n] = r.data.chat?.id;
    assert.ok(ids[n], JSON.stringify(r.data));
  }
  for (const body of ["secret plan", "second one"]) await call(`/chats/${ids.founder8}/messages`, "POST", { body }, b.accessToken);
  await call(`/chats/${ids.founder7}/messages`, "POST", { body: "already seen" }, c.accessToken);
  await call(`/chats/${ids.founder7}/read`, "POST", undefined, a.accessToken);
  await last("builder8@example.com", new Date(Date.now() - 4 * DAY));
  assert.equal((await call("/admin/emails/send", "POST", { to: "away" })).status, 200);
  await until((x) => !x.send);
  const [mail] = await mailsTo("builder8@example.com");
  assert.match(mail.subject, /startsy world is open/);
  assert.match(mail.html, /They messaged you/);
  assert.match(mail.html, /2 unread messages/);
  assert.ok(mail.html.includes(`/messages/${ids.founder8}?`) && !mail.html.includes(ids.founder7));
  assert.ok(!/secret plan|second one|already seen/.test(mail.html + mail.text + mail.subject));
});

test("to everyone: at most so many a day, the rest the next day, one each, nobody who unsubscribed", async () => {
  const earlier = (await side("/emails")).emails.length;
  const sent = async () => (await side("/emails")).emails.slice(earlier).map((m) => m.to);
  assert.equal((await call("/admin/emails/send", "POST", { to: "all" })).status, 200);
  await until((d) => d.sentToday >= 4);
  assert.equal((await call("/admin/emails/send", "POST", { to: "all" })).status, 409, "one send at a time");
  assert.equal((await run()).waiting, true);
  assert.equal((await sent()).length, 2, "4 a day, and builder5 and builder8 had one");
  let r;
  for (let day = 2; day < 40 && !r?.done; day += 2) r = await run(new Date(Date.now() + day * 0.6 * DAY));
  assert.ok(r.done, JSON.stringify(r));
  const all = await sent();
  assert.equal(new Set(all).size, all.length, "one each");
  assert.ok(all.length > 15);
  const d = await page();
  assert.equal(d.send, null);
  assert.equal(d.lastSend.sent, all.length);
  assert.equal((await mailsTo("builder5@example.com")).length, 1, "unsubscribed");
});

test("stop ends a send", async () => {
  assert.equal((await call("/admin/emails/send", "POST", { to: "all" })).status, 200);
  await call("/admin/emails/stop", "POST");
  const d = await page();
  assert.equal(d.send, null);
  let r = await run();
  for (let i = 0; i < 50 && r.busy; i++) { await new Promise((ok) => setTimeout(ok, 50)); r = await run(); } // it may be finishing its last email
  assert.deepEqual(r, { off: true });
});

test("the owner's page: preview, test email only to themselves", async () => {
  const d = await page();
  assert.equal(d.teamEmail, "teamstartsy@gmail.com");
  assert.match(d.previews.new.html, /Play startsy world/);
  assert.equal(d.previews.mine, null, "nobody has a startup here");
  assert.equal((await call("/admin/emails/test", "POST", { world: "mine" })).status, 400);
  assert.equal((await call("/admin/emails/test", "POST")).data.to, "rajaschaudhari9@gmail.com");
  assert.match((await side("/emails")).emails.at(-1).subject, /^Test: /);
});
