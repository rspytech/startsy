// Everything in the Community: a post, a question (can be anonymous) or an article (long form, public page).
import mongoose from "mongoose";
import { feedCache, onWrite } from "../services/cache.js";

const postSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    type: { type: String, enum: ["post", "question", "article"], required: true },
    title: { type: String, default: "" },
    body: { type: String, default: "" }, // markdown, raw HTML removed on save
    images: { type: [String], default: [] },
    link: { type: String, default: "" },
    topic: { type: String, default: "" },
    anonymous: { type: Boolean, default: false }, // questions only; the author is still stored for moderation
    upvoteCount: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    reportCount: { type: Number, default: 0 },
    status: { type: String, enum: ["visible", "hidden", "removed"], default: "visible" },
    isOfficial: { type: Boolean, default: false },
    pinned: { type: Boolean, default: false }, // admin-pinned, e.g. the weekly prompt threads; shown above the feed
    slug: { type: String, unique: true, sparse: true }, // articles only
  },
  { timestamps: true }
);
postSchema.index({ status: 1, createdAt: -1 });
postSchema.index({ topic: 1, createdAt: -1 });
postSchema.index({ type: 1, createdAt: -1 });
postSchema.index({ authorId: 1, createdAt: -1 });
postSchema.index({ pinned: 1, createdAt: -1 }, { partialFilterExpression: { pinned: true } });
onWrite(postSchema, () => feedCache.clear());

export const Post = mongoose.model("Post", postSchema);
