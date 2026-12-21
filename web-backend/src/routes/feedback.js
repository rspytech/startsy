// Beta feedback. Members: GET /feedback/options (the choices) and POST /feedback.
// Admins (mounted under /admin): GET /feedback?status=open|resolved&kind= and POST /feedback/:id/status.
import { Router } from "express";
import { z } from "zod";
import { Feedback } from "../models/Feedback.js";
import { WebUser } from "../models/WebUser.js";
import { requireUser } from "../middleware/auth.js";
import { feedbackLimit } from "../middleware/limits.js";
import { body, h, isId } from "../middleware/validate.js";
import { clean } from "../services/text.js";
import { authorCard } from "../services/shape.js";
import { OPTIONS, findChoice } from "../config/feedback.js";

const r = Router();

r.get("/feedback/options", requireUser, (req, res) => res.json({ options: OPTIONS }));

const note = z
  .object({
    kind: z.enum(["issue", "suggestion"], "Pick issue or suggestion."),
    area: z.string().max(30),
    detail: z.string().max(30),
    text: z.string().max(1500, "Keep it under 1500 characters.").transform(clean).default(""),
    device: z.enum(["phone", "tablet", "desktop", ""]).default(""),
  })
  .strict()
  .refine((b) => findChoice(b.kind, b.area, b.detail), "Pick one of the choices.");

r.post("/feedback", requireUser, feedbackLimit, body(note), h(async (req, res) => {
  await Feedback.create({ ...req.body, userId: req.user._id });
  res.status(201).json({ ok: true });
}));

export const adminFeedback = Router();

adminFeedback.get("/feedback", h(async (req, res) => {
  const status = req.query.status === "resolved" ? "resolved" : "open";
  const kind = ["issue", "suggestion"].includes(req.query.kind) ? { kind: req.query.kind } : {};
  const [rows, open, resolved] = await Promise.all([
    Feedback.find({ status, ...kind }).sort({ createdAt: -1 }).limit(200).lean(),
    Feedback.countDocuments({ status: "open" }),
    Feedback.countDocuments({ status: "resolved" }),
  ]);
  const ids = rows.flatMap((f) => [f.userId, f.resolvedBy]).filter(Boolean);
  const users = new Map((await WebUser.find({ _id: { $in: ids } }).select("username name avatarUrl roles levels email").lean()).map((u) => [String(u._id), u]));
  res.json({
    counts: { open, resolved },
    feedback: rows.map((f) => {
      const u = users.get(String(f.userId));
      const labels = findChoice(f.kind, f.area, f.detail) || f;
      return {
        id: String(f._id), kind: f.kind, area: labels.area, detail: labels.detail, text: f.text, device: f.device, status: f.status,
        createdAt: f.createdAt, resolvedAt: f.resolvedAt, resolvedBy: users.get(String(f.resolvedBy))?.name || "",
        user: u ? { ...authorCard(u), email: u.email } : null,
      };
    }),
  });
}));

adminFeedback.post("/feedback/:id/status", body(z.object({ status: z.enum(["open", "resolved"]) }).strict()), h(async (req, res) => {
  const done = req.body.status === "resolved";
  const f = isId(req.params.id) && (await Feedback.findByIdAndUpdate(req.params.id, { status: req.body.status, resolvedBy: done ? req.user._id : null, resolvedAt: done ? new Date() : null }));
  if (!f) return res.status(404).json({ error: "Not found." });
  res.json({ ok: true, status: req.body.status });
}));

export default r;
