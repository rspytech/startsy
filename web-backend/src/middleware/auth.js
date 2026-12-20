// Who is calling. requireUser: a valid website login and an active account. requireAdmin: also an admin.
import { verifyAccess } from "../services/tokens.js";
import { WebUser } from "../models/WebUser.js";
import { isAdminUser, isOwnerEmail } from "../config/admins.js";

async function load(req) {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) return null;
  let payload;
  try {
    payload = verifyAccess(h.slice(7));
  } catch {
    return null;
  }
  const user = await WebUser.findById(payload.sub).lean();
  if (!user || user.status !== "active") return null;
  user.isAdmin = isAdminUser(user);
  user.isOwner = isOwnerEmail(user.email);
  // Weekly-active metric: remember the last visit (at most once an hour).
  if (!user.lastActiveAt || Date.now() - new Date(user.lastActiveAt) > 36e5)
    WebUser.updateOne({ _id: user._id }, { lastActiveAt: new Date() }).catch(() => {});
  return user;
}

export const optionalUser = async (req, res, next) => {
  req.user = await load(req).catch(() => null);
  next();
};

export const requireUser = async (req, res, next) => {
  req.user = await load(req).catch(() => null);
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
