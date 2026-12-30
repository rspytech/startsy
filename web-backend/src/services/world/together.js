// Playing one startup together: the founder and their co-founders (crew.js). Alone, a browser is ahead and the server
// plays its moves again a little later (play.js). With two or more only the server's game counts: every browser sends what its player
// does over the live connection, the server does it in the order in which it comes in, and everybody hears the same list of what has
// happened: [number, second, whose department (-1 the founder, null the game itself), their own number for it, the move ...].
// shortcut: this needs the live connection. In a network that blocks it nobody can play with others, only alone.
import { z } from "zod";
import { act, around, mark, may, step } from "../../world/engine.js";
import { BACK, PARTNER } from "../../world/numbers.js";
import { emitTo } from "../live.js";
import { authorCard, cardsById } from "../shape.js";
import { board, show, tell, today } from "./board.js";
import { dealing, guided } from "./deals.js";
import { economy, envFor } from "./economy.js";
import { age, came, gameOf, touch } from "./games.js";
import { box, collect } from "./letters.js";
import { arrived, split } from "./market.js";
import { passOn } from "./presents.js";

const GAP = 45, HERE = 45_000, TAPS = 12; // seconds without anybody until that is being away (as in the browser, store.js); how long somebody counts as here; taps a second
const LIGHT = ["tap", "mend"]; // serving and repairing by hand: many times a second, and nothing the others have to see at once
const tables = new WeakMap(); // record -> { n: things that have happened, out: not told yet, at: { member's id: { sid, k, seen, taps, t } } }, while the server runs
const tableOf = (d) => tables.get(d) || tables.set(d, { n: 0, out: [], at: {} }).get(d);
const crew = (d) => Object.entries(d.game?.crew || {});
export const several = (d) => crew(d).length > 0;
export const bossOf = (d) => String(d.boss || d._id); // whose company it is, also when it is in a record of its own (garage.js)
export const people = (d) => [bossOf(d), ...crew(d).map(([, [id]]) => id)];
const players = (d) => people(d).slice(d.boss ? 1 : 0); // and who has it open: not a founder who plays another one
export const seatOf = (d, id) => (bossOf(d) === String(id) ? -1 : Number(crew(d).find(([, [who]]) => who === String(id))?.[0] ?? NaN));
export const giftToday = (day) => [today(), today(Date.now() - 600_000)].includes(day); // yesterday's still counts for ten minutes

export const dated = (move) => (move[0] === "send" ? giftToday(move[3]) : move[4] === undefined || giftToday(move[4])); // whatever is cheaper this week is cheaper today

export function heard(d, [kind, what, way]) { // what the rest of the world hears of it
  const s = d.game;
  if (kind === "city" && way !== BACK) { tell(d, "city", what); arrived(d, [what]); if (way === PARTNER) guided(d, what).catch(() => {}); }
  if (kind === "stage" && s.stage === 2) arrived(d, s.at); // from now on the others count
  if (kind === "stage" && s.stage > 2) tell(d, "stage", s.stage);
}
export function put(d, seat, k, move) { // one thing happens in the startup
  const t = d.game.t, r = act(d.game, move), c = tableOf(d);
  if (!r) return null;
  c.out.push([++c.n, t, seat, k, ...move]);
  heard(d, move);
  return r;
}
export function present(d) { // the time goes by until now, and what has changed around the startup arrives. Gives what came in while nobody was there
  const s = d.game, gap = age(d) - s.t, env = envFor(d._id, d.market);
  let r = null;
  if (gap > GAP) r = put(d, null, 0, ["away", gap]); else for (let i = 0; i < gap; i++) step(s);
  if (env.n > around(s).n) put(d, null, 0, ["env", env]);
  return r;
}
export function spread(d, to = players(d)) { // everybody who plays it hears what has happened
  const c = tableOf(d);
  if (c.out.length) emitTo(d.boss ? to.filter((id) => id !== bossOf(d)) : to, "crew", { log: c.out });
  c.out = [];
}
const here = (d) => people(d).filter((id) => Date.now() - (tableOf(d).at[id]?.seen || 0) < HERE);

export async function arrive(d, me, sid) { // somebody opens a startup that several people play
  const id = String(me._id), c = tableOf(d), was = c.at[id], r = present(d), more = await news(d, me, Date.now() - 12 * 36e5), who = await cardsById(people(d));
  c.at[id] = { sid, k: was?.sid === sid ? was.k : 0, seen: Date.now(), taps: TAPS, t: d.game.t };
  spread(d);
  emitTo(players(d).filter((x) => x !== id), "crew", { log: [], here: here(d) }); // the others see at once who has come
  return {
    ...more, n: c.n, k: c.at[id].k, seat: seatOf(d, id), game: structuredClone(d.game), age: age(d), here: here(d), ...(r && { report: r }), // no wait from here to the answer: what comes next must be number n + 1
    crew: [[-1, bossOf(d)], ...crew(d).map(([h, [x]]) => [Number(h), x])].map(([h, x]) => ({ h, ...authorCard(who.get(x)) })),
  };
}
async function news(d, me, since) { // what a browser asks for now and then: letters, questions, what has happened in the world
  came(me); d.seenAt = new Date();
  await split(d);
  if (me === d) await collect(d);
  show(d); touch(d); if (me !== d) touch(me);
  const deals = await dealing(d), x = { ...(await box(me, since)), pay: d.pay };
  return me === d ? { ...x, ...deals } : { ...x, me: me.game?.me || me.me, letters: [], sent: [] }; // their own wait with their own startup
}

function allowed(d, seat, mine, move) { // what this person may do, with what only the server knows put into it; or null
  const [kind, x] = move;
  if (kind === "env" || kind === "away" || ["take", "hold", "free"].includes(kind) || // paying out needs everybody's yes: payouts.js
     (seat >= 0 && !may(seat, move))) return null;
  if (LIGHT.includes(kind)) { const n = Math.floor(Math.min(kind === "tap" ? x : move[2], mine.taps)); if (!(n >= 1)) return null; mine.taps -= n; return kind === "tap" ? [kind, n, 1] : [kind, x, n, 1]; }
  if (kind === "gift") return giftToday(x) ? move : null;
  if (kind === "buy" || kind === "send") return dated(move) ? move : null;
  if (kind !== "mail") return move;
  const letter = d.letters.find((l) => l.id === x);
  d.letters = d.letters.filter((l) => l !== letter);
  return letter ? ["mail", letter] : null;
}
const Said = z.object({ sid: z.string().max(24), since: z.number().optional(), moves: z.array(z.tuple([z.number().int().min(1), z.string().max(12)]).rest(z.any())).max(80).default([]) }).strict();
export async function playing(id, said, closed, lapse) { // one message of a browser: what its player has done, or only that they are here (since). closed(d): the startup has been sold; lapse(d): a payout nobody has answered
  const { sid, since, moves } = Said.parse(said);
  await Promise.all([board(), economy()]);
  const me = await gameOf(id), d = me?.job ? await gameOf(me.job.at) : me, seat = d?.game ? seatOf(d, id) : NaN, c = d && tableOf(d), mine = c?.at[id];
  if (!mine || Number.isNaN(seat) || !several(d)) return { moved: true }; // the job is over, or the server was started again: the browser opens the game anew
  if (mine.sid !== sid) return { elsewhere: true };
  present(d);
  const all = people(d), s = d.game;
  mine.seen = Date.now(); mine.taps = Math.min(TAPS * 10, mine.taps + TAPS * (s.t - mine.t)); mine.t = s.t;
  for (const [k, ...m] of moves) {
    if (k <= mine.k) continue; // sent twice, because the answer got lost
    mine.k = k;
    const move = allowed(d, seat, mine, m);
    if (move) put(d, seat, k, move);
  }
  spread(d, all);
  if (s.gave?.length) await passOn(d);
  if (s.over) { await closed(d); return { k: mine.k }; }
  if (moves.some(([, kind]) => !LIGHT.includes(kind))) show(d);
  touch(d);
  if (since !== undefined) await lapse(d);
  const more = since === undefined ? {} : { ...(await news(d, me, since)), name: s.name, here: here(d) };
  return { ...more, n: c.n, t: s.t, k: mine.k, mark: mark(s), age: age(d) };
}
