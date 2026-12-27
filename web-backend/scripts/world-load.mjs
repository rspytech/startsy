// Load test of startsy world (made-up data, never the live one): people really playing, with a database in another city that takes
// 100 calls a second.
//   node scripts/world-load.mjs     PEOPLE=100 SECONDS=60, THINK=7000 = the usual pause between two pages in ms
//   NEW=30                          so many of them have no account yet: they sign up first (a code, a password, a profile)
//   CREW=20                         so many of them work in the startup of somebody else who plays: both run it together
//   ARRIVE=10                       they come within so many seconds
//   DB_DELAY=30 (one way, ms)       DB_OPS=100 (0 = no limit)
//   SERVER=docker CORES=0.1         the server in a container as small as Render's free one: 512 MB and a tenth of a processor.
//                                   Only on Linux; without it there is no limit, and "processor" must stay well under 10%.
// Each player does what the website does (website/src/world/store.js): signs in, keeps a live connection, plays with the server's own
// rules, sends the moves every 28 seconds and looks at the map, the rankings and other startups. A "wait" is the time from a tap until
// everything for it has arrived. When the website asks for things in another way, change it here too.
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { execFileSync, spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import zlib from "node:zlib";
import mongoose from "mongoose";
import { io } from "socket.io-client";
import { BUSINESS_IDS } from "../src/world/businesses.js";
import { CITIES } from "../src/world/cities.js";
import * as E from "../src/world/engine.js";
import { VERSION } from "../src/world/numbers.js";

const num = (name, or) => (process.env[name] === undefined ? or : Number(process.env[name]));
const PEOPLE = num("PEOPLE", 100), SECONDS = num("SECONDS", 60), THINK = num("THINK", 7000), NEW = num("NEW", 0), CREW = num("CREW", 0), ARRIVE = num("ARRIVE", 10);
const DELAY = num("DB_DELAY", 30), OPS = num("DB_OPS", 100), DOCKER = process.env.SERVER === "docker", CORES = DOCKER ? num("CORES", 0.1) : 0;
const PORT = num("PORT", 5470), root = path.join(import.meta.dirname, "..");
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)), below = (n) => Math.floor(Math.random() * n), any = (list) => list[below(list.length)];

// ---------- the database, far away and small ----------
const mongod = await MongoMemoryServer.create(), db = { calls: 0, held: 0, names: {}, recent: [], most: 0, to: 0, from: 0 }; // to, from: bytes
const QUIET = new Set(["hello", "ismaster", "isMaster", "ping", "endSessions", "saslStart", "saslContinue", "buildInfo"]);
const lane = (to) => { // hands data on after a while, in order
  const list = [];
  let timer = null;
  const flush = () => { timer = null; const now = performance.now(); while (list.length && list[0][0] <= now + 0.5) { const [, d] = list.shift(); if (to.writable) to.write(d); } if (list.length) timer = setTimeout(flush, list[0][0] - now); };
  return (d, wait) => { if (!wait && !list.length) return to.write(d); const now = performance.now(), at = Math.max(list.length ? list.at(-1)[0] : 0, now + wait); list.push([at, d]); timer ??= setTimeout(flush, at - now); };
};
const proxy = net.createServer((app) => {
  const real = net.connect(mongod.instanceInfo.port, "127.0.0.1"), there = lane(real), back = lane(app);
  let buf = Buffer.alloc(0);
  app.setNoDelay(); real.setNoDelay();
  app.on("data", (d) => {
    db.to += d.length;
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    while (buf.length >= 16 && buf.length >= buf.readInt32LE(0)) {
      const msg = buf.subarray(0, buf.readInt32LE(0));
      buf = buf.subarray(msg.length);
      let extra = 0;
      if (msg.readInt32LE(12) === 2013) { // one call; the first field of the document is its name and the collection
        const end = msg.indexOf(0, 26), name = msg.toString("latin1", 26, end);
        if (!QUIET.has(name)) {
          const now = Date.now(), what = msg[25] === 2 ? `${name} ${msg.toString("latin1", end + 5, msg.indexOf(0, end + 5))}` : name;
          db.calls++; db.names[what] = (db.names[what] || 0) + 1;
          while (db.recent.length && db.recent[0] <= now - 1000) db.recent.shift();
          if (OPS && db.recent.length >= OPS) { extra = 1000; db.held++; } // too many in this second: this connection waits one
          db.recent.push(now); db.most = Math.max(db.most, db.recent.length);
        }
      }
      there(msg, DELAY + extra);
    }
  });
  real.on("data", (d) => { db.from += d.length; back(d, DELAY); });
  for (const [a, b] of [[app, real], [real, app]]) a.on("close", () => b.destroy()).on("error", () => b.destroy());
}).listen(PORT + 1, DOCKER ? "0.0.0.0" : "127.0.0.1");

// ---------- a made-up community; whoever is not new has run a startup for up to eight days and was away for some hours ----------
const dbName = "startsy_web_load", secret = crypto.randomBytes(32).toString("hex"), OLD = PEOPLE - NEW;
Object.assign(process.env, { NODE_ENV: "test", MONGODB_URI: mongod.getUri(), WEB_DB_NAME: dbName, WEB_JWT_SECRET: secret });
await mongoose.connect(mongod.getUri(), { dbName });
const M = {};
for (const n of ["WebUser", "Post", "Follow", "Notification", "RefreshToken"]) M[n] = (await import(`../src/models/${n}.js`))[n];
const id = () => new mongoose.Types.ObjectId(), ago = (h) => new Date(Date.now() - h * 36e5), CROWD = Math.max(300, PEOPLE);
const users = Array.from({ length: CROWD }, (_, i) => ({ _id: id(), email: `p${i}@example.com`, passwordHash: "x", emailVerified: true, username: `person${i}`, name: `Person ${i}`, roles: [i % 4 ? "founder" : "builder"], college: "IIT", bio: "Building things. ".repeat(8), createdAt: ago(i * 5), lastActiveAt: ago(9) }));
const posts = Array.from({ length: 600 }, (_, i) => ({ _id: id(), authorId: users[i % 300]._id, type: ["post", "question", "post"][i % 3], title: i % 3 === 1 ? "How do I find my first customers?" : "", body: "I spoke to ten shop owners this week and learned something. ".repeat(6), topic: "ideas", commentCount: i % 4, createdAt: ago(i / 3) }));
const tokens = users.slice(0, OLD).map(() => crypto.randomBytes(48).toString("base64url"));
await M.WebUser.insertMany(users);
await M.Post.insertMany(posts);
await M.Follow.insertMany(users.slice(0, 300).flatMap((u, i) => [1, 2, 3, 4, 5].flatMap((k) => [{ followerId: u._id, followingId: users[(i + k) % 300]._id }, { followerId: users[(i + k) % 300]._id, followingId: u._id }])));
await M.Notification.insertMany(users.slice(0, OLD).flatMap((u, i) => Array.from({ length: 20 }, (_, k) => ({ userId: u._id, type: "comment", actorId: users[(i + k + 1) % 300]._id, postId: posts[(i + k) % 600]._id, read: k > 3, createdAt: ago(k) }))));
await M.RefreshToken.insertMany(tokens.map((t, i) => ({ userId: users[i]._id, tokenHash: crypto.createHash("sha256").update(t).digest("hex"), family: crypto.randomUUID(), expiresAt: new Date(Date.now() + 30 * 864e5) })));
const { giveStartup } = await import("./world-demo.mjs"), { saveGames, touch } = await import("../src/services/world/games.js"), { createCode } = await import("../src/services/otp.js");
const games = [];
for (let i = 0; i < OLD; i++) {
  const d = games[i] = await giveStartup(`p${i}@example.com`, { biz: BUSINESS_IDS[(i * 7) % 25], name: `Startup ${i}`, city: CITIES[(i * 7) % (i % 3 ? 52 : 12)].id, days: [0.05, 0.3, 1, 2, 3, 5, 8][i % 7], hue: i % 8, seed: i + 1 });
  d.openedAt = new Date(d.openedAt - (1 + (i % 12)) * 36e5);
  if (i % 2 && i < CREW * 2) { const boss = games[i - 1]; boss.joins.push([0, String(d._id), 1]); d.job = { at: String(boss._id), h: 0, since: Date.now() }; touch(boss, true); touch(d, true); } // hired: begins with the first of the two who comes
}
await saveGames();
for (const m of Object.values(mongoose.models)) await m.syncIndexes();
Object.assign(db, { calls: 0, names: {} });

// ---------- the real server, in its own process ----------
const env = { ...process.env, MONGODB_URI: `mongodb://127.0.0.1:${PORT + 1}/?directConnection=true`, PORT: String(PORT) };
const inside = "data:text/javascript," + encodeURIComponent(`process.on("message", (m) => { if (m === "bye") process.exit(0); process.send({ cpu: process.cpuUsage(), rss: process.memoryUsage().rss }); });`);
let server, usage;
if (DOCKER) {
  const box = execFileSync("docker", ["run", "-d", "--rm", "--network", "host", ...(CORES ? [`--cpus=${CORES}`] : []), "--memory=512m", "-v", `${root}:/app`, "-w", "/app", ...["NODE_ENV", "MONGODB_URI", "WEB_DB_NAME", "WEB_JWT_SECRET", "PORT"].flatMap((k) => ["-e", `${k}=${env[k]}`]), "node:24-slim", "npm", "start"], { encoding: "utf8" }).trim();
  const read = (file, what) => Number(new RegExp(`^${what} (\\d+)`, "m").exec(fs.readFileSync(`/sys/fs/cgroup/system.slice/docker-${box}.scope/${file}`, "utf8"))?.[1] || 0);
  server = { kill: () => { console.log(execFileSync("docker", ["logs", box], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).slice(-2000)); execFileSync("docker", ["stop", box]); } };
  usage = async () => ({ cpu: read("cpu.stat", "usage_usec") / 1000, rss: read("memory.stat", "anon") });
} else {
  server = spawn(process.execPath, ["--single-threaded", "--max-old-space-size=256", "--import", inside, "src/index.js"], { cwd: root, stdio: ["ignore", "ignore", "inherit", "ipc"], env });
  usage = () => new Promise((ok) => { server.once("message", ({ cpu, rss }) => ok({ cpu: (cpu.user + cpu.system) / 1000, rss })); server.send("?"); });
}

// ---------- browsers ----------
const agent = new http.Agent({ keepAlive: true, maxSockets: 2000 }), wires = new Set();
const all = { requests: 0, failed: {}, refused: {}, saves: [], shared: [], again: 0, disagree: 0, plays: 0, moves: 0 }, count = (to, key) => { to[key] = (to[key] || 0) + 1; };
const sent = () => [...wires].reduce((n, s) => n + s.bytesRead, 0); // every byte the server sent, headers and live news too
const request = (method, p, { token, body, from, name = `${method} ${p.split("?")[0].replace(/person\d+/, ":name")}` } = {}) => new Promise((ok) => {
  all.requests++;
  const headers = { Origin: "https://startsy.in", "Accept-Encoding": "gzip" }, text = body && JSON.stringify(body);
  if (method === "OPTIONS") Object.assign(headers, { "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization" });
  else if (token) headers.Authorization = `Bearer ${token}`;
  if (from) headers["cf-connecting-ip"] = from; // everybody on their own network
  if (text) Object.assign(headers, { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(text) });
  const req = http.request({ port: PORT, path: "/web/v1" + p, method, headers, agent }, (res) => {
    const parts = [];
    res.on("data", (d) => parts.push(d));
    res.on("error", () => ok({ status: 0, data: null }));
    res.on("end", () => {
      let data = Buffer.concat(parts);
      try { data = JSON.parse(res.headers["content-encoding"] === "gzip" ? zlib.gunzipSync(data) : data); } catch { data = null; }
      if (res.statusCode >= 500 || res.statusCode === 429 || res.statusCode === 401) count(all.failed, `${res.statusCode} ${name}`);
      else if (res.statusCode >= 400) count(all.refused, `${res.statusCode} ${name}: ${data?.error}`);
      ok({ status: res.statusCode, data });
    });
  });
  req.on("socket", (s) => wires.add(s));
  req.on("error", (e) => { count(all.failed, `no answer ${name} ${e.code || ""}`); ok({ status: 0, data: null }); });
  req.end(text);
});
const bootAt = performance.now();
while ((await request("GET", "/health")).status !== 200) await sleep(50);
console.log(`awake ${((performance.now() - bootAt) / 1000).toFixed(1)} s after the start`);
all.failed = {};

// ---------- people playing ----------
const BUYS = () => [["line", below(8), 1], ["line", below(3), 1], ["chan", below(8), 1], ["up", below(60)], ["head", below(8), 1, 0], ["goal", below(4)], ["stage"], ["ev", below(2)], ["catch"], ["seen"]];
const waits = {}, until = Date.now() + SECONDS * 1000, over = () => Date.now() > until;
async function player(u, n) {
  const sid = `window${String(n).padStart(4, "0")}`, asked = new Set(), think = (k = 1) => sleep(Math.min(THINK * k * (0.4 + 1.2 * Math.random()), Math.max(0, until - Date.now()) + 50));
  let token = null, g = null, visits = [], batch = null, soon = null;
  const call = async (method, p, body) => { // the whole game goes to one address, and a browser asks once per address whether it may (website/src/lib/api.js)
    const game = p.startsWith("/world"), to = game ? "/w" : p, from = `10.1.${n >> 8}.${n & 255}`;
    if (!asked.has(to)) { asked.add(to); await request("OPTIONS", to); }
    return game ? request("POST", "/w", { token, from, body: { path: p, method, body }, name: `${method} ${p.split("?")[0].replace(/person\d+/, ":name")}` }) : request(method, p, { token, from, body });
  };
  const get = (p) => call("GET", p), post = (p, body) => call("POST", p, body);
  const tap = async (name, fn) => { const t = performance.now(), r = await fn(); (waits[name] ||= []).push(performance.now() - t); return r; };
  const page = () => { // the visit counter hears of a new page within 20 seconds
    visits.push({ name: "leave", path: "/world", ago: 4000, props: { ms: 9000, depth: 80 } }, { name: "view", path: "/world", ago: 4000 });
    batch ??= setTimeout(() => { batch = null; if (!over()) call("POST", "/events", { visitorId: `visitor-${n}-0123456789`, sessionId: `session-${n}-0123456789`, source: "", medium: "", campaign: "", device: "phone", events: visits.splice(0, 20) }); }, 20_000);
  };

  // The game as the browser plays it.
  const adopt = (x) => { g = { s: x.game, rev: x.rev, opened: Date.now() - x.age * 1000, parts: [], log: [], last: x.game.t }; };
  const move = (m, as = m) => { const at = g.s.t, r = E.act(g.s, m); if (r) { g.log.push([at - g.last, ...as]); g.last = g.s.t; all.moves++; } return r; };
  const take = (x) => {
    if (x.env?.n > E.around(g.s).n) move(["env", x.env], ["env", x.env.n]);
    for (const l of x.letters || []) move(["mail", l], ["mail", l.id]);
  };
  const catchUp = () => { // some taps in most seconds, and now and then something is bought
    const gap = Math.floor((Date.now() - g.opened) / 1000) - g.s.t;
    if (gap > 45) return void move(["away", gap]);
    for (let i = 0; i < gap; i++) {
      E.step(g.s); all.plays++;
      if (Math.random() < 0.6) move(["tap", 1 + below(5)]);
      if (Math.random() < 0.3) move(any(BUYS()));
    }
  };
  const save = async () => {
    catchUp();
    g.parts.push([g.log, g.s.t, E.mark(g.s)]); g.log = []; g.last = g.s.t;
    const mine = g, parts = [...g.parts], t = performance.now(), { data: x } = await post("/world/sync", { sid, v: VERSION, rev: g.rev, parts, since: Date.now() - 6e4 });
    all.saves.push(performance.now() - t);
    if (g !== mine || !x?.version) return; // no answer: the same moves go again next time
    if (x.reset || x.again !== undefined || x.other || x.elsewhere || x.none) { all.disagree++; if (x.game) adopt(x); return; }
    g.rev += parts.length; g.parts = g.parts.slice(parts.length); take(x);
  };

  // With somebody else in the startup only the server's game counts: it hears every move over the live connection and tells both what has
  // happened. As in website/src/world/store.js: what comes while the game is still on its way waits, and when something got lost it opens again.
  let T = null, socket = null, late = [];
  const staff = n % 2 && n < CREW * 2; // an Operations manager may do less than the founder
  const until2 = (s, t) => { while (s.t < t) E.step(s); };
  const join = (x) => { T = { s: x.game, n: x.n, k: x.k, sent: x.k, open: [], at: 0, wait: 0, busy: false, beat: Date.now() + 20_000 }; g = { s: x.game }; hear({ log: late.splice(0) }); };
  const again = async () => { T = null; all.again++; const x = (await post("/world/open", { sid })).data; if (x?.crew) join(x); };
  const hear = ({ log = [] }) => {
    if (!T) return void late.push(...log);
    for (const [no, t, , , ...m] of log) {
      if (no <= T.n) continue;
      if (no !== T.n + 1) return void again();
      until2(T.s, t); E.act(T.s, m); T.n = no;
    }
  };
  const together = () => { // one second of it; what can't be paid is never sent
    if (!T) return;
    all.plays++;
    for (const m of [Math.random() < 0.6 && ["tap", 1 + below(5)], Math.random() < 0.3 && any(BUYS())]) if (m && (!staff || E.may(0, m)) && E.act(structuredClone(T.s), m)) { T.open.push([++T.k, ...m]); all.moves++; }
    const now = Date.now(), beat = now > T.beat, moves = T.open.filter((m) => m[0] > T.sent).slice(0, 80);
    if (T.busy || now < T.wait || (!beat && !moves.some((m) => m[1] !== "tap") && !(moves.length && now - T.at > 3000))) return;
    const mine = Object.assign(T, { busy: true, at: now, sent: moves.at(-1)?.[0] ?? T.sent, ...(beat && { beat: now + 20_000 }) }), t = performance.now();
    socket.timeout(8000).emit("play", { sid, moves, ...(beat && { since: now - 6e4 }) }, (e, x) => {
      all.shared.push(performance.now() - t);
      if (mine !== T) return;
      T.busy = false;
      if (e || x.busy) { count(all.refused, e ? "play: no answer" : "play: busy"); Object.assign(T, { sent: (T.open[0]?.[0] ?? T.k + 1) - 1, wait: Date.now() + 1500 }); return; } // the same again in a moment
      if (x.elsewhere) return count(all.failed, "play: elsewhere");
      T.open = T.open.filter((m) => m[0] > x.k);
      if (x.moved || x.n > T.n) return void again();
      if (x.n === T.n) { until2(T.s, x.t); if (T.s.t === x.t && E.mark(T.s) !== x.mark) { all.disagree++; again(); } }
    });
  };

  const signUp = async () => { // from "Play startsy world" on the entry page
    const email = `new${n}@example.com`, username = `new.one.${n}`;
    request("GET", "/health");
    await think(2);
    await tap("ask for a code", () => post("/auth/start", { email }));
    await think(4); // the email arrives; nothing is sent here, so we write our own code into the database
    const code = await createCode(email, "signup"), { emailProof } = (await tap("confirm the email", () => post("/auth/verify", { email, code }))).data || {};
    await think(1.5);
    token = (await tap("make the account", () => post("/auth/set-password", { emailProof, password: "Sign1upPass" }))).data?.accessToken;
    await think(3);
    await get(`/users/check-username?u=${username}`);
    await tap("save the profile", () => call("PATCH", "/me", { name: `New One ${n}`, username, roles: ["founder"], college: "VJTI Mumbai", founder: { startupName: "", oneLiner: "", stage: "idea" } }));
    page();
    await tap("what to build", () => Promise.all([get("/world/now"), get("/world/map")]));
    await think(3);
  };

  await sleep(Math.random() * ARRIVE * 1000);
  const fresh = n >= OLD, t = performance.now();
  if (fresh) await signUp();
  else token = (await Promise.all([post("/auth/refresh", { refreshToken: tokens[n] }), request("GET", "/health")]))[0].data?.accessToken;
  if (!token || over()) return;
  socket = io(`http://localhost:${PORT}`, { path: "/web/v1/live", transports: ["websocket"], auth: { token }, forceNew: true });
  socket.on("connect", () => { wires.add(socket.io.engine.transport.ws._socket); setTimeout(() => over() || get("/me/unread"), 300); });
  socket.on("crew", hear);
  socket.on("world", (e) => { soon ??= setTimeout(() => { soon = null; if (T) T.beat = 0; else if (g?.parts && !over()) save(); }, Math.random() * (e?.within || 0) * 1000); });
  if (fresh) adopt((await tap("open a startup", () => post("/world/start", { sid, biz: any(BUSINESS_IDS), name: `New ${n}`, city: any(CITIES).id, hue: n % 8 }))).data);
  else {
    await get("/home"); (waits["open startsy"] ||= []).push(performance.now() - t);
    await think();
    if (over()) return;
    page();
    const x = (await tap("open the game", () => post("/world/open", { sid }))).data;
    if (x.crew) join(x); else { adopt(x); take(x); }
  }
  const shared = !!T, clock = setInterval(shared ? together : catchUp, 1000), saving = shared ? null : setInterval(save, 28_000);
  if (!shared) setTimeout(() => over() || save(), 4000);
  const other = () => `person${below(OLD || 1)}`;
  while (!over()) {
    await think();
    if (over()) break;
    page();
    await any([
      () => tap("the map of India", () => get("/world/map")),
      () => tap("the rankings", () => get(`/world/ranks?of=${any(["india", "week", `city&city=${g.s.city}`])}`)),
      () => tap("friends", () => Promise.all([get("/world/ranks?of=friends"), get("/world/invite")])),
      () => tap("somebody's startup", () => get(`/world/s/${other()}`)),
      () => tap("cheer", () => post("/world/cheer", { id: String(any(users.slice(0, OLD || 1))._id) })),
      () => tap("the Community", () => get("/home")),
      () => tap("a rival", () => get(`/world/market?city=${g.s.city}`)),
      ...(shared ? [] : [() => tap("whom to ask for a deal", () => get("/world/partners"))]), // a co-founder is not shown this
    ])();
  }
  clearInterval(clock); clearInterval(saving); clearTimeout(soon);
  socket.close();
}

const before = await usage(), calls = db.calls, bytes = sent(), dbTo = db.to, t0 = Date.now();
await Promise.all(Array.from({ length: PEOPLE }, (_, n) => player(users[n], n)));
const after = await usage(), secs = (Date.now() - t0) / 1000, list = Object.values(waits).flat(), at = (l, q) => Math.round([...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))] || 0), hours = (PEOPLE * secs) / 3600;
console.table(Object.fromEntries([...Object.entries(waits).sort((a, b) => b[1].length - a[1].length), ["ALL", list], ["(saving, nobody waits)", all.saves], ["(a move in a shared startup)", all.shared]].map(([k, l]) => [k, { times: l.length, "usual ms": at(l, 0.5), "slowest 5% ms": at(l, 0.95), "longest ms": at(l, 1) }])));
console.log(`${PEOPLE} people${NEW ? ` (${NEW} of them signed up first)` : ""}${CREW ? ` (${CREW} of them work for another player)` : ""}, ${list.length} taps on something from the server in ${secs.toFixed(0)} s, ${(all.requests / secs).toFixed(1)} requests a second; waits over 3 s: ${list.filter((x) => x > 3000).length}, over a minute: ${list.filter((x) => x > 60_000).length}`);
console.log(`played ${all.plays} seconds with ${all.moves} moves in ${all.saves.length} parcels; the server saw it differently ${all.disagree} times${CREW ? `, a shared startup was opened again ${all.again} times because something came late` : ""}`);
console.log(`processor ${((after.cpu - before.cpu) / 10 / secs).toFixed(1)}% of one core (${CORES ? `limit ${CORES * 100}%` : "no limit"}), memory ${Math.round(after.rss / 1048576)} MB; one player's hour: ${((sent() - bytes) / hours / 1048576).toFixed(1)} MB of answers and ${((db.to - dbTo) / hours / 1048576).toFixed(1)} MB to the database`);
console.log(`database ${((db.calls - calls) / secs).toFixed(1)} calls a second, most in one second ${db.most}, ${db.held} had to wait:`, Object.entries(db.names).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${v}`).join(", "));
console.log("failed:", Object.keys(all.failed).length ? all.failed : "none", "\nrefused by the rules:", Object.keys(all.refused).length ? all.refused : "none");
if (DOCKER) server.kill(); else { server.send("bye"); await new Promise((ok) => server.once("exit", ok)); }
proxy.close(); agent.destroy(); await mongoose.disconnect(); await mongod.stop(); process.exit(0);
