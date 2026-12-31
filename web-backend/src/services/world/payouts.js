// Paying out what a company has earned (founder, 2026-12-27: "any of the co-founder can click to transfer it into their personal account, when they click on it it
// sends an approval request to the other cofounders, when everyone accepts, according to the share in the company the money will be transferred"). A founder on
// their own needs nobody (take, in the engine). With co-founders somebody asks for a sum, d.pay = { id, by, sum, yes: [who has agreed], at }, and the last yes pays it. The sum is set aside as long
// ("yes keep it for 1 real world day"): out of the cash, where bills or a department head could spend it, and back in if it isn't paid.
// shortcut: nothing watches the clock; a request that is too old ends as soon as somebody of the startup plays.
import crypto from "node:crypto";
import { partOf as owned, payable } from "../../world/engine.js";
import { num } from "../../world/money.js";
import { emitTo } from "../live.js";
import { closed, shareOut, workplace } from "./crew.js";
import { show } from "./board.js";
import { gameFor, gameOf, touch } from "./games.js";
import { branches } from "./garage.js";
import { ask, called, note, say } from "./letters.js";
import { bossOf, people, present, put, several, spread } from "./together.js";

const LASTS = 864e5; // a real day
const bills = (n) => `${num(n)} S bills`;
const partOf = (d, id) => (id === bossOf(d) ? d.game.own : owned(d.game, id));
const tell = (id, text) => { note(id, "world_team", null, text); emitTo([id], "world", { say: text }); }; // where they play, and among their notices

export async function endPay(d, text, but) { // the request is over. text: what everybody reads, but whoever ended it
  const p = d.pay;
  if (!p) return;
  const all = people(d);
  d.pay = null; touch(d, true); // before anything is waited for: two last answers at once pay once
  if (d.game && put(d, null, 0, ["free"])) spread(d, all); // null when it has been paid, or the company is over
  for (const id of all) {
    const m = await gameOf(id);
    if (m) { m.asked = m.asked.filter((a) => a.id !== p.id); touch(m, true); }
    if (text && id !== but) tell(id, text); else emitTo([id], "world", {});
  }
}
export const lapse = async (d) => { if (d.pay && Date.now() - d.pay.at > LASTS) await endPay(d, `Nobody answered in time. ${bills(d.pay.sum)} are back in ${d.game.name}.`); };
async function now(id, pay) { // the startup somebody plays, as it is at this second; or, for a founder, the one of theirs in which this payout was asked for
  const mine = await gameFor(id), d = (!mine.job && mine.pay?.id !== pay && (await branches(mine)).find((x) => pay && x.pay?.id === pay)) || (await workplace(mine));
  if (!d.game || d.game.over) throw say("There is no startup here.", 404);
  await lapse(d);
  if (several(d)) { present(d); spread(d); }
  if (!d.game.over) return d;
  await closed(d);
  throw say(`${d.me.exits?.at(-1)?.name || "The company"} is over.`, 409);
}

export async function askPay(me, asked) {
  const d = await now(me._id), own = String(me._id), most = payable(d.game);
  if (!several(d)) throw say("You are on your own. Nobody has to agree.", 409);
  if (d.pay) throw say("One payout at a time. Answer that one first.", 409);
  const sum = most && asked <= most * 1.01 ? Math.min(asked, most) : asked; // "All" was a little more a second ago, before the last bills
  if (sum > most) throw say(most ? `Not more than ${bills(most)} can be paid out.` : "There is nothing to pay out yet.");
  put(d, null, 0, ["hold", sum]); spread(d);
  d.pay = { id: crypto.randomBytes(5).toString("hex"), by: own, sum, yes: [own], at: Date.now() };
  touch(d, true);
  for (const id of people(d)) if (id !== own) {
    const m = await gameFor(id);
    if (!d.pay) return; // somebody has left meanwhile
    ask(m, { id: d.pay.id, kind: "pay", from: own, sum });
    note(id, "world_team", me._id, `${called(me)} wants to pay out ${bills(sum)} from ${d.game.name}. You would get ${bills(Math.floor(sum * partOf(d, id)))}.`);
  }
  emitTo([own], "world", {});
}
export async function answerPay(me, id, how) { // yes, or no; whoever has asked takes it back with a no
  const own = String(me._id), mine = await gameFor(own), d = await now(own, id), p = d.pay;
  if (p?.id !== id) { mine.asked = mine.asked.filter((a) => a.id !== id); touch(mine, true); throw say("That payout isn't open any more.", 404); }
  if (how === "no") return endPay(d, p.by === own ? `${called(me)} took the payout back. ${bills(p.sum)} are in ${d.game.name} again.` : `${called(me)} said no. ${bills(p.sum)} are back in ${d.game.name}.`, own);
  if (!p.yes.includes(own)) p.yes.push(own);
  mine.asked = mine.asked.filter((a) => a.id !== id);
  touch(mine, true); touch(d, true);
  const all = people(d);
  if (!all.every((x) => p.yes.includes(x))) return emitTo(all, "world", {});
  const r = put(d, null, 0, ["take", p.sum]);
  const { name, owed } = d.game, got = all.map((x) => [x, x === bossOf(d) ? r.mine + r.tax : owed?.[x] || 0]), ends = endPay(d);
  spread(d, all); show(d);
  if (d.boss) { d.game.me.purse -= r.mine; d.game.owed = { ...d.game.owed, [bossOf(d)]: r.mine + r.tax }; } // the founder's money is where they are
  await shareOut(d);
  await ends;
  for (const [x, n] of got) tell(x, `${bills(n)} from ${name} ${n === 1 ? "is" : "are"} yours, less the income tax.`);
}
