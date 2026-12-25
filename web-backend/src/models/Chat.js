// A conversation: "direct" (two people) or "group" (a name, an owner, up to 50 members).
// members holds only the current members; someone who leaves or is removed no longer sees the chat.
// lastReadAt per member decides what is unread.
import mongoose from "mongoose";
import { unreadCache } from "../services/cache.js";

const memberSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    joinedAt: { type: Date, default: Date.now },
    lastReadAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const chatSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["direct", "group"], required: true },
    // direct chats only: the two ids, sorted and joined, so a pair has one chat at most.
    directKey: { type: String, unique: true, sparse: true },
    name: { type: String, default: "" },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null },
    // Set for an HQ's team chat: its members follow the HQ team (services/hq.js) and can't be changed here.
    startupId: { type: mongoose.Schema.Types.ObjectId, ref: "Startup", default: null },
    // Set for the team chat of a startup in startsy world (services/world/team.js), with the same rule.
    worldId: { type: mongoose.Schema.Types.ObjectId, ref: "WorldStartup", default: null },
    members: { type: [memberSchema], default: [] },
    lastMessageAt: { type: Date, default: Date.now },
    // A copy of the newest message for the chat list. kind "deleted" when its sender deleted it.
    lastMessage: {
      id: { type: mongoose.Schema.Types.ObjectId, default: null },
      body: { type: String, default: "" },
      senderId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null },
      kind: { type: String, default: "text" },
    },
  },
  { timestamps: true }
);
chatSchema.index({ "members.userId": 1, lastMessageAt: -1 });
for (const w of ["deleteOne", "deleteMany"]) chatSchema.post(w, () => { unreadCache.clear(); }); // everything else about a chat is told to its members (services/live.js)

export const Chat = mongoose.model("Chat", chatSchema);
