// Someone flagged a post, a comment, a chat message, or a startup's name or idea in startsy world. For posts and comments, three different people flagging the same thing hides it until an admin decides.
import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    targetType: { type: String, enum: ["post", "comment", "message", "world"], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    reporterId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    reason: { type: String, default: "" },
    status: { type: String, enum: ["open", "resolved"], default: "open" },
  },
  { timestamps: true }
);
reportSchema.index({ targetId: 1, reporterId: 1 }, { unique: true });
reportSchema.index({ status: 1, createdAt: -1 });

export const Report = mongoose.model("Report", reportSchema);
