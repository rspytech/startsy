// Playing startsy world: opening the game on a device, starting a startup, taking in the moves a browser sends, starting over.
import crypto from "node:crypto";
import { act, around, create, mark, purseOf, replay, working } from "../../world/engine.js";
import { VERSION } from "../../world/numbers.js";
import { buy, sell, send } from "../../world/life.js";
import { asBefore, isOld } from "../../world/since.js";
import { age, came, gameFor, gameOf, touch } from "./games.js";
import { cardsById } from "../shape.js";
import { online, show, tell, today } from "./board.js";
import { closed, leave, owing, shareOut, takeIn, workplace } from "./crew.js";
import { dealing } from "./deals.js";
import { envAt, envFor, note } from "./economy.js";
import { branches, parked } from "./garage.js";
import { box, collect, joined, say } from "./letters.js";
import { split } from "./market.js";
import { deliver, passOn } from "./presents.js";
import { arrive, dated, giftToday, heard, people, present, several } from "./together.js";

const AHEAD = 5; // seconds a browser's clock may be in front of ours
const GUEST = 14 * 86400; // how old a startup may be that was begun without an account
const OLD_UNTIL = Date.UTC(2027, 0, 31); // so long one from before the rules changed may still come (src/world/since.js)
const PATIENCE = 180_000; // so long a browser may take to play what has changed around it; then the server does
const copy = (s) => JSON.parse(JSON.stringify(s));

// What every answer to a playing browser carries. full: the whole game too.
async function answer(d, full, since) {
  if (d.game) await split(d);
  const deals = await dealing(d), more = await box(d, since), env = d.game && envFor(d._id, d.market), newer = env && env.n > around(d.game).n;
  if (newer) d.told ||= { n: env.n, at: Date.now() };
  return {
    version: VERSION, rev: d.rev, kept: d.saved, age: d.game ? age(d) : 0, name: d.game?.name, ...deals, ...more, ...(newer && { env }), ...(full && { game: d.game }), ...((full || d.garage.length) && { garage: parked(d) }),
  };
}

export async function open(id, sid) { // this device plays from now on
  const me = await gameOf(id);
  if (!me) return { version: VERSION, day: today(), game: null, me: {}, letters: [], asked: [], online: online() };
  const d = await workplace(me), about = () => ({ version: VERSION, day: today(), me: me.game ? me.game.me : me.me, ...(d !== me && { own: me.game?.name || null }), fund: d.fund, pay: d.pay, garage: parked(me), online: online() });
  const ids = (d.game?.holders || []).map((x) => x[0]), who = ids.length ? await cardsById(ids) : null, owners = ids.map((x) => who.get(x)).filter(Boolean).map((u) => ({ id: String(u._id || u.id), name: u.name || u.username, username: u.username })); // former co-founders who still own a part
  if (several(d)) return { ...(await arrive(d, me, sid)), ...about(), owners };
  d.sid = sid; d.told = null;
  if (d.game) await collect(d);
  return { ...(await answer(d, true, Date.now() - 12 * 36e5)), ...about(), owners };
}

// The moves of a browser: `parts` go on from its number `rev`, and each is [moves, the second it ends at, how the startup looks then].
export async function sync(id, { sid, v, rev, parts, since }) {
  if (v !== VERSION) return { version: VERSION, other: true }; // the page and the server have different rules: one of them is about to be new
  const d = await gameOf(id);
  if (d?.job || (d && several(d))) return { moved: true }; // from now on only the server's game counts: together.js
  if (!d?.game) return { none: true };
  if (d.sid && d.sid !== sid) return { elsewhere: true };
  d.sid = sid;
  if (rev > d.rev) return { again: d.rev }; // this server was started after they were sent and has not seen them
  for (const [log, to, sign] of parts.slice(d.rev - rev)) {
    const s = copy(d.game), read = new Set();
    const fix = (move) => {
      if (move[0] === "gift") return giftToday(move[1]) ? move : null;
      if (move[0] === "buy" || move[0] === "send") return dated(move) ? move : null;
      if (move[0] === "env") return known(move[1], id, d.market);
      if (move[0] !== "mail") return move;
      const letter = !read.has(move[1]) && d.letters.find((l) => l.id === move[1]);
      if (!letter) return null;
      read.add(letter.id);
      return ["mail", letter];
    };
    if (to > age(d) + AHEAD || !replay(s, log, to, fix) || mark(s) !== sign) { console.warn(`World: a browser and the server disagree about ${id} at ${d.game.t}`); return { ...(await answer(d, true, since)), reset: true }; }
    d.game = s; d.rev++;
    if (read.size) d.letters = d.letters.filter((l) => !read.has(l.id));
    for (const [, ...move] of log) heard(d, move);
    if (owing(s)) await shareOut(d);
    await passOn(d);
    if (s.over) { await closed(d); break; }
  }
  if (d.game && d.joins.length) { takeIn(d); return { moved: true }; } // somebody real begins here: now that their browser has told everything
  if (!d.game || around(d.game).n >= (d.told?.n ?? Infinity)) d.told = null;
  const late = d.told && Date.now() - d.told.at > PATIENCE;
  if (late) { act(d.game, ["env", envFor(id, d.market)]); d.rev++; d.told = null; }
  came(d);
  show(d);
  touch(d, !d.game);
  if (d.game) await collect(d);
  note().catch((e) => console.error("World economy not saved:", e.message));
  return late ? { ...(await answer(d, true, since)), reset: true } : answer(d, false, since);
}
const known = (n, id, market) => { const env = envAt(n, id, market); return env && ["env", env]; }; // a browser says since when it is like this, the server knows what it is like

const lately = (day) => day <= today() && day > today() - 14; // while a startup was played without an account
export async function life(id, [kind, ...what]) { // for whoever runs no startup at the moment: the others buy and sell in their game, where their own money is
  const d = await gameFor(id);
  if (d.game && !d.job) throw say("Do that in your startup.", 409);
  const me = d.game?.me || d.me, did = kind === "buy" ? buy(me, ...what, today()) : kind === "send" ? send(me, ...what, today()) : sell(me, ...what);
  if (!did) throw say(kind === "buy" ? "Your own account doesn't have enough for that." : kind === "send" ? "That can't be given away today." : "That can't be sold.");
  if (did.sent) await deliver(id, what[1], did.sent);
  show(d); touch(d, true);
  return { me };
}
export async function start(id, { sid, biz, name, city, hue, guest, capital = 0 }, by) {
  const d = await gameFor(id), first = !d.openedAt;
  if (d.job) throw say("One job at a time. Leave the startup you work in first.", 409);
  if (d.game) throw say("You run a startup already.", 409);
  if (capital > purseOf(d.me)) throw say("You don't have that much of your own.");
  let s = create({ biz, name, city, hue, seed: guest?.seed ?? crypto.randomInt(2 ** 31), me: copy(d.me), capital });
  if (guest && isOld(guest.parts) && Date.now() < OLD_UNTIL) s.before = 1;
  const theirs = (move, c) => (move[0] === "env" ? known(move[1], null) : move[0] === "mail" || move[0] === "send" || (move[0] === "gift" && !lately(move[1])) || (move[0] === "buy" && move[4] !== undefined && !lately(move[4])) ? null : asBefore(move, c));
  if (guest && first) for (const [log, to] of guest.parts) { // begun without an account: what can be played again is theirs, also when the rules have changed in between
    const c = copy(s);
    if (to > GUEST || !replay(c, log, to, theirs, true)) break;
    s = c;
    if (s.over) break;
  }
  if (s.before) asBefore(["renew"], s);
  if (s.over) { // it was bankrupt before the account was there: what the founder is known for comes along, and they open the next one
    Object.assign(d, { me: s.me, openedAt: new Date(), rev: d.rev + 1, sid });
    touch(d, true);
    await joined(d, by);
    return open(id, sid);
  }
  Object.assign(d, { game: s, openedAt: new Date(Date.now() - s.t * 1000), rev: d.rev + 1, sid, asked: d.asked.filter((a) => a.kind === "job"), market: [], links: [], fund: null });
  came(d);
  show(d);
  tell(d, "open", city);
  touch(d, true);
  if (first) await joined(d, by);
  return open(id, sid);
}

export async function over(id, how) { // restart: the startup goes, what the founder is known for stays; erase: everything goes
  const d = await gameOf(id);
  if (!d) return;
  if (d.job) throw say("Leave the startup you work in first.", 409);
  if (d.game && !d.game.over && working(d.game)) { act(d.game, ["exit", "sold"]); await closed(d); } // somebody else may own a part of it
  if (d.game) for (const x of people(d).slice(1).concat(d.joins.map((j) => j[1]))) await leave(x, "over");
  if (how === "erase") for (const x of await branches(d)) { present(x); act(x.game, ["exit", "sold"]); await closed(x); }
  const me = d.game?.me || d.me;
  Object.assign(d, { me: how === "erase" ? { friends: me.friends || 0 } : me, game: null, asked: [], letters: [], sent: [], partners: d.partners.map((p) => ({ ...p, order: null })), links: [], market: [], rev: d.rev + 1, sid: null });
  if (how === "erase") Object.assign(d, { partners: [], fund: null, garage: [], venues: null });
  show(d);
  touch(d, true);
}
export async function rename(id, name) {
  const d = await gameOf(id);
  if (!d?.game || d.job) throw say("There is no startup to rename.", 404);
  d.game.name = name;
  show(d);
  touch(d, true);
}
