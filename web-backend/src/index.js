// Starts the website's server: connects to the startsy_web database, makes sure the topics exist, listens.
import mongoose from "mongoose";
import env from "./config/env.js";
import app from "./app.js";
import { Topic } from "./models/Topic.js";
import { DEFAULT_TOPICS } from "./config/topics.js";

process.on("unhandledRejection", (e) => console.error("Unhandled error (server kept running):", e?.message || e));

export async function seedTopics() {
  if ((await Topic.estimatedDocumentCount()) > 0) return;
  await Topic.insertMany(DEFAULT_TOPICS.map((t, i) => ({ ...t, order: i })));
}

await mongoose.connect(env.mongoUri, { dbName: env.dbName, maxPoolSize: 20, serverSelectionTimeoutMS: 10000, socketTimeoutMS: 45000 });
await mongoose.syncIndexes().catch((e) => console.error("Index sync:", e.message));
await seedTopics();
const server = app.listen(env.port, "0.0.0.0", () => console.warn(`startsy web server on port ${env.port}, database ${env.dbName}`));

process.on("SIGTERM", () => {
  server.close(() => mongoose.disconnect().finally(() => process.exit(0)));
  setTimeout(() => process.exit(0), 10000).unref();
});
