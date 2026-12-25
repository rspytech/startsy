// The world while the server runs. It is kept in memory: loaded once, moved on by its own clock (a world day every
// 1 h 43 min), changed by one request at a time, and saved as little as possible.
//   getWorld()   the world as it stands, to read from (never change it outside `change`)
//   change(fn)   the only way to change it: one after the other, then a small save within three seconds. Everybody else who
//                changes something stands in line meanwhile, so fn should hardly ever wait for the database
//   later(fn)    inside change(): what only follows from it (notices, chat lines). It runs when the next one is at work already
//   catchUp()    lives the days that have passed, in the background, with pauses so nobody else has to wait
import crypto from "node:crypto";
import zlib from "node:zlib";
import { promisify } from "node:util";
import { World } from "../../models/World.js";
import { startDials } from "./config.js";
import { startBasics } from "./economy.js";
import { makePeople } from "./people.js";
import { live } from "./mind.js";
import { afterDays, beforeDay, repair, settle } from "./day.js";
import { addLine, forgetLines, putBack, storeLines, takeLines } from "./lines.js";
import { forgetRecords, jobsBy } from "./records.js";
import { forgetTalks } from "./talks.js";
import { expireOffers } from "./team.js";

const gzip = promisify(zlib.gzip), gunzip = promisify(zlib.gunzip);
const RESIDENTS = 5000, SLEEP = 7 * 864e5, FULL_EVERY = 28;
const holder = crypto.randomUUID(); // this running server. Another one (a new version going live) takes the world over by loading it
let world = null, loading = null, queue = Promise.resolve(), saving = Promise.resolve(), running = null, timer = null, wanted = false, stopping = false;
let behind = false; // days have passed since the last full save, so a small save would not fit the saved people
let saved = {}; // what the database holds, as text, to send only what changed
let chores = null; // what the change that is at work wants done afterwards
const open = new Set(); // changes and days that aren't through yet, chores included

export const stepMs = (w) => Math.round(864e5 / w.pace); // how long a world day lasts
export const isCatchingUp = () => !!running && !!world && world.nextAt <= Date.now();
export const record = (line) => addLine({ day: world?.day, at: new Date(), ...line }); // written with the next save

const SMALL = ["day", "startDay", "nextAt", "pace", "paused", "seenAt", "dials", "basics", "events", "moves", "ideas", "fund", "peopleAt"];
const byId = (list, f) => Object.fromEntries(list.map((c) => [c.id, f(c)]));
const plain = ({ past, sells, ...c }) => c; // eslint-disable-line no-unused-vars -- `past` is saved on its own; `sells` is made anew each day
const stored = (k, text) => { const v = text === undefined ? null : JSON.parse(text); return k === "nextAt" || k === "seenAt" ? new Date(v) : v; }; // a copy: the world goes on changing while this one is on its way

// ---------- loading ----------
async function load(create) {
  forgetRecords(); // another server may have changed them
  forgetTalks();
  forgetLines();
  let doc = await World.findOneAndUpdate({ _id: "main" }, { $set: { holder } }, { new: true }).select("+seed").lean();
  if (!doc) {
    if (!create) return null;
    const seed = crypto.randomBytes(32).toString("hex"), now = Date.now();
    world = {
      seed, day: 0, startDay: 90, nextAt: now + stepMs({ pace: 14 }), pace: 14, paused: false, seenAt: now, dials: startDials(), basics: startBasics(), events: [],
      companies: [], moves: [], touched: {}, people: makePeople(seed, RESIDENTS), peopleAt: now, ideas: { own: false, hidden: [], added: [] }, fund: { size: 5000000, left: 5000000 },
    };
    await World.create({ _id: "main", seed, holder }).catch((e) => { if (e.code !== 11000) throw e; });
    await write(await everything());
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
const breath = () => new Promise(setImmediate);

async function everything() { // about 1 MB
  world.touched = {};
  behind = false;
  remember();
  const set = { ...Object.fromEntries(SMALL.map((k) => [k, stored(k, saved[k])])), touched: {}, companies: byId(world.companies, (c) => JSON.parse(saved[`companies.${c.id}`])), past: byId(world.companies, (c) => (c.past || []).slice()) }, parts = [];
  for (let i = 0; i < world.people.length; i += 250) { parts.push(JSON.stringify(world.people.slice(i, i + 250)).slice(1, -1)); await breath(); } // 5,000 people in small pieces: whoever only reads goes in between
  return { set, people: `[${parts.join(",")}]`, lines: takeLines() };
}
function changes() { // only what changed: about 1 KB
  const set = {}, look = (k, v) => { const text = JSON.stringify(v); if (text !== saved[k]) { set[k] = stored(k, text); saved[k] = text; } };
  for (const k of SMALL) look(k, world[k]);
  for (const c of world.companies) look(`companies.${c.id}`, plain(c));
  for (const [id, t] of Object.entries(world.touched)) look(`touched.${id}`, t);
  return { set, lines: takeLines() };
}
async function write({ set, people, lines }) {
  try {
    if (people) set.people = await gzip(people);
    if (Object.keys(set).length && !(await World.updateOne({ _id: "main", holder }, { $set: set })).matchedCount) {
      world = null; // the lines are left out too: what they tell has not happened in the other server's world
      throw new Error("another server has taken the world over");
    }
  } catch (e) { behind = true; if (world) putBack(lines); throw e; } // the next save sends everything
  await storeLines(lines);
}
// One save after the other. What changed is collected in line, so nobody is in the middle of something; it is sent while the
// others play on.
function save() {
  const run = saving.then(async () => { const what = await line(() => world && (behind ? everything() : changes())); if (what) await write(what); });
  saving = run.catch(() => {});
  return run;
}
// A person outside a world day learned something: remember them until the next full save.
export const touch = (a) => { world.touched[a.id] = { know: a.know, buys: a.buys }; };
export const saveEverythingNext = () => { behind = true; };

const line = (fn) => { const run = queue.then(fn); queue = run.catch(() => {}); return run; }; // one after the other
export function saveSoon() {
  if (running) { wanted = true; return; } // the catching up saves at the end
  if (timer || stopping) return;
  timer = setTimeout(() => { timer = null; save().catch((e) => console.error("World not saved:", e.message)); }, 3000);
  timer.unref();
}

// One turn in the line, then its chores. Whoever asked for the change waits for both, everybody else only for the turn.
function turn(fn) {
  const mine = [], work = (async () => {
    try {
      return await line(async () => { const w = await getWorld(); chores = mine; try { return await fn(w); } finally { chores = null; saveSoon(); } });
    } finally {
      for (const chore of mine) await chore().catch((e) => console.error("World, afterwards:", e.message));
    }
  })(), through = work.catch(() => {}).then(() => open.delete(through));
  open.add(through);
  return work;
}
export const change = turn;
export const later = (fn) => { chores.push(async () => fn()); }; // only inside change()

// ---------- the clock ----------
let took = 0; // how long the last world day held the others up
async function oneDay() {
  const { moves } = await getWorld();
  await jobsBy(moves.filter((m) => m.left <= 1).map((m) => m.id)); // what ends on this day, fetched before anybody has to wait for it
  await turn(async (w) => {
    const t = performance.now(), before = beforeDay(w), street = live(w);
    behind = true;
    w.nextAt += stepMs(w);
    await settle(w, before, street);
    took = performance.now() - t;
  });
}
const rest = (ms) => new Promise((ok) => setTimeout(ok, ms));

export function catchUp() {
  if (!running && world && (world.paused || world.nextAt > Date.now())) return Promise.resolve(0); // no day has passed
  return (running ||= (async () => {
    let n = 0;
    if (!(await getWorld(false))) return 0;
    while (world && !stopping && !world.paused && world.nextAt <= Date.now()) {
      if (Date.now() - world.seenAt > SLEEP) { world.nextAt = Date.now() + stepMs(world); wanted = true; break; } // nobody looked for a week: the world sleeps
      const t = performance.now();
      await oneDay();
      if (++n % FULL_EVERY === 0) await save();
      await rest(Math.max(100, 3 * took - (performance.now() - t))); // at most a third of the processor: the rest of startsy goes first
    }
    if (n) { await turn(afterDays); await save(); }
    return n;
  })().catch((e) => { console.error("World clock:", e.message); return 0; }).finally(() => { running = null; if (wanted) { wanted = false; saveSoon(); } }));
}
// A player opened the world. After a week with nobody it goes on from where it stopped.
export function visited(w) {
  if (Date.now() - w.seenAt > SLEEP) w.nextAt = Date.now() + stepMs(w);
  if (Date.now() - w.seenAt > 10 * 60_000) { w.seenAt = Date.now(); saveSoon(); }
}
// Once a minute. The world is only in memory while people play: after a week without a player it is saved and let go.
async function tick() {
  if (stopping) return;
  const seen = world ? world.seenAt : +(await World.findById("main").select("seenAt").lean())?.seenAt;
  if (!seen) return;
  if (Date.now() - seen > SLEEP) { if (world) { await save(); await line(() => { if (!timer) world = null; }); } return; } // timer: somebody changed something just now
  await catchUp();
  await expireOffers();
}
export function startWorld() {
  const run = () => tick().catch((e) => console.error("World:", e.message));
  setTimeout(run, 20_000).unref();
  setInterval(run, 60_000).unref();
}
export async function stopWorld() { // before the server stops: what has begun is finished and saved
  stopping = true;
  await running;
  await Promise.all([...open]);
  await save();
}

// For the tests' side door: n days at once, and a save followed by a fresh start.
export async function runDays(n) {
  const at = (await getWorld()).nextAt;
  for (let i = 0; i < n; i++) await oneDay();
  world.nextAt = at;
  await turn(afterDays);
  await save();
  return world.day;
}
export async function reload() {
  await Promise.all([...open]);
  await save();
  return line(async () => { const before = JSON.stringify(snapshot(world)); world = null; await getWorld(); return before === JSON.stringify(snapshot(world)); });
}
const snapshot = (w) => ({ ...Object.fromEntries(SMALL.map((k) => [k, w[k]])), seed: w.seed, people: w.people, companies: w.companies.map((c) => [plain(c), c.past || []]) });
