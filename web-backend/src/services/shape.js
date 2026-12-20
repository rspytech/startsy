// Turns database records into what the website receives. This is the one place that decides what is public:
// email, password hash and an anonymous author's identity are never included (admins see the author).
import { WebUser } from "../models/WebUser.js";
import { isOwnerEmail } from "../config/admins.js";
import { Vote } from "../models/Vote.js";

export const publicUser = (u) =>
  u && {
    id: String(u._id),
    username: u.username,
    name: u.name,
    avatarUrl: u.avatarUrl,
    roles: u.roles,
    college: u.college,
    city: u.city,
    bio: u.bio,
    links: u.links,
    founder: u.founder,
    builder: u.builder,
    createdAt: u.createdAt,
  };

export const authorCard = (u) => u && { id: String(u._id), username: u.username, name: u.name, avatarUrl: u.avatarUrl, roles: u.roles };

export const meUser = (u) => ({ ...publicUser(u), email: u.email, isAdmin: !!u.isAdmin, isOwner: isOwnerEmail(u.email), profileComplete: !!(u.username && u.roles?.length) });

async function authorsById(ids) {
  const users = await WebUser.find({ _id: { $in: [...new Set(ids.map(String))] } })
    .select("username name avatarUrl roles")
    .lean();
  return new Map(users.map((u) => [String(u._id), u]));
}

// posts: lean Post records. viewer: req.user or null.
export async function shapePosts(posts, viewer, { full = false } = {}) {
  const authors = await authorsById(posts.map((p) => p.authorId));
  const voted = viewer
    ? new Set((await Vote.find({ userId: viewer._id, targetId: { $in: posts.map((p) => p._id) } }).select("targetId").lean()).map((v) => String(v.targetId)))
    : new Set();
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
  const authors = await authorsById(comments.map((c) => c.authorId));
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
