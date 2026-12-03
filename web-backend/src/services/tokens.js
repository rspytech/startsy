// Login tokens.
// - Access token: a signed JWT (15 minutes), tagged aud "startsy-web" so the app's server would refuse it.
// - Refresh token: a random string (30 days); only its hash is stored, and every refresh swaps it for a new
//   one. If an old (already swapped) token is used again, every device of that sign-in is signed out.
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { isAdminEmail } from "../config/admins.js";

const AUD = "startsy-web";
const ACCESS_TTL = "15m";
const REFRESH_DAYS = 30;

export const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

export const signAccess = (user) =>
  jwt.sign({ sub: String(user._id), adm: isAdminEmail(user.email) || undefined }, env.jwtSecret, {
    audience: AUD,
    expiresIn: ACCESS_TTL,
  });

export const verifyAccess = (token) => jwt.verify(token, env.jwtSecret, { audience: AUD });

// Short token proving an email passed the sign-up code (used for the "set password" step).
export const signEmailProof = (email) =>
  jwt.sign({ email, p: "signup" }, env.jwtSecret, { audience: AUD + "-signup", expiresIn: "30m" });
export const verifyEmailProof = (token) => jwt.verify(token, env.jwtSecret, { audience: AUD + "-signup" });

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

// Returns { userId, family } for a valid refresh token and deletes it (it can be used once), or null.
export async function consumeRefresh(refreshToken) {
  const hash = sha256(String(refreshToken || ""));
  const row = await RefreshToken.findOneAndDelete({ tokenHash: hash });
  if (!row) return null;
  if (row.expiresAt < new Date()) return null;
  return { userId: row.userId, family: row.family };
}

export const revokeAll = (userId) => RefreshToken.deleteMany({ userId });
