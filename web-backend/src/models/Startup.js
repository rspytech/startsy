// A founder's HQ: their startup on startsy, its team (Membership), work (ActionItem) and team chat (chatId).
// v1: one HQ per founder (ownerId is unique).
import mongoose from "mongoose";

const startupSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true, unique: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    logoUrl: { type: String, default: "" },
    oneLiner: { type: String, default: "" },
    stage: { type: String, enum: ["", "idea", "prototype", "launched"], default: "" },
    milestones: { type: [{ key: String, reachedAt: Date, _id: false }], default: [] }, // Phase 2
    // Build Week: the week number is counted from the HQ's start (services/hq.js); the founder sets the goal.
    currentWeek: { goal: { type: String, default: "" }, number: { type: Number, default: 1 }, startsAt: { type: Date, default: null } },
    visibility: { type: String, enum: ["public"], default: "public" },
    chatId: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", default: null },
  },
  { timestamps: true }
);

export const Startup = mongoose.model("Startup", startupSchema);
