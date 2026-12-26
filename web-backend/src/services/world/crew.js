// Real people in a startup (founder, 2026-12-26: "let the startsy founders have a option for hiring real people ... view all the builders on
// the app with their skills, if he clicks on them and agree on monthly salary they can co op in the startup"). The founder names a job and
// a salary, the builder says yes, no, or what they would join for. Then both play the same startup (together.js). Nobody has two jobs
// ("Don't allow moon lighting"): whoever works for somebody has no startup of their own as long. One they had before sleeps until they leave.
import { WebUser } from "../../models/WebUser.js";
import { DAY, HEADS, HOUR } from "../../world/numbers.js";
import { repOf } from "../../world/engine.js";
import { emitTo } from "../live.js";
import { authorCard } from "../shape.js";
import { blockedIds } from "../social.js";
import { wordsOf } from "../text.js";
import { board, show, tell, workers } from "./board.js";
import { gameFor, gameOf, touch } from "./games.js";
import { economy } from "./economy.js";
import { ask, called, isOpen, note, running, say } from "./letters.js";
import { people, present, put, seatOf, several, spread } from "./together.js";

const PAGE = 20, REAL_DAY = 864e5;
const title = (h) => HEADS[h].name;
const taken = (d, h) => d.game.crew[h] || d.joins.some((j) => j[0] === h);
const alone = (d) => d.sid && Date.now() - (d.seenAt || 0) < 60_000; // its founder is playing at the moment, and their browser is ahead of the server

export async function builders(me, words, page) { // every builder on startsy, whoever was here last first
  const mine = await gameOf(me._id), blocked = await blockedIds(me._id);
  const list = await WebUser.find({
    status: "active", username: { $exists: true, $ne: "" }, roles: "builder", _id: { $nin: [me._id, ...blocked] },
    ...(words && { $and: wordsOf(words).map((w) => ({ $or: [{ name: w }, { username: w }, { college: w }, { city: w }, { "builder.skills": w }] })) }),
  }).sort({ lastActiveAt: -1, _id: 1 }).skip(page * PAGE).limit(PAGE + 1).select("username name avatarUrl roles levels college city bio builder").lean();
  const all = await board(), jobs = workers();
  return {
    more: list.length > PAGE,
    list: list.slice(0, PAGE).map((u) => {
      const id = String(u._id), o = mine?.offers.findLast((x) => x.to === id && isOpen({ ...x, kind: "job" }));
      return { ...authorCard(u), skills: u.builder?.skills || [], hours: u.builder?.hoursPerWeek || 0, bio: u.bio, place: u.college || u.city || "", works: jobs.get(id)?.c.name || null, runs: all.get(id)?.name || null, asked: o && (!o.how ? "open" : o.how === "no" ? "no" : null) };
    }),
  };
}

export async function offer(me, other, h, part) {
  const d = await running(me._id), s = d.game;
  if (HEADS[h].from > s.stage) throw say("That job isn't open yet.");
  if (taken(d, h)) throw say(`You have a ${title(h)} from startsy already.`);
  if (!(await WebUser.exists({ _id: other, status: "active", roles: "builder" }))) throw say("They aren't a builder any more.", 404);
  const them = await gameFor(other);
  if (them.job) throw say("They work for somebody else at the moment.");
  if (them.asked.some((a) => isOpen(a) && a.kind === "job" && a.from === String(me._id))) throw say("They haven't answered your last offer yet.");
  if (them.asked.filter(isOpen).length >= 20) throw say("They have a lot of questions to answer. Try somebody else first.");
  d.offers = d.offers.filter((o) => Date.now() - o.at < 3 * REAL_DAY);
  if (d.offers.some((o) => o.to === String(other) && o.how === "no")) throw say("They have just said no. Try again in a few days.");
  if (d.offers.filter((o) => Date.now() - o.at < REAL_DAY).length >= 10) throw say("Ten offers a day is the limit.");
  d.offers.push({ to: String(other), at: Date.now() });
  touch(d);
  ask(them, { kind: "job", from: me._id, h, part, level: Math.max(1, s.team[h]) }); // level: what the salary is worked out from
  note(other, "world_job", me._id, `${s.name} wants you as its ${title(h)} in startsy world.`);
}

export async function answer(me, id, how, part) { // how: yes, no, or pay: what they would join for
  const mine = await gameFor(me._id), a = mine.asked.find((x) => x.id === id && isOpen(x) && (x.kind === "job" || x.kind === "pay"));
  if (!a) throw say("That question isn't open any more.", 404);
  const them = await gameOf(a.from), [d, m] = a.kind === "job" ? [them, mine] : [mine, them]; // d: the startup, m: the builder
  const done = () => {
    mine.asked = mine.asked.filter((x) => x.id !== id); touch(mine, true);
    const o = a.kind === "job" && them?.offers.findLast((x) => x.to === String(me._id));
    if (o) { o.how = how; touch(them, true); }
  };
  if (how === "no") { done(); note(a.from, "world_team", me._id, a.kind === "job" ? `${called(me)} doesn't want to be your ${title(a.h)}.` : `${d.game?.name || "The startup"} doesn't want to pay what you asked for.`); return; }
  const staff = m?.game && (several(m) || m.joins.length);
  if (m === mine && (m.job || staff)) throw say(m.job ? "One job at a time. Leave the one you have first." : "People work for you. Let them go first."); // the question stays open
  const why = !m ? "They aren't here any more." : m.job ? "They work for somebody else now." : staff ? "People work for them now. They can't come."
    : !d?.game || d.game.over || d.job ? "That startup isn't there any more." : taken(d, a.h) ? "Somebody else got that job." : null;
  if (why) { done(); throw say(why, 409); }
  done();
  if (how === "pay" && a.kind === "job") { ask(d, { kind: "pay", from: me._id, h: a.h, part, level: Math.max(1, d.game.team[a.h]) }); note(a.from, "world_job", me._id, `${called(me)} would join as your ${title(a.h)}, for another salary.`); return; }
  begin(d, m, a.h, a.part);
  note(a.from, "world_team", me._id, a.kind === "job" ? `${called(me)} is your ${title(a.h)} now. You run ${d.game.name} together.` : `You are the ${title(a.h)} of ${d.game.name} now.`);
}
function begin(d, m, h, part) {
  m.job = { at: String(d._id), h, since: Date.now() };
  m.asked = m.asked.filter((a) => a.kind !== "job");
  show(m); touch(m, true); // their own startup is off the map
  d.joins.push([h, String(m._id), part]);
  if (several(d) || !alone(d)) takeIn(d); // else the founder's browser first tells what it has done so far (sync in play.js)
  touch(d, true);
  emitTo([d._id, m._id], "world", {});
}
export function takeIn(d) { // whoever has said yes begins
  present(d);
  for (const [h, id, part] of d.joins) put(d, null, 0, ["mail", { does: [["hire", h, id, part]] }]);
  Object.assign(d, { joins: [], rev: d.rev + 1, told: null });
  show(d); spread(d); touch(d, true);
}
export async function workplace(me) { // the startup somebody plays: the one they work in, else their own
  const d = me.job ? await gameOf(me.job.at) : me;
  if (d?.game && d.joins.length) takeIn(d);
  if (d === me || (d?.game && seatOf(d, me._id) >= 0)) return d;
  ended(me); // the server stopped between saving the two of them
  return me;
}

function ended(m, d, h) { // free again: what they have earned makes their name bigger (all their jobs together, so leaving and coming back gains nothing), and their own startup goes on exactly where it fell asleep
  const { name, biz, crew } = d?.game || {}, earned = Math.round(crew?.[h]?.[3] || 0), me = m.game?.me || m.me, days = crew?.[h] ? Math.floor((d.game.t - crew[h][2]) / (24 * HOUR)) + 1 : 0;
  if (days) { const before = me.earned || 0, rep = repOf(before + earned) - repOf(before); me.earned = before + earned; me.rep = (me.rep || 0) + rep; me.jobs = [...(me.jobs || []).slice(-4), { name, biz, h, days, earned, rep }]; }
  m.job = null;
  if (m.game) Object.assign(m, { openedAt: new Date(Date.now() - m.game.t * 1000), rev: m.rev + 1, sid: null, told: null });
  show(m); touch(m, true);
}
const LEFT = { // [what the founder hears, what the builder hears]
  left: (who, name) => [`${who} doesn't work at ${name} any more. Somebody from the town has taken over.`],
  out: (who, name) => [null, `${name} has let you go. What you have earned there counts for your name.`],
  over: (who, name) => [null, `${name} is closed. You are free again, and what you have earned counts for your name.`],
  sold: (who, name) => [null, `${name} has been sold. You are free again, and what you have earned counts for your name.`],
};
export async function leave(id, how = "left") { // somebody's job ends
  const m = await gameOf(id), d = m?.job && (await gameOf(m.job.at));
  if (!m?.job) return;
  const { h } = m.job, name = d?.game?.name || "The startup", all = d?.game ? people(d) : [];
  if (d?.game && seatOf(d, id) >= 0) {
    if (!d.game.over) present(d);
    ended(m, d, h);
    if (d.game.over) delete d.game.crew[h]; else { put(d, null, 0, ["mail", { does: [["quit", h]] }]); show(d); spread(d, all); }
  } else { if (d) d.joins = d.joins.filter((j) => j[1] !== String(id)); ended(m); }
  if (d) touch(d, true);
  const [toFounder, toBuilder] = LEFT[how](called(await WebUser.findById(id).select("name username").lean()), name);
  if (toFounder && d) note(d._id, "world_team", id, toFounder);
  if (toBuilder) note(id, "world_team", d?._id || null, toBuilder);
  emitTo([id], "world", {});
}
export async function closed(d) { // the startup has been sold or listed: everybody who worked there is free, and what the founder is known for stays
  for (const id of people(d).slice(1).concat(d.joins.map((j) => j[1]))) await leave(id, "sold");
  tell(d, "exit", d.game.over);
  Object.assign(d, { me: d.game.me, game: null, joins: [] });
  show(d); touch(d, true);
}
export async function apart(id, other) { // blocked: these two don't work together any more, and what they have asked each other is gone. Without other: suspended or deleted, whatever job they have or give ends
  const d = await gameOf(id);
  if (!d) return;
  await Promise.all([board(), economy()]);
  for (const [x, y] of other ? [[d, String(other)], [await gameOf(other), String(id)]] : []) if (x) { x.asked = x.asked.filter((a) => a.from !== y); x.sent = x.sent.filter((o) => o.to !== y); touch(x, true); }
  if (d.job && (!other || d.job.at === String(other))) await leave(id);
  if (d.game) for (const x of people(d).slice(1).concat(d.joins.map((j) => j[1]))) if (!other || x === String(other)) await leave(x, other ? "left" : "over");
}
