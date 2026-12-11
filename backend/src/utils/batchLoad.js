// Loads related records for a whole list in one database trip each, instead of one trip per item
// (the "N+1" pattern that made profile and chat-list pages slower the more posts or chats a person had).
// Each helper answers exactly what the old one-by-one code answered.

import { Post } from "../models/post.model.js";
import { Conversation } from "../models/conversation.model.js";

// Job posts with their job details and community posts with their community; other posts as they are.
export async function withPostDetails(posts) {
    const idsOf = (type) => posts.filter((p) => p?.type === type).map((p) => p._id);
    const [jobIds, communityIds] = [idsOf("jobPost"), idsOf("communityPost")];
    const [jobs, communities] = await Promise.all([
        jobIds.length ? Post.find({ _id: { $in: jobIds } }).populate("jobPosts").lean() : [],
        communityIds.length ? Post.find({ _id: { $in: communityIds } }).populate("communityPost").lean() : [],
    ]);
    const byId = new Map([...jobs, ...communities].map((p) => [String(p._id), p]));
    return posts.map((p) => (p?.type === "jobPost" || p?.type === "communityPost" ? byId.get(String(p._id)) ?? null : p));
}

// For each person in `others`: the newest conversation that has both `meId` and that person (what
// findOne({ members: { $all: [me, them] }, ...extra }).sort({ updatedAt: -1 }) gave), last message filled in.
export async function latestChatsWith(meId, others, extra = {}) {
    const ids = others.map((o) => o?._id ?? o);
    if (!ids.length) return [];
    const filter = { ...extra, $and: [{ members: meId }, { members: { $in: ids } }] };
    const convs = await Conversation.find(filter).sort({ updatedAt: -1 }).select("-messages").populate("lastMessage");
    const newest = new Map();
    for (const c of convs)
        for (const m of c.members) if (String(m) !== String(meId) && !newest.has(String(m))) newest.set(String(m), c);
    return others.map((o) => (String(o?._id ?? o) === String(meId) ? convs[0] : newest.get(String(o?._id ?? o))));
}

// For each community: its newest group conversation (without the message-id list), last message filled in.
export async function groupChatsOf(communityIds) {
    const convs = communityIds.length
        ? await Conversation.find({ communityId: { $in: communityIds }, isGroup: true })
              .sort({ updatedAt: -1 })
              .select("-messages")
              .populate("lastMessage")
        : [];
    const newest = new Map();
    for (const c of convs) if (!newest.has(String(c.communityId))) newest.set(String(c.communityId), c);
    return communityIds.map((id) => newest.get(String(id)));
}
