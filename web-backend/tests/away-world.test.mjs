// startsy world in the activity summary email: an announcement, once, for whoever has no startup; news for whoever has one.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";

const PORT = 5490, DAY = 864e5;
let s, owner;
before(async () => { s = await startServer({ port: PORT }); owner = (await s.login("rajaschaudhari9@gmail.com")).accessToken; });
after(() => s?.stop());
const side = async (p) => (await fetch(`http://localhost:${PORT + 1}${p}`)).json();
const call = (p, method = "GET", body, token = owner) => s.api(p, { method, body, token });
const page = async () => (await call("/admin/emails")).data;
const mails = async (who) => (await side("/emails")).emails.filter((m) => m.to === `${who}@example.com`);
const send = async (...who) => { // to these only: they have been away
  for (const w of who) await side(`/last-active?email=${w}@example.com&at=${new Date(Date.now() - 4 * DAY).toISOString()}`);
  assert.equal((await call("/admin/emails/send", "POST", { to: "away" })).status, 200);
  for (let i = 0; i < 100 && (await page()).send; i++) await new Promise((r) => setTimeout(r, 100));
  return (await page()).lastSend;
};

test("an announcement for whoever has no startup, news for whoever has one or works in one", async () => {
  await side("/world-play?email=founder1@example.com&biz=kitchen&city=pune&days=30&name=Tadka%20Town");
  await side("/world-restart");
  await send("founder1", "founder2");
  const [mine] = await mails("founder1"), [none] = await mails("founder2");
  assert.match(none.subject, /^startsy world is open/);
  for (const part of [/Play startsy world/, /How it works/, /email\/town\.png/, /utm_campaign=world/, /Unsubscribe/]) assert.match(none.html, part);
  assert.ok(!/Your startup in startsy world|Open startsy"/.test(none.html), "one green button");
  assert.match(none.text, /Play startsy world: http/);

  for (const part of [/Your startup in startsy world/, /Tadka Town/, /in Pune/, /Worth/, />Rank</, /New in the game/, /Hire a real builder/, /Open startsy/]) assert.match(mine.html, part);
  assert.ok(!/How it works|town\.png/.test(mine.html));
  assert.ok(!/undefined|NaN|null/.test(mine.html + mine.text + none.html + none.text));
  assert.match(mine.text, /Tadka Town in startsy world: .+ S bills/);
});

test("the second time: no announcement and no old news; nobody gets an email for nothing", async () => {
  const last = await send("founder1", "founder2");
  assert.equal((await mails("founder1")).length, 1);
  assert.equal((await mails("founder2")).length, 1);
  assert.equal(last.nothingNew, 2);

  const friend = (await s.login("founder3@example.com")).accessToken, id = (await call("/users/founder1", "GET", undefined, friend)).data.user.id;
  await call("/world/cheer", "POST", { id }, friend);
  await side("/world-restart"); // saves the game at once
  await call("/posts", "POST", { type: "post", body: "Something new" }, friend);
  await send("founder1", "founder2");
  const again = (await mails("founder1"))[1], other = (await mails("founder2"))[1];
  assert.match(again.subject, /cheered for Tadka Town/);
  assert.match(again.html, /cheered for Tadka Town/);
  assert.match(again.html, /1 letter waiting for you/);
  assert.ok(!/New in the game/.test(again.html));
  assert.match(other.subject, /1 new post on startsy/);
  assert.match(other.html, /Fail here, not in real life/);
  assert.ok(!/How it works/.test(other.html), "announced once");
});

test("the owner sees both versions", async () => {
  const { previews } = await page();
  assert.match(previews.new.html, /Play startsy world/);
  assert.match(previews.mine.html, /Tadka Town/);
  assert.equal(previews.mine.example, "Tadka Town");
  assert.equal((await call("/admin/emails/test", "POST", { world: "mine" })).status, 200);
  assert.match((await side("/emails")).emails.at(-1).html, /Your startup in startsy world/);
});
