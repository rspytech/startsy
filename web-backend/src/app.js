// The website's server: security headers, CORS for startsy.in only, size limits, rate limits, then the routes
// under /web/v1. Unknown addresses answer 404; errors answer a plain message without internals.
import express from "express";
import helmet from "helmet";
import cors from "cors";
import env from "./config/env.js";
import { generalLimit } from "./middleware/limits.js";
import { packed } from "./middleware/packed.js";
import auth from "./routes/auth.js";
import users from "./routes/users.js";
import posts from "./routes/posts.js";
import notifications from "./routes/notifications.js";
import admin from "./routes/admin.js";
import social from "./routes/social.js";
import chats from "./routes/chats.js";
import discover from "./routes/discover.js";
import email from "./routes/email.js";
import hq from "./routes/hq.js";
import events from "./routes/events.js";
import feedback from "./routes/feedback.js";
import push from "./routes/push.js";
import game from "./routes/game.js";
import play from "./routes/play.js";
import home from "./routes/home.js";
import world from "./routes/world.js";
import appUpdate from "./routes/app-update.js";
import pulse from "./routes/pulse.js";

export const allowedOrigins = [
  "https://startsy.in",
  "https://www.startsy.in",
  "http://localhost:5173",
  "http://localhost:4173",
  "http://localhost:8888",
  ...env.extraOrigins,
];

const app = express();
app.disable("x-powered-by");
// Not trusting X-Forwarded-For: the visitor address comes from cf-connecting-ip (see middleware/limits.js).
app.use(cors({ origin: (o, cb) => cb(null, !o || allowedOrigins.includes(o)), maxAge: 7200 })); // maxAge: how long a browser remembers that it may call an address, instead of asking first
// Every answer is JSON, never a page: nothing in it may load or be framed. The headers that only pages need are left out (they
// were a third of each small answer).
app.use(helmet({
  contentSecurityPolicy: { useDefaults: false, directives: { "default-src": ["'none'"], "frame-ancestors": ["'none'"] } },
  crossOriginOpenerPolicy: false, originAgentCluster: false, xDnsPrefetchControl: false, xDownloadOptions: false, xPermittedCrossDomainPolicies: false, xXssProtection: false,
}));
app.use(packed);
app.use(express.json({ limit: "100kb" }));

// Health: Render's check and the website's early wake-up call. commit = the deployed git commit.
app.get(["/", "/web/v1/health"], (req, res) => res.json({ ok: true, commit: env.commit }));

// The whole game behind one address: POST /w { path, method, body } is answered as if it had been sent to that path. A browser asks
// for permission (a request of its own) before the first call to every address, and the game has one for each startup, city and list.
app.post("/web/v1/w", (req, res, next) => {
  const { path, method, body } = req.body || {};
  if (!/^\/world(\/|\?|$)/.test(path) || !["GET", "POST"].includes(method)) return res.status(400).json({ error: "Bad request." });
  req.method = method;
  req.url = `/web/v1${path}`;
  req.query = Object.fromEntries(new URL(req.url, "http://x").searchParams);
  req.body = (method === "POST" && body) || {};
  next();
});

app.use("/web/v1", generalLimit);
app.use("/web/v1", world); // startsy world, the game: first, because its players ask most
app.use("/web/v1", home); // the whole Community page in one answer
app.use("/web/v1/auth", auth);
app.use("/web/v1", push); // phone notifications for the startsy app
app.use("/web/v1", events); // the site's own visit counter (admin Insights)
app.use("/web/v1", game); // the home-page game
app.use("/web/v1", play); // the levels game on /search
app.use("/web/v1", appUpdate); // the newest version of the Android app
app.use("/web/v1", pulse); // totals for the phone widget
app.use("/web/v1", discover); // before users and posts: /users/suggested and /posts/pinned are not a username or post id
app.use("/web/v1", users);
app.use("/web/v1", posts);
app.use("/web/v1", notifications);
app.use("/web/v1", social);
app.use("/web/v1", chats);
app.use("/web/v1", email);
app.use("/web/v1", hq);
app.use("/web/v1", feedback);
app.use("/web/v1/admin", admin);

app.use((req, res) => res.status(404).json({ error: "Not found." }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err?.type === "entity.too.large" || err?.code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "That is too large." });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "Bad request." });
  if (err?.name === "MulterError") return res.status(400).json({ error: "Upload one image at a time." });
  console.error("Request error:", err?.message || err);
  res.status(500).json({ error: "Something went wrong on our side. Please try again." });
});

export default app;
