// Load test on a private in-memory database (made-up data, never the live one): 100 people open page after page.
//   node scripts/load-test.mjs            CLIENT=site (default) or app (one request per thing, like the Android app)
//   PEOPLE=100 SECONDS=30 THINK=5000      how many people, how long, and the pause between two pages (ms)
//   DB_DELAY=30                           one-way delay to the database in ms (the live one is in another city)
// Prints how long a page's data takes and how much processor time the server needs. Render's free plan has
// 0.1 of a processor, so "processor" must stay well under 10% there (50% on the $7 plan).
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import net from "node:net";
import http from "node:http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const PEOPLE = Number(process.env.PEOPLE || 100), SECONDS = Number(process.env.SECONDS || 30), THINK = Number(process.env.THINK || 5000);
const DELAY = Number(process.env.DB_DELAY ?? 30), SITE = process.env.CLIENT !== "app", PORT = 5460;
const mongod = await MongoMemoryServer.create();
const dbPort = mongod.instanceInfo.port;

// The far-away database: everything passes through here and arrives DELAY ms later.
const late = (from, to) => { from.on("data", (d) => setTimeout(() => to.destroyed || to.write(d), DELAY)); from.on("close", () => to.destroy()); from.on("error", () => to.destroy()); };
const proxy = net.createServer((a) => { const b = net.connect(dbPort, "127.0.0.1"); a.setNoDelay(); b.setNoDelay(); late(a, b); late(b, a); }).listen(PORT + 1);

// ---------- made-up community ----------
const dbName = "startsy_web_load";
await mongoose.connect(mongod.getUri(), { dbName });
const M = {};
for (const n of ["WebUser", "Post", "Vote", "Follow", "Notification", "Chat", "Message", "Topic"]) M[n] = (await import(`../src/models/${n}.js`))[n];
const id = () => new mongoose.Types.ObjectId();
const ago = (h) => new Date(Date.now() - h * 36e5);
const users = Array.from({ length: 300 }, (_, i) => ({ _id: id(), email: `p${i}@example.com`, passwordHash: "x", emailVerified: true, username: `person${i}`, name: `Person ${i}`, roles: [i % 2 ? "founder" : "builder"], college: "IIT", bio: "Building things. ".repeat(8), createdAt: ago(i * 5) }));
const posts = Array.from({ length: 600 }, (_, i) => ({ _id: id(), authorId: users[i % 300]._id, type: ["post", "question", "post"][i % 3], title: i % 3 === 1 ? "How do I find my first customers?" : "", body: "I spoke to ten shop owners this week and learned something. ".repeat(6), topic: "ideas", commentCount: i % 4, createdAt: ago(i / 2) }));
await M.WebUser.insertMany(users);
await M.Post.insertMany(posts);
await M.Follow.insertMany(users.flatMap((u, i) => [1, 2, 3, 4, 5].flatMap((k) => [{ followerId: u._id, followingId: users[(i + k) % 300]._id }, { followerId: users[(i + k) % 300]._id, followingId: u._id }])));
await M.Vote.insertMany(users.flatMap((u, i) => posts.filter((_, k) => (k + i) % 9 === 0).map((p) => ({ userId: u._id, targetId: p._id }))));
await M.Notification.insertMany(users.slice(0, PEOPLE).flatMap((u, i) => Array.from({ length: 50 }, (_, k) => ({ userId: u._id, type: "comment", actorId: users[(i + k + 1) % 300]._id, postId: posts[(i + k) % 600]._id, read: k > 3, createdAt: ago(k) }))));
const chats = users.flatMap((u, i) => [1, 2].map((k) => ({ _id: id(), type: "direct", directKey: `${i}:${i + k}`, members: [{ userId: u._id }, { userId: users[(i + k) % 300]._id }], lastMessage: { body: "hi", senderId: u._id, kind: "text" } })));
await M.Chat.insertMany(chats);
await M.Message.insertMany(chats.flatMap((c) => Array.from({ length: 20 }, (_, k) => ({ chatId: c._id, senderId: c.members[k % 2].userId, body: "See you tomorrow", createdAt: new Date() }))));
for (const m of Object.values(M)) await m.syncIndexes();
await mongoose.disconnect();

// ---------- the real server, in its own process ----------
const secret = crypto.randomBytes(32).toString("hex");
const report = "data:text/javascript," + encodeURIComponent("process.on('message',()=>process.send({cpu:process.cpuUsage(),rss:process.memoryUsage().rss}))");
const bootAt = Date.now();
const server = spawn(process.execPath, ["--import", report, "src/index.js"], {
  stdio: ["ignore", "inherit", "inherit", "ipc"],
  env: { ...process.env, NODE_ENV: "test", MONGODB_URI: `mongodb://127.0.0.1:${PORT + 1}/?directConnection=true`, WEB_DB_NAME: dbName, WEB_JWT_SECRET: secret, PORT: String(PORT), RATE_LIMIT_PER_MIN: process.env.RATE_LIMIT_PER_MIN || "1000000" },
});
const usage = () => new Promise((ok) => { server.once("message", ok); server.send("?"); });
const agent = new http.Agent({ keepAlive: true, maxSockets: 1000 });
let requests = 0, bytes = 0;
const failed = {};
const call = (path, token, method = "GET") => new Promise((ok) => {
  requests++;
  const headers = { Origin: "https://startsy.in", "Accept-Encoding": "gzip, br" };
  if (method === "OPTIONS") Object.assign(headers, { "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization" });
  else if (token) headers.Authorization = `Bearer ${token}`;
  const req = http.request({ port: PORT, path: "/web/v1" + path, method, headers, agent }, (res) => {
    res.on("data", (d) => (bytes += d.length));
    res.on("end", () => { if (res.statusCode >= 400) failed[`${res.statusCode} ${path.split("?")[0].replace(/[0-9a-f]{24}/, ":id")}`] = 1; ok(res.statusCode); });
  });
  req.on("error", () => { failed[`no answer ${path}`] = 1; ok(0); });
  req.end();
});
while ((await call("/health")) !== 200) await new Promise((r) => setTimeout(r, 50));
console.log(`ready ${Date.now() - bootAt} ms after start`);
for (const k in failed) delete failed[k];

// ---------- what opening each page asks for ----------
const shell = SITE ? ["/me/unread"] : ["/notifications"];
const pages = {
  home: () => (SITE ? ["/home"] : ["/posts?sort=latest", "/topics", "/posts/pinned", "/posts/waiting", "/users/suggested", "/chats/unread", ...shell]),
  post: (i) => [`/posts/${posts[i % 40]._id}`, `/posts/${posts[i % 40]._id}/comments`, ...(SITE ? [] : shell)],
  profile: (i) => [`/users/person${i % 300}`, `/posts?author=person${i % 300}`, `/users/person${i % 300}/hq`, ...(SITE ? [] : shell)],
  messages: () => ["/chats", ...(SITE ? [] : shell)],
  chat: (i, n) => [`/chats/${chats[(n % 300) * 2]._id}`, `/chats/${chats[(n % 300) * 2]._id}/messages`, ...(SITE ? [] : shell)],
  notifications: () => ["/notifications", ...shell],
};
const order = ["home", "post", "home", "profile", "messages", "chat", "notifications", "home"];
const times = Object.fromEntries(Object.keys(pages).map((k) => [k, []]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = Date.now() + SECONDS * 1000;
const before = await usage();
const t0 = Date.now();
await Promise.all(users.slice(0, PEOPLE).map(async (u, n) => {
  const token = jwt.sign({ sub: String(u._id) }, secret, { audience: "startsy-web", expiresIn: "15m" });
  const asked = new Set(); // addresses this browser already has permission for (CORS)
  await sleep(Math.random() * THINK);
  for (let i = n; Date.now() < until; i++) {
    const page = order[i % order.length];
    const s = performance.now();
    await Promise.all(pages[page](i, n).map(async (p) => {
      if (!asked.has(p)) { asked.add(p); await call(p, null, "OPTIONS"); }
      await call(p, token);
    }));
    times[page].push(performance.now() - s);
    await sleep(THINK * (0.5 + Math.random()));
  }
}));
const after = await usage();
const secs = (Date.now() - t0) / 1000;
const cpu = (after.cpu.user + after.cpu.system - before.cpu.user - before.cpu.system) / 1000;
const opened = Object.values(times).flat().length;
const at = (list, q) => Math.round([...list].sort((a, b) => a - b)[Math.floor(list.length * q)] || 0);
console.table(Object.fromEntries([...Object.entries(times), ["all", Object.values(times).flat()]].map(([k, v]) => [k, { opened: v.length, "typical ms": at(v, 0.5), "slowest 5% ms": at(v, 0.95) }])));
console.log(`${PEOPLE} people, ${opened} pages in ${secs.toFixed(0)} s: ${(requests / opened).toFixed(1)} requests and ${(bytes / opened / 1024).toFixed(1)} KB a page`);
console.log(`processor ${(cpu / secs / 10).toFixed(1)}% of one core, ${(cpu / opened).toFixed(1)} ms a page, memory ${Math.round(after.rss / 1048576)} MB`);
console.log("failed:", Object.keys(failed).length ? Object.keys(failed) : "none");
server.kill(); proxy.close(); agent.destroy(); await mongod.stop(); process.exit(0);
