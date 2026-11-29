import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
    receivingUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    sendingUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    postId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Post",
    },
    notificationType: {
        type: String,
        enum: [
            "upvotePost",
            "upvoteProfile",
            "jobApplied",
            "joinedCommunity",
            "commentPost",
            "teammateAdded",
            "suggestion",
        ],
    },
    notificationMessage: {
        type: String,
    },
    appliedJobRole: {
        type: String,
    },
    timestamp: {
        type: Date,
        default: Date.now,
    },
});

// Index: lets the database jump straight to matching rows instead of reading the whole collection.
notificationSchema.index({ receivingUserId: 1 });

export const Notification = new mongoose.model("Notification", notificationSchema);
