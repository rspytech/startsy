// A member's talks with residents (models/WorldTalk.js), kept in memory while they play: whom they have met, how many
// conversations are left today, and what goes into the notebook. Newest first.
import mongoose from "mongoose";
import { WorldTalk } from "../../models/WorldTalk.js";
import { memo } from "../cache.js";

export const MOST = 1000; // shortcut: whoever talked to more than 1,000 people is a stranger to the first ones again; with six a day that takes half a year
const kept = memo(30 * 60_000, 1000), withMet = (list) => ({ list, met: new Set(list.map((t) => t.personId)) });
export const talksOf = (userId) => kept.get(String(userId), async () => withMet(await WorldTalk.find({ userId }).sort({ createdAt: -1 }).limit(MOST).lean()));
export const keepTalks = (userId, list) => { if (!kept.has(userId)) kept.put(userId, list.then(withMet)); }; // they came with the rest (services/arrive.js)
export const metBy = async (userId) => (await talksOf(userId)).met;
export const forgetTalks = (userId) => (userId ? kept.forget(String(userId)) : kept.clear());

export function newTalk(mine, fields) { // mine = what talksOf() gave
  const talk = { _id: new mongoose.Types.ObjectId(), lines: [], createdAt: new Date(), ...fields };
  mine.list.unshift(talk);
  mine.met.add(talk.personId);
  return talk;
}
// One more question: the first one also makes the record. Two questions at the same moment may both try to make it: the one
// that comes second finds it there and tries again.
export async function saveTalk({ _id, userId, personId, date, startupId, day }, line) {
  const write = () => WorldTalk.updateOne({ userId, personId, date }, { $setOnInsert: { _id, startupId, day }, $push: { lines: line } }, { upsert: true });
  try { await write().catch((e) => { if (e.code !== 11000) throw e; return write(); }); } catch (e) { forgetTalks(userId); throw e; }
}
