// Login tokens.
// - Access token: a signed JWT (15 minutes), tagged aud "startsy-web" so the app's server would refuse it.
// - Refresh token: a random string (30 days); only its hash is stored, and every refresh swaps it for a new
//   one. If an old (already swapped) token is used again, every device of that sign-in is signed out.
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { isAdminUser } from "../config/admins.js";

const AUD = "startsy-web";
const ACCESS_TTL = "15m";
const REFRESH_DAYS = 30;

export const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

export const signAccess = (user) =>
  jwt.sign({ sub: String(user._id), adm: isAdminUser(user) || undefined }, env.jwtSecret, {
    audience: AUD,
    expiresIn: ACCESS_TTL,
  });

export const verifyAccess = (token) => jwt.verify(token, env.jwtSecret, { audience: AUD, algorithms: ["HS256"] });

// The id of the person a request is signed in as ("" = nobody, or a login that is wrong or ran out).
export function signedInAs(req) {
  if (req.signedInAs === undefined) {
    const h = req.headers.authorization || "";
    try {
      req.signedInAs = h.startsWith("Bearer ") ? verifyAccess(h.slice(7)).sub : "";
    } catch {
      req.signedInAs = "";
    }
  }
  return req.signedInAs;
}

// Short token proving an email passed the sign-up code (used for the "set password" step).
export const signEmailProof = (email) =>
  jwt.sign({ email, p: "signup" }, env.jwtSecret, { audience: AUD + "-signup", expiresIn: "30m" });
export const verifyEmailProof = (token) => jwt.verify(token, env.jwtSecret, { audience: AUD + "-signup", algorithms: ["HS256"] });

export async function issueTokens(user, family = crypto.randomUUID()) {
  const refreshToken = crypto.randomBytes(48).toString("base64url");
  await RefreshToken.create({
    userId: user._id,
    tokenHash: sha256(refreshToken),
    family,
    expiresAt: new Date(Date.now() + REFRESH_DAYS * 864e5),
  });
  return { accessToken: signAccess(user), refreshToken };
}

// Returns { userId, family } for a valid refresh token and marks it used (it can be used once), or null.
// A used token is kept until it expires: if it comes back more than a minute later, someone copied it, so every
// device of that sign-in is signed out. (Within a minute it is just two tabs refreshing at once: refused only.)
const REUSE_GRACE_MS = Number(process.env.REFRESH_REUSE_GRACE_MS ?? 60_000); // the setting is only for tests
export async function consumeRefresh(refreshToken) {
  const hash = sha256(String(refreshToken || ""));
  const now = new Date();
  const row = await RefreshToken.findOneAndUpdate({ tokenHash: hash, usedAt: null }, { usedAt: now });
  if (!row) {
    const used = await RefreshToken.findOne({ tokenHash: hash }).lean();
    if (used && now - used.usedAt > REUSE_GRACE_MS) await RefreshToken.deleteMany({ family: used.family });
    return null;
  }
  if (row.expiresAt < now) return null;
  return { userId: row.userId, family: row.family };
}

export const revokeAll = (userId) => RefreshToken.deleteMany({ userId });
