// One founder buys another one's company (founder, 2026-12-27: "a company as in a real person who made it"): an offer, another price if somebody likes,
// a yes. The buyer's company pays. What the seller gets goes to everybody who owns a part of it, as when it is sold to the fund (crew.js, closed()).
import { act, calm, valueOf } from "../../world/engine.js";
import { num } from "../../world/money.js";
import { board, named, show } from "./board.js";
import { closed } from "./crew.js";
import { gameOf, touch } from "./games.js";
import { ask, called, isOpen, letterFor, note, post, running, say } from "./letters.js";
import { present, put, several } from "./together.js";

const LEAST = 0.5, MOST = 3, STILL = 0.8; // what a company can cost against what it is worth; how much of its profit has to be left when they say yes
const bills = (n) => `${num(n)} S bills`, grossOf = (d) => Math.round(calm(d.game).gross);
const owing = (d) => d.letters.flatMap((l) => l.does).reduce((n, x) => n + (x[0] === "firm" ? x[6] : 0), 0); // bought already, the letter isn't open yet
const spends = (d) => Math.max(0, Math.floor(d.game.cash - owing(d)));
const smaller = (mine, c) => !!mine && c?.team > 0 && c.gross > 0 && c.gross < mine.gross;
const waiting = async (d) => { const id = String(d._id), t = d.bid && (await gameOf(d.bid)); return t && ([[t, "buy", id], [d, "sell", d.bid]].flatMap(([x, kind, from]) => x.asked.filter((a) => a.kind === kind && a.from === from && isOpen(a)))[0] || null); }; // their offer that is still open, on either side of the table
const fair = (t, price) => { const v = valueOf(t.game); if (price < v * LEAST || price > v * MOST) throw say(`Name a price between ${bills(Math.ceil(v * LEAST))} and ${num(Math.floor(v * MOST))}.`); };
const affords = (d, price) => { if (price > spends(d)) throw say(`Your company has ${bills(spends(d))} to spend.`); };

export async function firms(me, blocked) { // companies somebody could buy: smaller than their own, those they can pay first
  const d = await running(me._id), id = String(me._id), all = await board(), mine = all.get(id), can = spends(d), a = await waiting(d);
  const rows = [...all].filter(([x, c]) => x !== id && !blocked.has(x) && smaller(mine, c)).sort(([, x], [, y]) => (y.value * LEAST <= can) - (x.value * LEAST <= can) || y.value - x.value).slice(0, 10);
  return { can, waits: a && { id: d.bid, price: a.price, mine: a.kind === "sell" }, list: (await named(rows, me)).map((x) => ({ ...x, gross: all.get(x.id).gross })) };
}
export async function offerFirm(me, other, price) { // other: the id of whoever owns it
  const [d, t, all] = [await running(me._id), await running(other), await board()];
  if (!smaller(all.get(String(d._id)), all.get(String(t._id)))) throw say("You can buy a company that has a team and makes less than yours.");
  if (await waiting(d)) throw say("One offer at a time. They haven't answered the last one yet.");
  fair(t, price); affords(d, price);
  d.bid = String(t._id); touch(d, true);
  ask(t, { kind: "buy", from: me._id, price, gross: grossOf(t) });
  note(t._id, "world_deal", me._id, `${called(me)} would like to buy ${t.game.name} for ${bills(price)}`);
}
export async function answerFirm(me, id, how, price) { // how: yes, no, or price: another one. A question "buy" is for the owner, "sell" for whoever would buy
  const mine = await running(me._id), a = mine.asked.find((x) => x.id === id && (x.kind === "buy" || x.kind === "sell") && isOpen(x));
  if (!a) throw say("That offer isn't open any more.", 404);
  const them = await gameOf(a.from), [d, t] = a.kind === "buy" ? [them, mine] : [mine, them], buys = d === mine;
  const done = () => { mine.asked = mine.asked.filter((x) => x !== a); touch(mine, true); }, off = (why) => { done(); throw say(why, 409); };
  if (!them?.game || them.game.over || them.job) off("That startup isn't there any more.");
  if (how === "no") { done(); note(a.from, "world_deal", me._id, buys ? `${called(me)} doesn't want to pay ${bills(a.price)} for ${t.game.name}` : `${t.game.name} is not for sale`); return; }
  if (how === "price") {
    if (price === a.price) throw say("That is the price on the table. Say yes, or name another one.");
    fair(t, price); if (buys) affords(d, price);
    done(); ask(them, { kind: buys ? "buy" : "sell", from: me._id, price, was: a.price, gross: a.gross });
    note(a.from, "world_deal", me._id, buys ? `${called(me)} offers ${bills(price)} for ${t.game.name}. You asked for ${num(a.price)}` : `${t.game.name} costs ${bills(price)}, says ${called(me)}. You offered ${num(a.price)}`);
    return;
  }
  if (grossOf(t) < a.gross * STILL) off(buys ? "That company makes much less than when you talked about it. Look at it again." : "Your company makes much less than when you talked about it. They would have to look at it again.");
  if (a.price > spends(d)) off(buys ? `Your company has ${bills(spends(d))} to spend.` : "They can't pay that any more.");
  done();
  note(a.from, "world_deal", me._id, buys ? `${called(me)} buys ${t.game.name} for ${bills(a.price)}` : `${t.game.name} is yours, for ${bills(a.price)}`);
  const does = [["sold", a.price, "bought", String(d._id)]];
  if (!several(t) && t.sid && Date.now() - (t.seenAt || 0) < 60_000) { post(t, letterFor("buy", d._id, d.game.name, does)); return; } // its founder is playing: their browser opens the letter, then closed() hands the company over
  if (several(t)) { present(t); put(t, null, 0, ["mail", { does }]); } else act(t.game, ["mail", { does }]);
  t.rev++; t.told = null;
  await closed(t); show(d);
}
