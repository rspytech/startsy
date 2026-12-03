// A comment on a post. Replies go one level deep (parentId points at a top-level comment).
import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },
    body: { type: String, required: true },
    anonymous: { type: Boolean, default: false },
    reportCount: { type: Number, default: 0 },
    status: { type: String, enum: ["visible", "hidden", "removed"], default: "visible" },
  },
  { timestamps: true }
);
commentSchema.index({ postId: 1, createdAt: 1 });
commentSchema.index({ authorId: 1 });

export const Comment = mongoose.model("Comment", commentSchema);
