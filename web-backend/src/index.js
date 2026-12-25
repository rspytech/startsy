// Starts the website's server: connects to the startsy_web database, makes sure the topics exist, listens,
// and starts live chat updates (Socket.IO) on the same port.
import mongoose from "mongoose";
import env from "./config/env.js";
import app, { allowedOrigins } from "./app.js";
import { startLive } from "./services/live.js";
import { startEmailWorker } from "./services/email/worker.js";
import { startAwayWorker } from "./services/email/away.js";
import { startDueChecks } from "./services/hq.js";
import { startWorld, stopWorld } from "./services/world/run.js";
import { Topic } from "./models/Topic.js";
import { flushEvents } from "./models/Event.js";
import { DEFAULT_TOPICS } from "./config/topics.js";

process.on("unhandledRejection", (e) => console.error("Unhandled error (server kept running):", e?.message || e));

export async function seedTopics() {
  if ((await Topic.estimatedDocumentCount()) > 0) return;
  await Topic.insertMany(DEFAULT_TOPICS.map((t, i) => ({ ...t, order: i })));
}

await mongoose.connect(env.mongoUri, { dbName: env.dbName, maxPoolSize: 50, minPoolSize: 5, serverSelectionTimeoutMS: 10000, socketTimeoutMS: 45000 });
const server = app.listen(env.port, "0.0.0.0", () => console.warn(`startsy web server on port ${env.port}, database ${env.dbName}`));
server.keepAliveTimeout = 120_000; // longer than the proxy in front, so a connection is never closed while in use
server.headersTimeout = 125_000;
startLive(server, allowedOrigins); // live chat updates at /web/v1/live
startEmailWorker(); // notification emails, only when EMAIL_NOTIFICATIONS=on
startAwayWorker(); // carries on with an activity summary send from Admin -> Emails
startDueChecks(); // HQ "due tomorrow" notifications, every hour
startWorld(); // startsy world: a world day every 1 h 43 min while people play

// After opening the doors: this takes seconds with a far-away database, and people wait for a waking server.
await mongoose.syncIndexes().catch((e) => console.error("Index sync:", e.message));
await seedTopics();

process.on("SIGTERM", () => {
  const saved = stopWorld().catch((e) => console.error("World not saved:", e.message));
  server.close(() => Promise.all([saved, flushEvents()]).then(() => mongoose.disconnect()).finally(() => process.exit(0)));
  setTimeout(() => process.exit(0), 10000).unref();
});
