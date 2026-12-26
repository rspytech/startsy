// Login tokens.
// - Access token: a signed JWT (15 minutes), tagged aud "startsy-web" so the app's server would refuse it.
// - Refresh token: a random string (30 days); only its hash is stored, and every refresh swaps it for a new
//   one. If an old (already swapped) token comes back after the new one was used, all of that sign-in ends.
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { isAdminUser } from "../config/admins.js";

const KEY = crypto.createSecretKey(Buffer.from(env.jwtSecret)); // ready-made: given plain text, the library first tries to read it as a certificate, every time
const AUD = "startsy-web";
const ACCESS_TTL = "15m";
const REFRESH_DAYS = 30;

export const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

export const signAccess = (user) =>
  jwt.sign({ sub: String(user._id), adm: isAdminUser(user) || undefined }, KEY, {
    audience: AUD,
    expiresIn: ACCESS_TTL,
  });

// A token found right is remembered until it runs out: the same one comes with every request of a visit.
const checked = new Map();
export function verifyAccess(token) {
  const known = checked.get(token);
  if (known?.exp * 1000 > Date.now()) return known;
  const t = jwt.verify(token, KEY, { audience: AUD, algorithms: ["HS256"] });
  if (checked.size >= 2000) checked.clear();
  checked.set(token, t);
  return t;
}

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
  jwt.sign({ email, p: "signup" }, KEY, { audience: AUD + "-signup", expiresIn: "30m" });
export const verifyEmailProof = (token) => jwt.verify(token, KEY, { audience: AUD + "-signup", algorithms: ["HS256"] });

export async function issueTokens(user, family = crypto.randomUUID()) {
  const refreshToken = crypto.randomBytes(48).toString("base64url");
  await RefreshToken.collection.insertOne({ userId: user._id, tokenHash: sha256(refreshToken), family, expiresAt: new Date(Date.now() + REFRESH_DAYS * 864e5), usedAt: null }); // straight to the database: this runs at every arrival
  return { accessToken: signAccess(user), refreshToken };
}

// Returns { userId, family } for a valid refresh token and marks it used, or null.
// A used token still counts for a minute: a second tab asked too. After that it counts as long as nobody has used one that came
// after it: the page was closed before the answer with the new one arrived. Those that came after it are void then. Two people with
// one sign-in (a copied token) meet a void token, or one whose successor is in use, at the latest the next time: then all of it ends.
const REUSE_GRACE_MS = Number(process.env.REFRESH_REUSE_GRACE_MS ?? 60_000); // the setting is only for tests
export async function consumeRefresh(refreshToken) {
  const hash = sha256(String(refreshToken || ""));
  const now = new Date();
  const row = (await RefreshToken.findOneAndUpdate({ tokenHash: hash, usedAt: null }, { usedAt: now }).lean()) || (await RefreshToken.findOne({ tokenHash: hash }).lean());
  if (!row || row.expiresAt < now) return null;
  if (row.void || (row.usedAt && now - row.usedAt > REUSE_GRACE_MS)) {
    const later = { family: row.family, _id: { $gt: row._id } };
    if (row.void || (await RefreshToken.exists({ ...later, usedAt: { $ne: null } }))) {
      await RefreshToken.deleteMany({ family: row.family });
      return null;
    }
    await RefreshToken.updateMany(later, { void: true });
  }
  return { userId: row.userId, family: row.family };
}

export const revokeAll = (userId) => RefreshToken.deleteMany({ userId });
