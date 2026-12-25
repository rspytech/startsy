// Load test of startsy world (made-up data, never the live one): people really playing, on a server as small as Render's
// free one: a tenth of a processor, and a database in another city that takes 100 calls a second.
//   node scripts/world-load.mjs     PEOPLE=100 SECONDS=60, THINK=7000 = the usual pause between two taps in ms
//   CORES=0.1 (0 = no limit)  DB_DELAY=30 (one way, ms)  DB_OPS=100 (0 = no limit)
//   NEW=30                          so many of them have no account yet: they sign up first (a code, a password, a profile)
//   ARRIVE=60                       they come within so many seconds (else within 10: everybody at the same moment)
//   COST=1                          instead: what each address costs, one after the other, without any limit
//   FIRST=1                         instead: how long the very first opening takes, when the 5,000 people are made
//   SERVER=docker                   runs the server in a container with 512 MB (on Linux; on Windows the limit is a job object).
//                                   START="node src/index.js" = another way of starting it than npm start
// Each player does what the website does: signs in, keeps a live connection, opens the town, talks to people, starts work,
// plays its moments, walks around. A "wait" is the time from a tap until everything for it has arrived. When the website asks
// for things in another way, change it here too (`player` below).
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { execFile, execFileSync, spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const num = (name, or) => (process.env[name] === undefined ? or : Number(process.env[name]));
const COST = !!num("COST", 0), FIRST = !!num("FIRST", 0), PEOPLE = COST ? 100 : num("PEOPLE", 100), SECONDS = num("SECONDS", 60), THINK = num("THINK", 7000), NEW = num("NEW", 0), ARRIVE = num("ARRIVE", Math.min(THINK * 1.5, 12_000) / 1000);
const CORES = COST ? 0 : num("CORES", 0.1), DELAY = COST ? 0 : num("DB_DELAY", 30), OPS = COST ? 0 : num("DB_OPS", 100), DOCKER = process.env.SERVER === "docker";
const PORT = num("PORT", 5470), root = path.join(import.meta.dirname, "..");
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)), any = (list) => list[Math.floor(Math.random() * list.length)];

// ---------- the database, far away and small ----------
const mongod = await MongoMemoryServer.create(), dbPort = mongod.instanceInfo.port;
const db = { calls: 0, held: 0, names: {}, recent: [], most: 0, to: 0, from: 0 }; // to, from: bytes
const QUIET = new Set(["hello", "ismaster", "isMaster", "ping", "endSessions", "saslStart", "saslContinue", "buildInfo"]);
const lane = (to) => { // hands data on after a while, in order
  const list = [];
  let timer = null;
  const flush = () => { timer = null; const now = performance.now(); while (list.length && list[0][0] <= now + 0.5) { const [, d] = list.shift(); if (to.writable) to.write(d); } if (list.length) timer = setTimeout(flush, list[0][0] - now); };
  return (d, wait) => { if (!wait && !list.length) return to.write(d); const now = performance.now(), at = Math.max(list.length ? list.at(-1)[0] : 0, now + wait); list.push([at, d]); timer ??= setTimeout(flush, at - now); };
};
const proxy = net.createServer((app) => {
  const real = net.connect(dbPort, "127.0.0.1"), there = lane(real), back = lane(app);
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

// ---------- a made-up community and a world with a past ----------
const dbName = "startsy_web_load", secret = crypto.randomBytes(32).toString("hex");
Object.assign(process.env, { NODE_ENV: "test", MONGODB_URI: mongod.getUri(), WEB_DB_NAME: dbName, WEB_JWT_SECRET: secret });
await mongoose.connect(mongod.getUri(), { dbName });
const M = {};
for (const n of ["WebUser", "Post", "Vote", "Follow", "Notification", "Chat", "Message", "Topic", "RefreshToken", "WorldPlayer", "WorldStartup", "WorldTalk", "World"]) M[n] = (await import(`../src/models/${n}.js`))[n];
const id = () => new mongoose.Types.ObjectId(), ago = (h) => new Date(Date.now() - h * 36e5);
const CROWD = Math.max(300, PEOPLE), PLAYING = Math.round(PEOPLE * 0.75), FOUNDERS = Math.round(PLAYING * 0.8); // the others press Play for the first time during the test
const users = Array.from({ length: CROWD }, (_, i) => ({ _id: id(), email: `p${i}@example.com`, passwordHash: "x", emailVerified: true, username: `person${i}`, name: `Person ${i}`, roles: i % 5 === 4 ? ["builder"] : i % 5 === 3 ? ["founder", "builder"] : ["founder"], builder: { openToJoin: i % 5 > 2, skills: ["design"] }, college: "IIT", bio: "Building things. ".repeat(8), createdAt: ago(i * 5), lastActiveAt: new Date() }));
const posts = Array.from({ length: 600 }, (_, i) => ({ _id: id(), authorId: users[i % 300]._id, type: ["post", "question", "post"][i % 3], title: i % 3 === 1 ? "How do I find my first customers?" : "", body: "I spoke to ten shop owners this week and learned something. ".repeat(6), topic: "ideas", commentCount: i % 4, createdAt: ago(i / 2) }));
await M.WebUser.insertMany(users);
await M.Post.insertMany(posts);
await M.Follow.insertMany(users.slice(0, 300).flatMap((u, i) => [1, 2, 3, 4, 5].flatMap((k) => [{ followerId: u._id, followingId: users[(i + k) % 300]._id }, { followerId: users[(i + k) % 300]._id, followingId: u._id }])));
await M.Vote.insertMany(users.slice(0, 300).flatMap((u, i) => posts.filter((_, k) => (k + i) % 9 === 0).map((p) => ({ userId: u._id, targetId: p._id }))));
await M.Notification.insertMany(users.slice(0, PEOPLE).flatMap((u, i) => Array.from({ length: 20 }, (_, k) => ({ userId: u._id, type: "comment", actorId: users[(i + k + 1) % 300]._id, postId: posts[(i + k) % 600]._id, read: k > 3, createdAt: ago(k) }))));
const tokens = users.slice(0, PEOPLE).map(() => crypto.randomBytes(48).toString("base64url"));
await M.RefreshToken.insertMany(tokens.map((t, i) => ({ userId: users[i]._id, tokenHash: crypto.createHash("sha256").update(t).digest("hex"), family: crypto.randomUUID(), expiresAt: new Date(Date.now() + 30 * 864e5) })));

const { createCode } = await import("../src/services/otp.js"), run = await import("../src/services/world/run.js"), S = await import("../src/services/world/startup.js"), J = await import("../src/services/world/jobs.js"), { companyOf } = await import("../src/services/world/view.js"), { allIdeas } = await import("../src/services/world/economy.js"), { PLACES } = await import("../src/services/world/config.js");
await run.getWorld();
await M.WorldPlayer.insertMany(users.slice(0, PLAYING).map((u, i) => ({ _id: u._id, home: i % PLACES.length, path: "found", look: "", tour: new Date() })));
const ideas = allIdeas(), made = [], seedRun = async (fn) => { try { await run.change(fn); } catch (e) { if (!e.say) throw e; } };
for (let i = 0; i < FOUNDERS; i++) {
  const u = users[i], idea = ideas[(i * 7) % ideas.length], best = PLACES.findIndex((p) => p[0] === idea.best), w = await run.getWorld();
  const r = S.readIdea(w, u._id, { name: idea.name, place: best < 0 ? i % PLACES.length : best, twist: "" });
  const c = await run.change((world) => S.openStartup(world, u, { readingId: r.readingId, name: `Startup number ${i}` }));
  made.push([u, c.id]);
}
const work = (kind) => Promise.all(made.map(([u, cid], i) => seedRun(async (w) => { const c = companyOf(w, cid); if (!c || (kind === "launch" ? i % 5 === 0 : false)) return; if (kind === "launch") return S.launch(w, c); await J.startMove(w, c, await M.WorldStartup.findById(cid), u, { kind }); })));
for (const step of ["build", 7, "launch", "tell", 7, "build", 7, "tell", 7]) typeof step === "number" ? await run.runDays(step) : await work(step);
await M.WorldTalk.insertMany(made.flatMap(([u, cid], i) => Array.from({ length: 12 }, (_, k) => ({ userId: u._id, startupId: cid, personId: (i * 37 + k * 101) % 4900, date: `2026-01-${10 + k}`, day: k, lines: [{ kind: "where", ask: "Where do you hear about new things?", say: "My cousin sends me everything.", fact: "Notices new things through: WhatsApp groups" }] }))));
await run.change((w) => { w.nextAt = Date.now() + 25_000; w.seenAt = Date.now(); }); // a world day passes while they play (in real life one every 1 h 43 min)
await run.runDays(0);
if (FIRST) await M.World.deleteMany({});
for (const m of Object.values(M)) await m.syncIndexes();
await mongoose.disconnect();
db.calls = 0; db.names = {};

// ---------- the real server, in its own process, held to its share of the processor ----------
const inside = "data:text/javascript," + encodeURIComponent(`import { monitorEventLoopDelay } from "node:perf_hooks";
const d = monitorEventLoopDelay({ resolution: 10 }); d.enable(); await new Promise((ok) => process.once("message", ok));
process.on("message", (m) => { if (m === "bye") process.exit(0); process.send({ cpu: process.cpuUsage(), main: process.threadCpuUsage?.(), rss: process.memoryUsage().rss, pause: d.max / 1e6 }); d.reset(); });`);
const hold = (pid) => new Promise((ok, no) => execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
public static class Cap {
  [StructLayout(LayoutKind.Sequential)] public struct Rate { public uint Flags; public uint Cpu; }
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)] public static extern IntPtr CreateJobObject(IntPtr a, string n);
  [DllImport("kernel32.dll", SetLastError = true)] public static extern bool SetInformationJobObject(IntPtr job, int kind, ref Rate r, uint size);
  [DllImport("kernel32.dll", SetLastError = true)] public static extern bool AssignProcessToJobObject(IntPtr job, IntPtr p);
  [DllImport("kernel32.dll", SetLastError = true)] public static extern IntPtr OpenProcess(uint access, bool inherit, int id);
  public static string Hold(int id, uint cpu) {
    var job = CreateJobObject(IntPtr.Zero, null); var r = new Rate { Flags = 5, Cpu = cpu };
    if (!SetInformationJobObject(job, 15, ref r, 8)) return "limit " + Marshal.GetLastWin32Error();
    return AssignProcessToJobObject(job, OpenProcess(0x1FFFFF, false, id)) ? "ok" : "assign " + Marshal.GetLastWin32Error();
  }
}
'@
[Cap]::Hold(${pid}, ${Math.max(1, Math.round((1e4 * CORES) / os.cpus().length))})`], (e, out) => (String(out).trim() === "ok" ? ok() : no(e || new Error(`processor limit: ${out}`)))));
const env = { ...process.env, NODE_ENV: "test", MONGODB_URI: `mongodb://127.0.0.1:${PORT + 1}/?directConnection=true`, WEB_DB_NAME: dbName, WEB_JWT_SECRET: secret, PORT: String(PORT), ...(COST ? { RATE_LIMIT_PER_MIN: "100000" } : {}) };
const args = process.env.NODE_FLAGS?.split(" ") || JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).scripts.start.split(" ").slice(1, -1);
let server = null, usage = async () => ({ cpu: { user: 0, system: 0 }, rss: 0, pause: 0 });
if (DOCKER) {
  const id = execFileSync("docker", ["run", "-d", "--rm", "--network", "host", ...(CORES ? [`--cpus=${CORES}`] : []), "--memory=512m", "-v", `${root}:/app`, "-w", "/app", ...["NODE_ENV", "MONGODB_URI", "WEB_DB_NAME", "WEB_JWT_SECRET", "PORT"].flatMap((k) => ["-e", `${k}=${env[k]}`]), process.env.IMAGE || "node:24-slim", ...(process.env.START || "npm start").split(" ")], { encoding: "utf8" }).trim();
  const read = (file, what) => Number(new RegExp(`^${what} (\\d+)`, "m").exec(fs.readFileSync(`/sys/fs/cgroup/system.slice/docker-${id}.scope/${file}`, "utf8"))?.[1] || 0);
  server = { kill: () => { console.log(execFileSync("docker", ["logs", id], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).slice(-2000)); execFileSync("docker", ["stop", id]); } };
  usage = async () => ({ cpu: { user: read("cpu.stat", "usage_usec"), system: 0 }, rss: read("memory.stat", "anon"), pause: 0 });
} else {
  server = spawn(process.execPath, [...args, "--import", inside, "src/index.js"], { cwd: root, stdio: ["ignore", "ignore", "inherit", "ipc"], env });
  usage = () => new Promise((ok) => { server.once("message", ok); server.send("?"); });
  if (CORES) await hold(server.pid);
}
const bootAt = performance.now();
if (!DOCKER) server.send("go");

// ---------- browsers ----------
const agent = new http.Agent({ keepAlive: true, maxSockets: 2000 }), wires = new Set();
const all = { requests: 0, failed: {}, refused: {} }, sent = () => [...wires].reduce((n, s) => n + s.bytesRead, 0); // every byte the server sent, headers and live news too
const short = (p) => p.split("?")[0].replace(/[0-9a-f]{24}/, ":id").replace(/people\/\d+/, "people/:id").replace(/person\d+/, ":name");
const request = (method, p, { token, body, from, name = `${method} ${short(p)}` } = {}) => new Promise((ok) => {
  all.requests++;
  const headers = { Origin: "https://startsy.in", "Accept-Encoding": "gzip" }, text = body && JSON.stringify(body);
  if (method === "OPTIONS") Object.assign(headers, { "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization" });
  else if (token) headers.Authorization = `Bearer ${token}`;
  if (from) headers["cf-connecting-ip"] = from; // everybody on their own network
  if (text) Object.assign(headers, { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(text) });
  const req = http.request({ port: PORT, path: "/web/v1" + p, method, headers, agent }, (res) => {
    const parts = [];
    res.on("data", (d) => parts.push(d));
    res.on("end", () => {
      let data = Buffer.concat(parts);
      try { data = JSON.parse(res.headers["content-encoding"] === "gzip" ? zlib.gunzipSync(data) : data); } catch { data = null; }
      const key = `${res.statusCode} ${name}`;
      if (res.statusCode >= 500 || res.statusCode === 429 || res.statusCode === 401) all.failed[key] = (all.failed[key] || 0) + 1;
      else if (res.statusCode >= 400) all.refused[`${key}: ${data?.error}`] = (all.refused[`${key}: ${data?.error}`] || 0) + 1;
      ok({ status: res.statusCode, data });
    });
    res.on("error", () => ok({ status: 0, data: null }));
  });
  req.on("socket", (s) => wires.add(s));
  req.on("error", (e) => { const key = `no answer ${name} ${e.code || ""}`; all.failed[key] = (all.failed[key] || 0) + 1; ok({ status: 0, data: null }); });
  req.end(text);
});
// The whole game goes to one address (website/src/lib/api.js).
const ask = (method, p, { token, body, from } = {}) => (p.startsWith("/world") ? request("POST", "/w", { token, from, body: { path: p, method, body }, name: `${method} ${short(p)}` }) : request(method, p, { token, from, body }));
const { io } = await import("socket.io-client");
const live = (token) => { const s = io(`http://localhost:${PORT}`, { path: "/web/v1/live", transports: ["websocket"], auth: { token }, reconnection: true, forceNew: true }); s.on("connect", () => wires.add(s.io.engine.transport.ws._socket)); return s; };
while ((await request("GET", "/health")).status !== 200) await sleep(50);
for (const k in all.failed) delete all.failed[k];
const boot = Math.round(performance.now() - bootAt), used = await usage();
console.log(`awake ${(boot / 1000).toFixed(1)} s after the start (${Math.round((used.cpu.user + used.cpu.system) / 1000)} ms of processor)`);

if (FIRST) {
  const token = jwt.sign({ sub: String(users[299]._id) }, secret, { audience: "startsy-web", expiresIn: "1h" });
  for (const p of ["/health", "/world", "/world", "/world", "/me/unread"]) {
    await sleep(3000);
    const a = await usage(), t = performance.now(), r = await request("GET", p, { token }), ms = Math.round(performance.now() - t), b = await usage();
    console.log(p, r.status, `${ms} ms, ${Math.round((b.cpu.user + b.cpu.system - a.cpu.user - a.cpu.system) / 1000)} ms of processor`);
  }
} else if (COST) await cost(); else await play();
if (server.connected) { server.send("bye"); await new Promise((ok) => server.once("exit", ok)); } else server.kill();
proxy.close(); agent.destroy(); await mongod.stop(); process.exit(0);

// ---------- what each address costs ----------
async function cost() {
  const crowd = made.slice(1, 41).map(([u, cid]) => ({ n: users.indexOf(u), cid: String(cid), token: jwt.sign({ sub: String(u._id) }, secret, { audience: "startsy-web", expiresIn: "1h" }) })), rows = {};
  let turn = 0;
  const me = () => crowd[turn++ % crowd.length], get = (p, m = me()) => ask("GET", p, { token: m.token }), post = (p, body, m = me()) => ask("POST", p, { token: m.token, body });
  const measure = async (name, list, fn) => {
    const a = await usage(), calls = db.calls, bytes = sent(), t = performance.now();
    let n = 0;
    for (const x of list) n += (await fn(x)) === false ? 0 : 1;
    const ms = performance.now() - t, b = await usage();
    rows[name] = { "processor ms": +((b.cpu.user + b.cpu.system - a.cpu.user - a.cpu.system) / 1000 / n).toFixed(2), "database calls": +((db.calls - calls) / n).toFixed(1), "KB sent": +((sent() - bytes) / n / 1024).toFixed(1), "ms": +(ms / n).toFixed(1) };
  };
  let lightsAt = 0;
  for (const m of crowd) m.job = (await get("/world", m)).data.job?.id;
  await measure("start work", crowd.filter((m) => !m.job), (m) => post(`/world/startups/${m.cid}/moves`, { kind: "build" }, m));
  for (const m of crowd) { // everybody has a job under way
    const w = (await get("/world", m)).data;
    m.job = w.job?.id; m.people = w.town.people.map((x) => x[0]);
    lightsAt = (await get("/world/lights", m)).data.at;
  }
  const things = {
    "health": () => get("/health"), "preflight": () => request("OPTIONS", "/w"), "me/unread": () => get("/me/unread"), "home": () => get("/home"),
    "sign in again": async (i, m = me()) => { tokens[m.n] = (await request("POST", "/auth/refresh", { body: { refreshToken: tokens[m.n] } })).data.refreshToken; },
    "live connection": (i, m = me()) => new Promise((ok) => { const s = live(m.token); s.on("connect", () => { s.close(); ok(); }); s.on("connect_error", () => { all.failed["live connection"] = (all.failed["live connection"] || 0) + 1; s.close(); ok(); }); }),
    "world (the town)": () => get("/world"), "world?town=": (i) => get(`/world?town=${i % 46}`), "a person": (i, m = me()) => get(`/world/people/${m.people[i % m.people.length]}`, m), "ask them": (i, m = me()) => post(`/world/people/${m.people[i % 5]}/talk`, { kind: ["life", "today", "where", "opinion"][Math.floor(i / 40) % 4] }, m),
    "startup page": (i, m = me()) => get(`/world/startups/${m.cid}`, m), "someone else's": (i) => get(`/world/startups/${made[42 + (i % 15)][1]}`), "notebook": (i, m = me()) => get(`/world/startups/${m.cid}/notebook`, m), "plan of work": (i, m = me()) => post(`/world/startups/${m.cid}/moves`, { kind: "tell", via: "whatsapp", money: 2000 + 1000 * (i % 5), dry: true }, m),
    "job page": (i, m = me()) => get(`/world/jobs/${m.job}`, m), "ideas": () => get("/world/ideas"), "read an idea": (i) => post("/world/ideas/read", { name: ideas[i % 60].name, place: i % 46 }), "map, first": () => get("/world/lights"), "map, again": () => get(`/world/lights?at=${lightsAt}`),
    "team: offers": () => get("/world/offers"), "team: jobs": () => get("/world/jobs"), "team: startups": () => get("/world/startups"), "builders": () => get("/world/builders"), "boards": () => get("/world/boards"), "visit counter": () => post("/events", { visitorId: "v".repeat(20), sessionId: "s".repeat(20), source: "", medium: "", campaign: "", device: "phone", events: [{ name: "view", path: "/world", ago: 10 }] }),
  };
  for (const [name, fn] of Object.entries(things)) {
    for (let i = 0; i < 40; i++) await fn(i); // warm
    await measure(name, Array.from({ length: num("TIMES", 160) }, (_, i) => i), async (i) => { await fn(i); });
  }
  for (const m of crowd) m.page = (await get(`/world/jobs/${m.job}`, m)).data;
  await measure("decide something", Array.from({ length: 5 }, () => crowd).flat(), async (m) => {
    const x = m.page?.moments?.find((y) => !y.done);
    if (!x) return false;
    m.page = (await post(`/world/jobs/${m.job}/moment`, { n: x.n, chosen: x.choices.slice(0, x.pick).map((c) => c.id) }, m)).data;
  });
  console.table(rows);
  console.log("failed:", Object.keys(all.failed).length ? all.failed : "none", "\nrefused by the rules:", Object.keys(all.refused).length ? all.refused : "none");
}

// ---------- people playing ----------
async function play() {
  const waits = {}, until = Date.now() + SECONDS * 1000, over = () => Date.now() > until;
  let pages = 0;
  const player = async (u, n) => {
    let token = null, socket = null, lights = null, view = null, here = "/home", visits = [], batch = null, day = null;
    const got = {}; // when each page was last asked for
    const asked = new Set(), think = (k = 1) => sleep(Math.min(THINK * k * (0.4 + 1.2 * Math.random()), Math.max(0, until - Date.now()) + 50));
    const call = async (method, p, body) => { // a browser asks once per address whether it may call it
      const to = p.startsWith("/world") ? "/w" : p;
      if (!asked.has(to)) { asked.add(to); await request("OPTIONS", to); }
      got[p] = Date.now();
      return ask(method, p, { token, body, from: `10.1.${n >> 8}.${n & 255}` });
    };
    const get = (p) => call("GET", p), post = (p, body = {}) => call("POST", p, body);
    const tap = async (name, fn) => { const t = performance.now(), r = await fn(); (waits[name] ||= []).push(performance.now() - t); return r; };
    const page = (p) => { // a new page: the visit counter hears of it within 20 seconds
      pages++; here = p;
      visits.push({ name: "leave", path: "/world", ago: 4000, props: { ms: 9000, depth: 80 } }, { name: "view", path: "/world", ago: 4000 });
      batch ??= setTimeout(() => { batch = null; if (!over()) call("POST", "/events", { visitorId: `visitor-${n}-0123456789`, sessionId: `session-${n}-0123456789`, source: "", medium: "", campaign: "", device: "phone", events: visits.splice(0, 20) }); }, 20_000);
    };
    const town = async (p) => { const at = `/world${p === undefined ? "" : `?town=${p}`}`; page(at); view = (await tap("open the town", () => get(at))).data || view; return view; };
    const talk = async () => {
      if (!view?.town) await town();
      const who = any(view?.town?.people || [])?.[0];
      if (who === undefined) return;
      let d = (await tap("tap a person", () => get(`/world/people/${who}`))).data;
      for (let i = 0; i < 3 && !over(); i++) {
        await think(0.6);
        const q = d?.questions?.filter((x) => !x.done)[0];
        if (!q || (!d.started && !d.left)) break;
        d = (await tap("ask a question", () => post(`/world/people/${who}/talk`, { kind: q.kind }))).data;
      }
    };
    const moments = async (jid) => {
      page(`/world/jobs/${jid}`);
      let j = (await tap("open a job", () => get(`/world/jobs/${jid}`))).data;
      for (let i = 0; i < 6 && !over(); i++) {
        const m = j?.isMine && j.status === "working" && j.moments?.find((x) => !x.done);
        if (!m) break;
        await think(1.1);
        j = (await tap("decide something", () => post(`/world/jobs/${jid}/moment`, { n: m.n, chosen: m.choices.slice(0, m.pick).map((c) => c.id) }))).data;
      }
    };
    const startup = async () => {
      const sid = view?.mine?.id;
      if (!sid) return;
      page(`/world/startups/${sid}`);
      const s = (await tap("open my startup", () => get(`/world/startups/${sid}`))).data, f = s?.full;
      if (!f) return;
      await think();
      const mine = f.jobs.find((j) => j.status === "working" && j.isMine);
      if (mine) return moments(mine.id);
      if (!s.launched && f.made.step >= 2) { await tap("open to customers", () => post(`/world/startups/${sid}/launch`)); return town(); }
      const kind = s.launched && f.jobs[0]?.kind !== "tell" ? "tell" : "build", dry = (more) => tap("change the plan", () => post(`/world/startups/${sid}/moves`, { kind, days: 6, dry: true, ...(kind === "tell" ? { via: "whatsapp" } : {}), ...more }));
      if (kind === "tell") get(`/world/startups/${sid}/notebook`);
      await dry();
      for (let i = 0; i < 2 && !over(); i++) { await think(0.4); await dry({ money: 2000 + 1000 * i }); }
      await think(0.4);
      const d = (await tap("start work", () => post(`/world/startups/${sid}/moves`, { kind, days: 6, money: 3000, ...(kind === "tell" ? { via: "whatsapp" } : {}) }))).data, job = d?.full?.jobs?.[0];
      if (job && !over()) await moments(job.id);
    };
    const map = async () => {
      page("/world/lights");
      const r = (await tap("open the map", () => get(`/world/lights${lights ? `?at=${lights}` : ""}`))).data;
      lights = r?.at || lights;
      await think();
      if (!over()) await town(Math.floor(Math.random() * 46));
    };
    const team = async () => { page("/world/jobs"); await tap("team up", () => Promise.all(["/world/offers", "/world/jobs", "/world/startups"].map(get))); await think(); if (!over()) await tap("look at builders", () => get("/world/builders")); };
    const boards = async () => { page("/world/boards"); await tap("boards", () => get("/world/boards")); };
    const other = async () => { const at = `/world/startups/${any(made)[1]}`; page(at); await tap("someone else's startup", () => get(at)); };
    const home = async () => { page("/home"); await tap("the Community", () => get("/home")); };
    const signUp = async () => { // from "Play startsy world" on the entry page: email, code, password, profile
      const email = `new${n}@example.com`;
      request("GET", "/health");
      await think(2);
      await tap("ask for a code", () => post("/auth/start", { email }));
      await think(4); // the email arrives
      const code = await createCode(email, "signup"); // nothing is sent here, so we write our own into the database
      const { emailProof } = (await tap("confirm the email", () => post("/auth/verify", { email, code }))).data || {};
      await think(1.5);
      token = (await tap("make the account", () => post("/auth/set-password", { emailProof, password: "Sign1upPass" }))).data?.accessToken;
      await think(3);
      for (const u of [`new.${n}`, `new.one.${n}`]) await get(`/users/check-username?u=${u}`);
      await tap("save the profile", () => call("PATCH", "/me", { name: `New One ${n}`, username: `new.one.${n}`, roles: ["founder"], college: "VJTI Mumbai", founder: { startupName: "", oneLiner: "", stage: "idea" } }));
    };
    const begin = async () => { // Play for the first time
      page("/world");
      view = (await tap("open the town", () => get("/world"))).data;
      await think(1.5);
      await tap("make my player", () => post("/world/player", { home: n % 46, path: "found", look: "" }));
      view = (await tap("open the town", () => get("/world"))).data || view;
      await think(4); // the tour, on the page itself
      await post("/world/player/tour", { done: true });
      if (over()) return;
      await talk();
      await think();
      if (over()) return;
      page("/world/ideas");
      await tap("see the ideas", () => get("/world/ideas"));
      await think(2);
      const idea = ideas[(n * 11) % 60];
      let r = null;
      for (const more of [{}, { twist: "cheaper" }, { twist: "safer" }]) { if (over()) return; r = (await tap("ask ten people", () => post("/world/ideas/read", { name: idea.name, place: n % 46, ...more }))).data; await think(); }
      if (!r?.readingId || over()) return;
      const made1 = (await tap("open a startup", () => post("/world/startups", { readingId: r.readingId, name: `New one ${n} ${idea.name}`.slice(0, 30) }))).data;
      if (made1?.id) { view = { ...view, mine: { id: made1.id } }; await startup(); }
    };

    await sleep(Math.random() * ARRIVE * 1000);
    const fresh = n >= PEOPLE - NEW, t = performance.now();
    if (fresh) await signUp();
    else token = (await Promise.all([call("POST", "/auth/refresh", { refreshToken: tokens[n] }), request("GET", "/health")]))[0].data?.accessToken;
    if (!token) return;
    socket = live(token);
    for (const news of ["connect", "notification"]) socket.on(news, () => setTimeout(() => over() || get("/me/unread"), 300));
    socket.on("world", (d) => { const at = Date.now(); day ??= setTimeout(() => { day = null; if (!over() && !(got[here] > at)) get(here); }, (d?.spread || 0) * Math.random()); }); // a day has passed: the open page looks again
    if (!fresh) { await get("/home"); (waits["open startsy"] ||= []).push(performance.now() - t); }
    await think();
    if (n < PLAYING && !fresh) await town(); else await begin();
    while (!over()) { await think(); if (over()) break; await any([talk, talk, talk, startup, startup, startup, map, team, boards, other, home, () => town()])(); }
    socket.close();
  };
  if (NEW) await mongoose.connect(mongod.getUri(), { dbName }); // for the codes
  const before = await usage(), calls = db.calls, bytes = sent(), dbBytes = [db.to, db.from], t0 = Date.now();
  await Promise.all(users.slice(0, PEOPLE).map((u, n) => player(u, n)));
  const after = await usage(), secs = (Date.now() - t0) / 1000, list = Object.values(waits).flat(), at = (l, q) => Math.round([...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))] || 0);
  console.table(Object.fromEntries([...Object.entries(waits).sort((a, b) => b[1].length - a[1].length), ["ALL", list]].map(([k, l]) => [k, { times: l.length, "usual ms": at(l, 0.5), "slowest 5% ms": at(l, 0.95), "longest ms": at(l, 1) }])));
  const over3 = list.filter((x) => x > 3000).length, over10 = list.filter((x) => x > 10_000).length, over60 = list.filter((x) => x > 60_000).length;
  console.log(`${PEOPLE} people${NEW ? ` (${NEW} of them signed up first)` : ""}, ${list.length} taps and ${pages} pages in ${secs.toFixed(0)} s: ${(all.requests / secs).toFixed(1)} requests a second, ${((sent() - bytes) / list.length / 1024).toFixed(1)} KB a tap with headers; to the database ${((db.to - dbBytes[0]) / list.length / 1024).toFixed(1)} KB a tap, from it ${((db.from - dbBytes[1]) / list.length / 1024).toFixed(1)}`);
  console.log(`waits over 3 s: ${over3} (${((100 * over3) / list.length).toFixed(1)}%), over 10 s: ${over10}, over a minute: ${over60}`);
  const busy = (u) => (u ? u.user + u.system : 0), used = (k) => (busy(after[k]) - busy(before[k])) / 1000;
  console.log(`processor ${Math.round(used("cpu"))} ms = ${(used("cpu") / 10 / secs).toFixed(1)}% of one core (${CORES ? `limit ${CORES * 100}%` : "no limit"})${after.main ? `, of it ${Math.round(used("main"))} ms our own work and the rest Node's helpers` : ""}, memory ${Math.round(after.rss / 1048576)} MB, longest pause ${Math.round(after.pause)} ms${after.held ? `, held back ${after.held} times` : ""}`);
  console.log(`database ${((db.calls - calls) / secs).toFixed(1)} calls a second, most in one second ${db.most}, ${db.held} had to wait`, Object.entries(db.names).sort((a, b) => b[1] - a[1]).slice(0, num("NAMES", 12)).map(([k, v]) => `${k} ${v}`).join(", "));
  console.log("failed:", Object.keys(all.failed).length ? all.failed : "none", "\nrefused by the rules:", Object.keys(all.refused).length ? all.refused : "none");
}
