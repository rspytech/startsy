// A shareable "join my team" link. Only the token's hash is stored; it works for 7 days and a limited number of uses.
import mongoose from "mongoose";

const inviteSchema = new mongoose.Schema({
  startupId: { type: mongoose.Schema.Types.ObjectId, ref: "Startup", required: true },
  tokenHash: { type: String, required: true, unique: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
  expiresAt: { type: Date, required: true },
  usesLeft: { type: Number, default: 10 },
});
inviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Invite = mongoose.model("Invite", inviteSchema);
