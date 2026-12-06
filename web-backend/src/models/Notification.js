// An in-app notification (comment on your post, reply to your comment, upvote, new follower, moderation).
import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    type: { type: String, enum: ["comment", "reply", "upvote", "moderation", "welcome", "follow"], required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null }, // null = anonymous or startsy
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post", default: null },
    commentId: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },
    text: { type: String, default: "" },
    read: { type: Boolean, default: false },
    // Notification emails: "pending" until the email worker sends it ("sent") or decides not to ("skipped").
    // Notifications made before this field existed have none and are never emailed.
    email: { type: String, enum: ["pending", "sent", "skipped"], default: "pending" },
  },
  { timestamps: true }
);
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ email: 1, createdAt: 1 }, { partialFilterExpression: { email: "pending" } });

export const Notification = mongoose.model("Notification", notificationSchema);
