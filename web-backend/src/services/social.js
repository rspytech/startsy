// Follow and block rules, shared by the profile, follow and chat addresses.
// - Messaging one-to-one needs a mutual follow (the founder's choice, 2026-12-03) and no block either way.
// - Adding someone to a group needs the same between the person adding and the person added.
import { Follow } from "../models/Follow.js";
import { Block } from "../models/Block.js";
import { blockCache, followCache } from "./cache.js";

export const blockedEitherWay = async (a, b) =>
  !!(await Block.exists({ $or: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] }));

// Ids (as text) of everyone this person blocked or was blocked by.
export const blockedBy = (rows, userId) => rows.map((b) => String(String(b.blockerId) === String(userId) ? b.blockedId : b.blockerId));
export const blockedIds = (userId) => blockCache.get(String(userId), async () => blockedBy(await Block.find({ $or: [{ blockerId: userId }, { blockedId: userId }] }).lean(), userId));
// Ids (as text) of everyone this person follows.
export const followedIds = (userId) => followCache.get(String(userId), async () => (await Follow.find({ followerId: userId }).select("followingId").limit(5000).lean()).map((f) => String(f.followingId)));

export async function isMutual(a, b) {
  const n = await Follow.countDocuments({ $or: [{ followerId: a, followingId: b }, { followerId: b, followingId: a }] });
  return n === 2;
}

export async function canMessage(a, b) {
  if (String(a) === String(b)) return false;
  const [mutual, blocked] = await Promise.all([isMutual(a, b), blockedEitherWay(a, b)]);
  return mutual && !blocked;
}

// Ids of the people who follow `userId` back (mutual follows), minus anyone blocked either way.
export async function mutualIds(userId) {
  const following = (await Follow.find({ followerId: userId }).select("followingId").lean()).map((f) => f.followingId);
  const [back, blocked] = await Promise.all([
    Follow.find({ followerId: { $in: following }, followingId: userId }).select("followerId").lean(),
    blockedIds(userId),
  ]);
  return back.map((f) => f.followerId).filter((id) => !blocked.includes(String(id)));
}

// The follow/block part of a profile, as seen by `viewer`.
export async function socialFor(viewer, user) {
  const other = viewer && String(viewer._id) !== String(user._id);
  const [followerCount, followingCount, viewerFollows, followsViewer, viewerBlocked, blockedViewer] = await Promise.all([
    Follow.countDocuments({ followingId: user._id }),
    Follow.countDocuments({ followerId: user._id }),
    ...(other ? [
      Follow.exists({ followerId: viewer._id, followingId: user._id }),
      Follow.exists({ followerId: user._id, followingId: viewer._id }),
      Block.exists({ blockerId: viewer._id, blockedId: user._id }),
      Block.exists({ blockerId: user._id, blockedId: viewer._id }),
    ] : []),
  ]);
  if (!other) return { followerCount, followingCount };
  return {
    followerCount,
    followingCount,
    viewerFollows: !!viewerFollows,
    followsViewer: !!followsViewer,
    viewerBlocked: !!viewerBlocked,
    canMessage: !!(viewerFollows && followsViewer && !viewerBlocked && !blockedViewer),
  };
}
