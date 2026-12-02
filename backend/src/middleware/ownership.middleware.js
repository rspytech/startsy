// Owner checks (Phase 2, 2026-12-02). Before these, any logged-in user could delete anyone's post, change or lock
// any community, remove its members, and read any job's applicants (with email and phone).
// Run after verifyUser. Admin accounts pass every check. Answers 403 { message } otherwise.
import mongoose from "mongoose";
import { Community } from "../models/community.model.js";
import { Post } from "../models/post.model.js";
import { isAdminUser } from "../config/admins.js";

const deny = (res) => res.status(403).json({ message: "You can only change your own content" });
const same = (a, b) => a != null && String(a) === String(b);
const valid = (id) => mongoose.isValidObjectId(id);

// POST /posts/deletePost/:id — only the post's author.
export const requirePostOwner = async (req, res, next) => {
    if (isAdminUser(req.user)) return next();
    if (!valid(req.params.id)) return res.status(400).json({ message: "Post not found" });
    const post = await Post.findById(req.params.id).select("user_id").lean();
    if (!post) return res.status(400).json({ message: "Post not found" }); // same answer as the controller
    return same(post.user_id, req.user._id) ? next() : deny(res);
};

// Community settings — only the community's admin. getId picks the community id from the request.
export const requireCommunityAdmin = (getId) => async (req, res, next) => {
    if (isAdminUser(req.user)) return next();
    const id = getId(req);
    // Removing yourself from a community (leaving) stays allowed.
    if (req.body?.userId && same(req.body.userId, req.user._id) && req.path.includes("deleteMemberFromCommunity")) return next();
    if (!valid(id)) return deny(res);
    const community = await Community.findById(id).select("communityAdmin").lean();
    return community && same(community.communityAdmin, req.user._id) ? next() : deny(res);
};

// POST /posts/getAppliedJobApplicants — only the author of the job post.
export const requireJobOwner = async (req, res, next) => {
    if (isAdminUser(req.user)) return next();
    const { jobId } = req.body || {};
    if (!valid(jobId)) return deny(res);
    const owns = await Post.exists({ user_id: req.user._id, jobPosts: jobId });
    return owns ? next() : deny(res);
};
