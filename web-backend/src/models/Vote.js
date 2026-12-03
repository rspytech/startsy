// One upvote by one person on one post (the unique index makes double votes impossible).
import mongoose from "mongoose";

const voteSchema = new mongoose.Schema(
  {
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
  },
  { timestamps: true }
);
voteSchema.index({ targetId: 1, userId: 1 }, { unique: true });

export const Vote = mongoose.model("Vote", voteSchema);
