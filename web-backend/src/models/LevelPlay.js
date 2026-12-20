// One round of the levels game on /search (config/play.js, routes/play.js): a member, a role, a level, the five
// situations they got (by number in that level's list) with the order their options were shown in, and the answers.
// Unfinished rounds are deleted after a day; finished ones stay, so the next rounds can pick situations not seen lately.
import mongoose from "mongoose";

const levelPlaySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    track: { type: String, enum: ["founder", "builder"], required: true },
    level: { type: Number, min: 1, max: 3, required: true },
    picks: { type: [{ _id: false, q: Number, order: [Number] }], default: [] }, // order[i] = the list position of the option shown i-th
    answers: { type: [Number], default: [] }, // as shown
    right: { type: Number, default: 0 },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date, default: null },
    ms: { type: Number, default: 0 }, // measured by the server, from start to the last answer
    passed: { type: Boolean, default: false },
    points: { type: Number, default: 0 },
  },
  { versionKey: false }
);
levelPlaySchema.index({ userId: 1, track: 1, level: 1, startedAt: -1 });
levelPlaySchema.index({ startedAt: 1 }, { expireAfterSeconds: 86400, partialFilterExpression: { finishedAt: null } });

export const LevelPlay = mongoose.model("LevelPlay", levelPlaySchema);
