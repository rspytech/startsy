// Throwaway test server for the website: a private in-memory MongoDB with made-up data. Never touches the
// live database. Emails are not sent; codes are printed and can be read at http://localhost:<PORT+1>/code?email=
//   node scripts/test-server.mjs            (PORT default 5300; SEED=0 for an empty database;
//                                           DEMO=1 adds 40 demo members and 60 days of made-up visits)
import { MongoMemoryServer } from "mongodb-memory-server-core";
import http from "node:http";
import crypto from "node:crypto";

const port = Number(process.env.PORT || 5300);
const mongod = await MongoMemoryServer.create();
Object.assign(process.env, {
  NODE_ENV: "test",
  MONGODB_URI: mongod.getUri(),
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
const { WebUser } = await import("../src/models/WebUser.js");
const { sentPushes } = await import("../src/services/push.js");
if (process.env.SEED !== "0") await (await import("./seed.mjs")).seed();
if (process.env.DEMO === "1") await (await import("./demo.mjs")).seedDemo(); // made-up visits for the Insights page

// Side door for tests: the last code emailed to an address (/code?email=), the notification emails the console
// driver kept (/emails), and one run of the email worker at a chosen time (/run-emails?now=ISO date),
// the same for the "While you were away" emails (/run-away?now=), and /last-active?email=&at= to move a last visit.
http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (url.pathname === "/emails") return res.end(JSON.stringify({ emails: sentEmails }));
  if (url.pathname === "/pushes") return res.end(JSON.stringify({ pushes: sentPushes }));
  if (url.pathname === "/run-emails") {
    const now = url.searchParams.get("now") ? new Date(url.searchParams.get("now")) : new Date();
    return res.end(JSON.stringify(await runEmailsOnce(now).catch((e) => ({ error: e.message }))));
  }
  if (url.pathname === "/run-away") return res.end(JSON.stringify(await runAwayOnce(new Date(url.searchParams.get("now") || Date.now())).catch((e) => ({ error: e.message }))));
  if (url.pathname === "/last-active") { // pretend this person's last visit was then
    await WebUser.updateOne({ email: url.searchParams.get("email") }, { lastActiveAt: new Date(url.searchParams.get("at")) });
    return res.end("{}");
  }
  const email = url.searchParams.get("email");
  res.end(JSON.stringify({ code: sentCodes.get(String(email).toLowerCase()) || null }));
}).listen(port + 1);
console.warn(`Test server ready on http://localhost:${port} (codes on :${port + 1})`);

const stop = async () => { await mongod.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
