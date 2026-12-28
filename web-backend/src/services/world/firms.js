// One founder buys another one's company (founder, 2026-12-27: "a company as in a real person who made it"): an offer with a few words, another price if somebody
// likes, a yes. The buyer's company pays. What the seller gets goes to everybody who owns a part of it, as when it is sold to the fund (crew.js, closed()), and the
// buyer runs it from then on, next to their own (garage.js). The startups of the game can be bought too, for what they are worth.
import { act, calm, outsideOf, valueOf } from "../../world/engine.js";
import { num } from "../../world/money.js";
import { rivalsAt, startupOf } from "../../world/rivals.js";
import { board, named, show, today } from "./board.js";
import { closed } from "./crew.js";
import { envFor } from "./economy.js";
import { ROOM, isTheirs, takeOver } from "./garage.js";
import { gameOf, touch } from "./games.js";
import { ask, called, coOf, isAbout, isOpen, letterFor, note, post, running, say } from "./letters.js";
import { present, put, several } from "./together.js";

const LEAST = 0.5, MOST = 3, STILL = 0.8; // what a company can cost against what it is worth; how much of its profit has to be left when they say yes
const BUYER = 0, OWNER = 1; // who has said what in a.talk: [[who, price, words], ...], the last one last
const bills = (n) => `${num(n)} S bills`, grossOf = (d) => Math.round(calm(d.game).gross), quoted = (words) => (words ? `: "${words}"` : "");
const least = (value) => Math.max(1, Math.ceil(value * LEAST)), most = (value) => Math.max(1, Math.floor(value * MOST));
const owing = (d) => d.letters.flatMap((l) => l.does).reduce((n, x) => n + (x[0] === "firm" ? x[6] : 0), 0); // bought already, the letter isn't open yet
const spends = (d) => Math.max(0, Math.floor(d.game.cash - owing(d)));
// Another founder is paid only from what the company has earned itself (founder, 2026-12-28): what they get is their own, and the startsy fund's money must not become
// somebody's own by buying a friend's company. x[7]: how much of something bought, but not paid for yet, was not earned.
const earned = (d) => Math.max(0, Math.min(spends(d), Math.floor(d.game.cash - outsideOf(d.game) - d.letters.flatMap((l) => l.does).reduce((n, x) => n + (x[0] === "firm" ? x[6] - (x[7] ?? x[6]) : 0), 0))));
const waiting = async (d) => { const id = String(d._id), t = d.bid && (await gameOf(d.bid)); return t && ([[t, "buy", id], [d, "sell", d.bid]].flatMap(([x, kind, from]) => x.asked.filter((a) => a.kind === kind && a.from === from && isOpen(a)))[0] || null); }; // their offer that is still open, on either side of the table
const fair = (t, price) => { const v = valueOf(t.game); if (price < least(v) || price > most(v)) throw say(`Name a price between ${bills(least(v))} and ${num(most(v))}.`); };
const affords = (d, price) => { if (price > spends(d)) throw say(`Your company has ${bills(spends(d))} to spend.`); };
const pays = (d, price) => { if (price > earned(d)) throw say(`Your company has earned ${bills(earned(d))} it can spend. Only earned money buys another founder's company.`); };
const full = (d) => d.garage.length >= ROOM && `You own ${ROOM + 1} companies already. Sell one first.`;

export async function firms(me, blocked) { // every company there is, with the least it costs: those they can pay first, then the cheapest
  const d = await running(me._id), id = String(me._id), can = spends(d), own = earned(d), canPay = (x) => x.least <= (x.game ? can : own), a = await waiting(d), all = [...(await board())].filter(([x]) => x !== id && !blocked.has(x));
  const list = [...(await named(all, me)).map((x) => ({ ...x, least: least(x.value) })), ...rivalsAt(today()).filter((r) => !isTheirs(d, r.id)).map((r) => ({ ...r, least: r.value }))];
  return { can, earned: own, full: full(d) || null, waits: a && { id: d.bid, price: a.price, mine: a.kind === "sell" }, list: list.sort((x, y) => canPay(y) - canPay(x) || (canPay(x) ? y.value - x.value : x.least - y.least)) };
}
function fromGame(d, id, price) { // it is run by the game, which knows what it is worth and says yes at once
  const r = rivalsAt(today()).find((x) => x.id === id);
  if (!r || isTheirs(d, id)) throw say("That company isn't for sale any more.", 404);
  if (price < r.value) throw say(`${r.name} costs ${bills(r.value)}.`);
  affords(d, r.value);
  const s = startupOf(r, d.game.me, envFor(id)), cost = Math.min(r.value, Math.round(valueOf(s))), l = letterFor("firm", null, r.name, [["firm", id, r.name, r.biz, r.city, 0, cost]]); // never more than it is worth in their hands
  const lent = takeOver(d, s, { openedAt: new Date(Date.now() - s.t * 1000), paid: cost, due: l.id, from: id });
  l.does[0].push(lent); post(d, l);
}
export async function offerFirm(me, other, price, words = "") { // other: the id of whoever owns it, or of a startup of the game
  const d = await running(me._id), no = full(d);
  if (no) throw say(no);
  if (other.startsWith("game-")) return fromGame(d, other, price);
  const t = await running(other);
  if (d === t) throw say("That one is yours already.");
  if (await waiting(d)) throw say("One offer at a time. They haven't answered the last one yet.");
  fair(t, price); pays(d, price);
  d.bid = String(t._id); touch(d, true);
  ask(t, { kind: "buy", from: me._id, price, gross: grossOf(t), talk: [[BUYER, price, words]], co: coOf(t) });
  note(t._id, "world_deal", me._id, `${called(me)} would like to buy ${t.game.name} for ${bills(price)}${quoted(words)}`);
}
export async function answerFirm(me, id, how, price, words = "") { // how: yes, no, or price: another one, or the same one with a few words. A question "buy" is for the owner, "sell" for whoever would buy
  const mine = await running(me._id), a = mine.asked.find((x) => x.id === id && (x.kind === "buy" || x.kind === "sell") && isOpen(x));
  if (!a) throw say("That offer isn't open any more.", 404);
  const them = await gameOf(a.from), [d, t] = a.kind === "buy" ? [them, mine] : [mine, them], buys = d === mine;
  const done = () => { mine.asked = mine.asked.filter((x) => x !== a); touch(mine, true); }, off = (why) => { done(); throw say(why, 409); };
  if (!them?.game || them.game.over || them.job || !isAbout(a, t)) off("That startup isn't there any more.");
  if (how === "no") { done(); note(a.from, "world_deal", me._id, `${buys ? `${called(me)} doesn't want to pay ${bills(a.price)} for ${t.game.name}` : `${t.game.name} is not for sale`}${quoted(words)}`); return; }
  if (how === "price") {
    if (price === a.price && !words) throw say("That is the price on the table. Say yes, name another one, or write a few words.");
    fair(t, price); if (buys) pays(d, price);
    done(); ask(them, { kind: buys ? "buy" : "sell", from: me._id, price, was: a.price, gross: a.gross, talk: [...(a.talk || []), [buys ? BUYER : OWNER, price, words]].slice(-12), co: coOf(t) });
    note(a.from, "world_deal", me._id, `${price === a.price ? `${called(me)} answers about ${t.game.name}` : buys ? `${called(me)} offers ${bills(price)} for ${t.game.name}. You asked for ${num(a.price)}` : `${t.game.name} costs ${bills(price)}, says ${called(me)}. You offered ${num(a.price)}`}${quoted(words)}`);
    return;
  }
  if (grossOf(t) < a.gross * STILL) off(buys ? "That company makes much less than when you talked about it. Look at it again." : "Your company makes much less than when you talked about it. They would have to look at it again.");
  if (a.price > earned(d)) off(buys ? `Your company has earned ${bills(earned(d))} it can spend. Only earned money buys another founder's company.` : "They can't pay that any more.");
  if (full(d)) off(buys ? full(d) : "They own as many companies as one founder can.");
  done();
  note(a.from, "world_deal", me._id, buys ? `${called(me)} buys ${t.game.name} for ${bills(a.price)}` : `${t.game.name} is yours, for ${bills(a.price)}`);
  const does = [["sold", a.price, "bought", String(d._id)]];
  if (!several(t) && t.sid && Date.now() - (t.seenAt || 0) < 60_000) { post(t, letterFor("buy", d._id, d.game.name, does)); return; } // its founder is playing: their browser opens the letter, then closed() hands the company over
  if (several(t)) { present(t); put(t, null, 0, ["mail", { does }]); } else act(t.game, ["mail", { does }]);
  t.rev++; t.told = null;
  await closed(t); show(d);
}
