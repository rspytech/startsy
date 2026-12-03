// A person with a website account. Lives only in the startsy_web database.
import mongoose from "mongoose";

const webUserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    emailVerified: { type: Boolean, default: false },
    // Empty until the profile step of sign-up is finished.
    username: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    name: { type: String, trim: true, default: "" },
    roles: { type: [{ type: String, enum: ["founder", "builder"] }], default: [] },
    college: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    bio: { type: String, default: "" },
    avatarUrl: { type: String, default: "" },
    links: { type: [String], default: [] },
    founder: {
      startupName: { type: String, default: "" },
      oneLiner: { type: String, default: "" },
      stage: { type: String, enum: ["", "idea", "prototype", "launched"], default: "" },
    },
    builder: {
      skills: { type: [String], default: [] },
      hoursPerWeek: { type: Number, default: 0 },
      proofLink: { type: String, default: "" },
      openToJoin: { type: Boolean, default: true },
    },
    status: { type: String, enum: ["active", "banned"], default: "active" },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

webUserSchema.index({ roles: 1, createdAt: -1 });
webUserSchema.index({ lastActiveAt: -1 });

export const WebUser = mongoose.model("WebUser", webUserSchema);
