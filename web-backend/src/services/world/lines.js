// What happened in the world, line by line (models/WorldLine.js): money, news, the street, the owner's log. The newest lines stay
// in memory, so a page doesn't wait for the database; new ones are written together with the world's next save (run.js).
import mongoose from "mongoose";
import { WorldLine } from "../../models/WorldLine.js";

const KEEP = 20, lists = new Map(); // "news", "street|<place>", "voices|<startup>", "money|<startup>" -> { rows: newest first }
const FILTER = { news: () => ({ kind: "news" }), street: (p) => ({ kind: "street", place: Number(p) }), voices: (id) => ({ kind: "street", startupId: id }), money: (id) => ({ kind: "money", startupId: id }) };
const keysOf = (l) => ({ news: ["news"], street: [`street|${l.place}`, `voices|${l.startupId}`], money: [`money|${l.startupId}`] })[l.kind] || [];
let waiting = [], recent = [], writing = Promise.resolve(); // waiting: not written yet; recent: the last few hundred, written or not

export function addLine(line) {
  const l = { _id: new mongoose.Types.ObjectId(), ...line };
  waiting.push(l);
  if (recent.push(l) > 1000) recent = recent.slice(-500);
  for (const key of keysOf(l)) { const x = lists.get(key); if (x?.rows) x.rows = [l, ...x.rows].slice(0, KEEP); }
}
export async function newestLines(key, n) {
  let x = lists.get(key);
  if (!x) {
    const [what, of] = key.split("|");
    if (lists.size > 1000) lists.clear();
    lists.set(key, (x = { rows: null }));
    x.loading = WorldLine.find(FILTER[what](of)).sort({ _id: -1 }).limit(KEEP).lean().then((rows) => { // what was added since then may be missing in the answer
      const added = recent.filter((l) => keysOf(l).includes(key)).reverse(), known = new Set(added.map((l) => String(l._id)));
      x.rows = [...added, ...rows.filter((l) => !known.has(String(l._id)))].slice(0, KEEP);
    });
    x.loading.catch(() => lists.delete(key));
  }
  if (!x.rows) await x.loading;
  return x.rows.slice(0, n);
}

// Saving: takeLines() hands over what is waiting, storeLines() writes it, one batch after the other. If that fails they wait
// again; a line that did arrive is known by its id.
export const takeLines = () => { const list = waiting; waiting = []; return list; };
export const putBack = (list) => { waiting = [...list, ...waiting]; };
export function storeLines(list) {
  const run = writing.then(async () => { if (list.length) try { await WorldLine.insertMany(list, { ordered: false }); } catch (e) { if (e.code !== 11000) { putBack(list); throw e; } } });
  writing = run.catch(() => {});
  return run;
}
export const flushLines = () => storeLines(takeLines()); // now, for whoever reads or changes them in the database itself
export const forgetLines = () => { lists.clear(); recent = waiting.slice(); }; // after they were changed there
