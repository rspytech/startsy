// "Download the Android app" (2026-12-21): GET /app/download counts a download and sends the phone to the APK;
// Admin -> Insights shows how many people downloaded it and how many downloads in all.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";
import { ADMIN_EMAILS } from "../src/config/admins.js";

const PORT = 5460;
const APK = "https://example.com/startsy-1.2.0.apk";
let s, owner;
before(async () => {
  s = await startServer({ port: PORT });
  owner = (await s.login(ADMIN_EMAILS[0])).accessToken;
});
after(() => s?.stop());
const download = (q = "") => fetch(`http://localhost:${PORT}/web/v1/app/download${q}`, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14) Mobile" } });
const dash = async () => (await s.api("/admin/insights?days=7", { token: owner })).data.dash.downloads;

test("no APK set: the button goes back to the website and nothing is counted", async () => {
  const res = await download("?v=visitor-aaaa1111");
  assert.equal(res.status, 302);
  assert.match(res.headers.get("location"), /^https:\/\/(www\.)?startsy\.in\/?$/);
  assert.equal((await dash()).times, 0);
});

test("with an APK: sends the phone to the file and counts people and downloads", async () => {
  assert.equal((await s.api("/admin/app", { method: "PUT", token: owner, body: { version: "1.2.0", url: APK, notes: "" } })).status, 200);
  for (const q of ["?v=visitor-aaaa1111&p=/&f=intro", "?v=visitor-aaaa1111&p=/&f=end", "?v=visitor-bbbb2222&p=/settings&f=settings&s=instagram", "?p=/"]) {
    const res = await download(q);
    assert.equal(res.status, 302);
    assert.equal(res.headers.get("location"), APK);
  }
  const d = await dash();
  assert.equal(d.times, 4, "every press is a download");
  assert.equal(d.n, 3, "two browsers plus one without a number");
});

test("the admin's browser is not counted, and bad values are ignored", async () => {
  const start = (await dash()).times;
  assert.equal((await download("?n=1&v=visitor-cccc3333")).headers.get("location"), APK);
  assert.equal((await dash()).times, start);
  assert.equal((await download("?v=<script>&p=javascript:x&f=DROP&s=a b")).status, 302);
  assert.equal((await dash()).times, start + 1);
});

test("browsers can't send made-up downloads through the visit counter", async () => {
  const res = await s.api("/events", { method: "POST", body: { visitorId: "visitor-dddd4444", events: [{ name: "download", path: "/" }] } });
  assert.equal(res.status, 400);
});
