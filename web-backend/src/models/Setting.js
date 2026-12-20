// A switch the owner can change in Admin, kept in the database (so no change on Render is needed).
// "away": { send, lastSend, lastError, lastErrorAt } for the activity summary emails. "app": the Android app's newest version
// (routes/app-update.js).
import mongoose from "mongoose";

const settingSchema = new mongoose.Schema({ _id: String, value: { type: mongoose.Schema.Types.Mixed, default: {} } });

export const Setting = mongoose.model("Setting", settingSchema);
