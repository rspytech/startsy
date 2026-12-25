// Who is calling. requireUser: a valid website login and an active account. requireAdmin: also an admin.
import { signedInAs } from "../services/tokens.js";
import { arrive } from "../services/arrive.js";
import { userCache } from "../services/cache.js";
import { WebUser } from "../models/WebUser.js";
import { isAdminUser, isOwnerEmail } from "../config/admins.js";

export const memberById = (id) => userCache.get(String(id), () => arrive(String(id))); // kept in memory; changed or suspended members are looked up again

async function load(req) {
  const id = signedInAs(req);
  if (!id) return null;
  const known = await memberById(id);
  if (!known || known.status !== "active") return null;
  // Weekly-active metric: remember the last visit (at most once an hour).
  if (!known.lastActiveAt || Date.now() - new Date(known.lastActiveAt) > 36e5) {
    known.lastActiveAt = new Date();
    WebUser.updateOne({ _id: known._id }, { lastActiveAt: known.lastActiveAt }).catch(() => {});
  }
  const user = { ...known }; // a copy, so one request never changes what another one sees
  user.isAdmin = isAdminUser(user);
  user.isOwner = isOwnerEmail(user.email);
  return user;
}

export const optionalUser = async (req, res, next) => {
  req.user = await load(req).catch(() => null);
  next();
};

export const requireUser = async (req, res, next) => {
  // The database didn't answer: that is not a wrong login, which would sign them out of the website.
  try { req.user = await load(req); } catch { return res.status(503).json({ error: "startsy is very busy right now. Try again in a moment." }); }
  // No login at all (a visitor) reads "Please sign in."; an expired or revoked one reads "Please sign in again."
  if (!req.user) return res.status(401).json({ error: req.headers.authorization ? "Please sign in again." : "Please sign in." });
  next();
};

export const requireAdmin = [
  requireUser,
  (req, res, next) => (req.user.isAdmin ? next() : res.status(403).json({ error: "Admins only." })),
];

// After requireAdmin: only the founder.
export const requireOwner = (req, res, next) => (req.user.isOwner ? next() : res.status(403).json({ error: "Only the owner can do this." }));
