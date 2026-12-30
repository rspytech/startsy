// What players do for each other in startsy world, and what startsy and its fund send. Everything somebody gets waits as a letter in
// their record until they open it in the game: { id, kind, at, from, what, does }. `does` is written here and only here
// (give() in src/world/engine.js reads it), so nobody can send themselves money.
import crypto from "node:crypto";
import { Notification } from "../../models/Notification.js";
import { Setting } from "../../models/Setting.js";
import { WebUser } from "../../models/WebUser.js";
import { ADMIN_EMAILS } from "../../config/admins.js";
import { fairOf, fundPart, paperDone, purseOf, valueOf } from "../../world/engine.js";
import { hows, priceOfPart, slide } from "../../world/fund.js";
import { num } from "../../world/money.js";
import { ROUNDS } from "../../world/path.js";
import { emitTo } from "../live.js";
import { memo } from "../cache.js";
import { cardsById } from "../shape.js";
import { gameFor, gameOf, touch } from "./games.js";
import { board, newsSince, tell, today, whoIs, workers } from "./board.js";

const DAY = 864e5, MOST = 40;
export const say = (text, status = 400) => Object.assign(new Error(text), { say: text, status }); // an error that is an answer for the player
export const called = (u) => u?.name || u?.username || "Somebody";
export const note = (userId, type, actorId, text) => Notification.create({ userId, type, actorId, text }).catch(() => {});
export const letterFor = (kind, from, what, does) => ({ id: crypto.randomBytes(5).toString("hex"), kind, at: Date.now(), from: from ? String(from) : null, what, does });

export function post(d, letter) { // into somebody's box; whoever has the game open gets it at once
  d.letters.push(letter);
  if (d.letters.length > MOST) d.letters.splice(0, d.letters.length - MOST);
  touch(d, true);
  emitTo([d._id], "world", {});
}
export function ask(d, question) { // a question they have to answer: { id, kind, from, at, ... }
  d.asked = [...d.asked.filter(isOpen), { id: crypto.randomBytes(5).toString("hex"), at: Date.now(), ...question, from: question.from ? String(question.from) : null }];
  touch(d, true);
  emitTo([d._id], "world", {});
}
const DAYS = { deal: 2, job: 3, share: 3, fund: 3, buy: 3, sell: 3, game: 3, vote: 3, stake: 3, stakeback: 3, pay: 1 };
export const isOpen = (a) => Date.now() - a.at < (DAYS[a.kind] || 0) * DAY && (a.kind !== "job" || a.share > 0) && (a.kind !== "deal" || a.rate > 0); // so long somebody has to answer. A deal without a rate is from before 2026-12-30. A job without a share was offered for a salary, until 2026-12-27
export async function box(d, since) { // what has come for somebody, and what has happened in the world
  const asked = d.asked.filter(isOpen), who = d.letters.length || asked.length ? await whoIs([...d.letters, ...asked].map((x) => x.from)) : {}, news = newsSince(since || 0).filter((x) => x.id !== String(d._id));
  return { letters: d.letters.map((l) => ({ ...l, who: who[l.from] || null })), asked: asked.map((a) => ({ ...a, who: who[a.from] || null })), ...(news.length && { news }) };
}
export const coOf = (d) => d.game.seed % 99991; // which of a founder's companies a question is about: they may have switched to another one since (garage.js)
export const isAbout = (a, d) => !!d?.game && (a.co === undefined || a.co === coOf(d));
export const running = async (id) => { const d = await gameOf(id); if (!d?.game || d.game.over || d.job) throw say("That startup isn't there any more.", 404); return d; };

// ---- cheering: once a day for each startup ------------------------------------------------------------------------------------------------
export async function cheer(me, other) {
  if (String(me._id) === String(other)) throw say("You can't cheer yourself. We tried.");
  const [mine, theirs] = [await gameFor(me._id), await running(other)], day = today();
  if (mine.cheered[other] === day) throw say("You cheered them today. Come back tomorrow.");
  const cheers = Object.fromEntries(Object.entries(mine.cheered).filter(([, x]) => x === day));
  if (Object.keys(cheers).length >= 30) throw say("Thirty cheers a day is the limit. Your voice needs a rest.");
  const first = !theirs.letters.some((l) => l.kind === "cheer");
  mine.cheered = { ...cheers, [other]: day };
  post(theirs, letterFor("cheer", me._id, "", [["secs", 90]]));
  if (first) note(theirs._id, "world_cheer", me._id, `${called(me)} cheered for ${theirs.game.name}. A present is waiting in startsy world.`);
  const letter = letterFor("thanks", theirs._id, "", [["cheer"], ["secs", 30]]);
  if (mine.game) post(mine, letter); else touch(mine);
  return { letter };
}

// ---- friends --------------------------------------------------------------------------------------------------------------------------------
export async function invite(me, other) {
  if (String(me._id) === String(other)) throw say("You are here already.");
  if ((await board()).has(String(other)) || workers().has(String(other))) throw say("They play here already.");
  const mine = await gameFor(me._id), day = today(), recent = Object.fromEntries(Object.entries(mine.invited).filter(([, x]) => day - x < 7));
  if (recent[other]) throw say("You invited them this week. Give them a little time.");
  if (Object.values(recent).filter((x) => x === day).length >= 20) throw say("Twenty invitations a day is the limit.");
  mine.invited = { ...recent, [other]: day };
  touch(mine);
  await note(other, "world_invite", me._id, `${called(me)} wants you in startsy world. Open a startup, and you both get a head start.`);
}
export async function joined(d, by) { // a newcomer opened their first startup and says who told them about it
  if (d.by || !by || String(by) === String(d._id)) return;
  const host = await gameOf(by);
  if (!host) return;
  d.by = by;
  host.friends = [...host.friends, d._id];
  post(d, letterFor("friend", by, "guest", [["friend"], ["boost", "all", 2, 600, "friend"]]));
  post(host, letterFor("friend", d._id, "host", [["friend"], ["boost", "all", 2, 900, "friend"]]));
  const who = (await cardsById([d._id])).get(String(d._id));
  note(by, "world_friend", d._id, `${called(who)} ${d.game ? `opened ${d.game.name} in` : "has joined"} startsy world because of you. You are both 5% better at everything now.`);
}

// ---- presents from startsy: the owner sends them in Admin -> World -------------------------------------------------------------------------
export const PRESENTS = { boost: [["boost", "all", 2, 600, "startsy"]], festival: [["boost", "want", 1.5, 1440, "startsy"]], cash: [["secs", 3600]] };
const setting = memo(60_000);
export const presents = () => setting.get("presents", async () => (await Setting.findById("world").lean())?.value?.presents || []);
export async function givePresent(kind, text, id) { // id: for one startup only
  if (id) return post(await running(id), letterFor("present", null, text, PRESENTS[kind]));
  const one = { id: crypto.randomBytes(4).toString("hex"), kind, text, at: Date.now() };
  await Setting.updateOne({ _id: "world" }, { $push: { "value.presents": { $each: [one], $slice: -10 } } }, { upsert: true });
  setting.clear();
}
export async function collect(d) { // what has come up for somebody who plays: presents of the last three days, an old question to the fund
  for (const p of await presents()) {
    if (d.got.includes(p.id) || Date.now() - p.at > 3 * DAY || p.at < +d.openedAt) continue;
    d.got = [...d.got.slice(-19), p.id];
    post(d, letterFor("present", null, p.text, PRESENTS[p.kind]));
  }
  if (d.fund?.status === "open" && Date.now() - d.fund.at > 3 * DAY) { d.fund = { ...d.fund, status: "late" }; post(d, letterFor("fund", null, "late", d.fund.buy ? [] : [["secs", 1800]])); }
}

// ---- the startsy fund: every round comes from it, and the owner of startsy decides (founder, 2026-12-27) --------------------------------------------
const toOwner = async (me, text) => { for (const x of await WebUser.find({ email: { $in: ADMIN_EMAILS } }).select("_id").lean()) note(x._id, "world_fund", me._id, text); }; // with an actor it is for the owner, without one for the founder
const FOUNDER = 0, FUND = 1, said = (f, who, { sum, part, note: words = "" }) => [...(f?.talk || (f ? [[FOUNDER, f.sum, f.part, f.note]] : [])), [who, sum, part, words]].slice(-12); // what both sides have named so far, the last one last
export async function askFund(me, { show, sum, part, use, note: words = "" }) { // show: [[what, how], ...] of src/world/fund.js
  const d = await running(me._id), s = d.game, f = d.fund, same = f?.stage === s.stage;
  if (!paperDone(s, 0)) throw say("The fund buys shares, and only a registered company has any. Get the first paper.");
  if (d.asked.some((a) => a.kind === "fund" && isOpen(a))) throw say("The fund has made you an offer. Answer that one first.");
  if (f?.status === "open" && (same || f.buy)) throw say("The fund is still reading what you have sent.");
  if (s.rounds.length >= Math.min(ROUNDS.length, Math.max(1, s.stage - 2))) throw say(s.rounds.length < ROUNDS.length ? "One round in every stage. Move up, then ask for the next one." : "You have had every round there is.");
  if (f?.status === "no" && same && !f.buy && Date.now() - f.answered < DAY) throw say("The fund has just said no. Ask again tomorrow, with better numbers.");
  if (!show.every(([what, how]) => hows(s, what).includes(how))) throw say("That can only be shown as a number.");
  const value = Math.round(valueOf(s));
  d.fund = { status: "open", at: Date.now(), round: s.rounds.length, sum, part, use, show: show.map(([what, how]) => slide(s, what, how)), note: words, talk: said(null, FOUNDER, { sum, part, note: words }), value, name: s.name, biz: s.biz, city: s.city, stage: s.stage, own: Math.round(s.own * 100) };
  touch(d, true);
  await toOwner(me, `${s.name} asks the startsy fund for ${num(sum)} S bills`);
  return d.fund;
}
export async function askBack(me, { sum, part }) { // the founder would like to buy back a part from the fund, with their own money (founder, 2026-12-28). buy: the same talk, the other way round
  const d = await running(me._id), s = d.game, f = d.fund, has = fundPart(s), own = Math.abs(part - has) <= 0.0005 ? has : part;
  if (d.asked.some((a) => a.kind === "fund" && isOpen(a))) throw say("The fund has made you an offer. Answer that one first.");
  if (f?.status === "open") throw say("The fund is still reading what you have sent.");
  if (f?.status === "no" && f.buy && Date.now() - f.answered < DAY) throw say("The fund has just said no. Ask again tomorrow.");
  if (own > has) throw say(`The startsy fund owns ${Math.round(has * 1000) / 10}% of your company.`);
  canPay(s, sum);
  d.fund = { status: "open", buy: true, at: Date.now(), sum, part: own, talk: said(null, FOUNDER, { sum, part: own }), value: Math.round(fairOf(s)), name: s.name, biz: s.biz, city: s.city, stage: s.stage, own: Math.round(s.own * 100) };
  touch(d, true);
  await toOwner(me, `${s.name} would like to buy back ${Math.round(own * 1000) / 10}% from the startsy fund for ${num(sum)} S bills`);
  return d.fund;
}
const canPay = (s, sum) => { const has = Math.floor(purseOf(s.me)); if (sum > has) throw say(`You have ${num(has)} S bills on your own account.`); };
const handOver = (d, { sum, part }) => { const letter = letterFor("fund", null, "back", [["stake", null, part, sum]]); post(d, letter); return letter; };
const pay = (d, { sum, part, use = 2, value }) => { // the money is on its way. A part of 1 is the whole company
  if (part < 1) tell(d, "raise", sum);
  const letter = letterFor("fund", null, "yes", [part < 1 ? ["round", sum, part, use, value] : ["sold", sum]]);
  post(d, letter);
  return letter;
};
export async function answerFund(id, how, { sum, part, note: words = "" } = {}) { // how: yes, no, or offer: other terms, which the founder has to accept
  const d = await gameOf(id), f = d?.fund;
  if (f?.status !== "open") throw say("That request has been answered.", 404);
  if (!d.game || d.game.over || d.job) { d.fund = { ...f, status: "gone" }; touch(d, true); throw say("That startup isn't there any more.", 404); }
  if (f.buy && how === "offer" && part > fundPart(d.game) + 0.0005) throw say(`The fund owns ${Math.round(fundPart(d.game) * 1000) / 10}% of it.`);
  d.fund = { ...f, status: how, answered: Date.now(), words, ...(how === "offer" && { offer: { sum, part }, talk: said(f, FUND, { sum, part, note: words }) }) };
  if (how === "yes" && f.buy) handOver(d, f); else if (how === "yes") pay(d, { sum: priceOfPart(f.value, 0.1), part: 0.1, ...f }); // the first part: for a request from before there were terms in it
  if (how === "no" && words) post(d, { ...letterFor("fund", null, "no", []), note: words });
  if (how === "offer") ask(d, { kind: "fund", sum, part, words, use: f.use, buy: f.buy, value: f.value, talk: d.fund.talk });
  touch(d, true);
  const wrote = words ? " and wrote you a note" : "";
  note(id, "world_fund", null, f.buy ? (how === "yes" ? `The startsy fund sells you ${Math.round(f.part * 1000) / 10}% of ${d.game.name}${wrote}. Pay it in startsy world.` : how === "no" ? `The startsy fund keeps its part of ${d.game.name}${wrote}.` : `The startsy fund wants ${num(sum)} S bills for ${Math.round(part * 1000) / 10}% of ${d.game.name}. Answer in startsy world.`) : how === "yes" ? `The startsy fund said yes${wrote}. The money is waiting in startsy world.` : how === "no" ? `The startsy fund said no this time${wrote}. Ask again tomorrow, with better numbers.`
    : part < 1 ? `The startsy fund has another idea: ${num(sum)} S bills for ${Math.round(part * 1000) / 10}% of ${d.game.name}. Answer in startsy world.` : `The startsy fund would like to buy ${d.game.name} for ${num(sum)} S bills. Answer in startsy world.`);
  return d.fund;
}
export async function takeFund(me, id, how, { sum, part, note: words = "" } = {}) { // the founder answers the fund's own offer: yes, no, or offer: their own numbers, and it is the fund's turn again (founder, 2026-12-28)
  const d = await running(me._id), a = d.asked.find((x) => x.id === id && x.kind === "fund" && isOpen(x));
  if (!a) throw say("That offer isn't open any more.", 404);
  if (a.buy && how !== "no") { canPay(d.game, how === "yes" ? a.sum : sum); if ((how === "yes" ? a.part : part) > fundPart(d.game) + 0.0005) throw say("The fund doesn't own that much of it."); }
  d.asked = d.asked.filter((x) => x !== a);
  if (how === "offer") {
    const s = d.game, f = d.fund, show = f.show?.map((x) => (hows(s, x.what).includes(x.how) ? slide(s, x.what, x.how) : x)); // the numbers of today, not of the day it began
    d.fund = { ...f, status: "open", at: Date.now(), sum, part, note: words, talk: said({ talk: a.talk || f.talk }, FOUNDER, { sum, part, note: words }), ...(show && { show }), value: Math.round((f.buy ? fairOf : valueOf)(s)), stage: s.stage };
    touch(d, true);
    await toOwner(me, `${s.name} answers the startsy fund: ${num(sum)} S bills for ${Math.round(part * 1000) / 10}%`);
    return { fund: d.fund };
  }
  if (d.fund) d.fund = { ...d.fund, status: how === "yes" ? "taken" : "refused" };
  touch(d, true);
  return how === "yes" ? { letter: a.buy ? handOver(d, { sum: a.sum, part: Math.min(a.part, fundPart(d.game)) }) : pay(d, a) } : {};
}
