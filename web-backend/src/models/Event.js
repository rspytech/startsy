// One thing a visitor did on startsy.in: opened a page, left it, pressed a button, reached a sign-up step,
// saw a part of the home page, used a feature, hit an error or downloaded the Android app. Feeds the admin Insights page. Privacy by design: no IP address, no cookies
// from other companies, page addresses without usernames or ids (/u/:username), a random visitor number kept in
// the visitor's own browser, and every record deleted after 90 days.
import mongoose from "mongoose";

export const EVENT_NAMES = ["view", "leave", "click", "signup", "feature", "error", "download"];
export const KEEP_DAYS = 90;

const eventSchema = new mongoose.Schema(
  {
    name: { type: String, enum: EVENT_NAMES, required: true },
    visitorId: { type: String, required: true }, // random, made in the visitor's browser
    sessionId: { type: String, default: "" }, // new after 30 quiet minutes
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null }, // when signed in
    path: { type: String, default: "" }, // a page pattern, e.g. /u/:username
    source: { type: String, default: "" }, // where the visit came from: utm_source or the other site's name
    medium: { type: String, default: "" },
    campaign: { type: String, default: "" },
    device: { type: String, enum: ["phone", "tablet", "desktop", ""], default: "" },
    props: { type: mongoose.Schema.Types.Mixed, default: undefined }, // small details, e.g. { cta: "nav_join" }
    at: { type: Date, default: Date.now },
  },
  { versionKey: false }
);
eventSchema.index({ at: 1 }, { expireAfterSeconds: KEEP_DAYS * 86400 }); // deletes old records by itself
eventSchema.index({ name: 1, at: -1 });
eventSchema.index({ campaign: 1, at: 1 }, { partialFilterExpression: { campaign: { $gt: "" } } }); // trackable links
eventSchema.index({ visitorId: 1, at: 1 });
eventSchema.index({ userId: 1, at: -1 }, { partialFilterExpression: { userId: { $type: "objectId" } } });

// New records wait up to 5 seconds and are written together: one call to the database instead of one for every browser's batch.
// Whoever reads them (Insights, Links, the phone widget) has the waiting ones written first.
let waiting = [], timer = null, writing = Promise.resolve();
export function addEvents(rows) { // plain records with every field of the schema
  waiting.push(...rows);
  timer ??= setTimeout(flushEvents, 5000).unref();
}
export function flushEvents() {
  clearTimeout(timer);
  timer = null;
  const rows = waiting;
  waiting = [];
  if (rows.length) writing = writing.then(() => Event.collection.insertMany(rows, { ordered: false })).catch((e) => console.error("Visits not saved:", e.message));
  return writing;
}
for (const read of ["aggregate", "find", "distinct", "countDocuments", "updateMany"]) eventSchema.pre(read, () => flushEvents());

export const Event = mongoose.model("Event", eventSchema);
