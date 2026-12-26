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
    // The levels game on /search (routes/play.js): highest level finished (0-3) and points, for each role.
    levels: { founder: { type: Number, default: 0 }, builder: { type: Number, default: 0 } },
    xp: { founder: { type: Number, default: 0 }, builder: { type: Number, default: 0 } },
    xpAt: { founder: { type: Date, default: null }, builder: { type: Date, default: null } }, // when the points last went up (earlier wins a tie)
    // Notification email settings (choices and defaults: services/email/plan.js). Empty = the defaults.
    emailPrefs: {
      follow: { type: String, enum: ["instant", "off"] },
      activity: { type: String, enum: ["instant", "daily", "off"] },
      messages: { type: String, enum: ["instant", "off"] },
      upvotes: { type: String, enum: ["daily", "off"] },
      weekly: { type: String, enum: ["on", "off"] },
      away: { type: String, enum: ["on", "off"] },
      profile: { type: String, enum: ["on", "off"] }, // profile reminders (services/email/profile.js); "off" only through their unsubscribe link
    },
    lastDailyDigestAt: { type: Date, default: null },
    lastWeeklyDigestAt: { type: Date, default: null },
    lastAwayEmailAt: { type: Date, default: null }, // the activity summary (services/email/away.js)
    worldMail: { type: mongoose.Schema.Types.Mixed, default: null }, // startsy world as their last summary told it: { at, name, value, step } (services/email/world.js)
    profileNudges: { type: Number, default: 0 }, // profile reminders sent so far (services/email/profile.js)
    lastProfileNudgeAt: { type: Date, default: null },
    lastActiveAt: { type: Date, default: Date.now },
    // The phones that get notifications from the startsy app (services/push.js, routes/push.js). Never sent out.
    pushTokens: { type: [{ _id: false, token: String, addedAt: Date }], default: [], select: false },
  },
  { timestamps: true }
);

webUserSchema.index({ roles: 1, createdAt: -1 });
webUserSchema.index({ lastActiveAt: -1 });
webUserSchema.index({ "xp.founder": -1, "xpAt.founder": 1 }, { partialFilterExpression: { "xp.founder": { $gt: 0 } } });
webUserSchema.index({ "xp.builder": -1, "xpAt.builder": 1 }, { partialFilterExpression: { "xp.builder": { $gt: 0 } } });
onWrite(webUserSchema, memberChanged);

export const WebUser = mongoose.model("WebUser", webUserSchema);
