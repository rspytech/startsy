// Who is on a startup's team. "invited" = added by username, waiting for them to accept; "removed" rows are
// kept so the history (who shipped what) still has names. One row per person per startup.
import mongoose from "mongoose";

const membershipSchema = new mongoose.Schema(
  {
    startupId: { type: mongoose.Schema.Types.ObjectId, ref: "Startup", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    title: { type: String, default: "" },
    permission: { type: String, enum: ["owner", "admin", "member"], default: "member" },
    status: { type: String, enum: ["invited", "active", "removed"], default: "invited" },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null },
    joinedAt: { type: Date, default: null },
    removedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
membershipSchema.index({ startupId: 1, userId: 1 }, { unique: true });
membershipSchema.index({ userId: 1, status: 1 });

export const Membership = mongoose.model("Membership", membershipSchema);
