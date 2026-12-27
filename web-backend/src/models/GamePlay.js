// The players of the quiz that was on the home page until 2026-12-25. Nothing writes here any more; the records stay, and deleting an
// account takes its name off them (services/members.js).
import mongoose from "mongoose";

const gamePlaySchema = new mongoose.Schema(
  {
    player: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date, default: null },
    counted: { type: Boolean, default: false },
    answers: { type: [Number], default: [] },
    score: { type: Number, default: 0 },
    ms: { type: Number, default: 0 }, // measured by the server, from start to finish
    name: { type: String, default: "" },
  },
  { versionKey: false }
);
gamePlaySchema.index({ player: 1 }, { unique: true, partialFilterExpression: { counted: true } });
gamePlaySchema.index({ score: -1, ms: 1 }, { partialFilterExpression: { counted: true } });
gamePlaySchema.index({ startedAt: 1 }, { expireAfterSeconds: 86400, partialFilterExpression: { counted: false } });
gamePlaySchema.index({ userId: 1 }, { partialFilterExpression: { userId: { $type: "objectId" } } });

export const GamePlay = mongoose.model("GamePlay", gamePlaySchema);
