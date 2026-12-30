// How things are around the startups of startsy world: what the owner turns in Admin -> World, and what the startups change for
// their neighbours (who makes packaging, power, freight or payments in a city). It is one list of
// lines with a beginning and an end, in one Setting record and in memory; src/world/economy.js reads it. What was true at a moment
// in the past never changes, because the server plays a browser's moves again with it.
import crypto from "node:crypto";
import { Setting } from "../../models/Setting.js";
import { BANK, FOREVER, LOCAL, conditions, wild, dayOf } from "../../world/economy.js";
import { emitTo, liveIds } from "../live.js";
import { board } from "./board.js";

const DAY = 864e5, KEEP = 15 * DAY; // how long a line is kept after its end
let log = null, loading = null, last = 0, noted = 0;
export const economy = async () => log || (loading ||= Setting.findById("economy").lean().then((x) => (log = x?.value?.log || []), (e) => { loading = null; throw e; }));
export const forgetEconomy = () => { log = loading = null; noted = 0; };
const save = () => Setting.updateOne({ _id: "economy" }, { $set: { "value.log": log } }, { upsert: true });
export const moment = () => (last = Math.max(Date.now(), last + 1)); // two changes are never at the same moment

// market: how the cities of this member are split and which deals run (market.js, deals.js), since when.
const joined = (env, m) => (m ? { ...env, n: Math.max(env.n, m[0]), market: m[1], trade: m[2] || [] } : env);
export const envFor = (id, market = []) => joined(conditions(log, Date.now(), id), market.at(-1));
export function envAt(n, id, market = []) { // as it was at the moment n; null when nothing changed then
  if (!Number.isInteger(n) || n > Date.now() || n < Date.now() - KEEP + DAY) return null;
  const env = joined(conditions(log, n, id), market.findLast((m) => m[0] <= n));
  return env.n === n ? env : null;
}

// ---- the owner ---------------------------------------------------------------------------------------------------------------------------
const STANDS = ["goods", "want", "bank", "dial"]; // one value each, until it is changed again; the others begin and end
const usual = (kind, what) => (kind === "bank" ? BANK[what] : 1);
export async function change({ kind, what, at = "all", minutes, x, ...how }) {
  const now = moment(), line = { id: crypto.randomBytes(5).toString("hex"), kind, what, at, ...how, ...(x !== undefined && { x }), from: now, to: minutes ? now + minutes * 60_000 : FOREVER };
  log = log.filter((l) => l.to > now - KEEP).map((l) => (l.to > now && l.from <= now && l.kind === kind && l.what === what && (STANDS.includes(kind) || l.at === at) ? { ...l, to: now } : l));
  if (!STANDS.includes(kind) || x !== usual(kind, what)) log.push(line);
  await save();
  tellAll();
  return line;
}
export async function end(id) { // takes a change back, or ends a calamity that came by itself; false when it is over already
  const now = moment(), line = log.find((l) => l.id === id && l.to > now), own = !line && [...wild(dayOf(now) - 1), ...wild(dayOf(now))].find((w) => w.id === id && w.to > now);
  if (!line && !own) return false;
  if (line) log = log.map((l) => (l === line ? { ...l, to: now } : l)); else log.push({ id: crypto.randomBytes(5).toString("hex"), kind: "stop", what: id, from: now, to: own.to });
  await save();
  tellAll();
  return true;
}
const tellAll = () => emitTo(liveIds(), "world", { within: 8 }); // everybody's game asks for it, spread over some seconds
export const changes = () => log.filter((l) => l.kind !== "made").slice(-60).reverse(); // what the owner did, the newest first

// ---- the neighbours ------------------------------------------------------------------------------------------------------------------------
// shortcut: a startup nobody plays any more counts too, until there are so many of them that a city looks full without being it
export async function note() { // looked at every ten minutes; it travels with the answers everybody gets anyway
  if (Date.now() - noted < 600_000) return;
  noted = Date.now();
  const is = new Set();
  for (const { biz, city } of (await board()).values()) for (const [good, makers] of Object.entries(LOCAL)) if (makers.includes(biz)) is.add(`made|${good}|${city}`);
  const now = moment(), keyOf = (l) => `${l.kind}|${l.what}|${l.at}`, open = log.filter((l) => l.kind === "made" && l.to > now), had = new Set(open.map(keyOf));
  const gone = open.filter((l) => !is.has(keyOf(l))), fresh = [...is].filter((k) => !had.has(k));
  if (!gone.length && !fresh.length) return;
  log = [...log.filter((l) => l.to > now - KEEP).map((l) => (gone.includes(l) ? { ...l, to: now } : l)), ...fresh.map((k) => { const [kind, what, at] = k.split("|"); return { id: k, kind, what, at, from: now, to: FOREVER }; })];
  await save();
}
