// Made-up history for the test server, so the admin Insights page has something to show on a PC:
// 40 demo members who joined over the last 8 weeks (with posts, comments and follows), and 60 days of visits
// from made-up visitors. Only with DEMO=1 (the automated tests leave it off so their counts stay exact).
// Never runs against the live database: test-server.mjs uses a private in-memory one.
import bcrypt from "bcryptjs";
import { WebUser } from "../src/models/WebUser.js";
import { Post } from "../src/models/Post.js";
import { Comment } from "../src/models/Comment.js";
import { Follow } from "../src/models/Follow.js";
import { Event } from "../src/models/Event.js";

const DAY = 864e5;
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); // repeatable: same demo every start
const pick = (pairs) => {
  let x = rand() * pairs.reduce((a, [, w]) => a + w, 0);
  for (const [v, w] of pairs) if ((x -= w) <= 0) return v;
  return pairs[0][0];
};
const id = () => Math.floor(rand() * 1e12).toString(36) + Math.floor(rand() * 1e12).toString(36);

const NAMES = ["Aarav Shah", "Diya Iyer", "Kabir Menon", "Ananya Gupta", "Vihaan Rao", "Isha Kulkarni", "Arjun Nair", "Meera Joshi", "Rohan Das", "Sara Khan"];
const PLACES = ["VJTI Mumbai", "BITS Pilani", "NIT Trichy", "DTU Delhi", "Christ University", "IIIT Hyderabad", "Pune"];

export async function seedDemo() {
  const now = Date.now();
  const passwordHash = await bcrypt.hash("Test@12345", 8);
  const users = [];
  for (let i = 0; i < 40; i++) {
    const joined = new Date(now - (2 + rand() * 54) * DAY);
    const founder = i % 2 === 0;
    const back = rand() < 0.45;
    users.push({
      email: `demo${i}@example.com`, passwordHash, emailVerified: true, username: `demo${i}`, name: `${NAMES[i % 10]} (demo)`,
      roles: founder ? ["founder"] : ["builder"], college: PLACES[i % 7], bio: rand() < 0.4 ? "Building on weekends." : "",
      founder: founder ? { startupName: `Demo startup ${i}`, oneLiner: "A made-up startup for the demo", stage: "idea" } : undefined,
      builder: founder ? undefined : { skills: ["React"], hoursPerWeek: 6 },
      createdAt: joined, updatedAt: joined, lastActiveAt: new Date(Math.min(now, joined.getTime() + (back ? (1 + rand() * 20) * DAY : rand() * 3e6))),
    });
  }
  const members = await WebUser.insertMany(users);
  const posts = [];
  for (const u of members) {
    if (rand() < 0.45) posts.push({ authorId: u._id, type: "post", body: `Hi, I'm ${u.name.split(" ")[0]} from ${u.college}. Demo intro post.`, createdAt: new Date(u.createdAt.getTime() + rand() * 3 * DAY) });
    if (rand() < 0.25) posts.push({ authorId: u._id, type: "question", title: "How did you find your first users? (demo)", createdAt: new Date(u.createdAt.getTime() + rand() * 10 * DAY) });
  }
  const saved = await Post.insertMany(posts.filter((p) => p.createdAt < now));
  const comments = [];
  for (const p of saved) if (rand() < 0.6) comments.push({ postId: p._id, authorId: members[Math.floor(rand() * 40)]._id, body: "Welcome. (demo)", createdAt: new Date(Math.min(now, p.createdAt.getTime() + rand() * DAY)) });
  await Comment.insertMany(comments);
  for (const c of comments) await Post.updateOne({ _id: c.postId }, { $inc: { commentCount: 1 } });
  const follows = new Set();
  for (const u of members) for (let k = 0; k < Math.floor(rand() * 5); k++) {
    const other = members[Math.floor(rand() * 40)];
    if (String(other._id) !== String(u._id)) follows.add(`${u._id}|${other._id}`);
  }
  await Follow.insertMany([...follows].map((f) => ({ followerId: f.split("|")[0], followingId: f.split("|")[1] })));

  // Visits: 60 days of made-up visitors going through the landing page and, for some, sign-up.
  const events = [];
  const add = (v, name, path, at, props) => events.push({ name, visitorId: v.id, sessionId: v.id, userId: v.userId || null, path, source: v.source, device: v.device, props, at: new Date(at) });
  for (let d = 59; d >= 0; d--) {
    const dayStart = now - (d + 1) * DAY;
    const n = Math.round(18 + 14 * Math.sin(d / 5) + (60 - d) * 0.35 + rand() * 8);
    for (let k = 0; k < n; k++) {
      const v = {
        id: id(),
        source: pick([["", 35], ["l.instagram.com", 20], ["linkedin.com", 15], ["google.com", 12], ["whatsapp", 10], ["t.co", 5], ["reddit.com", 3]]),
        device: pick([["phone", 68], ["desktop", 28], ["tablet", 4]]),
      };
      let t = dayStart + rand() * DAY;
      if (t > now) continue;
      const step = (ms) => (t += ms);
      if (rand() < 0.2) {
        add(v, "view", "/blog/:article", t);
        add(v, "leave", "/blog/:article", step(40000 + rand() * 200000), { ms: Math.round(40000 + rand() * 200000), depth: Math.round(40 + rand() * 60) });
        if (rand() < 0.7) continue;
      }
      add(v, "view", "/", step(1000));
      const phone = v.device === "phone";
      const seen = [];
      if (rand() < (phone ? 0.34 : 0.62)) { seen.push("join_buttons"); if (rand() < 0.7) { seen.push("preview"); if (rand() < 0.65) { seen.push("articles"); if (rand() < 0.7) seen.push("page_end"); } } }
      for (const s of seen) add(v, "feature", "/", step(8000 + rand() * 10000), { name: "seen", section: s });
      const clicked = rand() < (seen.length ? 0.2 : 0.06);
      add(v, "leave", "/", step(3000), { ms: Math.round(6000 + rand() * (seen.length ? 90000 : 20000)), depth: seen.length ? 40 + seen.length * 15 : Math.round(rand() * 30) });
      if (!clicked) continue;
      const cta = seen.includes("join_buttons")
        ? pick([["intro_founder", 40], ["intro_builder", 25], ["sticky_join", 15], ["preview_post", 10], ["end_founder", 10]])
        : pick([["nav_join", 70], ["nav_login", 30]]);
      add(v, "click", "/", step(500), { cta });
      if (cta === "nav_login") {
        add(v, "view", "/login", step(500));
        if (rand() < 0.3) add(v, "error", "/login", step(9000), { message: "Wrong email or password.", status: 401 });
        continue;
      }
      add(v, "view", "/signup", step(500));
      if (rand() < 0.68) add(v, "signup", "/signup", step(15000), { step: "code_sent" }); else continue;
      if (rand() < 0.74) add(v, "signup", "/signup", step(60000), { step: "code_ok" }); else { if (rand() < 0.5) add(v, "error", "/signup", step(30000), { message: "That code is wrong or has expired.", status: 400 }); continue; }
      add(v, "signup", "/signup", step(20000), { step: "account" });
      if (rand() < 0.3) add(v, "error", "/signup", step(15000), { message: "That username is taken.", status: 409 });
      if (rand() < 0.85) add(v, "signup", "/signup", step(50000), { step: "profile" });
    }
  }
  // Members using the site on the days after they joined (for the retention table and "active members").
  for (const u of members) {
    const v = { id: id(), userId: u._id, source: pick([["", 40], ["l.instagram.com", 25], ["linkedin.com", 20], ["whatsapp", 15]]), device: pick([["phone", 70], ["desktop", 30]]) };
    for (let t = u.createdAt.getTime(); t < u.lastActiveAt.getTime(); t += (0.5 + rand() * 4) * DAY) {
      add(v, "view", "/home", t);
      if (rand() < 0.5) add(v, "view", "/post/:id", t + 60000);
      if (rand() < 0.3) add(v, "view", "/messages", t + 120000);
      if (rand() < 0.3) add(v, "feature", "/home", t + 90000, { name: "composer_open", type: "post" });
      add(v, "leave", "/home", t + 200000, { ms: Math.round(30000 + rand() * 300000), depth: 60 });
    }
  }
  await Event.insertMany(events);
  console.warn(`[demo] ${members.length} demo members, ${saved.length} posts, ${events.length} visit events`);
}
