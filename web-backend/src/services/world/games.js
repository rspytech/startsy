// The games of startsy world while the server runs. A player's browser plays at once and sends its moves every half minute; the
// server plays the same moves again (src/world/engine.js) and keeps the result. So a game is in memory while somebody plays it and
// is saved every other minute, when they leave, and before the server stops. A browser keeps its moves until they are saved
// ("kept"), so nothing is lost if the server stops in between.
//   gameOf(id)     one member's record, from memory or the database; null when they never played
//   touch(d)       it has changed: save it soon (now = true: at the next look, a few seconds)
// Everything between two `await`s happens at once, so whoever changes a record reads it first and then changes it without waiting.
import { WorldGame } from "../../models/WorldGame.js";
import { HARDER } from "../../world/numbers.js";
import { renew } from "../../world/since.js";
import { memo } from "../cache.js";

const SAVE_EVERY = 120_000, SHARED_EVERY = 30_000, LOOK_EVERY = 4_000, FORGET_AFTER = 20 * 60_000;
const kept = new Map(); // id -> record
const asked = memo(10 * 60_000); // records on their way from the database, and who has none
let timer = null;

export function keepGame(id, x) { // a record just read from the database
  if (kept.has(id)) return kept.get(id); // what is in memory is never older
  if (!x) return null;
  const game = x.game ? JSON.parse(x.game) : null, joins = game?.v < HARDER ? x.joins.map(([h, who]) => [h, who, 0]) : x.joins; // before, the third was a salary. workplace() in crew.js lets them go
  const d = { ...x, sent: x.sent || [], garage: x.garage || [], links: x.links || [], joins, game: game && renew(game), saved: x.rev, dirty: false, now: false, savedAt: Date.now(), usedAt: Date.now() };
  kept.set(id, d);
  timer ||= setInterval(look, LOOK_EVERY).unref();
  return d;
}
export const expectGame = (id, row) => { if (!kept.has(id) && !asked.has(id)) asked.put(id, row.then((x) => { keepGame(id, x); return !!x; })); }; // services/arrive.js has asked for it already
export async function gameOf(id) {
  id = String(id);
  if (!kept.has(id) && !(await asked.get(id, async () => !!keepGame(id, await WorldGame.findById(id).lean())))) return null;
  if (!kept.has(id)) { asked.forget(id); return gameOf(id); } // it was in memory once and has been let go since
  const d = kept.get(id);
  d.usedAt = Date.now();
  return d;
}
export async function gameFor(id) { // the same, made when it isn't there yet
  return (await gameOf(id)) || keepGame(String(id), new WorldGame({ _id: id }).toObject());
}
export function touch(d, now = false) {
  d.dirty = true; d.n++; d.usedAt = Date.now();
  if (now) d.now = true;
}
export const age = (d) => Math.floor((Date.now() - d.openedAt) / 1000); // the seconds since the startup's first one: its game can't be further than that
export function came(d) { // its player is here
  const day = new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10); // India's date
  d.seenAt = new Date();
  if (!d.came.includes(day)) d.came = [...d.came, day];
}
export async function funds() { // what the startsy fund has been asked, newest first. The database is a few seconds behind, and the owner's notice is not
  const rows = await WorldGame.find({ fund: { $ne: null } }).select("fund").sort({ "fund.at": -1 }).limit(60).lean();
  return [...rows.filter((x) => !kept.has(String(x._id))), ...[...kept.values()].filter((d) => d.fund)].sort((a, b) => b.fund.at - a.fund.at).slice(0, 60);
}
export const forgetGame = (id) => { kept.delete(String(id)); asked.forget(String(id)); };
export const played = (within) => { let n = 0; for (const d of kept.values()) if (!d.job && Date.now() - (d.seenAt || 0) < within) n++; return n; }; // how many startups were played in the last so many milliseconds

async function save(d) {
  const { _id, saved, dirty, now, savedAt, usedAt, sid, told, game, createdAt, updatedAt, ...rest } = d, { n, rev } = d; // eslint-disable-line no-unused-vars
  d.dirty = false; d.now = false; d.savedAt = Date.now();
  try {
    if (d.gone) { await WorldGame.deleteOne({ _id }); return forgetGame(_id); } // garage.js
    await WorldGame.updateOne({ _id, n: { $lt: n } }, { $set: { ...rest, game: game && JSON.stringify(game) } }, { upsert: true });
    d.saved = Math.max(d.saved, rev);
  } catch (e) {
    if (e.code === 11000) { if (kept.get(String(_id)) === d) forgetGame(_id); return; } // another server (a new version going live) has a newer one
    d.dirty = true;
    throw e;
  }
}
async function look() {
  const now = Date.now(), due = [];
  for (const [id, d] of kept) {
    if (d.dirty && (d.now || now - d.savedAt > (Object.keys(d.game?.crew || {}).length ? SHARED_EVERY : SAVE_EVERY))) due.push(d); // no browser keeps the moves of a startup that several people play
    else if (!d.dirty && now - d.usedAt > FORGET_AFTER) kept.delete(id);
  }
  for (let i = 0; i < due.length; i += 10) await Promise.all(due.slice(i, i + 10).map((d) => save(d).catch((e) => console.error("World game not saved:", e.message))));
}
export async function saveGames() { // everything, before the server stops
  const due = [...kept.values()].filter((d) => d.dirty);
  for (let i = 0; i < due.length; i += 20) await Promise.all(due.slice(i, i + 20).map(save));
}
export async function forgetGames(saved = true) { if (saved) await saveGames(); kept.clear(); asked.clear(); } // for the tests: as if the server had just started (not saved: it crashed)
