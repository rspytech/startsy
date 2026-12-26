// What players do for each other in startsy world, and what startsy and its fund send. Everything somebody gets waits as a letter in
// their record until they open it in the game: { id, kind, at, from, what, does }. `does` is written here and only here
// (give() in src/world/engine.js reads it), so nobody can send themselves money.
import crypto from "node:crypto";
import { Notification } from "../../models/Notification.js";
import { Setting } from "../../models/Setting.js";
import { WebUser } from "../../models/WebUser.js";
import { ADMIN_EMAILS } from "../../config/admins.js";
import { calm, valueOf } from "../../world/engine.js";
import { FREE } from "../../world/path.js";
import { emitTo } from "../live.js";
import { memo } from "../cache.js";
import { cardsById } from "../shape.js";
import { gameFor, gameOf, touch } from "./games.js";
import { board, newsSince, today, whoIs, workers } from "./board.js";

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
  d.asked = [...d.asked.filter(isOpen), { id: crypto.randomBytes(5).toString("hex"), at: Date.now(), ...question, from: String(question.from) }];
  touch(d, true);
  emitTo([d._id], "world", {});
}
const DAYS = { deal: 2, job: 3, pay: 3 };
export const isOpen = (a) => Date.now() - a.at < DAYS[a.kind] * DAY; // so long somebody has to answer
export async function box(d, since) { // what has come for somebody, and what has happened in the world
  const asked = d.asked.filter(isOpen), who = d.letters.length || asked.length ? await whoIs([...d.letters, ...asked].map((x) => x.from)) : {}, news = newsSince(since || 0).filter((x) => x.id !== String(d._id));
  return { letters: d.letters.map((l) => ({ ...l, who: who[l.from] || null })), asked: asked.map((a) => ({ ...a, who: who[a.from] || null })), ...(news.length && { news }) };
}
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
  note(by, "world_friend", d._id, `${called(who)} opened ${d.game.name} in startsy world because of you. You are both 5% better at everything now.`);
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
  if (d.fund?.status === "open" && Date.now() - d.fund.at > 3 * DAY) { d.fund = { ...d.fund, status: "late" }; post(d, letterFor("fund", null, "late", [["secs", 1800]])); }
}

// ---- the startsy fund: the owner of startsy answers --------------------------------------------------------------------------------------------
export async function askFund(me, text) {
  const d = await running(me._id), s = d.game;
  if (s.stage < 3) throw say("The fund looks at startups from the Angel round on.");
  if (d.fund && Date.now() - d.fund.at < 7 * DAY) throw say(d.fund.status === "open" ? "The fund is still reading your last pitch." : "The fund reads one pitch a week from each startup.");
  const r = calm(s);
  d.fund = { status: "open", text, at: Date.now(), name: s.name, biz: s.biz, city: s.city, stage: s.stage, value: Math.round(valueOf(s)), rev: Math.round(r.rev), net: Math.round(r.net), own: Math.round(s.own * 100) };
  touch(d, true);
  for (const x of await WebUser.find({ email: { $in: ADMIN_EMAILS } }).select("_id").lean()) note(x._id, "world_fund", me._id, `${s.name} pitches to the startsy fund`); // with an actor it is for the owner, without one for the founder
  return d.fund;
}
export const PARTS = { no: 0, small: 0.03, medium: 0.06, large: 0.1 }; // the share of the company the fund takes
export async function answerFund(id, size, words = "") { // words: a note from the owner (founder, 2026-12-25: "i should be able to send a note of rejection")
  const d = await gameOf(id);
  if (d?.fund?.status !== "open") throw say("That pitch has been answered.", 404);
  const part = PARTS[size], cash = Math.round(d.fund.value * part * FREE); // as with every round: a tenth of it lands in the bank
  d.fund = { ...d.fund, status: size, cash, note: words };
  touch(d, true);
  if (d.game && (part || words)) post(d, { ...letterFor("fund", null, size, part ? [["fund", cash, part], ["boost", "want", 1.3, 1440, "startsy fund"]] : []), ...(words && { note: words }) });
  note(id, "world_fund", null, part ? "The startsy fund said yes. The money is waiting in startsy world." : words ? "The startsy fund said no this time and wrote you why. Read it in startsy world." : "The startsy fund said no this time. Pitch again next week with better numbers.");
  return d.fund;
}
