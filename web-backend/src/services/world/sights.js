// The attractions where one collects things (src/world/sights.js): the zoo, the film studio, the spaceport, the dives, the diamond house. venues.js calls this, and has the money and the saving.
import crypto from "node:crypto";
import { SIGHTS, babies, begun, dayIn, earnedIn, foodFor, isOpen, spent, thingIn, wishOf, worthIn } from "../../world/sights.js";
import { cardsById } from "../shape.js";
import { allVenues, tell as news } from "./board.js";
import { say } from "./letters.js";

const empty = (at) => ({ list: [], n: 0, till: at, seen: at });
const tell = (v, x, at) => { const S = SIGHTS[v]; return { n: x.n, id: x.id, name: x.name, price: x.price, at: x.at, ...(x.pick && { pick: x.pick }), ...(isOpen(x) && { open: x.open }), ...(x.done && { done: x.done }), ...S.look?.(x, at) }; }; // without its seed and without what was right
export async function viewOf(me, v, d, at = Date.now()) {
  const own = d?.venues?.[v], all = allVenues(v), best = all.flatMap(([by, t]) => t.best.map((b) => ({ by, ...b }))).sort((a, b) => b.worth - a.worth).slice(0, 12), people = me ? await cardsById([...new Set(best.map((x) => x.by))]) : new Map(), here = {};
  for (const [, t] of all) for (const [id, n] of Object.entries(t.count)) here[id] = (here[id] || 0) + n;
  return { id: v, here, best: best.map(({ by, ...x }) => { const u = people.get(by); return { ...x, ...(u && { username: u.username }), ...(me && by === String(me._id) && { mine: true }) }; }), owners: all.length, clue: wishOf(v, at)[1], ends: 0,
    mine: own ? { list: own.list.map((x) => tell(v, x, at)), worth: Math.round(worthIn(v, own, at)), day: Math.round(dayIn(v, own, at)), till: earnedIn(v, own, at), food: foodFor(v, own) } : null };
}
// what the board keeps of it, for everybody else: how many of each, the finest ones, what it is worth
export const boardOf = (v, own, at = Date.now()) => { const shown = own.list.filter((x) => !isOpen(x)), rank = (x) => x.done?.value ?? (x.done ? x.done.pay || x.price : x.price), count = {}; for (const x of shown) count[x.id] = (count[x.id] || 0) + 1; return { ...(own.bid && { bid: own.bid }), ...(v === "art" && { ids: shown.map((x) => x.id) }), worth: worthIn(v, own, at) + (own.bid?.sum || 0), seen: own.seen, count, n: shown.length, best: [...shown].sort((a, b) => rank(b) - rank(a)).slice(0, 5).map((x) => ({ id: x.id, name: x.name, worth: Math.round(rank(x)), ...(x.done?.find && { find: x.done.find }), ...(x.pick && { pick: x.pick }) })) }; };
const find = (own, n) => { const x = own?.list.find((y) => y.n === n); if (!x) throw say("That isn't there any more.", 404); return x; };
export const grow = (v, own) => { if (v !== "zoo" || !own) return []; const all = babies(own, Date.now()); own.list.push(...all); return all; };

export const sightDo = ({ pays, move }) => ({
  take(d, v, id, pick, name) {
    const S = SIGHTS[v], t = thingIn(v, id), at = Date.now(), own = d.venues?.[v] || empty(at);
    if (!t) throw say("There is no such thing here.");
    if (S.picks ? !S.picks.some((p) => p[0] === pick) : pick) throw say("Pick one of them.");
    if (own.list.filter((x) => (S.keep ? isOpen(x) : !spent(v, x, at))).length >= S.most) throw say(S.keep ? "One at a time. Wait until this one is over." : `There is room for ${S.most}.`);
    if (S.keep && own.list.filter((x) => x.value !== undefined || isOpen(x)).length >= S.keep) throw say(`There is room for ${S.keep}. Sell something first.`);
    const letter = pays(d, t.price, name || t.name);
    if (!own.list.length) own.till = at;
    else if (S.day) { const sum = earnedIn(v, own, at); own.till = at; move(d, sum, S.name); own.list = own.list.filter((x) => !spent(v, x, at)); } // what came in before is paid out, so that the new one begins at nothing
    own.list = [...own.list, begun(v, { n: ++own.n, id, name: name || t.name, price: t.price, seed: crypto.randomInt(2 ** 31), ...(pick && { pick, wish: wishOf(v, at)[0] }) }, at)];
    if (S.keep) { const over = own.list.filter((x) => x.done && !x.done.value); if (over.length > S.keep) own.list = own.list.filter((x) => x !== over[0]); } // old films are forgotten
    d.venues = { ...d.venues, [v]: own };
    if (S.news && d.game && t.price >= 2e8) news(d, "sight", [v, `${/^[aeiou]/i.test(t.name) ? "an" : "a"} ${t.name.toLowerCase()}`]); // the large ones everybody hears about
    return { letter };
  },
  open(d, v, n) { // it is over: what has become of it
    const S = SIGHTS[v], own = d.venues?.[v], x = find(own, n), at = Date.now();
    if (!isOpen(x)) throw say("That one is over.");
    if (at < x.open) throw say("It isn't finished yet.");
    const end = S.end(x), { pay = 0, gone, ok, value, ...rest } = end, sum = Math.round(pay);
    Object.assign(x, { done: { ...rest, pay: sum, ...(value !== undefined && { value: Math.round(value) }) }, since: at, ...(rest.find && { name: S.finds.find((f) => f[0] === rest.find)[1] }), ...(ok && { ok }), ...(value !== undefined && { value: Math.round(value) }) });
    if (gone) own.list = own.list.filter((y) => y !== x);
    return { came: { ...tell(v, x, at), ...(gone && { gone }) }, letter: move(d, sum, x.name) };
  },
  feed(d, v) {
    const own = d.venues?.[v], sum = own && foodFor(v, own);
    if (!sum) throw say("Nobody is hungry here.");
    const letter = pays(d, sum, "Food for the zoo"), at = Date.now(), got = earnedIn(v, own, at);
    own.till = at; move(d, got, SIGHTS[v].name); for (const x of own.list) x.fed = at; // what they earned hungry is counted first
    return { letter };
  },
  gather(d, v) {
    const own = d.venues?.[v], at = Date.now(), sum = own ? earnedIn(v, own, at) : 0;
    if (!sum) throw say("Nothing has come in yet.");
    own.till = at; own.list = own.list.filter((x) => !spent(v, x, at));
    return { got: sum, letter: move(d, sum, SIGHTS[v].name) };
  },
  away(d, v, n) { // sold
    const S = SIGHTS[v], own = d.venues?.[v], x = find(own, n), at = Date.now();
    if (isOpen(x) || !S.back) throw say("That can't be sold.");
    const had = S.day ? earnedIn(v, own, at) : 0, got = Math.round(S.worth(x, at) * S.back * (x.baby ? 0.5 : 1));
    if (S.day) own.till = at;
    own.list = own.list.filter((y) => y !== x);
    return { got, letter: move(d, got + had, x.name) };
  },
});
