// One startup game on the home page. A person is a random number kept in their own browser (no IP, no email).
// Their first finished game counts (the number of players and the ranking); later ones are practice and, like games
// nobody finished, are deleted after a day. The name is typed before playing; it is public once a first game is finished, and empty when taken off.
import mongoose from "mongoose";
import { gameCache, onWrite } from "../services/cache.js";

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

onWrite(gamePlaySchema, () => gameCache.clear());

export const GamePlay = mongoose.model("GamePlay", gamePlaySchema);
