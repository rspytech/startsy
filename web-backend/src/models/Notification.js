// An in-app notification (comment on your post, reply to your comment, upvote, new follower, moderation).
import mongoose from "mongoose";
import { onWrite, unreadCache } from "../services/cache.js";

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    type: { type: String, enum: ["comment", "reply", "upvote", "moderation", "welcome", "follow", "hq_invite", "hq_added", "hq_removed", "hq_assigned", "hq_due", "hq_review", "hq_shipped", "hq_changes", "world_offer", "world_fund", "world_job", "world_result", "world_note"], required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null }, // null = anonymous or startsy
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post", default: null },
    commentId: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },
    startupId: { type: mongoose.Schema.Types.ObjectId, ref: "Startup", default: null }, // HQ notifications
    worldId: { type: mongoose.Schema.Types.ObjectId, ref: "WorldStartup", default: null }, // startsy world
    itemId: { type: mongoose.Schema.Types.ObjectId, default: null }, // an HQ action item, or a job or an offer waiting for an answer in startsy world
    text: { type: String, default: "" },
    read: { type: Boolean, default: false },
    // Notification emails: "pending" until the email worker sends it ("sent") or decides not to ("skipped").
    // Notifications made before this field existed have none and are never emailed.
    email: { type: String, enum: ["pending", "sent", "skipped"], default: "pending" },
  },
  { timestamps: true }
);
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1 }, { partialFilterExpression: { read: false } }); // the unread number
// Each new notification also goes to the person's phones (services/push.js). Loaded late to avoid an import loop.
// Only when it is first saved, not when it is saved again later (for example when its email is sent).
notificationSchema.pre("save", function () {
  this.$locals.isNew = this.isNew;
});
notificationSchema.post("save", function (doc) {
  if (!this.$locals.isNew) return;
  import("../services/live.js").then((m) => m.emitTo([doc.userId], "notification", {})).catch(() => {}); // open tabs update their number
  import("../services/push.js").then((m) => m.pushForNotification(doc)).catch(() => {});
});
onWrite(notificationSchema, (q) => { const id = q.userId || q.getFilter?.().userId; if (id) unreadCache.forget(String(id)); else unreadCache.clear(); });
notificationSchema.index({ email: 1, createdAt: 1 }, { partialFilterExpression: { email: "pending" } });

export const Notification = mongoose.model("Notification", notificationSchema);
