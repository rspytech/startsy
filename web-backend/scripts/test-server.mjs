// Throwaway test server for the website: a private in-memory MongoDB with made-up data. Never touches the
// live database. Emails are not sent; codes are printed and can be read at http://localhost:<PORT+1>/code?email=
//   node scripts/test-server.mjs            (PORT default 5300; SEED=0 for an empty database;
//                                           DEMO=1 adds 40 demo members and 60 days of made-up visits)
import { MongoMemoryServer } from "mongodb-memory-server-core";
import http from "node:http";
import { monitorEventLoopDelay } from "node:perf_hooks";
import mongoose from "mongoose";
import net from "node:net";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const port = Number(process.env.PORT || 5300);
// Tests end this server by killing it, so it can never tidy up itself, and every database left behind takes 300 MB: the next one
// started removes those whose server is gone.
const DB = path.join(os.tmpdir(), "startsy-test-db-"), dbPath = DB + process.pid;
for (const name of fs.readdirSync(os.tmpdir())) {
  const pid = Number(/^startsy-test-db-(\d+)$/.exec(name)?.[1]);
  if (!pid) continue;
  try { process.kill(pid, 0); } catch (e) { if (e.code === "ESRCH") try { fs.rmSync(DB + pid, { recursive: true, force: true }); } catch { /* its database is just closing: next time */ } }
}
fs.mkdirSync(dbPath, { recursive: true });
const mongod = await MongoMemoryServer.create({ instance: { dbPath } });
// DB_DELAY=ms (load tests): every answer from the database takes that much longer, like the live one in another city.
let mongoUri = mongod.getUri();
const dbDelay = Number(process.env.DB_DELAY) || 0;
if (dbDelay) {
  const target = new URL(mongoUri).port;
  const proxy = net.createServer((client) => {
    const db = net.connect(target, "127.0.0.1");
    client.pipe(db);
    db.on("data", (d) => setTimeout(() => client.writable && client.write(d), dbDelay));
    for (const [a, b] of [[client, db], [db, client]]) a.on("error", () => b.destroy()).on("close", () => b.destroy());
  });
  await new Promise((r) => proxy.listen(0, "127.0.0.1", r));
  mongoUri = `mongodb://127.0.0.1:${proxy.address().port}/?directConnection=true`;
}
Object.assign(process.env, {
  NODE_ENV: "test",
  MONGODB_URI: mongoUri,
  WEB_DB_NAME: "startsy_web_test",
  WEB_JWT_SECRET: crypto.randomBytes(32).toString("hex"),
  PORT: String(port),
  RATE_LIMIT_PER_MIN: process.env.RATE_LIMIT_PER_MIN || "100000",
});

await import("../src/index.js");
const { sentCodes } = await import("../src/services/mail.js");
const { sentEmails } = await import("../src/services/email/send.js");
const { runEmailsOnce } = await import("../src/services/email/worker.js");
const { runAwayOnce } = await import("../src/services/email/away.js");
const { runProfileOnce } = await import("../src/services/email/profile.js");
const { WebUser } = await import("../src/models/WebUser.js");
const { WorldGame } = await import("../src/models/WorldGame.js");
const { sentPushes } = await import("../src/services/push.js");
const { forgetBoard, show } = await import("../src/services/world/board.js");
const { economy, forgetEconomy } = await import("../src/services/world/economy.js");
const { forgetGames, gameFor, touch } = await import("../src/services/world/games.js");
const crew = await import("../src/services/world/crew.js");
const { giveStartup, seedWorld } = await import("./world-demo.mjs");
const { forgetEverything } = await import("../src/services/cache.js");
if (process.env.SEED !== "0") await (await import("./seed.mjs")).seed();
if (process.env.DEMO === "1") { await (await import("./demo.mjs")).seedDemo(); await seedWorld(); } // made-up visits for the Insights page, startups for the game

if (process.env.LOAD_PEOPLE) await (await import("./seed.mjs")).seedLoad(Number(process.env.LOAD_PEOPLE)); // scripts/load.mjs

// What the server has used so far, for scripts/load.mjs: database calls, processor time, longest pause since last asked.
let queries = 0;
mongoose.set("debug", process.env.LOAD_PEOPLE ? () => queries++ : false);
const pauses = monitorEventLoopDelay({ resolution: 10 });
pauses.enable();

// Side door for tests: the last code emailed to an address (/code?email=), the notification emails the console
// driver kept (/emails), and one run of the email worker at a chosen time (/run-emails?now=ISO date),
// the same for the activity summary emails (/run-away?now=) and the profile reminders (/run-profile?now=), and /last-active?email=&at= to move a last visit.
const door = async (req, res) => {
  const url = new URL(req.url, "http://x");
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (url.pathname === "/stats") {
    const cpu = process.cpuUsage();
    const maxPause = pauses.max / 1e6;
    pauses.reset();
    return res.end(JSON.stringify({ queries, cpuMs: (cpu.user + cpu.system) / 1000, maxPause }));
  }
  if (url.pathname === "/emails") return res.end(JSON.stringify({ emails: sentEmails }));
  if (url.pathname === "/pushes") return res.end(JSON.stringify({ pushes: sentPushes }));
  if (url.pathname === "/run-emails") {
    const now = url.searchParams.get("now") ? new Date(url.searchParams.get("now")) : new Date();
    return res.end(JSON.stringify(await runEmailsOnce(now).catch((e) => ({ error: e.message }))));
  }
  if (url.pathname === "/run-away") return res.end(JSON.stringify(await runAwayOnce(new Date(url.searchParams.get("now") || Date.now())).catch((e) => ({ error: e.message }))));
  if (url.pathname === "/run-profile") return res.end(JSON.stringify(await runProfileOnce(new Date(url.searchParams.get("now") || Date.now())).catch((e) => ({ error: e.message }))));
  // startsy world: /world-restart saves the games and empties the memory, as a new server would find them (?crash=1: without saving),
  // /world-older?email=&seconds= pretends a startup was opened that much earlier (and with gone=1 that nobody has played it since), /world-play?email=&biz=&city=&days=&who=&name=&hue=&cash=&purse=&red= (purse: their own account; red: 0 to 1, how far on the way to bankruptcy)
  // gives somebody a startup that has been played for so many days (scripts/world-demo.mjs), /world-crew?email=&crew=&h=&part= makes somebody a co-founder there (h: 0 to 4, part: percent), /world-old?email=&n=&crew= one from before the rules changed (tests/world-v1.json), with somebody in it who works for a salary.
  const mine = async () => gameFor((await WebUser.findOne({ email: url.searchParams.get("email") }).lean())._id);
  if (url.pathname === "/world-restart") { await forgetGames(url.searchParams.get("crash") !== "1"); forgetBoard(); forgetEconomy(); return res.end("{}"); }
  if (url.pathname === "/world-older") { const d = await mine(), ms = Number(url.searchParams.get("seconds")) * 1000; d.openedAt = new Date(+d.openedAt - ms); if (d.told) d.told.at -= ms; if (d.pay) d.pay.at -= ms; if (url.searchParams.get("gone")) { d.seenAt = new Date(d.seenAt - ms); show(d); } touch(d, true); return res.end("{}"); }
  if (url.pathname === "/world-play") { const { email, days, hue, ...rest } = Object.fromEntries(url.searchParams), d = await giveStartup(email, { ...rest, days: Number(days || 1), hue: Number(hue || 0) }); return res.end(JSON.stringify({ stage: d.game.stage, t: d.game.t })); }
  if (url.pathname === "/world-outside") { const d = await mine(); d.game.outside = Math.min(d.game.cash, Number(url.searchParams.get("sum"))); touch(d, true); return res.end("{}"); } // so much of what is in the bank was not earned
  if (url.pathname === "/world-purse") { const d = await mine(), me = d.game?.me || d.me; me.purse = Number(url.searchParams.get("sum")); show(d); touch(d, true); return res.end("{}"); } // so much is on their own account
  if (url.pathname === "/world-team") { const d = await mine(), t = d.venues[url.searchParams.get("id")], ms = Number(url.searchParams.get("hours")) * 36e5; for (const k of ["till", "seen", "formAt"]) if (t[k]) t[k] -= ms; if (t.fit) t.fit[1] -= ms; if (t.bid) t.bid.round -= Math.ceil(ms / 432e5); for (const x of t.list || []) for (const k of ["at", "open", "fed", "since", "born"]) if (x[k]) x[k] -= ms; show(d); touch(d, true); return res.end("{}"); } // so many hours have gone by for what they own in an attraction
  if (url.pathname === "/world-things") { const d = await mine(), me = d.game?.me || d.me; me.things = (url.searchParams.get("list") || "").split(",").filter(Boolean).map((x) => { const [what, city] = x.split(":"); return [what, city, Number(url.searchParams.get("hue") || 0), 1, 0]; }); show(d); touch(d, true); return res.end("{}"); } // this is what they own: "penthouse:mumbai,sport:mumbai"
  if (url.pathname === "/world-deals") { const d = await mine(); for (const l of d.links) if (l.to) l.to = Date.now() - 1; touch(d, true); return res.end("{}"); } // the notice of every deal that was ended is over
  if (url.pathname === "/world-crew") { // asked and answered as in the game
    await economy();
    const [me, pal] = await Promise.all(["email", "crew"].map((k) => WebUser.findOne({ email: url.searchParams.get(k) }).lean()));
    await crew.offer(me, String(pal._id), Number(url.searchParams.get("h") || 1), Number(url.searchParams.get("part") || 10) / 100);
    await crew.answer(pal, (await gameFor(pal._id)).asked.findLast((a) => a.kind === "job" && a.from === String(me._id)).id, "yes");
    return res.end("{}");
  }
  if (url.pathname === "/world-old") {
    const [me, pal] = await Promise.all(["email", "crew"].map((k) => WebUser.findOne({ email: url.searchParams.get(k) || "-" }).lean())), { game } = JSON.parse(fs.readFileSync(new URL("../tests/world-v1.json", import.meta.url), "utf8")).games[url.searchParams.get("n")], since = Date.now() - 7200_000;
    if (pal) game.crew = { 1: [String(pal._id), 1.5, game.t - 7200, 50000] };
    await forgetGames();
    await WorldGame.updateOne({ _id: me._id }, { $set: { game: JSON.stringify(game), openedAt: new Date(Date.now() - game.t * 1000), rev: 5, n: 50, seenAt: new Date(since) } }, { upsert: true });
    if (pal) await WorldGame.updateOne({ _id: pal._id }, { $set: { job: { at: String(me._id), h: 1, since }, n: 50 } }, { upsert: true });
    forgetBoard();
    return res.end("{}");
  }
  if (url.pathname === "/forget") { forgetEverything(); return res.end("{}"); } // everybody arrives for the first time again (services/arrive.js)
  if (url.pathname === "/last-active") { // pretend this person's last visit was then
    await WebUser.updateOne({ email: url.searchParams.get("email") }, { lastActiveAt: new Date(url.searchParams.get("at")) });
    return res.end("{}");
  }
  const email = url.searchParams.get("email");
  res.end(JSON.stringify({ code: sentCodes.get(String(email).toLowerCase()) || null }));
};
http.createServer((req, res) => door(req, res).catch((e) => res.end(JSON.stringify({ error: e.stack })))).listen(port + 1); // a door that breaks says why instead of keeping its caller waiting
console.warn(`Test server ready on http://localhost:${port} (codes on :${port + 1})`);

const stop = async () => { await mongod.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
