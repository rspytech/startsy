// One person blocking another. Blocked people cannot follow, message or add each other to groups.
import mongoose from "mongoose";
import { blockCache, onWrite } from "../services/cache.js";

const blockSchema = new mongoose.Schema(
  {
    blockerId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    blockedId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
  },
  { timestamps: true }
);
blockSchema.index({ blockerId: 1, blockedId: 1 }, { unique: true });
blockSchema.index({ blockedId: 1 });
onWrite(blockSchema, () => blockCache.clear());

export const Block = mongoose.model("Block", blockSchema);
