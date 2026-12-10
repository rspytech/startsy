// Prints the answers of the pages whose database loading was rewritten on 2026-12-10 (chat lists, community
// chat list, profiles, reported posts), on a THROWAWAY in-memory database with fixed made-up data.
// Run it on the old code and the new code and compare the two outputs: they must be the same.
//
//   node scripts/compare-answers.mjs > answers.txt        (from backend/)
//
// Ids are replaced by labels in order of first appearance and dates by "T", so two runs line up. Private fields
// that the new code hides on purpose are removed from both outputs, so only the speed changes are compared.
import { MongoMemoryServer } from "mongodb-memory-server-core";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
process.chdir(here);
const mongo = await MongoMemoryServer.create();
const PORT = 5700 + Math.floor(Math.random() * 500);
Object.assign(process.env, {
    NODE_ENV: "test",
    PORT: String(PORT),
    MONGODB_URI: mongo.getUri().replace(/\/$/, ""),
    DB_NAME: "startsy_compare",
    ACCESS_TOKEN_SECRET: crypto.randomBytes(32).toString("hex"),
    ACCESS_TOKEN_EXPIRY: "1d",
    REFRESH_TOKEN_SECRET: crypto.randomBytes(32).toString("hex"),
    REFRESH_TOKEN_EXPIRY: "10d",
    AES_KEY: crypto.randomBytes(32).toString("hex"),
    CLOUDINARY_CLOUD_NAME: "test-not-real",
    CLOUDINARY_API_KEY: "test-not-real",
    CLOUDINARY_API_SECRET: "test-not-real",
    ADMIN_USERNAMES: "testadmin",
});
const mongoose = (await import("mongoose")).default;
const { seed } = await import("./seed-test-data.mjs");
await import("../src/index.js");
await new Promise((ok) => mongoose.connection.once("open", ok));
await seed();
await new Promise((ok) => setTimeout(ok, 300));

const { User } = await import("../src/models/user.model.js");
const { General } = await import("../src/models/general.model.js");
const { Community } = await import("../src/models/community.model.js");
const { Conversation } = await import("../src/models/conversation.model.js");
const { Message } = await import("../src/models/message.model.js");
const { Post } = await import("../src/models/post.model.js");
const { JobPost } = await import("../src/models/jobPost.model.js");
const { Report } = await import("../src/models/report.model.js");

const [F, I, M, A] = await Promise.all(["testfounder", "testinvestor", "testmember", "testadmin"].map((u) => User.findOne({ userName: u })));
const day = (n) => new Date(Date.UTC(2026, 10, n));
const conv = async (members, extra, n, texts) => {
    const c = await Conversation.create({ members, isGroup: false, ...extra });
    let last = null;
    for (const [k, t] of texts.entries()) {
        last = await Message.create({ senderId: members[0], receiverId: members[1], groupId: extra.communityId, message: t, createdAt: day(n + k) });
        await Conversation.updateOne({ _id: c._id }, { $push: { messages: last._id } }, { timestamps: false });
    }
    await Conversation.updateOne({ _id: c._id }, { $set: { lastMessage: last?._id ?? null, updatedAt: day(n) } }, { timestamps: false });
    return c;
};
const C1 = await Community.create({ communityName: "Builders", communityAdmin: F._id, communityMembers: [F._id, I._id, M._id], createdAt: day(1) });
const C2 = await Community.create({ communityName: "Quiet one", communityAdmin: F._id, communityMembers: [F._id], createdAt: day(2) });
await conv([F._id, I._id], {}, 10, ["hi investor", "second"]);
await conv([F._id, M._id], {}, 5, ["hello member"]);
await conv([F._id, M._id], {}, 7, ["newer pair chat with member"]);
await conv([F._id, M._id, A._id], {}, 20, ["three-person chat"]);
await conv([F._id, I._id, M._id], { isGroup: true, communityId: C1._id }, 15, ["group news"]);
await conv([I._id, M._id], {}, 3, ["investor to member"]);
await User.updateOne({ _id: F._id }, { $set: { communityList: [C1._id, C2._id] } });
await General.updateOne({ _id: F.roleId }, { $set: { chatUsers: [I._id, M._id, A._id, F._id] } });
await General.updateOne({ _id: I.roleId }, { $set: { chatUsers: [F._id, M._id, A._id] } });
const job = await JobPost.create({ jobTitle: "Designer", jobApplicants: [M._id] });
const posts = await Post.insertMany([
    { user_id: F._id, type: "textBlog", content: "plain post" },
    { user_id: F._id, type: "jobPost", jobPosts: job._id },
    { user_id: F._id, type: "communityPost", communityPost: C1._id },
    { user_id: F._id, type: "textBlog", content: "another" },
]);
await General.updateOne({ _id: F.roleId }, { $set: { posts: posts.map((p) => p._id) } });
await Report.create({ postId: posts[1]._id, type: "Post", reports: [{ reportedBy: M._id, reason: "spam" }] });
await Report.create({ postId: posts[0]._id, type: "Post", reports: [{ reportedBy: I._id, reason: "rude" }] });
await Report.create({ postId: posts[2]._id, type: "Post", reports: [{ reportedBy: I._id, reason: "off topic" }] });

const base = `http://127.0.0.1:${PORT}`;
const token = async (identifier) =>
    (await (await fetch(`${base}/api/authenticate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ identifier, password: "Test@12345" }) })).json()).accessToken;
const tokens = { F: await token("testfounder"), I: await token("testinvestor"), M: await token("testmember"), A: await token("testadmin") };
const HIDDEN = new Set(["email", "contactInfo", "notificationToken", "panCard", "panCardPhoto", "hashedPan", "password", "refreshToken", "accessToken", "error"]);
const labels = new Map();
const norm = (v) => {
    if (Array.isArray(v)) return v.map(norm);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).filter(([k]) => !HIDDEN.has(k)).map(([k, x]) => [k, norm(x)]));
    if (typeof v === "string" && /^[0-9a-f]{24}$/.test(v)) return labels.get(v) ?? (labels.set(v, `id${labels.size + 1}`), labels.get(v));
    if (typeof v === "string" && /^\d{4}-\d\d-\d\dT/.test(v)) return "T";
    return v;
};
for (const [who, url] of [
    ["F", "/founder/getFounderChatUserList"],
    ["I", "/investor/getInvestorChatUserList"],
    ["F", "/groupChat/getCommunityGroupChatList"],
    ["M", `/api/getUsersProfiles/${F._id}`],
    ["F", `/api/getUsersProfiles/${F._id}`],
    ["F", `/api/getUsersProfiles/${M._id}`],
    ["F", "/founder/getFounderProfileDetails"],
    ["A", "/admin/reportedPost"],
]) {
    const res = await fetch(base + url, { headers: { authorization: `Bearer ${tokens[who]}` } });
    const body = await res.json().catch(() => null);
    // (console.log is switched off by the server)
    process.stdout.write(`\n## ${who} ${url.replace(/[0-9a-f]{24}/, ":id")}  ${res.status}\n${JSON.stringify(norm(body), null, 1)}\n`);
}
await mongoose.disconnect().catch(() => {});
await mongo.stop();
process.exit(0);
