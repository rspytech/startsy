// One signed-in device. Only a hash of the refresh token is stored; each refresh replaces it (rotation).
import mongoose from "mongoose";

const refreshTokenSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  family: { type: String, required: true, index: true }, // all tokens from one sign-in
  expiresAt: { type: Date, required: true },
  usedAt: { type: Date, default: null }, // set when swapped for a new token; kept to spot a stolen copy
  void: Boolean, // never reached the browser: the one before it came back (services/tokens.js)
});
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshToken = mongoose.model("RefreshToken", refreshTokenSchema);
