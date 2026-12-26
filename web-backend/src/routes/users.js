// /web/v1/me and /web/v1/users: your own account and other people's public profiles.
import { Router } from "express";
import { z } from "zod";
import { WebUser } from "../models/WebUser.js";
import { requireUser, optionalUser } from "../middleware/auth.js";
import { body, h } from "../middleware/validate.js";
import { uploadLimit } from "../middleware/limits.js";
import { imageUpload, sniffImage, storeImage } from "../services/upload.js";
import { clean } from "../services/text.js";
import { meUser, publicUser } from "../services/shape.js";
import { socialFor } from "../services/social.js";
import { worldOf } from "./world.js";

const r = Router();
export const USERNAME = /^(?![._])[a-z0-9._]{3,24}(?<![._])$/;
const RESERVED = new Set(["admin", "startsy", "support", "help", "settings", "home", "blog", "login", "signup", "me", "api", "suggested", "check-username"]);

const text = (max) => z.string().max(max, `Keep it under ${max} characters.`).transform(clean);
const url = z.string().trim().max(300).url("Use a full link starting with https://").refine((u) => /^https?:\/\//.test(u), "Use a link starting with https://");

export const profile = z
  .object({
    name: text(60).optional(),
    username: z.string().trim().toLowerCase().regex(USERNAME, "3 to 24 lowercase letters, numbers, . or _ (not at the start or end).").optional(),
    roles: z.array(z.enum(["founder", "builder"])).length(1, "Pick one: Founder or Builder. You can switch later.").optional(), // a list of one: members from before 2026-12-25 can still have both, until they pick
    college: text(100).optional(),
    city: text(60).optional(),
    bio: text(500).optional(),
    links: z.array(url).max(5).optional(),
    founder: z
      .object({ startupName: text(80).optional(), oneLiner: text(140).optional(), stage: z.enum(["", "idea", "prototype", "launched"]).optional() })
      .optional(),
    builder: z
      .object({
        skills: z.array(z.string().trim().max(30).transform(clean)).max(12).optional(),
        hoursPerWeek: z.number().int().min(0).max(80).optional(),
        proofLink: z.union([url, z.literal("")]).optional(),
        openToJoin: z.boolean().optional(),
      })
      .optional(),
  })
  .strict();

// Saves checked profile fields (also used by Admin -> Users). null = that username is taken.
export async function saveProfile(userId, fields) {
  const set = {};
  for (const [k, v] of Object.entries(fields)) {
    if (k === "founder" || k === "builder") for (const [k2, v2] of Object.entries(v)) set[`${k}.${k2}`] = v2;
    else set[k] = v;
  }
  if (set.username && (RESERVED.has(set.username) || (await WebUser.exists({ username: set.username, _id: { $ne: userId } })))) return null;
  return WebUser.findByIdAndUpdate(userId, { $set: set }, { new: true }).lean();
}

r.get("/me", requireUser, (req, res) => res.json({ user: meUser(req.user) }));

r.patch("/me", requireUser, body(profile), h(async (req, res) => {
  const user = await saveProfile(req.user._id, req.body);
  if (!user) return res.status(409).json({ error: "That username is taken." });
  user.isAdmin = req.user.isAdmin;
  res.json({ user: meUser(user) });
}));

r.post("/me/avatar", requireUser, uploadLimit, imageUpload.single("image"), h(async (req, res) => {
  if (!sniffImage(req.file?.buffer)) return res.status(400).json({ error: "Choose a JPEG, PNG, WebP or GIF under 5 MB." });
  const avatarUrl = await storeImage(req.file.buffer, "avatars");
  await WebUser.updateOne({ _id: req.user._id }, { avatarUrl });
  res.json({ avatarUrl });
}));

r.get("/users/check-username", requireUser, h(async (req, res) => {
  const u = String(req.query.u || "").toLowerCase();
  if (!USERNAME.test(u) || RESERVED.has(u)) return res.json({ available: false });
  res.json({ available: !(await WebUser.exists({ username: u, _id: { $ne: req.user._id } })) });
}));

r.get("/users/:username", optionalUser, h(async (req, res) => {
  const user = await WebUser.findOne({ username: String(req.params.username).toLowerCase(), status: "active" }).lean();
  if (!user) return res.status(404).json({ error: "No one with that username." });
  // social: follower / following counts and, for someone else's profile, follow, block and message state.
  // world: their startup in startsy world, if they run one.
  const [social, world] = await Promise.all([socialFor(req.user, user), worldOf(user._id)]);
  res.json({ user: publicUser(user), social, world });
}));

export default r;
