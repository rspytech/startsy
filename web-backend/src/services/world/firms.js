// One founder buys another one's company (founder, 2026-12-27: "a company as in a real person who made it"): an offer with a few words, another price if somebody
// likes, a yes. The buyer's company pays, or the buyer with their own money (a.own; founder, 2026-12-31), and then it is theirs alone and only the seller's co-founders are asked. What the seller gets goes to everybody who owns a part of it, as when it is sold to the fund (crew.js, closed()), and the
// buyer runs it from then on, next to their own (garage.js). The startups of the game can be bought too, for what they are worth.
import { act, afterLent, calm, fairOf, outsideOf, owes, partOf, purseOf, valueOf } from "../../world/engine.js";
import { num } from "../../world/money.js";
import { gainTax } from "../../world/tax.js";
import { rivalsAt, startupOf } from "../../world/rivals.js";
import { Notification } from "../../models/Notification.js";
import { emitTo } from "../live.js";
import { board, named, show, today, whoIs } from "./board.js";
import { closed } from "./crew.js";
import { envFor } from "./economy.js";
import { ROOM, isTheirs, takeOver } from "./garage.js";
import { gameFor, gameOf, touch } from "./games.js";
import { ask, called, coOf, isAbout, isOpen, letterFor, note, post, running, say } from "./letters.js";
import { people, present, put, several } from "./together.js";

const LEAST = 0.5, MOST = 3, STILL = 0.8; // what a company can cost against what it is worth; how much of its profit has to be left when they say yes
const BUYER = 0, OWNER = 1; // who has said what in a.talk: [[who, price, words], ...], the last one last
const bills = (n) => `${num(n)} S bills`, grossOf = (d) => Math.round(calm(d.game).gross), quoted = (words) => (words ? `: "${words}"` : "");
const least = (value) => Math.max(1, Math.ceil(value * LEAST)), most = (value) => Math.max(1, Math.floor(value * MOST));
const owing = (d, own = false) => d.letters.flatMap((l) => l.does).reduce((n, x) => n + (x[0] === "firm" && !!x[8] === own ? x[6] : 0), 0); // bought already, the letter isn't open yet
const spends = (d) => Math.max(0, Math.floor(d.game.cash - owing(d)));
// Another founder is paid only from what the company has earned itself (founder, 2026-12-28): what they get is their own, and the startsy fund's money must not become
// somebody's own by buying a friend's company. x[7]: how much of something bought, but not paid for yet, was not earned.
const earned = (d) => Math.max(0, Math.min(spends(d), Math.floor(d.game.cash - outsideOf(d.game) - d.letters.flatMap((l) => l.does).reduce((n, x) => n + (x[0] === "firm" && !x[8] ? x[6] - (x[7] ?? x[6]) : 0), 0))));
const pocket = (d) => Math.max(0, Math.floor(purseOf(d.game.me) - owing(d, true)));
const waiting = async (d) => { const id = String(d._id), t = d.bid && (await gameOf(d.bid)); return t && ([[t, "buy", id], [d, "sell", d.bid]].flatMap(([x, kind, from]) => x.asked.filter((a) => a.kind === kind && a.from === from && isOpen(a)))[0] || null); }; // their offer that is still open, on either side of the table
const fair = (t, price) => { const v = fairOf(t.game); if (price < least(v) || price > most(v)) throw say(`Name a price between ${bills(least(v))} and ${num(most(v))}.`); };
const affords = (d, price, own) => { if (own) return pays(d, price, own); if (price > spends(d)) throw say(`Your company has ${bills(spends(d))} to spend.`); };
const pays = (d, price, own) => { if (own) { if (price > pocket(d)) throw say(`You have ${bills(pocket(d))} on your own account.`); return; } if (price > earned(d)) throw say(`Your company has earned ${bills(earned(d))} it can spend. Only earned money buys another founder's company.`); };
const full = (d) => d.garage.length >= ROOM && `You own ${ROOM + 1} companies already. Sell one first.`;

export async function firms(me, blocked) { // every company there is, with the least it costs: those they can pay first, then the cheapest
  const d = await running(me._id), id = String(me._id), can = spends(d), own = earned(d), mine = pocket(d), canPay = (x) => x.least <= Math.max(mine, x.game ? can : own), a = await waiting(d), cards = await board(), all = [...cards].filter(([x]) => x !== id && !blocked.has(x));
  const list = [...(await named(all, me)).map((x) => { const value = cards.get(x.id)?.fair ?? x.value; return { ...x, value, least: least(value) }; }), ...rivalsAt(today()).filter((r) => !isTheirs(d, r.id)).map((r) => ({ ...r, least: r.value }))];
  return { can, earned: own, mine, full: full(d) || null, waits: a && { id: d.bid, price: a.price, mine: a.kind === "sell" }, list: list.sort((x, y) => canPay(y) - canPay(x) || (canPay(x) ? y.value - x.value : x.least - y.least)) };
}
function forSale(d, id, price, own) { // one that is run by the game, which knows what it is worth
  const r = rivalsAt(today()).find((x) => x.id === id);
  if (!r || isTheirs(d, id)) throw say("That company isn't for sale any more.", 404);
  if (price < r.value) throw say(`${r.name} costs ${bills(r.value)}.`);
  affords(d, r.value, own);
  return r;
}
function fromGame(d, id, price, own) { // and says yes at once
  const r = forSale(d, id, price, own), s = startupOf(r, d.game.me, envFor(id)), cost = Math.min(r.value, Math.round(valueOf(s))), l = letterFor("firm", null, r.name, [["firm", id, r.name, r.biz, r.city, 0, cost]]); // never more than it is worth in their hands
  const lent = takeOver(d, s, { openedAt: new Date(Date.now() - s.t * 1000), paid: cost, due: l.id, from: id, mine: own });
  l.does[0].push(lent, ...(own ? [1] : [])); post(d, l);
}
export async function offerFirm(me, other, price, words = "", own = false) { // other: the id of whoever owns it, or of a startup of the game
  const d = await running(me._id), no = full(d);
  if (no) throw say(no);
  if (other.startsWith("game-")) {
    if (own || !others(d).length) return fromGame(d, other, price, own);
    const r = forSale(d, other, price);
    if (d.asked.some((a) => a.kind === "game" && isOpen(a))) throw say("One at a time. Your co-founders haven't answered the last one yet.");
    ask(d, { kind: "game", from: null, other, name: r.name, price, co: coOf(d) });
    return settle(d, d.asked.at(-1));
  }
  const t = await running(other);
  if (d === t) throw say("That one is yours already.");
  if (await waiting(d)) throw say("One offer at a time. They haven't answered the last one yet.");
  fair(t, price); pays(d, price, own);
  d.bid = String(t._id); touch(d, true);
  ask(t, { kind: "buy", from: me._id, price, ...(own && { own }), gross: grossOf(t), talk: [[BUYER, price, words]], worth: Math.round(fairOf(t.game)), co: coOf(t) });
  note(t._id, "world_deal", me._id, `${called(me)} would like to buy ${t.game.name} for ${bills(price)}${quoted(words)}`);
}
export async function takeBack(me) { // whoever offered changes their mind, as long as the company isn't theirs yet, and can make another offer (founder, 2026-12-29)
  const d = await running(me._id), a = await waiting(d);
  if (!a) throw say("That offer isn't open any more.", 404);
  const t = await gameOf(d.bid);
  await end(a.kind === "buy" ? t : d, a);
  // an owner who hasn't seen the offer yet doesn't hear of it at all, so offering and taking back again and again fills nobody's notices
  const { deletedCount } = await Notification.deleteMany({ userId: t._id, actorId: me._id, type: "world_deal", read: false, createdAt: { $gte: new Date(a.at) } });
  if (deletedCount) emitTo([t._id], "notification", {}); else note(t._id, "world_deal", me._id, `${called(me)} took back their offer for ${isAbout(a, t) ? t.game.name : "your company"}`);
  emitTo([t._id], "world", {});
}
// Buying a company and selling one to another founder needs a yes from every co-founder, on both sides, as a payout does (founder, 2026-12-28). It begins when the two founders
// agree: their question stays open meanwhile (a.yes: who has agreed, a.votes: who was asked), and every co-founder gets a question "vote" about it. The last yes settles it, one no ends it.
const others = (d) => [...people(d).slice(1), ...d.joins.map((j) => j[1])], nameOf = async (id) => (await whoIs([id]))[id]?.by || "Somebody";
const tableFor = async (mine, a) => { const them = a.from && (await gameOf(a.from)); return a.kind === "buy" ? [them, mine] : [mine, them]; }; // [who buys, who sells]: a "game" question has nobody who sells
async function end(mine, a) { // the talk is over, and nobody has to vote about it any more
  mine.asked = mine.asked.filter((x) => x !== a); touch(mine, true);
  for (const id of a.votes || []) { const m = await gameOf(id); if (m) { m.asked = m.asked.filter((x) => x.about !== a.id); touch(m, true); emitTo([id], "world", {}); } }
}
const afterTax = (s, sum, part) => sum - gainTax(sum - (s.paid || 0) * part);
async function agreed(mine, a, d, t) { // has everybody said yes? Whoever wasn't asked yet is asked now
  const wait = [a.own ? null : d, t].flatMap((x) => (x ? others(x).filter((id) => !a.yes?.includes(id)).map((id) => [id, x]) : [])), name = a.name || t.game.name;
  if (!wait.length) return true;
  if (!a.yes) { Object.assign(a, { yes: [], votes: [], at: Date.now() }); if (a.from) note(a.from, "world_deal", mine._id, `You two agree on ${bills(a.price)} for ${name}. Now every co-founder has to say yes.`); }
  touch(mine, true);
  for (const [id, x] of wait) {
    const m = await gameFor(id), buys = x === d;
    if (!mine.asked.includes(a)) return false; // somebody has said no meanwhile
    if (m.asked.some((q) => q.about === a.id && isOpen(q))) continue;
    a.votes = [...new Set([...a.votes, id])];
    ask(m, { kind: "vote", from: people(x)[0], owner: String(mine._id), about: a.id, buys, name, firm: x.game.name, price: a.price, ...(!buys && { gets: afterTax(x.game, Math.floor(Math.max(0, afterLent(x.game, a.price - owes(x.game)).left) * partOf(x.game, id)), partOf(x.game, id)) }) });
    note(id, "world_deal", people(x)[0], buys ? `${x.game.name} would like to buy ${name} for ${bills(a.price)}. Every co-founder has to agree.` : `${name} could be sold for ${bills(a.price)}. Every co-founder has to agree.`);
  }
  return false;
}
async function vote(me, voter, v, how) {
  voter.asked = voter.asked.filter((x) => x !== v); touch(voter, true);
  const id = String(me._id), mine = await gameOf(v.owner), a = mine?.asked.find((x) => x.id === v.about && isOpen(x)), table = a ? await tableFor(mine, a) : [];
  if (!a || !table.some((x) => x?.game && others(x).includes(id))) throw say("That offer isn't open any more.", 404);
  if (how === "no") { await end(mine, a); for (const x of table) if (x) note(x._id, "world_deal", me._id, `${called(me)} said no, so ${v.name} ${x === table[0] ? "isn't bought" : "isn't sold"}.`); return; }
  a.yes = [...new Set([...a.yes, id])]; touch(mine, true);
  try { await settle(mine, a); } catch (e) { if (e.say) note(mine._id, "world_deal", null, `${v.name}: ${e.message}`); throw e.say ? say("Everybody agreed, but it can't be done any more.", 409) : e; }
}
export async function answerFirm(me, id, how, price, words = "") { // how: yes, no, or price: another one, or the same one with a few words. A question "buy" is for the owner, "sell" for whoever would buy
  const voter = await gameFor(me._id), v = voter.asked.find((x) => x.id === id && x.kind === "vote" && isOpen(x));
  if (v) { if (how === "price") throw say("Say yes or no."); return vote(me, voter, v, how); }
  const mine = await running(me._id), a = mine.asked.find((x) => x.id === id && ["buy", "sell", "game"].includes(x.kind) && isOpen(x));
  if (!a) throw say("That offer isn't open any more.", 404);
  if (how === "yes") return settle(mine, a);
  if (a.kind === "game") { if (how === "price") throw say("Its price is fixed."); return end(mine, a); }
  const [d, t] = await tableFor(mine, a), them = d === mine ? t : d, buys = d === mine, done = () => end(mine, a);
  if (!there(a, them, t)) { await done(); throw say("That startup isn't there any more.", 409); }
  if (how === "no") { await done(); note(a.from, "world_deal", me._id, `${buys ? `${called(me)} doesn't want to pay ${bills(a.price)} for ${t.game.name}` : `${t.game.name} is not for sale`}${quoted(words)}`); return; }
  if (price === a.price && !words) throw say("That is the price on the table. Say yes, name another one, or write a few words.");
  fair(t, price); if (buys) pays(d, price, a.own);
  await done(); ask(them, { kind: buys ? "buy" : "sell", from: me._id, price, ...(a.own && { own: true }), was: a.price, gross: a.gross, talk: [...(a.talk || []), [buys ? BUYER : OWNER, price, words]].slice(-12), worth: Math.round(fairOf(t.game)), co: coOf(t) });
  note(a.from, "world_deal", me._id, `${price === a.price ? `${called(me)} answers about ${t.game.name}` : buys ? `${called(me)} offers ${bills(price)} for ${t.game.name}. You asked for ${num(a.price)}` : `${t.game.name} costs ${bills(price)}, says ${called(me)}. You offered ${num(a.price)}`}${quoted(words)}`);
}
const there = (a, them, t) => !!them?.game && !them.game.over && !them.job && isAbout(a, t);
async function settle(mine, a) { // both founders have said yes: the co-founders are asked, and then the company changes hands
  const [d, t] = await tableFor(mine, a), buys = d === mine, by = await nameOf(String(mine._id)), off = async (why) => { await end(mine, a); throw say(why, 409); };
  if (a.kind === "game") {
    if (!isAbout(a, d)) await off("You run another company now.");
    if (full(d)) await off(full(d));
    try { forSale(d, a.other, a.price); } catch (e) { await off(e.message); }
    if (!(await agreed(mine, a, d))) return { waits: true };
    if (!mine.asked.includes(a)) return;
    end(mine, a).catch(() => {}); // not waited for: what was looked at above has to be true still
    return fromGame(d, a.other, a.price);
  }
  if (!there(a, buys ? t : d, t)) await off("That startup isn't there any more.");
  if (grossOf(t) < a.gross * STILL) await off(buys ? "That company makes much less than when you talked about it. Look at it again." : "Your company makes much less than when you talked about it. They would have to look at it again.");
  if (a.own && a.price > pocket(d)) await off(buys ? `You have ${bills(pocket(d))} on your own account.` : "They can't pay that any more.");
  if (!a.own && a.price > earned(d)) await off(buys ? `Your company has earned ${bills(earned(d))} it can spend. Only earned money buys another founder's company.` : "They can't pay that any more.");
  if (full(d)) await off(buys ? full(d) : "They own as many companies as one founder can.");
  if (!(await agreed(mine, a, d, t))) return { waits: true };
  if (!mine.asked.includes(a)) return; // two last answers at once settle it once
  end(mine, a).catch(() => {}); // not waited for: what was looked at above has to be true still
  note(a.from, "world_deal", mine._id, buys ? `${by} buys ${t.game.name} for ${bills(a.price)}` : `${t.game.name} is yours, for ${bills(a.price)}`);
  const does = [["sold", a.price, "bought", String(d._id), ...(a.own ? [1] : [])]];
  if (!several(t) && t.sid && Date.now() - (t.seenAt || 0) < 60_000) { post(t, letterFor("buy", d._id, d.game.name, does)); return; } // its founder is playing: their browser opens the letter, then closed() hands the company over
  if (several(t)) { present(t); put(t, null, 0, ["mail", { does }]); } else act(t.game, ["mail", { does }]);
  t.rev++; t.told = null;
  await closed(t); show(d);
}
