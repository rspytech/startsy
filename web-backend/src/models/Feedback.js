// Beta feedback from a member: an issue or a suggestion, picked from lists (config/feedback.js), plus an
// optional paragraph. Admins read it and mark it resolved.
import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    kind: { type: String, enum: ["issue", "suggestion"], required: true },
    area: { type: String, required: true }, // where
    detail: { type: String, required: true }, // what exactly
    text: { type: String, default: "" },
    device: { type: String, enum: ["phone", "tablet", "desktop", ""], default: "" },
    status: { type: String, enum: ["open", "resolved"], default: "open" },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
feedbackSchema.index({ status: 1, createdAt: -1 });

export const Feedback = mongoose.model("Feedback", feedbackSchema);
