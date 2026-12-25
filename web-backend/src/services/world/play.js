// Playing startsy world: opening the game on a device, starting a startup, taking in the moves a browser sends, starting over.
import crypto from "node:crypto";
import { create, mark, replay } from "../../world/engine.js";
import { VERSION } from "../../world/numbers.js";
import { gameFor, gameOf, touch } from "./games.js";
import { newsSince, online, show, tell, today, whoIs } from "./board.js";
import { collect, joined, say } from "./letters.js";

const AHEAD = 5; // seconds a browser's clock may be in front of ours
const GUEST = 14 * 86400; // how old a startup may be that was begun without an account
const age = (d) => Math.floor((Date.now() - d.openedAt) / 1000); // the seconds since the startup's first one: its game can't be further than that
const copy = (s) => JSON.parse(JSON.stringify(s));
const date = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10); // India's date

// What every answer to a playing browser carries. full: the whole game too.
async function answer(d, full, since) {
  const asked = d.asked.filter((a) => Date.now() - a.at < 2 * 864e5), who = d.letters.length || asked.length ? await whoIs([...d.letters, ...asked].map((x) => x.from)) : {};
  const news = newsSince(since || 0).filter((x) => x.id !== String(d._id));
  return {
    version: VERSION, rev: d.rev, kept: d.saved, age: d.game ? age(d) : 0, name: d.game?.name,
    letters: d.letters.map((l) => ({ ...l, who: who[l.from] || null })), asked: asked.map((a) => ({ ...a, who: who[a.from] || null })),
    ...(news.length && { news }), ...(full && { game: d.game }),
  };
}

export async function open(id, sid) { // this device plays from now on
  const d = await gameOf(id);
  if (!d) return { version: VERSION, day: today(), game: null, me: {}, letters: [], asked: [], online: online() };
  d.sid = sid;
  if (d.game) await collect(d);
  return { ...(await answer(d, true, Date.now() - 12 * 36e5)), day: today(), me: d.game ? d.game.me : d.me, partners: d.partners.filter((p) => Date.now() - p.at < 864e5).map((p) => p.id), fund: d.fund, friends: d.friends.length + (d.by ? 1 : 0), online: online() };
}

// The moves of a browser: `parts` go on from its number `rev`, and each is [moves, the second it ends at, how the startup looks then].
export async function sync(id, { sid, v, rev, parts, since }) {
  if (v !== VERSION) return { version: VERSION, other: true }; // the page and the server have different rules: one of them is about to be new
  const d = await gameOf(id);
  if (!d?.game) return { none: true };
  if (d.sid && d.sid !== sid) return { elsewhere: true };
  d.sid = sid;
  if (rev > d.rev) return { again: d.rev }; // this server was started after they were sent and has not seen them
  for (const [log, to, sign] of parts.slice(d.rev - rev)) {
    const s = copy(d.game), read = new Set();
    const fix = (move) => {
      if (move[0] === "gift") return [today(), today(Date.now() - 600_000)].includes(move[1]) ? move : null; // yesterday's still counts for ten minutes
      if (move[0] !== "mail") return move;
      const letter = !read.has(move[1]) && d.letters.find((l) => l.id === move[1]);
      if (!letter) return null;
      read.add(letter.id);
      return ["mail", letter];
    };
    if (to > age(d) + AHEAD || !replay(s, log, to, fix) || mark(s) !== sign) { console.warn(`World: a browser and the server disagree about ${id} at ${d.game.t}`); return { ...(await answer(d, true, since)), reset: true }; }
    d.game = s; d.rev++;
    if (read.size) d.letters = d.letters.filter((l) => !read.has(l.id));
    for (const [, kind, what] of log) {
      if (kind === "city") tell(d, "city", what);
      if (kind === "stage" && s.stage > 2) tell(d, "stage", s.stage);
      if (kind === "raise") tell(d, "raise", s.rounds.at(-1)[0]);
    }
    if (s.over) { tell(d, "exit", s.over); d.me = s.me; d.game = null; break; }
  }
  d.seenAt = new Date();
  if (!d.came.includes(date())) d.came = [...d.came, date()];
  show(d);
  touch(d, !d.game);
  if (d.game) await collect(d);
  return answer(d, false, since);
}

export async function start(id, { sid, biz, name, city, hue, guest }, by) {
  const d = await gameFor(id), first = !d.openedAt;
  if (d.game) throw say("You run a startup already.", 409);
  let s = create({ biz, name, city, hue, seed: guest?.seed ?? crypto.randomInt(2 ** 31), me: copy(d.me) });
  if (guest && first) for (const [log, to, sign] of guest.parts) { // begun without an account: what can be played again is theirs
    const c = copy(s);
    if (to > GUEST || !replay(c, log, to, (move) => (move[0] === "mail" || (move[0] === "gift" && !(move[1] <= today() && move[1] > today() - 14)) ? null : move)) || mark(c) !== sign) break;
    s = c;
  }
  Object.assign(d, { game: s, openedAt: new Date(Date.now() - s.t * 1000), rev: d.rev + 1, sid, seenAt: new Date(), asked: [] });
  if (!d.came.includes(date())) d.came = [...d.came, date()];
  show(d);
  tell(d, "open", city);
  touch(d, true);
  if (first) await joined(d, by);
  return open(id, sid);
}

export async function over(id, how) { // restart: the startup goes, what the founder is known for stays; erase: everything goes
  const d = await gameOf(id);
  if (!d) return;
  const me = d.game?.me || d.me;
  Object.assign(d, { me: how === "erase" ? { friends: me.friends || 0 } : me, game: null, asked: [], letters: [], rev: d.rev + 1, sid: null });
  if (how === "erase") Object.assign(d, { partners: [], fund: null });
  show(d);
  touch(d, true);
}
export async function rename(id, name) {
  const d = await gameOf(id);
  if (!d?.game) throw say("There is no startup to rename.", 404);
  d.game.name = name;
  show(d);
  touch(d, true);
}
