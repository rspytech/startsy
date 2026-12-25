// What the game keeps ready, so that a hundred people can play on a very small server: who is who, who lives where, and the sums
// that stay true for a whole world day. Everything here can be made again from the world at any moment; nothing of it is saved.
import { PLACES } from "./config.js";

let list = null, size = 0, known = new Map(), towns = [];
function index(w) { // made again when people were added or have left
  if (list === w.people && size === list.length) return;
  list = w.people; size = list.length;
  known = new Map(list.map((a) => [a.id, a]));
  towns = PLACES.map(() => []);
  for (const a of list) towns[a.p].push(a);
}
export const personOf = (w, id) => { index(w); return known.get(typeof id === "string" ? Number(id) : id); };
export const livesIn = (w, p) => { index(w); return towns[p] || []; };

// A sum that stays the same until the next world day, unless the startup itself or the owner's settings change. c = the startup it
// is about, or null for the whole world. Callers never change what they get: everybody gets the same one.
let version = 0;
const sums = new WeakMap();
export const forgetSums = () => { version++; }; // people changed outside a world day: the owner did something, or a startup closed
export function daily(w, c, key, make) {
  const o = c?.offer, stamp = c ? `${w.day}|${version}|${c.price}|${c.made}|${c.name}|${c.raisedDay}|${o.claim}|${o.places.length}` : `${w.day}|${version}|${w.people.length}`;
  let s = sums.get(c || w);
  if (!s || s.stamp !== stamp || s.offer !== o) sums.set(c || w, (s = { stamp, offer: o, kept: new Map() }));
  if (!s.kept.has(key)) { if (s.kept.size > 300) s.kept.clear(); s.kept.set(key, make()); }
  return s.kept.get(key);
}
