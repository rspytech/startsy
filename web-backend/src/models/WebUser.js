// A person with a website account. Lives only in the startsy_web database.
import mongoose from "mongoose";
import { memberChanged, onWrite } from "../services/cache.js";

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
    status: { type: String, enum: ["active", "banned", "deleted"], default: "active" }, // deleted: emptied by services/members.js
    adminRole: { type: Boolean, default: false }, // made an admin by the owner (config/admins.js)
    // Notification email settings (choices and defaults: services/email/plan.js). Empty = the defaults.
    emailPrefs: {
      follow: { type: String, enum: ["instant", "off"] },
      activity: { type: String, enum: ["instant", "daily", "off"] },
      messages: { type: String, enum: ["instant", "off"] },
      upvotes: { type: String, enum: ["daily", "off"] },
      weekly: { type: String, enum: ["on", "off"] },
      away: { type: String, enum: ["on", "off"] },
    },
    lastDailyDigestAt: { type: Date, default: null },
    lastWeeklyDigestAt: { type: Date, default: null },
    lastAwayEmailAt: { type: Date, default: null }, // the activity summary (services/email/away.js)
    lastActiveAt: { type: Date, default: Date.now },
    // The phones that get notifications from the startsy app (services/push.js, routes/push.js). Never sent out.
    pushTokens: { type: [{ _id: false, token: String, addedAt: Date }], default: [], select: false },
  },
  { timestamps: true }
);

webUserSchema.index({ roles: 1, createdAt: -1 });
webUserSchema.index({ lastActiveAt: -1 });
onWrite(webUserSchema, memberChanged);

export const WebUser = mongoose.model("WebUser", webUserSchema);
