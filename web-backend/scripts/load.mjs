// Load test against the test server only (made-up data, never the live one):
//   node scripts/load.mjs            100 people open the app at the same moment, then use it
//   PEOPLE=200 DB_DELAY=60 node scripts/load.mjs
// DB_DELAY adds that many ms to every database call, because the live database is in another city from the server.
// It prints how long each kind of request took, and what each visit cost the server (database calls, processor time).
import { startServer } from "../tests/helpers.mjs";

const PEOPLE = Number(process.env.PEOPLE) || 100;
const port = 5390;
const s = await startServer({ port, env: { DB_DELAY: process.env.DB_DELAY || "30", LOAD_PEOPLE: String(PEOPLE) } });
const stats = async () => (await fetch(`http://localhost:${port + 1}/stats`)).json();
const times = new Map();
let failed = 0;
async function timed(name, path, opts) {
  const t = performance.now();
  const r = await s.api(path, opts);
  if (!times.has(name)) times.set(name, []);
  times.get(name).push(performance.now() - t);
  if (r.status >= 400) { failed++; if (failed < 5) console.warn(name, r.status, r.data); }
  return r.data;
}
const report = (title, before, after, wall) => {
  console.log(`\n${title}: ${Math.round(wall)} ms in all, ${failed} failed`);
  console.log(`  per person: ${((after.queries - before.queries) / PEOPLE).toFixed(1)} database calls, ${((after.cpuMs - before.cpuMs) / PEOPLE).toFixed(1)} ms of processor; longest pause ${Math.round(after.maxPause)} ms`);
  for (const [name, list] of times) {
    list.sort((a, b) => a - b);
    console.log(`  ${name.padEnd(18)} middle ${String(Math.round(list[Math.floor(list.length / 2)])).padStart(5)} ms   slowest 5% ${String(Math.round(list[Math.floor(list.length * 0.95)])).padStart(5)} ms`);
  }
  times.clear();
  failed = 0;
};
async function phase(title, fn) {
  const before = await stats();
  const t = performance.now();
  await Promise.all(people.map(fn));
  report(title, before, await stats(), performance.now() - t);
}

const people = Array.from({ length: PEOPLE }, (_, i) => ({ email: `load${i}@example.com`, i }));
await phase("Everyone logs in at once", async (p) => {
  p.token = (await timed("log in", "/auth/login", { method: "POST", body: { email: p.email, password: "Test@12345" } }))?.accessToken;
});
const open = async (p) => {
  const o = { token: p.token };
  const unread = process.env.OLD ? "/notifications" : "/notifications/unread";
  const [, feed] = await Promise.all([
    timed("me", "/me", o), timed("feed", "/posts", o), timed("topics", "/topics"), timed("pinned", "/posts/pinned", o), timed("waiting", "/posts/waiting", o),
    timed("suggested", "/users/suggested", o), timed("unread notes", unread, o), timed("unread chats", "/chats/unread", o),
  ]);
  p.posts = feed?.posts || [];
};
await phase("Everyone opens the app at once", open);
await phase("Everyone opens it again", open);
await phase("Everyone uses it (5 rounds)", async (p) => {
  const o = { token: p.token };
  for (let k = 0; k < 5; k++) {
    const post = p.posts[(p.i + k) % p.posts.length];
    await timed("open post", `/posts/${post.id}`, o);
    await timed("comments", `/posts/${post.id}/comments`, o);
    await timed("upvote", `/posts/${post.id}/vote`, { ...o, method: "POST" });
    await timed("feed", "/posts", o);
    await timed("notifications", "/notifications", o);
    await timed("chats", "/chats", o);
  }
});
s.stop();
process.exit(0);
