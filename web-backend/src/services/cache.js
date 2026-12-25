// Short-lived memory of things many requests ask for at the same moment, so 100 people opening startsy together
// cost the database a few calls instead of thousands. Every entry is dropped at once when its record changes (the
// hooks at the bottom), and after its time limit in any case. One server process, so memory is enough.
const every = [];
export const forgetEverything = () => every.forEach((map) => map.clear()); // as if the server had just started (for the tests)
export function memo(ttl, max = 2000) {
  const map = new Map(); // key -> { until, value: a promise }, so people asking at the same time share one load
  every.push(map);
  return {
    get(key, load) {
      const hit = map.get(key);
      if (hit && hit.until > Date.now()) return hit.value;
      const value = Promise.resolve().then(load);
      this.put(key, value);
      return value;
    },
    has: (key) => (map.get(key)?.until || 0) > Date.now(),
    put(key, value) {
      if (map.size >= max) map.clear();
      const entry = { until: Date.now() + ttl, value };
      map.set(key, entry);
      value.catch(() => map.get(key) === entry && map.delete(key)); // a failed load is not remembered
    },
    forget: (key) => map.delete(key),
    clear: () => map.clear(),
  };
}

export const userCache = memo(10 * 60_000); // the signed-in person, read on every request
export const cardCache = memo(10 * 60_000); // name, photo and roles shown beside posts, comments and chats
export const peopleCache = memo(60_000); // the pool "People you may want to know" picks from
export const gameCache = memo(60_000); // number of players and the ranking
export const feedCache = memo(30_000); // first page of the feed, pinned posts, posts waiting for a reply
export const topicCache = memo(5 * 60_000);
export const blockCache = memo(10 * 60_000); // who a person blocked, or was blocked by
export const followCache = memo(10 * 60_000); // whom a person follows
export const votedCache = memo(10 * 60_000, 500); // which posts a person has upvoted, of those they were shown
export const unreadCache = memo(2 * 60_000); // the numbers on somebody's Messages and Notifications tabs; services/live.js drops them
// startsy world, services/world/records.js: player cards, startups, somebody's last closed startup, open offers, records of work
export const playerCache = memo(10 * 60_000), startupCache = memo(10 * 60_000), lastCache = memo(10 * 60_000), offerCache = memo(10 * 60_000), workCache = memo(10 * 60_000);

const WRITES = ["save", "insertMany", "updateOne", "updateMany", "findOneAndUpdate", "findOneAndDelete", "replaceOne", "deleteOne", "deleteMany"];
// Runs fn after anything is written through this schema's model.
export const onWrite = (schema, fn) => WRITES.forEach((w) => schema.post(w, function () { fn(this); }));
// Drops the one record that was written, or everything when several were.
export function forgetOne(cache, q) {
  const id = q._id || q.getFilter?.()._id;
  if (id && !id.$in) cache.forget(String(id)); else cache.clear();
}

// A member changed. `q` is the saved record or the query that changed it.
export function memberChanged(q) {
  const update = q.getUpdate?.();
  // The hourly "last visit" note changes nothing anyone sees.
  if (update && Object.keys({ ...update.$set, ...update }).every((k) => ["$set", "$setOnInsert", "lastActiveAt", "updatedAt"].includes(k))) return;
  for (const c of [userCache, cardCache]) forgetOne(c, q);
  peopleCache.clear();
}
