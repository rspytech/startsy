// Turns database records into what the website receives. This is the one place that decides what is public:
// email, password hash and an anonymous author's identity are never included (admins see the author).
import { WebUser } from "../models/WebUser.js";
import { isOwnerEmail } from "../config/admins.js";
import { cardCache, votedCache } from "./cache.js";
import { Vote } from "../models/Vote.js";

export const publicUser = (u) =>
  u && {
    id: String(u._id),
    username: u.username,
    name: u.name,
    avatarUrl: u.avatarUrl,
    roles: u.roles,
    levels: u.levels,
    college: u.college,
    city: u.city,
    bio: u.bio,
    links: u.links,
    founder: u.founder,
    builder: u.builder,
    createdAt: u.createdAt,
  };

export const authorCard = (u) => u && { id: String(u._id), username: u.username, name: u.name, avatarUrl: u.avatarUrl, roles: u.roles, levels: u.levels };

export const meUser = (u) => ({ ...publicUser(u), email: u.email, isAdmin: !!u.isAdmin, isOwner: isOwnerEmail(u.email), profileComplete: !!(u.username && u.roles?.length) });

// Map of id -> { username, name, avatarUrl, roles, status } for these people; one database call for all the unknown ones.
export async function cardsById(ids) {
  const list = [...new Set(ids.filter(Boolean).map(String))];
  const unknown = list.filter((id) => !cardCache.has(id));
  if (unknown.length) {
    const load = WebUser.find({ _id: { $in: unknown } }).select("username name avatarUrl roles levels status").lean().then((us) => new Map(us.map((u) => [String(u._id), u])));
    for (const id of unknown) cardCache.put(id, load.then((m) => m.get(id)));
  }
  const cards = await Promise.all(list.map((id) => cardCache.get(id, () => WebUser.findById(id).select("username name avatarUrl roles levels status").lean())));
  return new Map(list.map((id, i) => [id, cards[i]]).filter(([, u]) => u));
}

// The posts among these (and maybe others) that this person has upvoted, as a set of ids. No post is asked about twice.
async function votedBy(userId, ids) {
  const known = await votedCache.get(String(userId), () => ({ asked: new Set(), yes: new Set() })), missing = ids.map(String).filter((id) => !known.asked.has(id));
  if (missing.length) {
    const rows = await Vote.find({ userId, targetId: { $in: missing } }).select("targetId").lean();
    for (const id of missing) known.asked.add(id);
    for (const v of rows) known.yes.add(String(v.targetId));
  }
  return known.yes;
}

// posts: lean Post records. viewer: req.user or null.
export async function shapePosts(posts, viewer, { full = false, votes = true } = {}) {
  const [authors, voted] = await Promise.all([
    cardsById(posts.map((p) => p.authorId)),
    viewer && votes ? votedBy(viewer._id, posts.map((p) => p._id)) : new Set(),
  ]);
  return posts.map((p) => {
    const mine = viewer && String(p.authorId) === String(viewer._id);
    const hideAuthor = p.anonymous && !viewer?.isAdmin;
    const body = full || p.type !== "article" ? p.body : p.body.slice(0, 400);
    return {
      id: String(p._id),
      type: p.type,
      title: p.title,
      body,
      excerpt: !full && p.type === "article" && p.body.length > 400,
      images: p.images,
      link: p.link,
      topic: p.topic,
      anonymous: p.anonymous,
      author: hideAuthor ? null : authorCard(authors.get(String(p.authorId))),
      ...(p.anonymous && viewer?.isAdmin ? { adminAuthorVisible: true } : {}),
      isMine: !!mine,
      isOfficial: p.isOfficial,
      pinned: !!p.pinned,
      slug: p.slug,
      upvoteCount: p.upvoteCount,
      commentCount: p.commentCount,
      viewerVoted: voted.has(String(p._id)),
      status: p.status,
      createdAt: p.createdAt,
    };
  });
}

export async function shapeComments(comments, viewer) {
  const authors = await cardsById(comments.map((c) => c.authorId));
  return comments.map((c) => ({
    id: String(c._id),
    postId: String(c.postId),
    parentId: c.parentId ? String(c.parentId) : null,
    body: c.status === "visible" ? c.body : "",
    status: c.status,
    anonymous: c.anonymous,
    author: c.anonymous && !viewer?.isAdmin ? null : authorCard(authors.get(String(c.authorId))),
    isMine: !!viewer && String(c.authorId) === String(viewer._id),
    createdAt: c.createdAt,
  }));
}
