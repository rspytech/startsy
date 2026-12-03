// Throwaway test server for the website: a private in-memory MongoDB with made-up data. Never touches the
// live database. Emails are not sent; codes are printed and can be read at http://localhost:<PORT+1>/code?email=
//   node scripts/test-server.mjs            (PORT default 5300; SEED=0 for an empty database)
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
if (process.env.SEED !== "0") await (await import("./seed.mjs")).seed();

// Side door for tests: the last code emailed to an address.
http.createServer((req, res) => {
  const email = new URL(req.url, "http://x").searchParams.get("email");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.end(JSON.stringify({ code: sentCodes.get(String(email).toLowerCase()) || null }));
}).listen(port + 1);
console.warn(`Test server ready on http://localhost:${port} (codes on :${port + 1})`);

const stop = async () => { await mongod.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
