// Several companies, one founder (2026-12-28: "you as the owner can run multiple companies"). The founder's record holds the one they play; the others wait in
// d.garage: { id, what it looks like, asked, fund, sent } and
//   game, openedAt, market, links   when nobody else is there: its team goes on as it does while a founder is away
//   at                       when it has co-founders: they go on playing it ("They need it open to keep playing"), in a record of its own with `boss`, the founder's id
// What the founder has themselves (`me`: their money, name and badges) is always with the one they play.
import crypto from "node:crypto";
import mongoose from "mongoose";
import { create, empty, give, outsideOf, purseOf, valueOf, vested } from "../../world/engine.js";
import { renew } from "../../world/since.js";
import { sale } from "../../world/tax.js";
import { emitTo } from "../live.js";
import { show, sides } from "./board.js";
import { takeIn } from "./crew.js";
import { gameFor, gameOf, touch } from "./games.js";
import { isOpen, letterFor, post, say } from "./letters.js";
import { people, present, put, several, spread } from "./together.js";

export const ROOM = 5; // so many can wait. shortcut: each is about 5 KB in the record of its owner; with more, all of them in records of their own
const ABOUT = ["buy", "game", "deal", "share", "fund", "stakeback"]; // questions about the company, not about the person
const CHANGES = ["sold", "firm", "stake", "round", "contract"]; // what a letter does to the very company it was written for
const row = (s, value) => ({ name: s.name, biz: s.biz, city: s.city, hue: s.hue, stage: s.stage, value: Math.round(value), own: s.own });
const free = (d) => { let id; do id = crypto.randomBytes(4).toString("hex"); while (d.garage.some((x) => x.id === id)); return id; };

export const parked = (d) => (d.garage || []).map((x) => { const c = sides.get(x.at) || x; return { id: x.id, name: c.name, biz: x.biz, city: x.city, hue: c.hue, stage: c.stage, value: c.value, own: x.own, crew: !!c.crew?.length, ...(x.from && { from: x.from }) }; }); // what the founder's browser hears of them
export const isTheirs = (d, id) => d.game?.from === id || d.garage.some((x) => x.from === id); // a startup of the game that they have bought

// A company that was bought begins with its new owner: the products, the team, the cities and the stage stay. Whoever sold it was paid for what was in the bank, and
// their debts are settled. It belongs to those who own the company that has paid, each with the same part. due: the letter that pays for it; gaps: the departments its co-founders ran, who are free now.
export function takeOver(by, sold, { openedAt, paid, due, from, gaps = [], mine = false }) {
  const { game } = by, s = { ...structuredClone(sold), over: null }, fresh = create({ biz: s.biz, name: s.name, city: s.city }), holders = (game.holders || []).map((x) => [...x]);
  for (const h of gaps) empty(s, h);
  let own = mine ? 1 : game.own; // mine: the founder has paid it themselves, so all of it is theirs
  if (mine) holders.length = 0;
  for (const [h, [id, , part]] of Object.entries(mine ? {} : game.crew)) { const has = vested(game, h), old = holders.find((x) => x[0] === id); own += part - has; if (old) old[1] += has; else if (has) holders.push([id, has]); }
  for (const k of ["crew", "loan", "red", "cash", "outside", "deals", "ev", "firms", "boosts", "asked"]) s[k] = fresh[k];
  for (const k of ["held", "owed", "parts", "gave", "from", "before", "lent"]) delete s[k];
  s.tot = { ...s.tot, tax: 0 }; // whoever sold it has paid that
  const lent = mine ? 0 : Math.round(from ? Math.min(paid, outsideOf(game)) : Math.min(paid, Math.max(0, paid - game.cash + outsideOf(game)))); // money of the fund or the bank (another founder is paid with earned money, unless that was spent since they agreed): it stays with the companies (engine.js, afterLent)
  Object.assign(s, { own, holders, paid, me: {}, ...(lent && { lent: { n: lent, to: game.seed, name: game.name } }), ...(from && { from }) });
  by.garage = [...by.garage, { ...row(s, valueOf({ ...s, me: game.me })), id: free(by), game: JSON.stringify(s), openedAt, due, ...(from && { from }) }];
  show(by); touch(by, true);
  return lent;
}
export async function giveBack(id, { back, lent }) { // a company that was bought has been sold: what nobody had earned goes to the one that paid, or to another one of theirs. With none left the startsy fund has it back
  const m = back && (await gameOf(id));
  if (!m) return;
  const does = [["back", back]], sides = await branches(m), read = m.garage.filter((x) => x.game).map((x) => [x, JSON.parse(x.game)]), running = m.game && !m.game.over && !m.job, its = (g) => g.seed === lent.to;
  const side = sides.find((r) => its(r.game)), wait = read.find(([, g]) => its(g)) || (!running && read[0]);
  if (running && (its(m.game) || (!side && !wait))) post(m, letterFor("back", null, lent.name, does)); // their browser may be ahead: a letter
  else if (side || (!wait && sides[0])) { const r = side || sides[0]; put(r, null, 0, ["mail", { does }]); spread(r); touch(r, true); }
  else if (wait) { const [x, g] = wait; give(g, does); x.game = JSON.stringify(g); touch(m, true); }
}
export function unpaid(d) { // the company that should have paid is over: what it has bought and not paid for yet is off
  for (const l of d.letters) if (l.kind === "firm" && l.does[0][8]) { sale(d.game.me, -l.does[0][6], 0); d.letters = d.letters.filter((x) => x !== l); } // the founder pays for this one themselves
  const due = d.letters.filter((l) => l.kind === "firm").map((l) => l.id);
  if (due.length) Object.assign(d, { letters: d.letters.filter((l) => l.kind !== "firm"), garage: d.garage.filter((x) => !due.includes(x.due)) });
}

const why = (d) => { // why a founder can't leave the company they play just now, or null
  if (d.fund?.status === "open") return `The startsy fund is reading what ${d.game.name} has sent. Switch once it has answered.`;
  if (d.letters.some((l) => l.does.some(([what]) => CHANGES.includes(what)))) return `A letter for ${d.game.name} is waiting in Friends. Open it first.`;
  return null;
};
const move = (crew, to) => { for (const m of crew) if (m?.job) { m.job.at = String(to); touch(m, true); } }; // the co-founders go on in another record: their browsers open the startup again
const others = (d) => Promise.all(people(d).slice(1).map((x) => gameOf(x)));
export const branches = (d) => Promise.all(d.garage.filter((x) => x.at).map((x) => gameOf(x.at))).then((list) => list.filter((x) => x?.game)); // the companies of a founder that only their co-founders play
export async function swap(id, which) { // another company from now on
  const d = await gameOf(id), find = () => { const x = d?.garage.find((y) => y.id === which); if (!x) throw say("That company isn't yours any more.", 404); return x; };
  if (d?.job) throw say("Leave the startup you work in first.", 409);
  const wants = find().at;
  if (d.game && d.joins.length) takeIn(d);
  const there = wants && (await gameOf(wants)), seat = await gameFor(new mongoose.Types.ObjectId()), [crew, theirs] = await Promise.all([d.game ? others(d) : [], there?.game ? others(there) : []]);
  // from here on nothing is waited for
  const x = find(), no = d.game && why(d), me = d.game?.me || d.me, about = d.asked.filter((a) => ABOUT.includes(a.kind) && isOpen(a)), rest = d.garage.filter((y) => y !== x);
  if (no) throw say(no, 409);
  if (wants && (!there?.game || there.game.over)) { d.garage = rest; touch(d, true); throw say("That company is over.", 409); }
  if (d.game) {
    const shared = several(d), kept = { ...row(d.game, valueOf(d.game)), id: free(d), asked: about, fund: d.fund, sent: d.sent, ...(d.game.from && { from: d.game.from }) };
    if (shared) {
      present(d); spread(d);
      Object.assign(seat, { boss: String(d._id), game: { ...d.game, me: { ...structuredClone(me), purse: 0, tax: 0, income: 0, things: [], exits: [] } }, openedAt: d.openedAt, market: d.market, links: d.links, pay: d.pay, seenAt: d.seenAt, rev: 1 });
      move(crew, seat._id); show(seat); touch(seat, true);
      rest.push({ ...kept, at: String(seat._id), rep: me.rep });
    } else rest.push({ ...kept, game: JSON.stringify({ ...d.game, me: {} }), openedAt: d.openedAt, market: d.market, links: d.links });
  }
  let from = x;
  if (there) {
    present(there); spread(there);
    if (there.game.over) { d.garage = d.garage.filter((y) => y !== x); touch(d, true); throw say("That company is over.", 409); }
    from = there; move(theirs, d._id);
    me.rep = (me.rep || 0) + there.game.me.rep - x.rep; me.purse = purseOf(me) + purseOf(there.game.me); me.tax = (me.tax || 0) + (there.game.me.tax || 0); me.badges = [...new Set([...(me.badges || []), ...there.game.me.badges])];
  }
  const game = there ? there.game : renew(JSON.parse(x.game));
  game.me = me;
  Object.assign(d, { game, garage: rest, openedAt: new Date(from.openedAt), market: from.market || [], links: from.links || [], pay: there?.pay || null, asked: [...d.asked.filter((a) => !about.includes(a)), ...(x.asked || [])], fund: x.fund || null, sent: x.sent || [], rev: d.rev + 1, sid: null, told: null });
  if (there) close(there);
  show(d); touch(d, true);
  emitTo([...crew, ...theirs].map((m) => m._id), "world", {});
}
export function close(d) { Object.assign(d, { game: null, pay: null, gone: true }); show(d); touch(d, true); } // a record that only held a company: games.js deletes it
export async function ends(d, over) { // a company that only its co-founders played is over: the founder hears what became of it. Gives their record
  const m = await gameOf(d.boss), x = m?.garage.find((y) => y.at === String(d._id)), me = m && (m.game?.me || m.me);
  if (!x) return;
  m.garage = m.garage.filter((y) => y !== x);
  me.exits = [...(me.exits || []), ...d.game.me.exits]; me.rep = (me.rep || 0) + d.game.me.rep - x.rep;
  show(m); touch(m, true);
  return over;
}
