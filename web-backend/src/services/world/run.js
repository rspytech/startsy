// The world while the server runs. It is kept in memory: loaded once, moved on by its own clock (a world day every
// 1 h 43 min), changed by one request at a time, and saved as little as possible.
//   getWorld()   the world as it stands, to read from (never change it outside `change`)
//   change(fn)   the only way to change it: one after the other, then a small save within two seconds
//   catchUp()    lives the days that have passed, in the background, with pauses so nobody else has to wait
import crypto from "node:crypto";
import zlib from "node:zlib";
import { promisify } from "node:util";
import { World } from "../../models/World.js";
import { WorldLine } from "../../models/WorldLine.js";
import { startDials } from "./config.js";
import { startBasics } from "./economy.js";
import { makePeople } from "./people.js";
import { live } from "./mind.js";
import { afterDays, beforeDay, repair, settle } from "./day.js";
import { expireOffers } from "./team.js";

const gzip = promisify(zlib.gzip), gunzip = promisify(zlib.gunzip);
const RESIDENTS = 5000, SLEEP = 7 * 864e5, FULL_EVERY = 28;
const holder = crypto.randomUUID(); // this running server. Another one (a new version going live) takes the world over by loading it
let world = null, loading = null, queue = Promise.resolve(), running = null, timer = null;
let behind = false; // days have passed since the last full save, so a small save would not fit the saved people
let saved = {}; // what the database holds, as text, to send only what changed
let lines = []; // WorldLine records waiting for the end of the change

export const stepMs = (w) => Math.round(864e5 / w.pace); // how long a world day lasts
export const isCatchingUp = () => !!running && !!world && world.nextAt <= Date.now();
export const record = (line) => lines.push({ day: world?.day, at: new Date(), ...line });

const SMALL = ["day", "startDay", "nextAt", "pace", "paused", "seenAt", "dials", "basics", "events", "moves", "ideas", "fund", "peopleAt"];
const byId = (list, f) => Object.fromEntries(list.map((c) => [c.id, f(c)]));
const plain = ({ past, sells, ...c }) => c; // eslint-disable-line no-unused-vars -- `past` is saved on its own; `sells` is made anew each day
const stored = (k, v) => (k === "nextAt" || k === "seenAt" ? new Date(v) : v);

// ---------- loading ----------
async function load(create) {
  let doc = await World.findOneAndUpdate({ _id: "main" }, { $set: { holder } }, { new: true }).select("+seed").lean();
  if (!doc) {
    if (!create) return null;
    const seed = crypto.randomBytes(32).toString("hex"), now = Date.now();
    world = {
      seed, day: 0, startDay: 90, nextAt: now + stepMs({ pace: 14 }), pace: 14, paused: false, seenAt: now, dials: startDials(), basics: startBasics(), events: [],
      companies: [], moves: [], touched: {}, people: makePeople(seed, RESIDENTS), peopleAt: now, ideas: { own: false, hidden: [], added: [] }, fund: { size: 5000000, left: 5000000 },
    };
    await World.create({ _id: "main", seed, holder }).catch((e) => { if (e.code !== 11000) throw e; });
    await saveAll();
    return world;
  }
  if (!doc.people) { // a server stopped between making the record and filling it
    await World.deleteOne({ _id: "main", people: null });
    return load(create);
  }
  const people = JSON.parse(await gunzip(doc.people.buffer)), known = new Map(people.map((a) => [a.id, a]));
  for (const [id, t] of Object.entries(doc.touched || {})) if (known.has(+id)) Object.assign(known.get(+id), t); // what single people learned since the last full save
  const { seed, touched } = doc;
  world = { ...Object.fromEntries(SMALL.map((k) => [k, doc[k]])), seed, touched: touched || {}, people, companies: Object.entries(doc.companies || {}).map(([id, c]) => ({ ...c, id, past: doc.past?.[id] || [] })) };
  world.nextAt = +doc.nextAt;
  world.seenAt = +doc.seenAt;
  behind = false;
  remember();
  await repair(world);
  return world;
}
export const peek = () => world; // only if it is in memory already
export const getWorld = (create = true) => (world ? Promise.resolve(world) : (loading ||= load(create).finally(() => (loading = null))));

// ---------- saving ----------
function remember() {
  saved = {};
  for (const k of SMALL) saved[k] = JSON.stringify(world[k]);
  for (const c of world.companies) saved[`companies.${c.id}`] = JSON.stringify(plain(c));
  for (const [id, t] of Object.entries(world.touched)) saved[`touched.${id}`] = JSON.stringify(t);
}
const mine = (r) => { if (!r.matchedCount) { world = null; throw new Error("another server has taken the world over"); } };

async function saveAll() { // everything, in one go: about 1 MB
  if (!world) return;
  world.touched = {};
  const people = await gzip(JSON.stringify(world.people));
  mine(await World.updateOne({ _id: "main", holder }, { $set: { ...Object.fromEntries(SMALL.map((k) => [k, stored(k, world[k])])), touched: {}, people, companies: byId(world.companies, plain), past: byId(world.companies, (c) => c.past || []) } }));
  behind = false;
  remember();
  await writeLines(); // what happened on the days that are safe now
}
async function saveChanges() { // only what changed: about 1 KB
  if (!world) return;
  if (behind) return saveAll();
  const now = {}, set = {};
  for (const k of SMALL) now[k] = world[k];
  for (const c of world.companies) now[`companies.${c.id}`] = plain(c);
  for (const [id, t] of Object.entries(world.touched)) now[`touched.${id}`] = t;
  for (const [k, v] of Object.entries(now)) { const text = JSON.stringify(v); if (text !== saved[k]) { set[k] = stored(k, v); saved[k] = text; } }
  if (Object.keys(set).length) try { mine(await World.updateOne({ _id: "main", holder }, { $set: set })); } catch (e) { behind = true; throw e; } // the next save sends everything
}
// A person outside a world day learned something: remember them until the next full save.
export const touch = (a) => { world.touched[a.id] = { know: a.know, buys: a.buys }; };
export const saveEverythingNext = () => { behind = true; };

const line = (fn) => { const run = queue.then(fn); queue = run.catch(() => {}); return run; }; // one after the other
async function writeLines() { const list = lines; lines = []; if (list.length) await WorldLine.insertMany(list, { ordered: false }); }
function saveSoon() {
  if (timer || running) return; // the catching up saves by itself at the end
  timer = setTimeout(() => { timer = null; line(saveChanges).catch((e) => console.error("World not saved:", e.message)); }, 1500);
  timer.unref();
}

export const change = (fn) => line(async () => {
  const w = await getWorld();
  try { return await fn(w); } finally { await writeLines(); saveSoon(); }
});

// ---------- the clock ----------
const oneDay = () => line(async () => {
  const w = await getWorld(), before = beforeDay(w), street = live(w);
  behind = true;
  w.nextAt += stepMs(w);
  await settle(w, before, street);
});
const rest = (ms) => new Promise((ok) => setTimeout(ok, ms));

export function catchUp() {
  return (running ||= (async () => {
    let n = 0;
    if (!(await getWorld(false))) return 0;
    while (world && !world.paused && world.nextAt <= Date.now()) {
      if (Date.now() - world.seenAt > SLEEP) { world.nextAt = Date.now() + stepMs(world); break; } // nobody looked for a week: the world sleeps
      const t = performance.now();
      await oneDay();
      if (++n % FULL_EVERY === 0) await line(saveAll);
      await rest(Math.max(100, 2 * (performance.now() - t))); // at most a third of the processor: the rest of startsy goes first
    }
    if (n) await line(async () => { await afterDays(await getWorld()); await saveAll(); });
    return n;
  })().catch((e) => { console.error("World clock:", e.message); return 0; }).finally(() => { running = null; if (world) saveSoon(); }));
}
// A player opened the world. After a week with nobody it goes on from where it stopped.
export function visited(w) {
  if (Date.now() - w.seenAt > SLEEP) w.nextAt = Date.now() + stepMs(w);
  if (Date.now() - w.seenAt > 60_000) { w.seenAt = Date.now(); saveSoon(); }
}
// Once a minute. The world is only in memory while people play: after a week without a player it is saved and let go.
async function tick() {
  const seen = world ? world.seenAt : +(await World.findById("main").select("seenAt").lean())?.seenAt;
  if (!seen) return;
  if (Date.now() - seen > SLEEP) { if (world) await line(async () => { await saveChanges(); world = null; }); return; }
  await catchUp();
  await expireOffers();
}
export function startWorld() {
  const run = () => tick().catch((e) => console.error("World:", e.message));
  setTimeout(run, 20_000).unref();
  setInterval(run, 60_000).unref();
}
export const stopWorld = () => (world ? line(saveChanges) : Promise.resolve()); // before the server stops

// For the tests' side door: n days at once, and a save followed by a fresh start.
export async function runDays(n) {
  const at = (await getWorld()).nextAt;
  for (let i = 0; i < n; i++) await oneDay();
  world.nextAt = at;
  await line(async () => { await afterDays(await getWorld()); await saveAll(); });
  return world.day;
}
export const reload = () => line(async () => { await saveChanges(); const before = JSON.stringify(snapshot(world)); world = null; await getWorld(); return before === JSON.stringify(snapshot(world)); });
const snapshot = (w) => ({ ...Object.fromEntries(SMALL.map((k) => [k, w[k]])), seed: w.seed, people: w.people, companies: w.companies.map((c) => [plain(c), c.past || []]) });
