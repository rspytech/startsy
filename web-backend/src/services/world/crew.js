// Co-founders (founder, 2026-12-27: "the invite feature should be for everyone founders and builders for being a co-founder with equity, equity negotiations
// should be purely based of what number they agree on"). The founder names a department and a part of the company; the other one says yes, no, or another
// number, and so it goes to and fro until both agree. Then both play the same startup (together.js). Nobody has two ("Don't allow moon lighting"): whoever
// joins somebody has no startup of their own as long. One they had before sleeps until they leave. Nobody works for a salary any more: builders who did before that day are free again.
import { WebUser } from "../../models/WebUser.js";
import { DAY, HEADS, HOUR } from "../../world/numbers.js";
import { calm, fairOf, leader, purseOf, repFor, repOf, sellable, vested } from "../../world/engine.js";
import { num } from "../../world/money.js";
import { gainTax, paidOut, sale } from "../../world/tax.js";
import { emitTo } from "../live.js";
import { authorCard } from "../shape.js";
import { blockedIds, followedIds } from "../social.js";
import { wordsOf } from "../text.js";
import { board, show, tell, workers } from "./board.js";
import { gameFor, gameOf, touch } from "./games.js";
import { economy } from "./economy.js";
import { branches, close, ends, giveBack, takeOver, unpaid } from "./garage.js";
import { ask, called, coOf, isAbout, isOpen, letterFor, note, post, running, say } from "./letters.js";
import { endPay, lapse } from "./payouts.js";
import { bossOf, people, present, put, seatOf, several, spread } from "./together.js";

const PAGE = 20, REAL_DAY = 864e5;
const percent = (x) => `${Math.round(x * 1000) / 10}%`, field = (h) => HEADS[h].field;
const taken = (d, h) => d.game.crew[h] || d.joins.some((j) => j[0] === h);
const alone = (d) => d.sid && Date.now() - (d.seenAt || 0) < 60_000; // its founder is playing at the moment, and their browser is ahead of the server

export async function everybody(me, words, page) { // whom to ask: the people they follow, then everybody else, whoever was here last first
  const mine = await gameOf(me._id), [blocked, follows] = await Promise.all([blockedIds(me._id), words ? [] : followedIds(me._id)]);
  const find = (ids) => WebUser.find({
    status: "active", username: { $exists: true, $ne: "" }, _id: ids,
    ...(words && { $and: wordsOf(words).map((w) => ({ $or: [{ name: w }, { username: w }, { college: w }, { city: w }, { "builder.skills": w }] })) }),
  }).sort({ lastActiveAt: -1, _id: 1 }).select("username name avatarUrl roles levels college city bio builder").lean();
  const [near, list] = await Promise.all([page || !follows.length ? [] : find({ $in: follows, $nin: blocked }).limit(PAGE), find({ $nin: [me._id, ...blocked, ...follows] }).skip(page * PAGE).limit(PAGE + 1)]);
  const all = await board(), jobs = workers();
  return {
    more: list.length > PAGE,
    list: [...near.map((u) => ({ ...u, near: true })), ...list.slice(0, PAGE)].map((u) => {
      const id = String(u._id), o = mine?.offers.findLast((x) => x.to === id && Date.now() - x.at < 3 * REAL_DAY);
      return { ...authorCard(u), near: !!u.near, skills: u.builder?.skills || [], hours: u.builder?.hoursPerWeek || 0, bio: u.bio, place: u.college || u.city || "", works: jobs.get(id)?.c.name || null, runs: all.get(id)?.name || null, asked: o && (!o.how ? "open" : o.how === "no" ? "no" : null) };
    }),
  };
}

const owns = (d, share) => share <= d.game.own * 0.99; // nobody gives away the last bit
export async function offer(me, other, h, share) {
  const d = await running(me._id), s = d.game;
  if (taken(d, h)) throw say(`A co-founder runs ${field(h)} already.`);
  if (!owns(d, share)) throw say(`You own ${percent(s.own)} yourself. Offer less than that.`);
  if (String(me._id) === String(other) || !(await WebUser.exists({ _id: other, status: "active", username: { $exists: true, $ne: "" } }))) throw say("They aren't on startsy any more.", 404);
  const them = await gameFor(other);
  await workplace(them);
  if (them.job) throw say("They work for somebody else at the moment.");
  if (them.asked.some((a) => isOpen(a) && a.kind === "job" && a.from === String(me._id))) throw say("They haven't answered your last offer yet.");
  if (them.asked.filter(isOpen).length >= 20) throw say("They have a lot of questions to answer. Try somebody else first.");
  d.offers = d.offers.filter((o) => Date.now() - o.at < 3 * REAL_DAY);
  if (d.offers.some((o) => o.to === String(other) && o.how === "no")) throw say("They have just said no. Try again in a few days.");
  if (d.offers.filter((o) => Date.now() - o.at < REAL_DAY).length >= 10) throw say("Ten invitations a day is the limit.");
  d.offers.push({ to: String(other), at: Date.now() });
  touch(d);
  ask(them, { kind: "job", from: me._id, h, share, co: coOf(d) });
  note(other, "world_job", me._id, `${called(me)} wants you as a co-founder of ${s.name} in startsy world: ${percent(share)} of the company, and you run ${field(h)}.`);
}

export async function answer(me, id, how, share) { // how: yes, no, or share: what they would join for, or what the founder would give. a.kind: "job" asks whoever would join, "share" the founder
  const mine = await gameFor(me._id), a = mine.asked.find((x) => x.id === id && isOpen(x) && (x.kind === "job" || x.kind === "share"));
  if (!a) throw say("That question isn't open any more.", 404);
  const them = await gameOf(a.from), [d, m] = a.kind === "job" ? [them, mine] : [mine, them]; // d: the startup, m: whoever would join it
  const done = () => {
    mine.asked = mine.asked.filter((x) => x.id !== id); touch(mine, true);
    const o = how !== "share" && d?.offers.findLast((x) => x.to === String(m?._id));
    if (o) { o.how = how; touch(d, true); }
  };
  if (how === "no") { done(); note(a.from, "world_team", me._id, a.kind === "job" ? `${called(me)} doesn't want to join as a co-founder.` : `${d.game?.name || "The startup"} doesn't want to give you ${percent(a.share)}.`); return; }
  const staff = m?.game && (several(m) || m.joins.length);
  if (m === mine && (m.job || staff)) throw say(m.job ? "One job at a time. Leave the one you have first." : "People work for you. Let them go first."); // the question stays open
  const why = !m ? "They aren't here any more." : m.job ? "They work for somebody else now." : staff ? "People work for them now. They can't come."
    : !isAbout(a, d) || d.game.over || d.job ? "That startup isn't there any more." : taken(d, a.h) ? "Somebody else runs that now." : null;
  if (why) { done(); throw say(why, 409); }
  if (how === "share" && share === a.share) throw say("That is the number on the table. Say yes, or name another one.");
  if (!owns(d, how === "share" ? share : a.share)) throw say(a.kind === "job" ? `The founder owns ${percent(d.game.own)}. Ask for less than that.` : `You own ${percent(d.game.own)} yourself. Offer less than that.`);
  done();
  if (how === "share") {
    ask(them, { kind: a.kind === "job" ? "share" : "job", from: me._id, h: a.h, share, was: a.share, co: coOf(d) });
    note(a.from, "world_job", me._id, a.kind === "job" ? `${called(me)} would join ${d.game.name} as a co-founder for ${percent(share)}. You offered ${percent(a.share)}.` : `${d.game.name} offers you ${percent(share)}. You asked for ${percent(a.share)}.`);
    return;
  }
  begin(d, m, a.h, a.share);
  note(a.from, "world_team", me._id, a.kind === "job" ? `${called(me)} is your co-founder now. You run ${d.game.name} together.` : `You are a co-founder of ${d.game.name} now, with ${percent(a.share)} of it.`);
}
function begin(d, m, h, share) {
  m.job = { at: String(d._id), h, since: Date.now() };
  m.asked = m.asked.filter((a) => a.kind !== "job");
  show(m); touch(m, true); // their own startup is off the map
  d.joins.push([h, String(m._id), share]);
  if (several(d) || !alone(d)) takeIn(d); // else the founder's browser first tells what it has done so far (sync in play.js)
  touch(d, true);
  emitTo([d._id, m._id], "world", {});
}
const OFF = "Somebody has come or gone, so the payout is off and the money is back in the company.";
export function takeIn(d) { // whoever has said yes begins
  present(d);
  for (const [h, id, share] of d.joins) put(d, null, 0, ["mail", { does: [["hire", h, id, share]] }]);
  Object.assign(d, { joins: [], rev: d.rev + 1, told: null });
  show(d); spread(d); touch(d, true);
  endPay(d, OFF).catch((e) => console.error("World payout not ended:", e.message));
}
export async function workplace(me) { // the startup somebody plays: the one they work in, else their own
  let d = me.job ? await gameOf(me.job.at) : me;
  if (d?.game) for (const [id, part] of [...Object.values(d.game.crew).map((c) => [c[0], c[2]]), ...d.joins.map((j) => [j[1], j[2]])]) if (!part) await leave(id, "rules"); // had a salary, not a part of the company
  if (!me.job) d = me;
  if (d?.game && d.joins.length) takeIn(d);
  if (d?.game) await lapse(d);
  if (d === me || (d?.game && seatOf(d, me._id) >= 0)) return d;
  ended(me); // the server stopped between saving the two of them
  return me;
}

const paid = (d, id, i = 1) => (d.game?.over?.pays || []).reduce((n, x) => n + (x[0] === String(id) ? x[i] || 0 : 0), 0); // what their part of a company that is over was worth, after tax. i = 2: the tax
function ended(m, d, h) { // free again: what they have earned makes their name bigger (all their salaries together, so leaving and coming back gains nothing), and their own startup goes on exactly where it fell asleep
  const { name, biz, crew } = d?.game || {}, c = crew?.[h], me = m.game?.me || m.me;
  if (c) {
    const earned = Math.round(c[3] || 0), before = me.earned || 0, sum = paid(d, m._id), rep = repOf(before + earned) - repOf(before) + repFor(sum), part = d.game.over ? c[2] : vested(d.game, h); // c[3]: the salary of a job from before
    Object.assign(me, { earned: before + earned, rep: (me.rep || 0) + rep, purse: purseOf(me) + sum, tax: (me.tax || 0) + paid(d, m._id, 2), jobs: [...(me.jobs || []).slice(-4), { name, biz, h, days: Math.floor((d.game.t - c[1]) / (24 * HOUR)) + 1, earned: earned + sum, rep, ...(part && { part }) }] });
  }
  m.job = null;
  if (m.game) Object.assign(m, { openedAt: new Date(Date.now() - m.game.t * 1000), rev: m.rev + 1, sid: null, told: null });
  show(m); touch(m, true);
}
const LEFT = { // [what the founder hears, what the other one hears]. part: what they keep of the company, or what it brought them
  left: (who, name, part) => [`${who} has left ${name}${part && ` and keeps ${part} of it`}. The job is open again.`],
  out: (who, name, part, paid) => [null, `${name} goes on without you.${paid ? ` Your part of it was bought for ${bills(paid - gainTax(paid))} after tax, on your own account now.` : ""}`],
  over: (who, name) => [null, `${name} is closed. You are free again.`],
  sold: (who, name, part) => [null, `${name} has been sold${part && `, and your part of it brought you ${part}`}. You are free again.`],
  rules: (who, name) => [`New rules in startsy world: nobody works for a salary any more, so ${who} has left ${name}. Ask them to be your co-founder.`, `New rules in startsy world: nobody works for a salary any more. You are free again, and what you have earned at ${name} counts for your name.`],
  broke: (who, name, part) => [null, `${name} is bankrupt${part && `. After the debts, your part brought you ${part}`}. You are free again.`],
};
const bills = (n) => `${num(n)} S bills`;
export const buyOut = (s, id) => Math.round(fairOf(s) * sellable(s, id)); // what a co-founder has to be paid before they can be sent away
export async function part(me, id, agreed = 0) { // somebody has to go: only whoever owns the most decides that, never about the founder, and only by buying them out with their own money. agreed: the price they have seen
  const d = await workplace(await gameFor(me._id)), them = await gameOf(id);
  if (!d.game || (!them?.job && bossOf(d) !== String(id)) || (them.job && them.job.at !== String(d._id))) throw say("That job is over already.", 404);
  if (!them.job || String(me._id) === String(id)) throw say("The startup belongs to its founder.", 403);
  if (seatOf(d, me._id) !== leader(d.game)) throw say("Only whoever owns the biggest part can decide that.", 403);
  await endPay(d, OFF);
  if (!d.game || !them.job || seatOf(d, me._id) !== leader(d.game)) throw say("That job is over already.", 404); // meanwhile
  present(d);
  const s = d.game, who = String(id), price = buyOut(s, who), boss = seatOf(d, me._id) < 0, m = boss ? d : await gameOf(me._id), purse = boss ? s.me : m.game?.me || m.me, has = Math.floor(purseOf(purse));
  if (price > has) throw say(`Parting ways costs ${bills(price)}, for the part they have earned. You have ${bills(has)} on your own account.`);
  if (price > agreed * 1.05 + 1) throw say(`It costs ${bills(price)} now. Look at it again.`, 409);
  const share = sellable(s, who);
  if (share > 0) {
    if (!put(d, null, 0, ["mail", { does: [["stake", who, share, price, ...(boss ? [] : [String(me._id)])]] }])) throw say("That job is over already.", 404);
    if (!boss) { purse.purse = purseOf(purse) - price; show(m); touch(m, true); }
    spread(d);
    await shareOut(d);
  }
  return leave(id, "out", me, price);
}
export async function leave(id, how = "left", by, bought) { // somebody's job ends. by: who has decided it, and for how much their part was bought
  const m = await gameOf(id), d = m?.job && (await gameOf(m.job.at));
  if (!m?.job) return;
  const { h } = m.job, name = d?.game?.name || "The startup", all = d?.game ? people(d) : [];
  if (d) await endPay(d, how === "left" || how === "out" ? OFF : "", String(id));
  if (!m.job) return;
  let part = "";
  if (d?.game && seatOf(d, id) >= 0) {
    if (!d.game.over) present(d);
    const sum = paid(d, id), kept = d.game.over ? 0 : vested(d.game, h);
    part = sum ? bills(sum) : kept >= 0.0005 ? percent(kept) : "";
    ended(m, d, h);
    if (d.game.over) delete d.game.crew[h]; else { put(d, null, 0, ["mail", { does: [["quit", h, ...(how === "rules" ? [d.game.team[h]] : [])]] }]); show(d); spread(d, all); }
  } else { if (d) d.joins = d.joins.filter((j) => j[1] !== String(id)); ended(m); }
  if (d) touch(d, true);
  const who = called(await WebUser.findById(id).select("name username").lean()), [toFounder = null, toThem] = LEFT[how](who, name, part, bought);
  if (by && String(by._id) !== bossOf(d)) note(bossOf(d), "world_team", by._id, `${called(by)} owns the most of ${name}, has bought the part of ${who} and parted ways with them. The job is open again.`);
  if (toFounder && d) note(bossOf(d), "world_team", id, toFounder);
  if (toThem) note(id, "world_team", d ? bossOf(d) : null, toThem);
  emitTo([id], "world", {});
}
export async function closed(d) { // the startup is over, sold or bankrupt: everybody who worked there is free and gets their part, and what the founder is known for stays
  const { over, name, biz, city, lent } = d.game, crew = people(d).slice(1), gaps = Object.keys(d.game.crew), by = over.how === "bought" && (await gameOf(over.by));
  for (const id of crew.concat(d.joins.map((j) => j[1]))) await leave(id, over.how === "broke" ? "broke" : "sold");
  for (const id of new Set(over.pays.map(([id]) => id))) if (!crew.includes(id)) await payOut(id, ["purse", paid(d, id), paid(d, id, 2)], name);
  if (by?.game) { const l = letterFor("firm", d._id, name, [["firm", String(d._id), name, biz, city, 0, over.value]]); l.does[0].push(takeOver(by, d.game, { openedAt: d.openedAt, paid: over.value, due: l.id, gaps, mine: over.own })); if (over.own) l.does[0].push(1); post(by, l); } // another founder has bought it: it is theirs to run, and theirs to pay
  unpaid(d);
  if (d.boss) { // its founder plays another one, and hears of it there
    if (await ends(d, over)) { if (over.stake) await payOut(String(d.boss), ["purse", over.stake, over.tax || 0], name, true); note(d.boss, "world_team", null, `${name} ${over.how === "broke" ? "is bankrupt" : "is over"}${over.stake ? `. Your part of it brought you ${bills(over.stake)}` : ""}.`); }
    const boss = d.boss; d.me = d.game.me; close(d); return giveBack(boss, { back: over.back, lent });
  }
  tell(d, "exit", over);
  Object.assign(d, { me: d.game.me, game: null, joins: [], links: [], ...(d.fund?.status === "open" && { fund: { ...d.fund, status: "gone" } }) });
  show(d); touch(d, true);
  await giveBack(d._id, { back: over.back, lent });
}
export async function shareOut(d) { // a dividend: what belongs to the others who own a part of the company; and what was paid for parts of it. Each with its own tax (tax.js)
  const { owed, parts, name } = d.game;
  Object.assign(d.game, { owed: {}, parts: {} });
  for (const [id, sum] of Object.entries(owed || {})) await payOut(id, ["paid", sum], name, true);
  for (const [id, sum] of Object.entries(parts || {})) await payOut(id, ["purse", sum - gainTax(sum), gainTax(sum)], name, true);
}
export const owing = (s) => Object.keys(s.owed || {}).length + Object.keys(s.parts || {}).length > 0;
async function payOut(id, does, name, quiet) { // somebody who had left before still owned a part of it
  const m = await gameOf(id);
  if (!m) return;
  const old = quiet && m.letters.find((l) => l.kind === "part" && l.what === name && l.does[0][0] === does[0]); // many small dividends are one letter
  if (old) { old.does[0] = [does[0], old.does[0][1] + does[1], ...(does[2] ? [(old.does[0][2] || 0) + does[2]] : old.does[0].slice(2))]; touch(m, true); } else if (m.game && !m.job) post(m, letterFor("part", null, name, [does])); else { const me = m.game?.me || m.me; if (does[0] === "paid") paidOut(me, does[1]); else sale(me, does[1], does[2] || 0); show(m); touch(m, true); } // whoever plays at the moment has the newer copy of their own money
  if (!quiet) note(id, "world_team", null, `${name} is over. The part you still had of it brought you ${bills(does[1])}.`);
}
export async function apart(id, other) { // blocked: these two don't work together any more, and what they have asked each other is gone. Without other: suspended or deleted, whatever job they have or give ends
  const d = await gameOf(id);
  if (!d) return;
  await Promise.all([board(), economy()]);
  for (const [x, y] of other ? [[d, String(other)], [await gameOf(other), String(id)]] : []) if (x) { x.asked = x.asked.filter((a) => a.from !== y); x.sent = x.sent.filter((o) => o.to !== y); x.links = x.links.filter((l) => l.id !== y); touch(x, true); }
  const at = d.job && (await gameOf(d.job.at));
  if (d.job && (!other || !at || bossOf(at) === String(other))) await leave(id);
  for (const y of await branches(d)) for (const x of people(y).slice(1)) if (!other || x === String(other)) await leave(x, other ? "left" : "over");
  if (d.game) for (const x of people(d).slice(1).concat(d.joins.map((j) => j[1]))) if (!other || x === String(other)) await leave(x, other ? "left" : "over");
}
