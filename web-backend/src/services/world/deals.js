// Deals between two startups (what one brings whom: src/world/deals.js). Somebody offers something for something; the other one signs it,
// changes it or says no, up to six times back and forth. Then each of the two has a letter with the contract, which counts from the moment
// they open it. With a real partner there is a big order on top, and every deal makes the next one with them better. The startups run by
// the game answer at once, and they haggle.
import { OPEN, ORDER, PATIENCE, ROUNDS, TEMPERS, contract, feeOf, flip, haggle, matches, mood, needsOf, perfect, sideOf, sideOfCard } from "../../world/deals.js";
import { calm, valueOf } from "../../world/engine.js";
import { rivalsAt } from "../../world/rivals.js";
import { blockedIds } from "../social.js";
import { NOW, board, named, partnersOf, room, show, tell, today, whoIs } from "./board.js";
import { gameOf, touch } from "./games.js";
import { ask, isOpen, letterFor, note, post, running, say } from "./letters.js";

const DAY = 864e5, WAITING = 5;
const FULL = "All your places for deals are taken. One gets free when a deal ends.";
const DOES = { ads: "send you customers", goods: "make your costs smaller", team: "lend you a hand", pay: "pay you every hour" };
const byGame = (id) => id.startsWith("game-"), here = (c) => Date.now() - c.seen < NOW;
const waiting = (d) => d.sent.filter((x) => Date.now() - x.at < 2 * DAY); // what they have offered: nobody has answered it yet, or somebody said no
const before = (d, id) => d.partners.filter((p) => p.id === id).reduce((n, p) => n + (p.n || 1), 0); // how many deals the two have had
const same = (a, b) => JSON.stringify([a.i, a.u, a.days]) === JSON.stringify([b.i, b.u, b.days]);
const priced = ({ i, u, days }, a, b) => { const t = { i, u, days }, fee = feeOf(t, a, b); return fee ? { ...t, fee } : t; }; // a, b: the gross profit of the two

const talks = new Map(); // how patient the startups run by the game still are today, once somebody haggles: member's id and theirs -> { left, last: the terms they named }
let day = 0;
function rival(mine, id) {
  if (day !== today()) { day = today(); talks.clear(); }
  const r = rivalsAt(day).find((x) => x.id === id && x.stage >= OPEN), key = `${mine._id} ${id}`;
  if (!r) throw say("That startup isn't there any more.", 404);
  return [r, mood(r, day), talks.get(key) || { left: PATIENCE }, key];
}

// ---- whom to ask, and what it would bring them ---------------------------------------------------------------------------------------------
export async function partners(me, blocked) {
  const mine = await running(me._id), s = mine.game, all = await board(), busy = partnersOf(mine), need = needsOf(s), worth = Math.max(1, valueOf(s));
  const far = (c) => Math.abs(Math.log(Math.max(1, c.value) / worth));
  const good = ([id, c]) => (here(c) ? 8 : 0) + (before(mine, id) ? 4 : 0) + (matches(s.biz, c.biz) ? 2 : 0) + (c.needs && c.needs !== need ? 1 : 0); // whoever plays right now first, then old partners, then those who fit
  const real = [...all].filter(([id, c]) => id !== String(mine._id) && c.stage >= OPEN && (c.free ?? 1) > 0 && Date.now() - c.seen < 7 * DAY && !blocked.includes(id) && !busy.includes(id));
  const list = (await named(real.sort((a, b) => good(b) - good(a) || far(a[1]) - far(b[1])).slice(0, 8), me)).map((x) => ({ ...x, needs: all.get(x.id).needs, now: here(all.get(x.id)), n: before(mine, x.id) }));
  const game = busy.some(byGame) ? [] : rivalsAt(today()).filter((r) => r.stage >= OPEN && rival(mine, r.id)[2].left).sort((a, b) => far(a) - far(b)).slice(0, 3);
  return { list: [...list, ...game.map((r) => ({ ...r, needs: rival(mine, r.id)[1].needs }))], room: room(mine) };
}
export async function partner(me, id) { // for the table on which the two make their terms
  const mine = await running(me._id), { biz } = mine.game;
  if (byGame(id)) { const [r, m, { left }] = rival(mine, id); return { ...r, needs: m.needs, temper: TEMPERS[m.temper][0], left, n: 0, side: sideOfCard({ ...r, ...m }, biz) }; }
  const theirs = await running(id), n = before(mine, id), c = (await board()).get(id), [card] = await named([[id, c]], me);
  if (!card) throw say("That startup isn't there any more.", 404);
  return { ...card, needs: needsOf(theirs.game), now: here(c), n, side: sideOf(theirs.game, biz, n), last: mine.partners.find((p) => p.id === id)?.terms };
}

export async function mate(d) { // a founder who plays right now too, for the page to say so: first one with whom a deal is possible, and every minute another one
  const own = String(d._id), out = new Set([own, ...(await blockedIds(own)), ...partnersOf(d), ...[...waiting(d).map((x) => x.to), ...d.asked.map((a) => a.from)].map(String)]);
  const now = [...(await board())].filter(([id, c]) => here(c) && !out.has(id)), able = d.game.stage >= OPEN ? now.filter(([, c]) => c.stage >= OPEN && c.free > 0) : [];
  const list = [able.filter(([, c]) => matches(d.game.biz, c.biz)), able, now].find((x) => x.length);
  return list ? (await named([list[Math.floor(Date.now() / 60_000) % list.length]], true))[0] || null : null;
}

// ---- offering, changing, signing ---------------------------------------------------------------------------------------------------------------
function send(mine, theirs, t, round, was) { // t, was: as `mine` sees them
  const id = String(theirs._id);
  ask(theirs, { kind: "deal", from: mine._id, terms: flip(t), round, ...(was && { was: flip(was) }) });
  mine.sent = [...waiting(mine).filter((x) => x.to !== id), { to: id, at: Date.now(), terms: t }].slice(-10);
  touch(mine);
}
export async function offer(me, id, terms) {
  const mine = await running(me._id), own = String(me._id);
  if (id === own) throw say("A deal needs somebody else.");
  if (mine.game.stage < OPEN) throw say("Hire somebody first. Then others make deals with you.");
  if (partnersOf(mine).includes(id)) throw say("You have a deal with them already. Make the next one when it ends.");
  if (room(mine) < 1) throw say(FULL);
  if (byGame(id)) return haggling(mine, id, terms);
  const theirs = await running(id);
  if (theirs.game.stage < OPEN) throw say("They aren't far enough for deals yet. A cheer helps them.");
  if (theirs.asked.some((a) => a.kind === "deal" && isOpen(a) && a.from === own)) throw say("They haven't answered your last offer yet.");
  if (mine.asked.some((a) => a.kind === "deal" && isOpen(a) && a.from === id)) throw say("They have made you an offer. Answer that one first.");
  if (waiting(mine).filter((x) => !x.no).length >= WAITING) throw say("Five offers wait for an answer already. Give them a little time.");
  if (theirs.asked.filter(isOpen).length >= 20) throw say("They have a lot of questions to answer. Try somebody else first.");
  const t = priced(terms, calm(mine.game).gross, calm(theirs.game).gross);
  send(mine, theirs, t, 1);
  note(id, "world_offer", me._id, `${mine.game.name} would ${DOES[t.i[0]]}. See what they want for it.`);
}
export async function answer(me, id, how, terms) { // how: yes, no, or change: with other terms it goes back
  const mine = await running(me._id), one = mine.asked.find((a) => a.id === id && a.kind === "deal" && isOpen(a)), own = String(me._id);
  if (!one) throw say("That offer isn't open any more.", 404);
  const theirs = how === "no" ? await gameOf(one.from) : await running(one.from);
  const done = () => { mine.asked = mine.asked.filter((a) => a.id !== id); touch(mine, true); };
  if (how === "no") {
    done();
    const x = theirs?.sent.find((x) => x.to === own);
    if (x) { x.no = true; touch(theirs, true); }
    return {};
  }
  if (how === "change") {
    if (one.round >= ROUNDS) throw say("Enough talk. Sign it or say no.");
    if (same(terms, one.terms)) throw say("Nothing has changed. Sign it, or change something.");
    done();
    theirs.sent = theirs.sent.filter((x) => x.to !== own);
    send(mine, theirs, priced(terms, calm(mine.game).gross, calm(theirs.game).gross), one.round + 1, one.terms);
    note(one.from, "world_offer", me._id, `${mine.game.name} changed your deal. Look at it in startsy world.`);
    return {};
  }
  if (partnersOf(mine).includes(one.from)) throw say("You have a deal with them already. Make the next one when it ends.");
  if (room(mine) < 1) throw say(FULL);
  if (room(theirs) < 1) throw say("They have no place for another deal at the moment. Try again in a while.");
  done();
  return { letter: sign(mine, theirs, one.terms) };
}
const signed = (t, s, who) => [["deal", perfect(t, s.biz, who.biz) ? 1 : 0], ["contract", { ...who, ...contract(t, s.biz, who.biz, who.n) }]]; // s: whose letter it is, who: the partner
function sign(mine, theirs, t) {
  const at = Date.now(), n = before(mine, String(theirs._id)), taps = [mine, theirs].map((d) => d.game.tot.taps);
  const [letter] = [[mine, theirs, t, taps], [theirs, mine, flip(t), [taps[1], taps[0]]]].map(([d, { _id, game: { name, biz, hue, city } }, terms, base]) => {
    const id = String(_id), letter = letterFor("deal", _id, "", signed(terms, d.game, { id, name, biz, hue, city, n }));
    d.partners = [...d.partners.filter((p) => p.id !== id).slice(-19), { id, n: n + 1, at, terms, order: { base, until: at + DAY } }];
    d.sent = d.sent.filter((x) => x.to !== id);
    post(d, letter);
    show(d);
    return letter;
  });
  tell(mine, "deal", theirs.game.name);
  note(theirs._id, "world_deal", mine._id, `${mine.game.name} signed your deal. Shake hands in startsy world, and it starts.`);
  return letter;
}
export async function guided(d, city) { // somebody has opened a branch in the home city of a partner, who gets a present for it
  const p = d.game.deals.find((x) => x.city === city && !x.game), theirs = p && (await gameOf(p.id));
  if (!theirs?.game) return;
  post(theirs, letterFor("guide", d._id, "", [["secs", 900]]));
  note(p.id, "world_deal", d._id, `${d.game.name} opened a branch in your city with your help. Something is waiting for you in startsy world.`);
}
function haggling(mine, id, terms) {
  if (partnersOf(mine).some(byGame)) throw say("One deal with a startup run by the game at a time. Ask a real founder.");
  const [r, m, talk, key] = rival(mine, id), s = mine.game;
  if (!talk.left) throw say("They have gone home for today. Come back tomorrow.");
  const A = sideOf(s, r.biz), B = sideOfCard({ ...r, ...m }, s.biz), t = priced(terms, A.g, B.g);
  const [what, theirs] = talk.last && same(t, talk.last) ? ["yes", talk.last] : haggle(t, A, B, m.temper, talk.left); // what they have named themselves they sign
  talk.left = what === "near" || what === "far" ? talk.left - 1 : 0;
  talks.set(key, talk);
  if (what !== "yes") { talk.last = theirs && priced(theirs, A.g, B.g); return { say: what, terms: talk.last, left: talk.left }; }
  const letter = letterFor("deal", null, "", signed(theirs, s, { id, name: r.name, biz: r.biz, hue: r.hue, city: r.city, n: 0, game: true }));
  post(mine, letter);
  show(mine);
  return { say: what, letter };
}

// ---- the big order, and what goes along with every answer to a browser ------------------------------------------------------------------------------
export async function dealing(d) {
  const sent = waiting(d), who = sent.length ? await whoIs(sent.map((x) => x.to)) : {}, all = await board(), orders = [];
  for (const p of d.game ? d.partners : []) {
    const c = all.get(p.id);
    if (!p.order || !c || Date.now() > p.order.until) continue;
    const [base] = p.order.base, [me, they] = [d.game.tot.taps, c.taps || 0].map((n, i) => Math.max(0, Math.min(ORDER.most, n - p.order.base[i])));
    if (me + they >= ORDER.people) await filled(d, p); else orders.push({ id: p.id, name: c.name, biz: c.biz, hue: c.hue, base, me, they, of: ORDER.people, most: ORDER.most, pays: ORDER.secs, until: p.order.until, told: p.told === today(), now: Date.now() - c.seen < NOW }); // base: from where the browser counts on
  }
  return { sent: sent.map((x) => ({ ...x, who: who[x.to] || null })), orders, mate: d.game ? await mate(d) : null };
}
async function filled(d, p) { // both are paid once, whoever sees it first
  const pay = (d, p, from) => { p.order = null; post(d, letterFor("order", from, "", [["secs", ORDER.secs]])); };
  pay(d, p, p.id);
  const other = await gameOf(p.id), q = other?.game && other.partners.find((x) => x.id === String(d._id));
  if (q?.order) { pay(other, q, d._id); note(p.id, "world_deal", d._id, `Your big order with ${d.game.name} is done. The money is waiting in startsy world.`); }
}
export async function nudge(me, id) {
  const mine = await running(me._id), p = mine.partners.find((x) => x.id === id && x.order && Date.now() < x.order.until);
  if (!p) throw say("That big order is over.", 404);
  if (p.told === today()) throw say("You have told them today. Give them a little time.");
  p.told = today();
  touch(mine);
  note(id, "world_deal", me._id, `${mine.game.name} is serving people for your big order. Help them, and you both get paid.`);
}
