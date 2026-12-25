// One person following another. Two rows (A→B and B→A) make them "mutual", which is what lets them message.
import mongoose from "mongoose";
import { followCache, onWrite } from "../services/cache.js";

const followSchema = new mongoose.Schema(
  {
    followerId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    followingId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
  },
  { timestamps: true }
);
followSchema.index({ followerId: 1, followingId: 1 }, { unique: true });
followSchema.index({ followingId: 1, createdAt: -1 });
onWrite(followSchema, (q) => { const id = q.followerId || q.getFilter?.().followerId; if (id) followCache.forget(String(id)); else followCache.clear(); });

export const Follow = mongoose.model("Follow", followSchema);
