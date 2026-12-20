// Unit tests for the notification email rules (services/email/plan.js). No server or database needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { planInstant, planMessages, planDaily, allowance, prefsOf, lastDailySlot, lastWeeklySlot, isDue, byPost, MIN, DAY } from "../src/services/email/plan.js";

const now = new Date("2026-12-07T10:00:00Z"); // a Monday, 15:30 in India
const ago = (ms) => new Date(now - ms);
const user = (id, prefs = {}, extra = {}) => [id, { _id: id, status: "active", emailPrefs: prefs, ...extra }];
let n = 0;
const note = (userId, type, extra = {}) => ({ _id: `n${++n}`, userId, type, createdAt: ago(MIN), actorId: `a${n}`, ...extra });

test("settings: defaults, and unknown values fall back to them", () => {
  assert.deepEqual(prefsOf({}), { follow: "instant", activity: "instant", messages: "instant", upvotes: "daily", weekly: "on", away: "on" });
  assert.equal(prefsOf({ emailPrefs: { upvotes: "instant", follow: "off" } }).upvotes, "daily", "upvotes can never be instant");
  assert.equal(prefsOf({ emailPrefs: { follow: "off" } }).follow, "off");
});

test("instant: followers grouped into one email; comments grouped per post", () => {
  const users = new Map([user("u1")]);
  const ns = [note("u1", "follow"), note("u1", "follow"), note("u1", "comment", { postId: "p1" }), note("u1", "reply", { postId: "p1" }), note("u1", "comment", { postId: "p2" })];
  const { emails, skip } = planInstant({ notifications: ns, users, log: [], now });
  assert.equal(skip.length, 0);
  assert.equal(emails.length, 2, "one follow email + one activity email");
  const follow = emails.find((e) => e.kind === "follow");
  assert.equal(follow.notificationIds.length, 2);
  const act = emails.find((e) => e.kind === "activity");
  assert.deepEqual(act.byPost.map((p) => [p.postId, p.count]).sort(), [["p1", 2], ["p2", 1]]);
});

test("instant: upvotes never email instantly; welcome/moderation never email; off is skipped", () => {
  const users = new Map([user("u1", { follow: "off" })]);
  const ns = [note("u1", "upvote", { postId: "p1" }), note("u1", "welcome"), note("u1", "follow")];
  const { emails, skip } = planInstant({ notifications: ns, users, log: [], now });
  assert.equal(emails.length, 0);
  assert.deepEqual(skip.sort(), [ns[1]._id, ns[2]._id].sort(), "welcome + follow(off) skipped; the upvote waits for the digest");
});

test("instant: at most one of each kind per 10 minutes, then it waits (stays pending)", () => {
  const users = new Map([user("u1")]);
  const log = [{ userId: "u1", kind: "follow", sentAt: ago(4 * MIN) }];
  const { emails, skip } = planInstant({ notifications: [note("u1", "follow"), note("u1", "comment", { postId: "p" })], users, log, now });
  assert.deepEqual(emails.map((e) => e.kind), ["activity"]);
  assert.equal(skip.length, 0, "the follow is not dropped, just not yet");
  const later = planInstant({ notifications: [note("u1", "follow")], users, log: [{ userId: "u1", kind: "follow", sentAt: ago(11 * MIN) }], now });
  assert.equal(later.emails.length, 1);
});

test("at most 5 emails a day per person", () => {
  const log = Array.from({ length: 5 }, (_, i) => ({ userId: "u1", kind: ["follow", "activity", "message", "daily", "weekly"][i], sentAt: ago((i + 1) * 60 * MIN) }));
  assert.deepEqual(allowance(log, "u1", "follow", now), { ok: false, reason: "daily-cap" });
  assert.equal(allowance(log, "u2", "follow", now).ok, true, "other people are not affected");
  assert.equal(allowance(log, "u1", "follow", new Date(+now + DAY)).ok, true, "a day later it is fine again");
  const { emails } = planInstant({ notifications: [note("u1", "follow")], users: new Map([user("u1")]), log, now });
  assert.equal(emails.length, 0);
});

test("stale (2+ days) and banned people's notifications are skipped, not sent late", () => {
  const users = new Map([user("u1"), user("u2", {}, { status: "banned" })]);
  const ns = [note("u1", "follow", { createdAt: ago(3 * DAY) }), note("u2", "follow")];
  const { emails, skip } = planInstant({ notifications: ns, users, log: [], now });
  assert.equal(emails.length, 0);
  assert.equal(skip.length, 2);
});

test("messages: only after 15 minutes unread, and only once until the chat is read", () => {
  const users = new Map([user("u1"), user("u2", { messages: "off" })]);
  const row = (o) => ({ userId: "u1", chatId: "c1", lastReadAt: ago(DAY), lastMessageAt: ago(20 * MIN), ...o });
  assert.equal(planMessages({ unread: [row({ lastMessageAt: ago(5 * MIN) })], users, log: [], now }).emails.length, 0, "too early");
  assert.equal(planMessages({ unread: [row({ lastReadAt: ago(MIN) })], users, log: [], now }).emails.length, 0, "read already");
  assert.equal(planMessages({ unread: [row({ userId: "u2" })], users, log: [], now }).emails.length, 0, "turned off");
  const first = planMessages({ unread: [row(), row({ chatId: "c2" })], users, log: [], now });
  assert.equal(first.emails.length, 1, "one email for both chats");
  assert.deepEqual(first.emails[0].refs, ["c1", "c2"]);
  const told = [{ userId: "u1", kind: "message", refs: ["c1"], sentAt: ago(12 * MIN) }];
  assert.equal(planMessages({ unread: [row()], users, log: told, now: new Date(+now + 30 * MIN) }).emails.length, 0, "already told about c1");
});

test("daily digest: upvotes (and daily comments) grouped, once per day after 9:00 India time", () => {
  const slot = lastDailySlot(now);
  assert.equal(slot.toISOString(), "2026-12-07T03:30:00.000Z");
  assert.equal(lastDailySlot(new Date("2026-12-07T02:00:00Z")).toISOString(), "2026-12-06T03:30:00.000Z", "before 9:00 IST = yesterday's slot");
  const users = new Map([user("u1", { activity: "daily" }), user("u2", {}, { lastDailyDigestAt: ago(MIN) })]);
  const ns = [note("u1", "upvote", { postId: "p1" }), note("u1", "upvote", { postId: "p1" }), note("u1", "comment", { postId: "p2" }), note("u2", "upvote", { postId: "p3" }), note("u1", "follow")];
  const { emails } = planDaily({ notifications: ns, users, log: [], now, slot });
  assert.equal(emails.length, 1, "u2 already had today's digest");
  assert.deepEqual(emails[0].upvotes, [{ postId: "p1", count: 2 }]);
  assert.equal(emails[0].activity[0].count, 1);
  assert.equal(emails[0].notificationIds.length, 3, "the follow is not part of the digest");
});

test("weekly slot is Monday 9:00 India time", () => {
  assert.equal(lastWeeklySlot(now).toISOString(), "2026-12-07T03:30:00.000Z");
  assert.equal(lastWeeklySlot(new Date("2026-12-10T12:00:00Z")).toISOString(), "2026-12-07T03:30:00.000Z", "Thursday -> this Monday");
  assert.equal(lastWeeklySlot(new Date("2026-12-07T01:00:00Z")).toISOString(), "2026-11-30T03:30:00.000Z", "Monday before 9:00 -> last Monday");
  assert.equal(isDue(null, lastWeeklySlot(now)), true);
  assert.equal(isDue(ago(MIN), lastWeeklySlot(now)), false);
});

test("byPost keeps distinct actors and orders by newest activity", () => {
  const g = byPost([note("u", "comment", { postId: "a", actorId: "x", createdAt: ago(10 * MIN) }), note("u", "comment", { postId: "b", actorId: "y" }), note("u", "reply", { postId: "a", actorId: "x" , createdAt: ago(20 * MIN) })]);
  assert.deepEqual(g, [{ postId: "b", count: 1, actorIds: ["y"] }, { postId: "a", count: 2, actorIds: ["x"] }]);
});
