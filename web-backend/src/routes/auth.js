// /web/v1/auth: sign-up (email -> code -> password), login, refresh, logout, forgot/reset password.
// Answers never reveal whether an email has an account.
import { Router } from "express";
import { z } from "zod";
import { WebUser } from "../models/WebUser.js";
import { memberById } from "../middleware/auth.js";
import { body, h } from "../middleware/validate.js";
import { authLimit, accountLimit, codeLimits } from "../middleware/limits.js";
import { createCode, checkCode } from "../services/otp.js";
import { sendCode } from "../services/mail.js";
import { lightHash, samePassword, strengthen } from "../services/passwords.js";
import { issueTokens, consumeRefresh, revokeAll, signEmailProof, verifyEmailProof, sha256 } from "../services/tokens.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { Notification } from "../models/Notification.js";
import { meUser } from "../services/shape.js";
import { isAdminUser } from "../config/admins.js";

const r = Router();
const email = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200);
const code = z.string().trim().regex(/^\d{6}$/, "The code has 6 digits.");
export const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(100, "That password is too long.")
  .regex(/[A-Za-z]/, "Use at least one letter.")
  .regex(/\d/, "Use at least one number.");

// The tokens plus your own profile, so the website does not have to ask for it separately.
async function session(user, family) {
  const u = user.toObject?.() || user;
  return { ...(await issueTokens(user, family)), user: meUser({ ...u, isAdmin: isAdminUser(u) }) };
}

// A new password is stored light at first (services/passwords.js); the strong one takes its place if it is still the same.
const makeStrong = ({ _id, passwordHash }, text) => strengthen(_id, text, passwordHash, (strong) => WebUser.updateOne({ _id, passwordHash }, { $set: { passwordHash: strong } }));

const SENT = { ok: true, message: "If this email can be used, a 6-digit code is on its way." };

r.post("/start", authLimit, body(z.object({ email })), codeLimits, h(async (req, res) => {
  const exists = await WebUser.exists({ email: req.body.email, emailVerified: true });
  if (!exists) await sendCode(req.body.email, await createCode(req.body.email, "signup"), "signup");
  res.json(SENT);
}));

r.post("/verify", authLimit, accountLimit, body(z.object({ email, code })), h(async (req, res) => {
  if (!(await checkCode(req.body.email, "signup", req.body.code)))
    return res.status(400).json({ error: "That code is wrong or has expired. Ask for a new one." });
  res.json({ ok: true, emailProof: signEmailProof(req.body.email) });
}));

r.post("/set-password", authLimit, body(z.object({ emailProof: z.string(), password })), h(async (req, res) => {
  let proof;
  try {
    proof = verifyEmailProof(req.body.emailProof);
  } catch {
    return res.status(400).json({ error: "This sign-up link has expired. Start again." });
  }
  if (await WebUser.exists({ email: proof.email }))
    return res.status(409).json({ error: "This email already has an account. Sign in instead." });
  const user = await WebUser.create({
    email: proof.email,
    passwordHash: await lightHash(req.body.password),
    emailVerified: true,
  });
  makeStrong(user, req.body.password);
  await Notification.create({ userId: user._id, type: "welcome", text: "Welcome to startsy. Introduce yourself to the community." });
  res.status(201).json(await session(user));
}));

r.post("/login", authLimit, accountLimit, body(z.object({ email, password: z.string().min(1).max(100) })), h(async (req, res) => {
  const user = await WebUser.findOne({ email: req.body.email }).select("+passwordHash");
  const ok = (await samePassword(req.body.password, user?.passwordHash)) && !!user;
  if (!ok) return res.status(401).json({ error: "Wrong email or password." });
  makeStrong(user, req.body.password); // only if the server stopped before it could
  if (user.status !== "active") return res.status(403).json({ error: "This account is suspended. Contact teamstartsy@gmail.com." });
  res.json(await session(user));
}));

r.post("/refresh", body(z.object({ refreshToken: z.string().min(10).max(200) })), h(async (req, res) => {
  const used = await consumeRefresh(req.body.refreshToken);
  if (!used) {
    return res.status(401).json({ error: "Please sign in again." });
  }
  const user = await memberById(String(used.userId));
  if (!user || user.status !== "active") {
    await RefreshToken.deleteMany({ family: used.family });
    return res.status(401).json({ error: "Please sign in again." });
  }
  res.json(await session(user, used.family));
}));

r.post("/logout", body(z.object({ refreshToken: z.string().max(200).optional() })), h(async (req, res) => {
  const row = req.body.refreshToken && (await RefreshToken.findOne({ tokenHash: sha256(req.body.refreshToken) }).lean());
  if (row) await RefreshToken.deleteMany({ family: row.family }); // the token before this one may still count for a minute
  res.json({ ok: true });
}));

r.post("/forgot", authLimit, body(z.object({ email })), codeLimits, h(async (req, res) => {
  if (await WebUser.exists({ email: req.body.email })) await sendCode(req.body.email, await createCode(req.body.email, "reset"), "reset");
  res.json(SENT);
}));

r.post("/reset", authLimit, accountLimit, body(z.object({ email, code, password })), h(async (req, res) => {
  const user = await WebUser.findOne({ email: req.body.email });
  if (!user || !(await checkCode(req.body.email, "reset", req.body.code)))
    return res.status(400).json({ error: "That code is wrong or has expired. Ask for a new one." });
  user.passwordHash = await lightHash(req.body.password);
  await user.save();
  makeStrong(user, req.body.password);
  await revokeAll(user._id); // signs out every device
  res.json({ ok: true });
}));

export default r;
