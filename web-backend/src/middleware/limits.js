// Rate limits. Render sits behind Cloudflare, so the visitor's real address is in cf-connecting-ip
// (Cloudflare sets it and overwrites any value a visitor sends); req.ip is the fallback on a PC.
import { signedInAs } from "../services/tokens.js";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";

export const clientIp = (req) => req.headers["cf-connecting-ip"] || req.ip;
const ipKey = (req) => ipKeyGenerator(clientIp(req));
const message = { error: "Too many attempts. Please wait a little and try again." };
const base = { standardHeaders: false, legacyHeaders: false, message }; // nothing reads the limits' own headers

// Signed-in people are counted one by one: a whole college or phone network can share one address. Visitors share
// their address's count, so it is four times as high.
const PER_MIN = Number(process.env.RATE_LIMIT_PER_MIN) || 300;
export const generalLimit = rateLimit({
  ...base,
  windowMs: 60_000,
  limit: (req) => PER_MIN * (signedInAs(req) ? 1 : 4),
  keyGenerator: (req) => (signedInAs(req) ? `user|${signedInAs(req)}` : ipKey(req)),
});

// Sign-up codes, login, password reset: per address + email.
export const authLimit = rateLimit({
  ...base,
  windowMs: 15 * 60_000,
  limit: 10,
  keyGenerator: (req) => `${ipKey(req)}|${String(req.body?.email || "").toLowerCase()}`,
});

// Per email, whatever the address: wrong passwords or codes for one account from many devices.
// Only failed tries count (a right password or code does not use it up). Off in tests unless CODE_LIMITS=on.
export const accountLimit = rateLimit({
  ...base,
  windowMs: 60 * 60_000,
  limit: 30,
  skipSuccessfulRequests: true,
  skip: (req) => !codeLimitsOn || !req.body?.email, // codeLimitsOn is defined below (read at request time)
  keyGenerator: (req) => `account|${String(req.body?.email || "").trim().toLowerCase()}`,
  message: { error: "Too many wrong tries for this email. Please wait an hour and try again." },
});

// Per signed-in person (run after requireUser).
const perUser = (limit, windowMs) =>
  rateLimit({ ...base, windowMs, limit, keyGenerator: (req) => String(req.user?._id || ipKey(req)) });
export const postLimit = perUser(10, 60 * 60_000); // 10 posts an hour
export const commentLimit = perUser(50, 60 * 60_000); // 50 comments an hour
export const feedbackLimit = perUser(10, 60 * 60_000); // 10 feedback notes an hour
export const uploadLimit = perUser(30, 60 * 60_000);
export const followLimit = perUser(200, 60 * 60_000); // 200 follows an hour
export const messageLimit = perUser(60, 60_000); // 60 chat messages a minute
export const chatLimit = perUser(60, 60 * 60_000); // 60 new chats / group changes an hour
export const playLimit = perUser(240, 60 * 60_000); // levels game: 40 rounds an hour (a start and five answers each)
export const worldLimit = perUser(1200, 60 * 60_000); // startsy world: pages and moves
export const worldTalkLimit = perUser(60, 60 * 60_000); // startsy world: questions to its people

// Sending a 6-digit code (sign-up, forgot password) costs an email, so it has its own, tighter limits:
// - per email address: 3 codes an hour, and at most one every 30 seconds (the "Resend in 30 s" button);
// - per visitor address: 10 codes an hour, so one person can't flood many inboxes.
// The answers are the same whether or not the email has an account. Off on the test server unless
// CODE_LIMITS=on (the other tests ask for several codes in a row), so tests/limits.test.mjs turns them on.
const codeLimitsOn = process.env.NODE_ENV !== "test" || process.env.CODE_LIMITS === "on";
const emailKey = (req) => `${req.path}|${String(req.body?.email || "").trim().toLowerCase()}`;
const codeLimit = (opts) => rateLimit({ ...base, skip: () => !codeLimitsOn, ...opts });
export const codeCooldown = codeLimit({
  windowMs: 30_000,
  limit: 1,
  keyGenerator: emailKey,
  message: { error: "A code was just sent. Wait 30 seconds before asking for a new one." },
});
export const codePerEmail = codeLimit({
  windowMs: 60 * 60_000,
  limit: 3,
  keyGenerator: emailKey,
  message: { error: "Too many codes for this email. Try again in an hour, and check your spam folder." },
});
export const codePerIp = codeLimit({ windowMs: 60 * 60_000, limit: 10, keyGenerator: ipKey });
export const codeLimits = [codePerIp, codePerEmail, codeCooldown];
