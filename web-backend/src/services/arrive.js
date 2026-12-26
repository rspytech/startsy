// Somebody comes back to startsy: what its pages ask about this one person (the account, whom they follow or blocked, what is
// unread, which posts of the feed they upvoted, their game in startsy world) comes in one call to the database instead of
// ten, and waits in the memory (services/cache.js) until a page asks. Whatever isn't there any more is looked up by itself.
import mongoose from "mongoose";
import { Block } from "../models/Block.js";
import { Chat } from "../models/Chat.js";
import { Follow } from "../models/Follow.js";
import { Notification } from "../models/Notification.js";
import { Vote } from "../models/Vote.js";
import { WebUser } from "../models/WebUser.js";
import { WorldGame } from "../models/WorldGame.js";
import { blockCache, followCache, unreadCache, votedCache } from "./cache.js";
import { blockedBy } from "./social.js";
import { isUnread } from "./unread.js";
import { expectGame } from "./world/games.js";

export const firstPage = { ids: [] }; // the posts on top of the feed right now (routes/posts.js)

const from = (model, as, match, ...rest) => ({ $lookup: { from: model.collection.name, as, pipeline: [{ $match: match }, ...rest] } });
const only = (...names) => ({ $project: { _id: 0, ...Object.fromEntries(names.map((n) => [n, 1])) } });

// The account as `WebUser.findById(id).lean()` gives it, or null.
export function arrive(id) {
  const me = new mongoose.Types.ObjectId(id), posts = firstPage.ids;
  const all = WebUser.aggregate([
    { $match: { _id: me } }, { $project: { passwordHash: 0, pushTokens: 0 } }, // what the model leaves out too
    from(Block, "blocks", { $or: [{ blockerId: me }, { blockedId: me }] }),
    from(Follow, "follows", { followerId: me }, { $limit: 5000 }, only("followingId")),
    from(Vote, "votes", { userId: me, targetId: { $in: posts } }, only("targetId")),
    from(Notification, "news", { userId: me, read: false }, { $count: "n" }),
    from(Chat, "chats", { "members.userId": me }, { $limit: 500 }, { $project: { members: { $filter: { input: "$members", cond: { $eq: ["$$this.userId", me] } } }, lastMessageAt: 1, "lastMessage.senderId": 1, "lastMessage.kind": 1 } }),
    from(WorldGame, "world", { _id: me }),
  ]).then((rows) => rows[0] || null);
  const keep = (cache, pick) => { if (!cache.has(id)) cache.put(id, all.then((x) => { if (!x) throw new Error("no such member"); return pick(x); })); };
  keep(blockCache, (x) => blockedBy(x.blocks, id));
  keep(followCache, (x) => x.follows.map((f) => String(f.followingId)));
  keep(votedCache, (x) => ({ asked: new Set(posts.map(String)), yes: new Set(x.votes.map((v) => String(v.targetId))) }));
  keep(unreadCache, (x) => ({ notifications: x.news[0]?.n || 0, chats: x.chats.filter((c) => isUnread(c, id)).length }));
  expectGame(id, all.then((x) => x?.world[0] || null));
  return all.then((x) => { if (!x) return null; const { blocks, follows, votes, news, chats, world, ...user } = x; return user; }); // eslint-disable-line no-unused-vars
}
