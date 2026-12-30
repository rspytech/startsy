// Deals between two startups: one uses what the other one makes and pays it a share of every sale (src/world/supply.js, deals.js). The
// founders name shares until one of them says yes; it runs until somebody ends it, a real day before. Both records keep the contract
// (`links`: { c, id: the partner, name, biz, hue, city, buys, slot, rate, at, to, game }), and market.js
// writes down with the time what the engine has to know of it (runningOf), because a browser's moves are played again with it.
import crypto from "node:crypto";
import { OPEN, NOTICE, PATIENCE, TEMPERS, brings, haggle, lastPrice, mood, revOf } from "../../world/deals.js";
import { calm, live, valueOf, working } from "../../world/engine.js";
import { rivalsAt } from "../../world/rivals.js";
import { CAP, CUSTOMERS, SUPPLY, marginOf, slotOf, slotsOf, trades, usual, within } from "../../world/supply.js";
import { emitTo } from "../live.js";
import { blockedIds } from "../social.js";
import { NOW, board, named, show, tell, today, whoIs } from "./board.js";
import { gameOf, touch } from "./games.js";
import { ask, coOf, isOpen, letterFor, note, post, running, say } from "./letters.js";

const DAY = 864e5, WAITING = 5, RESTS = 3 * DAY; // a partner nobody has played for so long rests: until they are back the outside seller is
const byGame = (id) => id.startsWith("game-"), here = (c) => Date.now() - c.seen < NOW;
const percent = (rate) => `${Math.round(rate * 1e4) / 100}%`, takes = (biz) => SUPPLY[biz].what.toLowerCase();
const waiting = (d) => d.sent.filter((x) => x.rate && Date.now() - x.at < 2 * DAY); // what they have offered: nobody has answered it yet, or somebody said no
const linked = (d, id, buys) => d.links.find((l) => l.id === id && !!l.buys === !!buys), taken = (d, slot) => d.links.find((l) => l.buys && l.slot === slot), sells = (d) => d.links.filter((l) => !l.buys).length;
const revNow = (c) => c.rev ?? Math.round((c.gross || 0) / marginOf(c.biz));

const talks = new Map(); // how patient the startups run by the game still are today, once somebody haggles: member's id, theirs, the way -> { left, last: the share they named }
let day = 0;
function rival(id) {
  if (day !== today()) { day = today(); talks.clear(); }
  const r = rivalsAt(day).find((x) => x.id === id);
  return r && { ...r, ...mood(r, day) };
}
const talk = (d, id, buys) => { const key = `${d._id} ${id} ${buys}`; return talks.get(key) || talks.set(key, { left: PATIENCE }).get(key); };

// ---- what is running -------------------------------------------------------------------------------------------------------------------------------
async function other({ id, c }) { // the other side of a contract, in whichever of their companies it is: { at: what holds it, row, card: null while nobody plays it }, or null
  const d = await gameOf(id), find = (x) => x?.links?.find((l) => l.c === c), on = (at, row) => ({ at, d: at === d || at.boss ? at : d, row, card: at.card && !at.job && Date.now() - at.card.seen < RESTS ? at.card : null });
  if (d?.game && find(d)) return on(d, find(d));
  for (const x of d?.garage || []) {
    if (find(x)) return { at: x, d, row: find(x), card: null }; // shortcut: a deal rests while its founder plays another company, unless co-founders go on in it
    const b = x.at && (await gameOf(x.at));
    if (b?.game && find(b)) return on(b, find(b));
  }
  return null;
}
export async function runningOf(d) { // what the engine hears of the deals of this startup, and the ones that are over are taken out
  const out = [], over = new Set();
  for (const l of [...(d.links || [])]) {
    if (l.to && Date.now() >= l.to) { over.add(l.c); continue; }
    const r = l.game && rival(l.id), o = !l.game && (await other(l)), c = l.game ? r : o?.card;
    if (!r && !o) { over.add(l.c); note(d.boss || d._id, "world_deal", null, `${l.name} is closed, so your deal with them is over.`); continue; }
    const was = d.market?.at(-1)?.[2]?.find((x) => x.c === l.c), rev = c ? Math.round(revNow(c)) : was?.rev || 0;
    out.push({ c: l.c, id: l.id, name: c?.name || l.name, biz: l.biz, hue: l.hue, city: l.city, buys: l.buys, slot: l.slot, rate: l.rate, rev: was && Math.abs(was.rev / rev - 1) < 0.05 ? was.rev : Number(rev.toPrecision(3)), on: c ? 1 : 0, ...(l.game && { game: true }), ...(l.to && { to: l.to }) });
  }
  if (over.size) { d.links = d.links.filter((l) => !over.has(l.c)); touch(d, true); }
  return out;
}

// ---- whom to ask, and what it would bring them ---------------------------------------------------------------------------------------------
export async function partners(me, blocked) { // { suppliers: { place: [startups] } for every place that is free, customers: [startups], room: for so many more customers }
  const mine = await running(me._id), s = mine.game, all = await board(), worth = Math.max(1, valueOf(s)), far = (c) => Math.abs(Math.log(Math.max(1, c.value) / worth));
  const good = ([, c]) => (here(c) ? 0 : 100) + far(c), real = [...all].filter(([id, c]) => id !== String(mine._id) && c.stage >= OPEN && Date.now() - c.seen < RESTS && !blocked.includes(id)).sort((a, b) => good(a) - good(b));
  const game = rivalsAt(today()).sort((a, b) => far(a) - far(b)), room = Math.max(0, CUSTOMERS - sells(mine)), suppliers = {};
  const cards = async (rows) => (await named(rows, me)).map((x) => ({ ...x, now: here(all.get(x.id)) }));
  for (const slot of slotsOf(s.biz)) if (!taken(mine, slot)) suppliers[slot] = [...(await cards(real.filter(([id, c]) => slotOf(s.biz, c.biz) === slot && (c.sells || 0) < CUSTOMERS && !linked(mine, id, 1)).slice(0, 6))), ...game.filter((r) => slotOf(s.biz, r.biz) === slot).slice(0, 2)];
  const wants = (c) => { const slot = slotOf(c.biz, s.biz); return slot && !(c.buys || []).includes(slot); };
  const customers = room ? [...(await cards(real.filter(([id, c]) => wants(c) && !linked(mine, id, 0)).slice(0, 8))), ...(mine.links.some((l) => l.game && !l.buys) ? [] : game.filter((r) => slotOf(r.biz, s.biz)).slice(0, 2))] : [];
  return { suppliers, customers, room };
}
export async function partner(me, id) { // for the table on which the two agree. buy, sell: whether that way is possible: { slot, no: why it isn't just now }
  const mine = await running(me._id), s = mine.game, game = byGame(id), theirs = !game && (await running(id)), r = game && rival(id);
  if (game && !r) throw say("That startup isn't there any more.", 404);
  const [card] = game ? [r] : await named([[id, (await board()).get(id)]], me), biz = card?.biz;
  if (!card) throw say("That startup isn't there any more.", 404);
  const way = (buys) => { const slot = buys ? slotOf(s.biz, biz) : slotOf(biz, s.biz); return slot && { slot, no: blocks(mine, theirs, id, buys, slot), ...(game && { left: talk(mine, id, buys).left }) }; };
  const about = { c: "new", biz: s.biz, buys: 1, rate: usual(s.biz, biz), rev: 0 }, help = !slotOf(biz, s.biz) ? 0 : game ? r.gross * 0.025 : brings(theirs.game, about).help; // what is better for them on top of the price
  const most = CAP * (game ? r.gross : calm(theirs.game).gross) - (game ? 0 : live(theirs.game).trade.in);
  return { ...card, now: !game && here((await board()).get(id)), rev: Math.round(game ? r.rev : revOf(theirs.game)), help: Math.round(help), most: Math.max(0, Math.round(most)), buy: way(1), sell: way(0), ...(game && { temper: TEMPERS[r.temper] }) };
}
export async function mate(d) { // a founder who plays right now too, for the page to say so: first one with whom a deal is possible, and every minute another one
  const own = String(d._id), out = new Set([own, ...(await blockedIds(own)), ...d.links.map((l) => l.id), ...[...waiting(d).map((x) => x.to), ...d.asked.map((a) => a.from)].map(String)]);
  const now = [...(await board())].filter(([id, c]) => here(c) && !out.has(id)), able = d.game.stage >= OPEN ? now.filter(([, c]) => c.stage >= OPEN && trades(d.game.biz, c.biz)) : [], list = able.length ? able : now;
  return list.length ? (await named([list[Math.floor(Date.now() / 60_000) % list.length]], true))[0] || null : null;
}

// ---- offering, answering, signing ----------------------------------------------------------------------------------------------------------------
function blocks(mine, theirs, id, buys, slot) { // why these two can't sign that now, in words for whoever is `mine`; or null
  const [buyer, seller] = buys ? [mine, theirs] : [theirs, mine], old = buyer && taken(buyer, slot);
  if (linked(mine, id, buys)) return "You have that deal with them already.";
  if (old) return buys ? `${old.name} supplies you with that${old.to ? " until the deal ends" : ". End that deal first"}.` : "They have somebody for that already.";
  if (!buys && !theirs && mine.links.some((l) => l.game && !l.buys)) return "One customer run by the game at a time. Ask a real founder.";
  if (seller && sells(seller) >= CUSTOMERS) return buys ? "They have as many customers as they can serve." : `You have ${CUSTOMERS} customers, and more you can't serve.`;
  return null;
}
const seen = (l, rev = 0) => ({ c: l.c, rev: Math.round(rev), on: 1, id: l.id, name: l.name, biz: l.biz, hue: l.hue, city: l.city, buys: l.buys, slot: l.slot, rate: l.rate, ...(l.game && { game: true }) }); // what a letter shows of it
const about = (d) => ({ id: String(d._id), name: d.game.name, biz: d.game.biz, hue: d.game.hue, city: d.game.city });
function send(mine, theirs, q) { // q: { buys, slot, rate, note, c, was } as `mine` sees it. The question is for the other side of the table
  const id = String(theirs._id);
  ask(theirs, { kind: "deal", from: mine._id, co: coOf(theirs), fromCo: coOf(mine), ...q, buys: q.buys ? 0 : 1 });
  mine.sent = [...waiting(mine).filter((x) => x.to !== id), { to: id, at: Date.now(), rate: q.rate, buys: q.buys, slot: q.slot, ...(q.c && { c: q.c }) }].slice(-10);
  touch(mine);
}
const quoted = (words) => (words ? ` and wrote: “${words}”` : "");
function mayAsk(mine, theirs) {
  const own = String(mine._id), id = String(theirs._id), deals = (d, from) => d.asked.some((a) => a.kind === "deal" && isOpen(a) && a.from === from);
  if (deals(theirs, own)) throw say("They haven't answered your last offer yet.");
  if (deals(mine, id)) throw say("They have made you an offer. Answer that one first.");
  if (waiting(mine).filter((x) => !x.no).length >= WAITING) throw say("Five offers wait for an answer already. Give them a little time.");
  if (theirs.asked.filter(isOpen).length >= 20) throw say("They have a lot of questions to answer. Try somebody else first.");
}
export async function offer(me, id, { buys, rate, note: words = "" }) {
  const mine = await running(me._id), s = mine.game;
  if (id === String(me._id)) throw say("A deal needs somebody else.");
  if (s.stage < OPEN) throw say("Hire somebody first. Then others make deals with you.");
  buys = buys ? 1 : 0;
  if (byGame(id)) return haggling(mine, id, buys, rate);
  const theirs = await running(id), [buyer, seller] = buys ? [s, theirs.game] : [theirs.game, s], slot = slotOf(buyer.biz, seller.biz);
  if (!slot) throw say(buys ? "You have no use for what they make." : "They have no use for what you make.");
  if (theirs.game.stage < OPEN) throw say("They aren't far enough for deals yet. A cheer helps them.");
  const no = blocks(mine, theirs, id, buys, slot);
  if (no) throw say(no);
  mayAsk(mine, theirs);
  send(mine, theirs, { buys, slot, rate: within(rate, seller.biz, buyer.biz), note: words });
  note(id, "world_offer", me._id, buys ? `${s.name} would like to use your ${takes(seller.biz)} for ${percent(rate)} of its sales${quoted(words)}` : `${s.name} offers you its ${takes(seller.biz)} for ${percent(rate)} of your sales${quoted(words)}`);
}
const mineIs = (d, c) => { const l = d.links.find((x) => x.c === c); if (!l) throw say("That deal is over already.", 404); return l; };
export async function reprice(me, c, { rate, note: words = "" }) { // another share for a deal that runs: the other one has to say yes
  const mine = await running(me._id), l = mineIs(mine, c), o = l.game ? null : await other(l), theirs = o?.at;
  if (l.to) throw say("This deal is about to end.");
  const share = within(rate, l.buys ? l.biz : mine.game.biz, l.buys ? mine.game.biz : l.biz);
  if (share === l.rate) throw say("That is the share you have now.");
  if (l.game) { // the last price of today is what they stay with
    const r = rival(l.id);
    if (!r || haggle(share, lastPrice(r, mine.game.biz, l.buys, r.temper), l.buys, 1)[0] !== "yes") throw say(`${l.name} stays with ${percent(l.rate)}.`);
    l.rate = share; touch(mine, true); emitTo([mine._id], "world", {});
    return { done: true };
  }
  if (!theirs?.asked || theirs.boss || !theirs.game) throw say("Their founder runs another company at the moment.");
  mayAsk(mine, theirs);
  send(mine, theirs, { buys: l.buys, slot: l.slot, rate: share, note: words, c, was: l.rate });
  note(l.id, "world_offer", me._id, `${mine.game.name} would like ${percent(share)} instead of ${percent(l.rate)} for your deal${quoted(words)}`);
  return {};
}
export async function answer(me, id, how, { rate, note: words = "" } = {}) { // how: yes, no, or change: another share, and it is their turn
  const mine = await running(me._id), a = mine.asked.find((x) => x.id === id && x.kind === "deal" && isOpen(x) && x.co === coOf(mine)), own = String(me._id);
  if (!a) throw say("That offer isn't open any more.", 404);
  const theirs = how === "no" ? await gameOf(a.from) : await running(a.from), s = mine.game, done = () => { mine.asked = mine.asked.filter((x) => x.id !== id); touch(mine, true); }, clear = () => { theirs.sent = theirs.sent.filter((x) => x.to !== own); touch(theirs, true); };
  if (how === "no") {
    done();
    const x = theirs?.sent.find((x) => x.to === own);
    if (x) { x.no = true; touch(theirs, true); }
    if (a.c || words) note(a.from, "world_deal", me._id, `${s.name} said no to your offer${quoted(words)}`);
    return {};
  }
  if (coOf(theirs) !== a.fromCo) { done(); throw say("They run another company now, so that offer is off.", 409); }
  const [buyer, seller] = a.buys ? [s.biz, theirs.game.biz] : [theirs.game.biz, s.biz], old = a.c && mine.links.find((l) => l.c === a.c), row = a.c && theirs.links.find((l) => l.c === a.c), no = a.c ? (!old || !row || old.to ? "That deal is over already." : null) : blocks(mine, theirs, a.from, a.buys, a.slot);
  if (no) throw say(no);
  if (how === "change") {
    const share = within(rate, seller, buyer);
    if (share === a.rate && !words) throw say("That is the share on the table. Say yes, or name another one.");
    done(); clear();
    send(mine, theirs, { buys: a.buys, slot: a.slot, rate: share, note: words, was: a.rate, ...(a.c && { c: a.c }) });
    note(a.from, "world_offer", me._id, `${s.name} says ${percent(share)} of ${a.buys ? "its" : "your"} sales${quoted(words)}. Answer in startsy world.`);
    return {};
  }
  done(); clear();
  if (a.c) { old.rate = row.rate = a.rate; emitTo([own, a.from], "world", {}); note(a.from, "world_deal", me._id, `${s.name} agrees: ${percent(a.rate)} from now on.`); return { done: true }; }
  return { letter: sign(mine, theirs, a) };
}
function sign(mine, theirs, { buys, slot, rate }) { // a letter for both: the handshake. The deal itself runs from now on
  const c = crypto.randomBytes(5).toString("hex"), at = Date.now();
  const [letter] = [[mine, about(theirs), buys], [theirs, about(mine), buys ? 0 : 1]].map(([d, who, buys]) => {
    const l = { c, ...who, buys, slot, rate, at }, letter = { ...letterFor("deal", who.id, "", [["deal", slot in SUPPLY ? 1 : 0]]), deal: seen(l, buys ? 0 : revOf((d === mine ? theirs : mine).game)) };
    d.links = [...d.links, l]; d.sent = d.sent.filter((x) => x.to !== who.id);
    post(d, letter); show(d);
    return letter;
  });
  tell(mine, "deal", theirs.game.name);
  note(theirs._id, "world_deal", mine._id, `${mine.game.name} said yes. Your deal runs: ${percent(rate)} of ${buys ? "their" : "your"} sales.`);
  return letter;
}
function haggling(mine, id, buys, rate) { // a startup run by the game answers at once
  const r = rival(id), s = mine.game, slot = r && (buys ? slotOf(s.biz, r.biz) : slotOf(r.biz, s.biz));
  if (!r) throw say("That startup isn't there any more.", 404);
  const no = slot ? blocks(mine, null, id, buys, slot) : "That is of no use to either of you.", t = talk(mine, id, buys);
  if (no) throw say(no);
  if (!t.left) throw say("They have gone home for today. Come back tomorrow.");
  const share = within(rate, buys ? r.biz : s.biz, buys ? s.biz : r.biz), [what, theirs] = t.last === share ? ["yes", share] : haggle(share, lastPrice(r, s.biz, buys, r.temper), buys, t.left); // what they have named themselves they sign
  t.left = what === "near" || what === "far" ? t.left - 1 : 0;
  if (what !== "yes") { t.last = theirs; return { say: what, rate: theirs, left: t.left }; }
  const l = { c: crypto.randomBytes(5).toString("hex"), id, name: r.name, biz: r.biz, hue: r.hue, city: r.city, buys, slot, rate: share, at: Date.now(), game: true }, letter = { ...letterFor("deal", null, "", [["deal", slot in SUPPLY ? 1 : 0]]), deal: seen(l, r.rev) };
  mine.links = [...mine.links, l];
  post(mine, letter); show(mine);
  return { say: what, letter };
}
export async function end(me, c) { // it runs for one more real day, so that the other one can look for somebody else. With a partner who is not there it ends at once
  const mine = await running(me._id), l = mineIs(mine, c), o = !l.game && (await other(l));
  if (l.to) throw say("It ends already.");
  const at = l.game || o?.card ? Date.now() + NOTICE : Date.now();
  l.to = at; touch(mine, true); emitTo([mine._id], "world", {});
  if (o) { o.row.to = at; touch(o.d, true); emitTo([l.id], "world", {}); note(l.id, "world_deal", me._id, `${mine.game.name} ends your deal${o.card ? ". It runs for one more day" : ""}.`); }
  return { to: at };
}

export async function guided(d, city) { // somebody has opened a branch in the home city of a partner, who gets a present for it
  const p = d.links.find((x) => x.city === city && !x.game), theirs = p && (await gameOf(p.id));
  if (!theirs?.game || theirs.job) return;
  post(theirs, letterFor("guide", d._id, "", [["secs", 900]]));
  note(p.id, "world_deal", d._id, `${d.game.name} opened a branch in your city with your help. Something is waiting for you in startsy world.`);
}
export async function dealing(d) { // what goes along with every answer to a browser
  const sent = waiting(d), who = sent.length ? await whoIs(sent.map((x) => x.to)) : {};
  if (d.game) settle(d);
  return { sent: sent.map((x) => ({ ...x, who: who[x.to] || null })), mate: d.game ? await mate(d) : null };
}
function settle(d) { // the big orders of the deals before 2026-12-30: whoever has one open is paid for it. Delete this in February 2027, with since.js
  for (const p of d.partners) if (p.order) { if (Date.now() < p.order.until && working(d.game)) post(d, letterFor("order", p.id, "", [["secs", 1200]])); p.order = null; touch(d, true); }
}
