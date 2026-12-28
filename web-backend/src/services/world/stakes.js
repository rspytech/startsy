// A founder buys back a part of the company, with their own money (founder, 2026-12-28: "I also want an option as a founder in the game to buy out other
// investors or cofounders equity (applies when he leaves too)"). Whoever owns the part says yes, no, or names other numbers, and so to and fro. The startsy
// fund's part goes the same way through letters.js and Admin -> World -> Fund. Whoever owns the most of the company can also part with a co-founder without
// asking, but only by paying them what they have earned of it today ("the majority holder cant remove him if he can't offer him a buyout from his personal account").
import { act, purseOf, sellable, valueOf } from "../../world/engine.js";
import { num } from "../../world/money.js";
import { emitTo } from "../live.js";
import { show } from "./board.js";
import { shareOut } from "./crew.js";
import { gameFor, gameOf, touch } from "./games.js";
import { ask, called, coOf, isAbout, isOpen, letterFor, note, post, running, say } from "./letters.js";
import { present, put, several, spread } from "./together.js";

const bills = (n) => `${num(n)} S bills`, percent = (x) => `${Math.round(x * 1000) / 10}%`;
const NEAR = 0.0005; // parts are typed with one digit after the point: whoever names all of it means all of it
export const exact = (s, id, part) => { // the part that is meant, or an answer why not
  const has = sellable(s, id);
  if (has < NEAR) throw say(id ? "They own nothing of it that they could sell yet." : "The startsy fund owns nothing of your company.");
  if (part > has + NEAR) throw say(`${id ? "They can" : "The startsy fund can"} sell ${percent(has)} at most.`);
  return Math.abs(part - has) <= NEAR ? has : part;
};
const affords = (d, sum) => { const has = Math.floor(purseOf(d.game.me)); if (sum > has) throw say(`You have ${bills(has)} on your own account.`); };

export async function offerStake(me, id, { sum, part }) { // id: whose part it is
  const d = await running(me._id), m = await gameFor(id), own = exact(d.game, id, part);
  affords(d, sum);
  if ([...m.asked.filter((a) => a.kind === "stake" && a.from === String(me._id)), ...d.asked.filter((a) => a.kind === "stakeback" && a.from === id)].some(isOpen)) throw say("You two are talking about it already. One offer at a time.");
  ask(m, { kind: "stake", from: me._id, sum, part: own, value: Math.round(valueOf(d.game)), co: coOf(d) });
  note(id, "world_deal", me._id, `${called(me)} offers you ${bills(sum)} for ${percent(own)} of ${d.game.name}. Answer in startsy world.`);
}
export async function answerStake(me, id, how, { sum, part } = {}) { // how: yes, no, or offer: other numbers. A question "stake" is for whoever owns the part, "stakeback" for the founder
  const mine = await gameFor(me._id), a = mine.asked.find((x) => x.id === id && (x.kind === "stake" || x.kind === "stakeback") && isOpen(x));
  if (!a) throw say("That offer isn't open any more.", 404);
  const sells = a.kind === "stake", d = sells ? await gameOf(a.from) : mine, owner = sells ? String(me._id) : a.from;
  const done = () => { mine.asked = mine.asked.filter((x) => x !== a); touch(mine, true); }, off = (why) => { done(); throw say(why, 409); };
  if (!isAbout(a, d) || d.game.over || d.job) off("That startup isn't there any more.");
  const { name } = d.game;
  if (how === "no") { done(); note(a.from, "world_deal", me._id, sells ? `${called(me)} keeps their part of ${name}` : `${called(me)} doesn't want to pay ${bills(a.sum)} for your part of ${name}`); return {}; }
  if (how === "offer") {
    const own = exact(d.game, owner, part);
    if (sum === a.sum && Math.abs(own - a.part) < 1e-9) throw say("Those are the numbers on the table. Say yes, or name others.");
    if (!sells) affords(d, sum);
    done(); ask(await gameFor(a.from), { kind: sells ? "stakeback" : "stake", from: me._id, sum, part: own, was: [a.sum, a.part], value: Math.round(valueOf(d.game)), co: coOf(d) });
    note(a.from, "world_deal", me._id, `${called(me)} ${sells ? "wants" : "offers you"} ${bills(sum)} for ${percent(own)} of ${name}. ${sells ? "You offered" : "You asked for"} ${bills(a.sum)} for ${percent(a.part)}.`);
    return {};
  }
  if (sellable(d.game, owner) < a.part - 1e-9) off("That part has changed since then. Talk about it again.");
  if (purseOf(d.game.me) < a.sum) { if (!sells) affords(d, a.sum); off("They can't pay that any more."); }
  done();
  const letter = letterFor("stake", me._id, name, [["stake", owner, a.part, a.sum]]);
  note(a.from, "world_deal", me._id, sells ? `${called(me)} sells you ${percent(a.part)} of ${name} for ${bills(a.sum)}. Pay it in startsy world.` : `${called(me)} pays you ${bills(a.sum)} for ${percent(a.part)} of ${name}`);
  if (!several(d) && d.sid && Date.now() - (d.seenAt || 0) < 60_000) { post(d, letter); return sells ? {} : { letter }; } // the founder is playing alone: their browser is ahead of the server, so it pays (openLetter), and the server passes the money on
  await settle(d, letter);
  return {};
}
async function settle(d, letter) { // on the server, at once
  const move = ["mail", letter];
  if (several(d)) { present(d); if (!put(d, null, 0, move)) throw say("That didn't work out. Talk about it again.", 409); spread(d); } else { if (!act(d.game, move)) throw say("That didn't work out. Talk about it again.", 409); d.rev++; d.told = null; }
  await shareOut(d);
  show(d); touch(d, true);
  emitTo([d._id], "world", {});
}
