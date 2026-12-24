// One notification email that was sent: for the limits (5 a day per person, one of each kind per 10 minutes,
// the overall daily budget) and so an unread chat is emailed about only once. Deleted after 3 days.
import mongoose from "mongoose";

const emailLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
  kind: { type: String, enum: ["follow", "activity", "message", "daily", "weekly", "away", "profile"], required: true },
  refs: { type: [mongoose.Schema.Types.ObjectId], default: [] }, // chats, for "message"
  sentAt: { type: Date, default: Date.now },
});
emailLogSchema.index({ sentAt: 1 }, { expireAfterSeconds: 3 * 24 * 3600 });
emailLogSchema.index({ userId: 1, sentAt: -1 });

export const EmailLog = mongoose.model("EmailLog", emailLogSchema);
