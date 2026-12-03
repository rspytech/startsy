// Rate limits. Render sits behind Cloudflare, so the visitor's real address is in cf-connecting-ip
// (Cloudflare sets it and overwrites any value a visitor sends); req.ip is the fallback on a PC.
import rateLimit, { ipKeyGenerator } from "express-rate-limit";

export const clientIp = (req) => req.headers["cf-connecting-ip"] || req.ip;
const ipKey = (req) => ipKeyGenerator(clientIp(req));
const message = { error: "Too many attempts. Please wait a little and try again." };
const base = { standardHeaders: "draft-7", legacyHeaders: false, message };

export const generalLimit = rateLimit({ ...base, windowMs: 60_000, limit: Number(process.env.RATE_LIMIT_PER_MIN) || 300, keyGenerator: ipKey });

// Sign-up codes, login, password reset: per address + email.
export const authLimit = rateLimit({
  ...base,
  windowMs: 15 * 60_000,
  limit: 10,
  keyGenerator: (req) => `${ipKey(req)}|${String(req.body?.email || "").toLowerCase()}`,
});

// Per signed-in person (run after requireUser).
const perUser = (limit, windowMs) =>
  rateLimit({ ...base, windowMs, limit, keyGenerator: (req) => String(req.user?._id || ipKey(req)) });
export const postLimit = perUser(10, 60 * 60_000); // 10 posts an hour
export const commentLimit = perUser(50, 60 * 60_000); // 50 comments an hour
export const uploadLimit = perUser(30, 60 * 60_000);
export const followLimit = perUser(200, 60 * 60_000); // 200 follows an hour
export const messageLimit = perUser(60, 60_000); // 60 chat messages a minute
export const chatLimit = perUser(60, 60 * 60_000); // 60 new chats / group changes an hour
