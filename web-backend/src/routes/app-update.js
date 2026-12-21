// The newest version of the Android app, so the app can offer it in the feed.
// - GET /app/version: what the app asks when it opens (no sign-in needed). version "" = nothing to offer.
// - PUT /admin/app (owner only): set after a new APK is built, from Admin -> App on startsy.in.
import { Router } from "express";
import { z } from "zod";
import { Setting } from "../models/Setting.js";
import { requireOwner } from "../middleware/auth.js";
import { body, h } from "../middleware/validate.js";
import { memo } from "../services/cache.js";
import { clean } from "../services/text.js";

const NONE = { version: "", url: "", notes: "", setAt: null };
const cache = memo(5 * 60_000);
const current = () => cache.get("app", async () => ({ ...NONE, ...(await Setting.findById("app").lean())?.value }));

const r = Router();
r.get("/app/version", h(async (req, res) => res.json(await current())));
export default r;

const schema = z
  .object({
    version: z.union([z.literal(""), z.string().trim().regex(/^\d{1,4}\.\d{1,4}\.\d{1,4}$/, "Write the version like 1.2.0.")]),
    url: z.union([z.literal(""), z.string().trim().max(500).url("Use the full link to the APK, starting with https://").refine((u) => u.startsWith("https://"), "The link must start with https://")]),
    notes: z.string().max(400, "Keep what's new under 400 characters.").transform(clean).default(""),
  })
  .strict()
  .refine((b) => !b.version || b.url, "Add the link to the APK.");

export const adminApp = Router();
adminApp.get("/app", requireOwner, h(async (req, res) => res.json(await current())));
adminApp.put("/app", requireOwner, body(schema), h(async (req, res) => {
  const value = req.body.version ? { ...req.body, setAt: new Date() } : NONE;
  await Setting.updateOne({ _id: "app" }, { $set: { value } }, { upsert: true });
  cache.clear();
  res.json(await current());
}));
