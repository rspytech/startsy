// The game's records, kept in memory while people play, so that a tap rarely has to wait for the database. What is written is
// written at once, and dropped or updated here in the same moment (the hooks in the models; jobs by hand, below).
import mongoose from "mongoose";
import { WorldJob } from "../../models/WorldJob.js";
import { WorldOffer } from "../../models/WorldOffer.js";
import { WorldPlayer } from "../../models/WorldPlayer.js";
import { WorldStartup } from "../../models/WorldStartup.js";
import { lastCache, memo, offerCache, playerCache, startupCache, workCache } from "../cache.js";

// ---------- players, startups and open offers: plain records, for everybody to read and nobody to change ----------
export const playerOf = (id) => playerCache.get(String(id), () => WorldPlayer.findById(id).lean());
const counted = memo(60_000);
export const playerCount = () => counted.get("all", () => WorldPlayer.estimatedDocumentCount());
export const countAgain = () => counted.clear();
export const startupById = (id) => startupCache.get(String(id), () => WorldStartup.findById(id).lean());
export const lastOf = (userId) => lastCache.get(String(userId), () => WorldStartup.findOne({ founderId: userId, status: "closed" }).sort({ closedAt: -1 }).lean()); // the last one they closed
export const openOffers = async () => (await offerCache.get("open", () => WorldOffer.find({ status: "open" }).sort({ createdAt: -1 }).lean())).filter((o) => o.expiresAt > new Date());
export const lateOffers = async () => (await offerCache.get("open", () => WorldOffer.find({ status: "open" }).sort({ createdAt: -1 }).lean())).filter((o) => o.expiresAt <= new Date());

// ---------- jobs: these here are the truth while the server runs, and each change is written as a whole ----------
const jobs = new Map(), newest = new Map(), MOST = 12; // id -> job, startup -> the ids of its newest jobs
const keep = (job) => { const id = String(job._id); if (!jobs.has(id)) jobs.set(id, job); return jobs.get(id); };
const writes = new Map(); // job -> its last write, while that is on its way
export const forgetJobs = () => { jobs.clear(); newest.clear(); workCache.clear(); };
export const forgetRecords = () => { forgetJobs(); for (const c of [playerCache, startupCache, lastCache, offerCache]) c.clear(); }; // they were changed in the database itself
export async function jobsBy(ids) { // the ones that aren't here yet come in one call
  const missing = ids.map(String).filter((id) => !jobs.has(id));
  if (missing.length) for (const j of await WorldJob.find({ _id: { $in: missing } }).lean()) keep(j);
  return ids.map((id) => jobs.get(String(id))).filter(Boolean);
}
export const jobById = async (id) => jobs.get(String(id)) || (await jobsBy([id]))[0] || null;
export async function jobsOf(startupId) { // the newest first
  const key = String(startupId);
  if (!newest.has(key)) {
    if (jobs.size > 3000) { newest.clear(); for (const [id, j] of jobs) if (!["offered", "working"].includes(j.status) && !writes.has(j)) jobs.delete(id); } // what is over never changes again
    for (const j of await WorldJob.find({ startupId }).sort({ createdAt: -1 }).limit(MOST).lean()) keep(j);
    newest.set(key, [...jobs.values()].filter((j) => String(j.startupId) === key).sort((a, b) => b.createdAt - a.createdAt).slice(0, MOST).map((j) => String(j._id))); // with the ones that began in the meantime
  }
  return newest.get(key).map((id) => jobs.get(id)).filter(Boolean);
}
export function newJob(fields) {
  const now = new Date(), job = { _id: new mongoose.Types.ObjectId(), toId: null, open: false, fee: 0, money: 0, params: {}, moments: [], quality: 0.45, status: "working", startDay: null, endDay: null, result: "", ...fields, createdAt: now, updatedAt: now }, list = newest.get(String(job.startupId));
  jobs.set(String(job._id), job);
  if (list) newest.set(String(job.startupId), [String(job._id), ...list].slice(0, MOST));
  return job;
}
export function saveJob(job) { // two writes of the same job never overtake each other
  const write = (writes.get(job) || Promise.resolve()).then(() => { job.updatedAt = new Date(); return WorldJob.replaceOne({ _id: job._id }, job, { upsert: true }); });
  const end = write.catch(() => { jobs.delete(String(job._id)); newest.delete(String(job.startupId)); }).then(() => { if (writes.get(job) === end) writes.delete(job); }); // not written: what the database has counts again
  writes.set(job, end);
  return write;
}
