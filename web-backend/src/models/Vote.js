// One upvote by one person on one post (the unique index makes double votes impossible).
import mongoose from "mongoose";
import { onWrite, votedCache } from "../services/cache.js";

const voteSchema = new mongoose.Schema(
  {
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
  },
  { timestamps: true }
);
voteSchema.index({ targetId: 1, userId: 1 }, { unique: true });
onWrite(voteSchema, (q) => { const id = q.userId || q.getFilter?.().userId; if (id) votedCache.forget(String(id)); else votedCache.clear(); });

export const Vote = mongoose.model("Vote", voteSchema);
