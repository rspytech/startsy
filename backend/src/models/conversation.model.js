import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
    {
        members: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
        ],
        isGroup: {
            type: Boolean,
            default: false,
        },
        communityId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Community",
        },
        messages: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Message",
                default: [],
            },
        ],
        lastMessage: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Message",
        },
    },
    { timestamps: true }
);

// Index: lets the database jump straight to matching rows instead of reading the whole collection.
conversationSchema.index({ members: 1 });
conversationSchema.index({ communityId: 1 });

export const Conversation = mongoose.model("Conversation", conversationSchema);
