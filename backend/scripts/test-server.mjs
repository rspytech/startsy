// Runs the real Startsy server on this PC against a THROWAWAY database (in memory, wiped on exit),
// filled with made-up test data. Never touches the live database, Cloudinary or Gmail.
//
//   node scripts/test-server.mjs            (from backend/; listens on PORT, default 5055)
//
// Test accounts (password for all: Test@12345):
//   testfounder (Founder), testinvestor (Investor), testmember (CommunityMember), testadmin (Admin)
import { MongoMemoryServer } from "mongodb-memory-server-core";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
// Run from a folder without a .env file, and set every setting the server reads, so no live value is ever loaded.
process.chdir(path.join(here));
const mongo = await MongoMemoryServer.create();
Object.assign(process.env, {
    NODE_ENV: "test",
    PORT: process.env.PORT || "5055",
    MONGODB_URI: mongo.getUri().replace(/\/$/, ""),
    DB_NAME: "startsy_test",
    ACCESS_TOKEN_SECRET: crypto.randomBytes(32).toString("hex"),
    ACCESS_TOKEN_EXPIRY: "1d",
    REFRESH_TOKEN_SECRET: crypto.randomBytes(32).toString("hex"),
    REFRESH_TOKEN_EXPIRY: "10d",
    AES_KEY: crypto.randomBytes(32).toString("hex"),
    CLOUDINARY_CLOUD_NAME: "test-not-real",
    CLOUDINARY_API_KEY: "test-not-real",
    CLOUDINARY_API_SECRET: "test-not-real",
    EMAIL_USER: "test-not-real@example.invalid",
    EMAIL_PASS: "test-not-real",
    ADMIN_USERNAMES: process.env.ADMIN_USERNAMES || "testadmin", // the seeded admin; the live server defaults to rajaschaudhari
});

const { seed } = await import("./seed-test-data.mjs");
await import("../src/index.js");
const mongoose = (await import("mongoose")).default;
mongoose.connection.once("open", () => seed().then(() => console.log("Test data ready")));

// Test-only side door for automated tests: GET http://localhost:<PORT+1>/otp?email=... returns the latest
// email code from the throwaway database (real servers email it instead).
const http = await import("node:http");
const { Otp } = await import("../src/models/otp.model.js");
http.createServer(async (req, res) => {
    const email = new URL(req.url, "http://x").searchParams.get("email");
    const rec = email && (await Otp.findOne({ email }).sort({ _id: -1 }).lean());
    res.writeHead(rec ? 200 : 404, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
    res.end(JSON.stringify({ otp: rec?.otp ?? null }));
}).listen(Number(process.env.PORT) + 1, "127.0.0.1");

const stop = async () => {
    await mongoose.disconnect().catch(() => {});
    await mongo.stop();
    process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
