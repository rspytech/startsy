// The admin Insights page: how people find startsy.in, where they drop out of sign-up, what new members do
// first, which features get used, who comes back, and what goes wrong for them. Visits come from the site's
// own counter (models/Event.js); sign-ups, posts and the rest come straight from the database, so they are
// exact even for the time before the counter existed. Admin accounts are left out everywhere.
import { Event } from "../models/Event.js";
import { WebUser } from "../models/WebUser.js";
import { Post } from "../models/Post.js";
import { Comment } from "../models/Comment.js";
import { Vote } from "../models/Vote.js";
import { Follow } from "../models/Follow.js";
import { Message } from "../models/Message.js";
import { Chat } from "../models/Chat.js";
import { Report } from "../models/Report.js";
import { Startup } from "../models/Startup.js";
import { Submission } from "../models/Submission.js";
import { Link } from "../models/Link.js";
import { WorldGame } from "../models/WorldGame.js";
import { linkStats } from "./links.js";
import { authorCard } from "./shape.js";
import { ADMIN_FILTER } from "../config/admins.js";

const DAY = 864e5;
const IST = 5.5 * 36e5;
export const dayKey = (d) => new Date(new Date(d).getTime() + IST).toISOString().slice(0, 10); // India's calendar day
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null); // one decimal, null when there is nothing to divide by
const median = (xs) => {
  const s = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// "l.instagram.com" → "Instagram". Unknown sites keep their own name; no source at all is "Direct".
const KNOWN = [
  [/(^|\.)instagram\.com$|^ig$|^instagram$/, "Instagram"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$|^linkedin$/, "LinkedIn"],
  [/^t\.co$|(^|\.)twitter\.com$|(^|\.)x\.com$|^twitter$|^x$/, "X (Twitter)"],
  [/(^|\.)whatsapp\.com$|^wa\.me$|^whatsapp$/, "WhatsApp"],
  [/(^|\.)google\.[a-z.]+$|^google$/, "Google"],
  [/(^|\.)bing\.com$|^bing$/, "Bing"],
  [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)facebook\.com$|^fb$|^facebook$/, "Facebook"],
  [/(^|\.)youtube\.com$|^youtu\.be$|^youtube$/, "YouTube"],
  [/(^|\.)reddit\.com$|^reddit$/, "Reddit"],
  [/^(mail\.google\.com|outlook\.live\.com)$|^email$|^newsletter$/, "Email"],
];
export function sourceName(s) {
  const v = String(s || "").toLowerCase().replace(/^www\./, "");
  if (!v) return "Direct";
  for (const [re, name] of KNOWN) if (re.test(v)) return name;
  return v.slice(0, 40);
}

// Buttons marked data-cta on the website. "public" = ways in for visitors, "member" = first steps inside.
const CTA_LABEL = {
  nav_join: ["Top menu: Join", "public"],
  nav_login: ["Top menu: Log in", "public"],
  intro_founder: ["Join as a Founder", "public"],
  intro_builder: ["Join as a Builder", "public"],
  preview_post: ["A post in the preview", "public"],
  preview_join: ["Preview: Join to read and reply", "public"],
  sticky_join: ["Phone bar: Join", "public"],
  sticky_login: ["Phone bar: Log in", "public"],
  end_founder: ["Page end: Join as a Founder", "public"],
  end_builder: ["Page end: Join as a Builder", "public"],
  article_join: ["Article: Join startsy", "public"],
  blog_join: ["Blog: Join and write the first one", "public"],
  header_join: ["Blog header: Join", "public"],
  intro_skip: ["Dot intro: Skip", "public"],
  intro_join: ["Dot intro: Join startsy", "public"],
  intro_open: ["Dot intro: Open startsy (member)", "public"],
  intro_stay: ["Dot intro: Just looking", "public"],
  guide_hide: ["Dot guide: hid Dot", "public"],
  world_play: ["startsy world: Play", "public"],
  game_play: ["Game: started", "public"],
  game_again: ["Game: played again", "public"],
  game_join: ["Game: Join startsy", "public"],
  checklist_intro: ["Checklist: Write intro", "member"],
  checklist_ask: ["Checklist: Ask", "member"],
  checklist_follow: ["Checklist: See suggestions", "member"],
  intro_ending: ["Intro: picked an ending", "member"],
  waiting_reply: ["Waiting for a reply: opened a post", "member"],
  play_start: ["Levels game: started a level", "member"],
  play_next: ["Levels game: next level", "member"],
  play_again: ["Levels game: played again", "member"],
  search_follow: ["Search: followed someone", "member"],
  leaders_play: ["Feed top 3: Play", "member"],
  world_home: ["Community: startsy world", "member"],
  world_visit: ["Profile: startsy world", "member"],
  world_open: ["startsy world: opened a startup", "member"],
  world_guest: ["startsy world: opened a startup without an account", "public"],
  world_save: ["startsy world: Save your startup", "public"],
  world_team: ["startsy world: bought a team", "member"],
  world_race: ["startsy world: started a race", "member"],
  world_invite: ["startsy world: invited a friend", "member"],
  world_posted: ["startsy world: told startsy about their startup", "member"],
  world_friend: ["startsy world: opened Add a friend", "member"],
  world_mate: ["startsy world: opened who plays right now", "member"],
  world_deal: ["startsy world: offered a deal", "member"],
  world_sign: ["startsy world: signed a deal", "member"],
  world_shake: ["startsy world: shook hands on a deal", "member"],
  world_follow: ["startsy world: followed or messaged a founder", "member"],
  world_hire: ["startsy world: looked for a co-founder", "member"],
  world_job: ["startsy world: offered or took a place as co-founder", "member"],
  world_leave: ["startsy world: left a startup or let a co-founder go", "member"],
  world_firm: ["startsy world: offered to buy a company", "member"],
  world_life: ["startsy world: opened Life", "member"],
  world_buy: ["startsy world: bought something", "member"],
  world_take: ["startsy world: took money out", "member"],
  world_over: ["startsy world: started over", "member"],
  world_back: ["startsy world: back to startsy", "member"],
  wait_play: ["While waiting: helped Dot at his stall", "member"],
  wait_again: ["While waiting: played once more", "member"],
};
const SECTION_LABEL = { world: "startsy world", join_buttons: "Join buttons", preview: "Community preview", articles: "Articles", page_end: "End of page" };

// What the admin asked to see: ?days=7|30|90 (until now), or ?from=2026-12-01&to=2026-12-05 (India's calendar days,
// both included; the same day twice = one day, shown hour by hour). Anything else is the last 30 days.
export function parseRange(q, now = new Date()) {
  if (!q.from && !q.to) return { days: [7, 30, 90].includes(Number(q.days)) ? Number(q.days) : 30, now };
  const midnight = (s) => {
    const d = /^\d{4}-\d{2}-\d{2}$/.test(String(s)) ? new Date(`${s}T00:00:00+05:30`) : null;
    return d && !Number.isNaN(+d) && dayKey(d) === s ? d : null;
  };
  const from = midnight(q.from);
  const last = midnight(q.to || q.from);
  if (!from || !last) return { error: "Pick a valid date." };
  if (last < from) return { error: "The first day must be before the last day." };
  if (from > now) return { error: "That day hasn't happened yet." };
  const days = Math.round((last - from) / DAY) + 1;
  if (days > 92) return { error: "Pick 92 days or fewer." };
  return { days, from, to: new Date(Math.min(+last + DAY, +now)), now };
}

export async function buildInsights({ days = 30, now = new Date(), from: pickedFrom, to: pickedTo } = {}) {
  const to = new Date(pickedTo || now);
  const from = pickedFrom || new Date(to - days * DAY);
  const inRange = { $gte: from, $lt: to };
  // The same stretch just before. For a day that is still going on: the same hours of the day before.
  const inPrev = { $gte: new Date(from - days * DAY), $lt: new Date(to - days * DAY) };
  const hourly = !!pickedFrom && days === 1;

  const adminIds = (await WebUser.find(ADMIN_FILTER).select("_id").lean()).map((u) => u._id);
  const people = { _id: { $nin: adminIds }, status: { $ne: "deleted" } };
  const notAdmin = { userId: { $nin: adminIds } };
  const authorNotAdmin = { authorId: { $nin: adminIds } };

  // ---------- visitors: one summary per visitor ----------
  const flag = (cond) => ({ $max: { $cond: [cond, 1, 0] } });
  const isEv = (name, extra = []) => ({ $and: [{ $eq: ["$name", name] }, ...extra] });
  const step = (s) => isEv("signup", [{ $eq: ["$props.step", s] }]);
  const visitorRows = await Event.aggregate([
    { $match: { at: inRange, ...notAdmin } },
    { $sort: { visitorId: 1, at: 1 } },
    {
      $group: {
        _id: "$visitorId",
        source: { $first: "$source" },
        device: { $first: "$device" },
        days: { $addToSet: { $dateToString: { format: "%Y-%m-%d", date: "$at", timezone: "Asia/Kolkata" } } },
        users: { $addToSet: "$userId" },
        landing: flag(isEv("view", [{ $eq: ["$path", "/"] }])),
        join: flag({ $or: [isEv("click", [{ $regexMatch: { input: { $ifNull: ["$props.cta", ""] }, regex: /join|founder|builder|preview_post/ } }]), isEv("view", [{ $eq: ["$path", "/signup"] }])] }),
        codeSent: flag(step("code_sent")),
        codeOk: flag(step("code_ok")),
        seenJoin: flag(isEv("feature", [{ $eq: ["$props.section", "join_buttons"] }])),
      },
    },
  ]).allowDiskUse(true);
  const visitors = visitorRows.length;
  const prevVisitors = (await Event.aggregate([{ $match: { at: inPrev, ...notAdmin } }, { $group: { _id: "$visitorId" } }, { $count: "n" }]))[0]?.n || 0;
  const liveNow = (await Event.distinct("visitorId", { at: { $gte: new Date(now - 5 * 60_000) }, ...notAdmin })).length;

  // ---------- members who joined in the period ----------
  const joinedFilter = (range) => ({ ...people, createdAt: range });
  const newUsers = await WebUser.find(joinedFilter(inRange)).select("username roles avatarUrl bio createdAt lastActiveAt").lean();
  const prevSignups = await WebUser.countDocuments(joinedFilter(inPrev));
  const newIds = newUsers.map((u) => u._id);
  const [firstPosts, firstComments, postKinds, follows] = await Promise.all([
    Post.aggregate([{ $match: { authorId: { $in: newIds } } }, { $group: { _id: "$authorId", at: { $min: "$createdAt" } } }]),
    Comment.aggregate([{ $match: { authorId: { $in: newIds } } }, { $group: { _id: "$authorId", at: { $min: "$createdAt" } } }]),
    Post.aggregate([{ $match: { authorId: { $in: newIds }, status: { $ne: "removed" } } }, { $group: { _id: { a: "$authorId", t: "$type" } } }]),
    Follow.aggregate([{ $match: { followerId: { $in: newIds } } }, { $group: { _id: "$followerId", n: { $sum: 1 } } }]),
  ]);
  const firstAt = new Map();
  for (const r of [...firstPosts, ...firstComments]) {
    const k = String(r._id);
    if (!firstAt.has(k) || r.at < firstAt.get(k)) firstAt.set(k, r.at);
  }
  const profiled = newUsers.filter((u) => u.username && u.roles?.length);
  const contributed = newUsers.filter((u) => firstAt.has(String(u._id)));
  const activated = newUsers.filter((u) => firstAt.has(String(u._id)) && firstAt.get(String(u._id)) - u.createdAt <= 7 * DAY);
  const cameBack = newUsers.filter((u) => u.lastActiveAt && u.lastActiveAt - u.createdAt >= DAY);
  const prevNew = await WebUser.find(joinedFilter(inPrev)).select("createdAt").lean();
  const prevFirst = await Post.aggregate([{ $match: { authorId: { $in: prevNew.map((u) => u._id) } } }, { $group: { _id: "$authorId", at: { $min: "$createdAt" } } }]);
  const prevActivated = prevFirst.filter((r) => r.at - prevNew.find((u) => String(u._id) === String(r._id)).createdAt <= 7 * DAY).length;

  // ---------- funnel ----------
  const count = (k) => visitorRows.filter((v) => v[k]).length;
  const funnel = [
    { key: "visited", label: "Visited startsy.in", n: visitors, from: "counter" },
    { key: "landing", label: "Opened the home page", n: count("landing"), from: "counter" },
    { key: "join", label: "Pressed Join or opened sign-up", n: count("join"), from: "counter" },
    { key: "code_sent", label: "Asked for an email code", n: count("codeSent"), from: "counter" },
    { key: "code_ok", label: "Confirmed their email", n: count("codeOk"), from: "counter" },
    { key: "account", label: "Created an account", n: newUsers.length, from: "database" },
    { key: "profile", label: "Finished their profile", n: profiled.length, from: "database" },
    { key: "contributed", label: "Posted or commented", n: contributed.length, from: "database" },
    { key: "returned", label: "Came back another day", n: cameBack.length, from: "database" },
  ].map((s, i, all) => ({ ...s, ofPrevious: i ? pct(s.n, all[i - 1].n) : null, ofVisitors: pct(s.n, visitors) }));

  // ---------- daily ----------
  const dayList = [];
  if (pickedFrom) for (let t = +from; t < +to; t += DAY) dayList.push(dayKey(t));
  else for (let t = from.getTime() + DAY; t <= to.getTime() + 1; t += DAY) dayList.push(dayKey(t - 1));
  const uniqDays = [...new Set(dayList)];
  const byDay = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.n]));
  const dayGroup = (field) => ({ $dateToString: { format: "%Y-%m-%d", date: field, timezone: "Asia/Kolkata" } });
  const [dVisitors, dMembers, dSignups, dPosts] = await Promise.all([
    Event.aggregate([{ $match: { at: inRange, ...notAdmin } }, { $group: { _id: dayGroup("$at"), v: { $addToSet: "$visitorId" } } }, { $project: { n: { $size: "$v" } } }]),
    Event.aggregate([{ $match: { at: inRange, userId: { $ne: null, $nin: adminIds } } }, { $group: { _id: dayGroup("$at"), v: { $addToSet: "$userId" } } }, { $project: { n: { $size: "$v" } } }]),
    WebUser.aggregate([{ $match: joinedFilter(inRange) }, { $group: { _id: dayGroup("$createdAt"), n: { $sum: 1 } } }]),
    Post.aggregate([{ $match: { createdAt: inRange, ...authorNotAdmin } }, { $group: { _id: dayGroup("$createdAt"), n: { $sum: 1 } } }]),
  ]);
  const [mv, mm, ms, mp] = [byDay(dVisitors), byDay(dMembers), byDay(dSignups), byDay(dPosts)];
  const daily = uniqDays.map((d) => ({ date: d, visitors: mv[d] || 0, signups: ms[d] || 0, activeMembers: mm[d] || 0, posts: mp[d] || 0 }));

  // ---------- where visitors come from ----------
  const newIdSet = new Set(newIds.map(String));
  const sources = new Map();
  for (const v of visitorRows) {
    const name = sourceName(v.source);
    const s = sources.get(name) || { source: name, visitors: 0, signups: 0 };
    s.visitors++;
    if (v.users.some((u) => u && newIdSet.has(String(u)))) s.signups++;
    sources.set(name, s);
  }
  const sourceList = [...sources.values()].map((s) => ({ ...s, conversion: pct(s.signups, s.visitors) })).sort((a, b) => b.visitors - a.visitors).slice(0, 12);
  const devices = { phone: 0, tablet: 0, desktop: 0 };
  for (const v of visitorRows) if (v.device in devices) devices[v.device]++;

  // ---------- landing page ----------
  const landingVisitors = count("landing");
  const [sectionRows, ctaRows, leaveRows, viewRows, errorRows] = await Promise.all([
    Event.aggregate([{ $match: { at: inRange, name: "feature", "props.name": "seen", ...notAdmin } }, { $group: { _id: { s: "$props.section", d: "$device" }, v: { $addToSet: "$visitorId" } } }, { $project: { n: { $size: "$v" } } }]),
    Event.aggregate([{ $match: { at: inRange, name: "click", ...notAdmin } }, { $group: { _id: "$props.cta", clicks: { $sum: 1 }, v: { $addToSet: "$visitorId" } } }, { $project: { clicks: 1, n: { $size: "$v" } } }, { $sort: { clicks: -1 } }, { $limit: 30 }]),
    Event.aggregate([{ $match: { at: inRange, name: "leave", ...notAdmin } }, { $group: { _id: "$path", ms: { $firstN: { n: 2000, input: "$props.ms" } } } }]),
    Event.aggregate([{ $match: { at: inRange, name: "view", ...notAdmin } }, { $group: { _id: "$path", views: { $sum: 1 }, v: { $addToSet: "$visitorId" } } }, { $project: { views: 1, n: { $size: "$v" } } }, { $sort: { views: -1 } }, { $limit: 20 }]),
    Event.aggregate([{ $match: { at: inRange, name: "error", ...notAdmin } }, { $group: { _id: "$props.message", n: { $sum: 1 }, v: { $addToSet: "$visitorId" }, paths: { $addToSet: "$path" }, last: { $max: "$at" } } }, { $project: { n: 1, people: { $size: "$v" }, paths: { $slice: ["$paths", 3] }, last: 1 } }, { $sort: { n: -1 } }, { $limit: 10 }]),
  ]);
  const landingByDevice = (dev) => visitorRows.filter((v) => v.landing && (!dev || v.device === dev)).length;
  const sectionSeen = (section, dev) => sectionRows.filter((r) => r._id.s === section && (!dev || r._id.d === dev)).reduce((a, r) => a + r.n, 0);
  const timeByPath = new Map(leaveRows.map((r) => [r._id, median(r.ms) ]));
  const landing = {
    visitors: landingVisitors,
    medianSeconds: timeByPath.get("/") != null ? Math.round(timeByPath.get("/") / 1000) : null,
    sections: Object.keys(SECTION_LABEL).map((k) => ({
      key: k,
      label: SECTION_LABEL[k],
      all: pct(sectionSeen(k), landingVisitors),
      phone: pct(sectionSeen(k, "phone"), landingByDevice("phone")),
      desktop: pct(sectionSeen(k, "desktop") + sectionSeen(k, "tablet"), landingByDevice("desktop") + landingByDevice("tablet")),
    })),
  };
  const ctas = ctaRows.filter((r) => r._id).map((r) => ({ cta: r._id, label: CTA_LABEL[r._id]?.[0] || r._id, area: CTA_LABEL[r._id]?.[1] || "public", clicks: r.clicks, people: r.n }));
  const pages = viewRows.map((r) => ({ path: r._id, views: r.views, visitors: r.n, medianSeconds: timeByPath.get(r._id) != null ? Math.round(timeByPath.get(r._id) / 1000) : null }));
  const problems = errorRows.filter((r) => r._id).map((r) => ({ message: r._id, times: r.n, people: r.people, pages: r.paths, last: r.last }));

  // ---------- first steps of new members ----------
  const kinds = new Set(postKinds.map((r) => `${r._id.a}|${r._id.t}`));
  const followN = new Map(follows.map((r) => [String(r._id), r.n]));
  const firstSteps = profiled.length
    ? [
        ["Added a photo or a bio", (u) => !!(u.avatarUrl || u.bio)],
        ["Wrote a post (their intro)", (u) => kinds.has(`${u._id}|post`)],
        ["Followed 3 people", (u) => (followN.get(String(u._id)) || 0) >= 3],
        ["Asked a question", (u) => kinds.has(`${u._id}|question`)],
      ].map(([label, test]) => ({ label, n: profiled.filter(test).length, share: pct(profiled.filter(test).length, profiled.length) }))
    : [];

  // ---------- what members do ----------
  const countBoth = async (Model, filter, field = "createdAt") => {
    const [a, b] = await Promise.all([Model.countDocuments({ ...filter, [field]: inRange }), Model.countDocuments({ ...filter, [field]: inPrev })]);
    return { n: a, prev: b };
  };
  const feature = async (label, Model, filter, field) => ({ label, ...(await countBoth(Model, filter, field)) });
  const activeMembers = await WebUser.countDocuments({ ...people, lastActiveAt: { $gte: from } });
  const features = await Promise.all([
    feature("Posts", Post, { type: "post", ...authorNotAdmin }),
    feature("Questions", Post, { type: "question", ...authorNotAdmin }),
    feature("Articles", Post, { type: "article", ...authorNotAdmin }),
    feature("Comments and replies", Comment, authorNotAdmin),
    feature("Upvotes", Vote, notAdmin),
    feature("Follows", Follow, { followerId: { $nin: adminIds } }),
    feature("Chat messages", Message, { kind: "text", senderId: { $nin: adminIds } }),
    feature("Group chats started", Chat, { type: "group" }),
    feature("HQs set up", Startup, { ownerId: { $nin: adminIds } }),
    feature("HQ work shipped", Submission, { status: "approved" }, "updatedAt"),
    feature("startsy world: new players", WorldGame, { _id: { $nin: adminIds }, openedAt: { $ne: null }, boss: null }),
    feature("Reports", Report, {}),
  ]);
  for (const f of features) f.perActiveMember = activeMembers ? Math.round((f.n / activeMembers) * 10) / 10 : null;
  // People who opened the post box, and how many of them went on to post (low = the box puts people off).
  const openers = await Event.distinct("userId", { at: inRange, name: "feature", "props.name": "composer_open", userId: { $ne: null, $nin: adminIds } });
  const postedAmong = openers.length ? (await Post.distinct("authorId", { createdAt: inRange, authorId: { $in: openers } })).length : 0;
  const composer = { opened: openers.length, posted: postedAmong, share: pct(postedAmong, openers.length) };

  // ---------- retention: of the people who joined in a week, how many were active in the weeks after ----------
  const cohortStart = new Date(to - 8 * 7 * DAY);
  const cohortUsers = await WebUser.find({ ...people, createdAt: { $gte: cohortStart, $lt: to } }).select("createdAt").lean();
  const cIds = cohortUsers.map((u) => u._id);
  const activity = new Map(cIds.map((id) => [String(id), []]));
  const addAt = (rows, key) => rows.forEach((r) => activity.get(String(r[key]))?.push(r.at));
  const [evAct, postAct, comAct, msgAct] = await Promise.all([
    Event.aggregate([{ $match: { userId: { $in: cIds }, at: { $gte: cohortStart } } }, { $group: { _id: { u: "$userId", d: dayGroup("$at") }, at: { $min: "$at" } } }, { $project: { u: "$_id.u", at: 1 } }]),
    Post.find({ authorId: { $in: cIds }, createdAt: { $gte: cohortStart } }).select("authorId createdAt").lean(),
    Comment.find({ authorId: { $in: cIds }, createdAt: { $gte: cohortStart } }).select("authorId createdAt").lean(),
    Message.find({ senderId: { $in: cIds }, createdAt: { $gte: cohortStart } }).select("senderId createdAt").limit(20000).lean(),
  ]);
  addAt(evAct, "u");
  addAt(postAct.map((p) => ({ authorId: p.authorId, at: p.createdAt })), "authorId");
  addAt(comAct.map((p) => ({ authorId: p.authorId, at: p.createdAt })), "authorId");
  addAt(msgAct.map((m) => ({ senderId: m.senderId, at: m.createdAt })), "senderId");
  const retention = [];
  for (let k = 7; k >= 0; k--) {
    const start = new Date(to - (k + 1) * 7 * DAY);
    const end = new Date(to - k * 7 * DAY);
    const cohort = cohortUsers.filter((u) => u.createdAt >= start && u.createdAt < end);
    const weeks = [];
    for (let w = 1; w <= 4; w++) {
      if (end.getTime() + w * 7 * DAY > to.getTime()) break; // that week has not fully happened for everyone yet
      const active = cohort.filter((u) => (activity.get(String(u._id)) || []).some((at) => at - u.createdAt >= w * 7 * DAY && at - u.createdAt < (w + 1) * 7 * DAY)).length;
      weeks.push(pct(active, cohort.length));
    }
    retention.push({ week: dayKey(start), joined: cohort.length, weeks });
  }

  // ---------- content that worked, and content waiting for a reply ----------
  const [topRows, unanswered, members, byRole, openReports] = await Promise.all([
    Post.find({ status: "visible", createdAt: inRange }).sort({ commentCount: -1, upvoteCount: -1 }).limit(5).select("type title body commentCount upvoteCount anonymous authorId createdAt").lean(),
    Post.find({ status: "visible", type: { $in: ["question", "post"] }, commentCount: 0, createdAt: { $gte: new Date(to - 14 * DAY) }, ...authorNotAdmin }).sort({ createdAt: -1 }).limit(8).select("type title body createdAt authorId").lean(),
    WebUser.countDocuments(people),
    WebUser.aggregate([{ $match: people }, { $unwind: "$roles" }, { $group: { _id: "$roles", n: { $sum: 1 } } }]),
    Report.countDocuments({ status: "open" }),
  ]);
  const excerpt = (p) => String(p.title || p.body || "A photo").replace(/[#>*`_~[\]()!]/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
  const topPosts = topRows.map((p) => ({ id: String(p._id), type: p.type, text: excerpt(p), comments: p.commentCount, upvotes: p.upvoteCount }));
  const waiting = unanswered.map((p) => ({ id: String(p._id), type: p.type, text: excerpt(p), createdAt: p.createdAt }));

  const headline = {
    visitors: { n: visitors, prev: prevVisitors },
    signups: { n: newUsers.length, prev: prevSignups },
    conversion: { n: pct(newUsers.length, visitors), prev: pct(prevSignups, prevVisitors) },
    activated: { n: pct(activated.length, newUsers.length), prev: pct(prevActivated, prevNew.length), count: activated.length },
    activeMembers: { n: activeMembers },
    members: { n: members, founders: byRole.find((r) => r._id === "founder")?.n || 0, builders: byRole.find((r) => r._id === "builder")?.n || 0 },
    liveNow,
    openReports,
  };

  const dash = await buildDashboard({ inRange, inPrev, from, to, uniqDays, hourly, adminIds, people, notAdmin, joined: newUsers.length, prevJoined: prevSignups });

  // ---------- the links made in Admin -> Links ----------
  const made = await Link.find().select("name source campaign").lean();
  const perLink = await linkStats(made.map((l) => l.campaign), inRange, ALL_WAYS_IN, adminIds);
  const links = made.map((l) => ({ id: String(l._id), name: l.name, source: l.source, ...perLink.get(l.campaign) })).filter((l) => l.visitors).sort((a, b) => b.visitors - a.visitors).slice(0, 12);

  const data = { range: { days, from, to, hourly }, headline, daily, funnel, sources: sourceList, links, devices, landing, ctas, pages, firstSteps, features, composer, retention, topPosts, waiting, problems, dash };
  data.notes = notesFrom(data);
  return data;
}

// ---------- the dashboard: home page opened, scrolled to the end, Join / Log in pressed, members, active members ----------
// Which buttons count as which way in (people are counted once per group, however often they press).
export const WAY_IN = {
  founder: ["intro_founder", "end_founder"],
  builder: ["intro_builder", "end_builder"],
  join: ["nav_join", "sticky_join", "preview_join", "article_join", "blog_join", "header_join", "intro_join", "game_join", "world_play", "world_save"],
  login: ["nav_login", "sticky_login"],
};
const ALL_WAYS_IN = Object.values(WAY_IN).flat();

async function buildDashboard({ inRange, inPrev, to, uniqDays, hourly, adminIds, people, notAdmin, joined, prevJoined }) {
  // One point per day, or per hour ("00" to "23") when a single day was picked.
  const format = hourly ? "%H" : "%Y-%m-%d";
  const slots = hourly ? Array.from({ length: Math.ceil((to - inRange.$gte) / 36e5) }, (_, i) => String(i).padStart(2, "0")) : uniqDays;
  const cta = (list) => ({ $and: [{ $eq: ["$name", "click"] }, { $in: [{ $ifNull: ["$props.cta", ""] }, list] }] });
  const flags = {
    opened: { $max: { $cond: [{ $and: [{ $eq: ["$name", "view"] }, { $eq: ["$path", "/"] }] }, 1, 0] } },
    bottom: { $max: { $cond: [{ $and: [{ $eq: ["$name", "feature"] }, { $eq: ["$props.section", "page_end"] }] }, 1, 0] } },
    pressed: { $max: { $cond: [cta(ALL_WAYS_IN), 1, 0] } },
    downloaded: { $max: { $cond: [{ $eq: ["$name", "download"] }, 1, 0] } }, // pressed "Download the Android app"
    ...Object.fromEntries(Object.entries(WAY_IN).map(([k, list]) => [k, { $max: { $cond: [cta(list), 1, 0] } }])),
  };
  const sums = Object.fromEntries(Object.keys(flags).map((k) => [k, { $sum: `$${k}` }]));
  const day = { $dateToString: { format, date: "$at", timezone: "Asia/Kolkata" } };
  const visits = (range) => Event.aggregate([
    { $match: { at: range, ...notAdmin } },
    { $group: { _id: "$visitorId", ...flags } },
    { $group: { _id: null, visitors: { $sum: 1 }, ...sums } },
  ]).then((r) => r[0] || { visitors: 0, ...Object.fromEntries(Object.keys(flags).map((k) => [k, 0])) });
  const visitsByDay = Event.aggregate([
    { $match: { at: inRange, ...notAdmin } },
    { $group: { _id: { d: day, v: "$visitorId" }, ...flags } },
    { $group: { _id: "$_id.d", ...sums } },
  ]);

  // An active member did at least one thing: posted, commented, upvoted, followed, sent a message, did HQ work or played startsy world.
  const ACTIONS = [
    ["posted", Post, "authorId", {}],
    ["commented", Comment, "authorId", {}],
    ["upvoted", Vote, "userId", {}],
    ["followed", Follow, "followerId", {}],
    ["messaged", Message, "senderId", { kind: "text" }],
    ["hq", Submission, "authorId", {}],
    ["world"], // days played: models/WorldGame.js, `came`
  ];
  const players = (range) => WorldGame.aggregate([ // for a single day all of it counts for the hour of the last look
    { $match: { _id: { $nin: adminIds }, came: { $elemMatch: { $gte: dayKey(range.$gte), $lte: dayKey(range.$lt - 1) } } } },
    ...(hourly ? [{ $project: { d: { $dateToString: { format, date: "$seenAt", timezone: "Asia/Kolkata" } } } }] : [{ $unwind: "$came" }, { $match: { came: { $gte: dayKey(range.$gte), $lte: dayKey(range.$lt - 1) } } }, { $project: { d: "$came" } }]),
    { $group: { _id: { u: "$_id", d: "$d" }, n: { $sum: 1 } } },
  ]);
  const doers = (range) => Promise.all(ACTIONS.map(([, Model, field, extra]) =>
    !Model ? players(range) : Model.aggregate([
      { $match: { ...extra, createdAt: range, [field]: { $ne: null, $nin: adminIds } } },
      { $group: { _id: { u: `$${field}`, d: { $dateToString: { format, date: "$createdAt", timezone: "Asia/Kolkata" } } }, n: { $sum: 1 } } },
    ])));
  const downloads = (range) => Event.countDocuments({ name: "download", at: range });
  const [now, prev, byDay, nowDoers, prevDoers, members, roleRows, times, prevTimes] = await Promise.all([
    visits(inRange), visits(inPrev), visitsByDay, doers(inRange), doers(inPrev),
    WebUser.countDocuments({ ...people, createdAt: { $lt: to } }),
    WebUser.aggregate([{ $match: { ...people, createdAt: { $lt: to }, "roles.0": { $exists: true } } }, { $group: { _id: { f: { $in: ["founder", "$roles"] }, b: { $in: ["builder", "$roles"] } }, n: { $sum: 1 } } }]),
    downloads(inRange), downloads(inPrev),
  ]);
  const people_ = (rows) => new Set(rows.flat().map((r) => String(r._id.u)));
  const activeDays = new Map();
  for (const r of nowDoers.flat()) {
    const set = activeDays.get(r._id.d) || new Set();
    set.add(String(r._id.u));
    activeDays.set(r._id.d, set);
  }
  // Who did something, and what: the busiest 50 members first.
  const perMember = new Map();
  nowDoers.forEach((rows, i) => rows.forEach((r) => {
    const m = perMember.get(String(r._id.u)) || { total: 0, did: {} };
    m.did[ACTIONS[i][0]] = (m.did[ACTIONS[i][0]] || 0) + r.n;
    m.total += r.n;
    perMember.set(String(r._id.u), m);
  }));
  const busiest = [...perMember].sort((a, b) => b[1].total - a[1].total).slice(0, 50);
  const cards = new Map((await WebUser.find({ _id: { $in: busiest.map(([id]) => id) } }).select("username name avatarUrl roles levels").lean()).map((u) => [String(u._id), authorCard(u)]));
  const who = busiest.filter(([id]) => cards.has(id)).map(([id, m]) => ({ ...cards.get(id), ...m }));
  const role = (f, b) => roleRows.find((r) => r._id.f === f && r._id.b === b)?.n || 0;
  const vd = Object.fromEntries(byDay.map((r) => [r._id, r]));
  return {
    visitors: { n: now.visitors, prev: prev.visitors },
    opened: { n: now.opened, prev: prev.opened },
    bottom: { n: now.bottom, prev: prev.bottom },
    pressed: { n: now.pressed, prev: prev.pressed },
    downloads: { n: now.downloaded, prev: prev.downloaded, times, prevTimes },
    joined: { n: joined, prev: prevJoined },
    waysIn: Object.keys(WAY_IN).map((k) => ({ key: k, n: now[k] })),
    members: { n: members, founder: role(true, false), builder: role(false, true), both: role(true, true), noRole: members - role(true, false) - role(false, true) - role(true, true) },
    active: { n: people_(nowDoers).size, prev: people_(prevDoers).size },
    activeBy: ACTIONS.map(([k], i) => ({ key: k, n: new Set(nowDoers[i].map((r) => String(r._id.u))).size })),
    who,
    daily: slots.map((d) => ({ date: d, opened: vd[d]?.opened || 0, bottom: vd[d]?.bottom || 0, pressed: vd[d]?.pressed || 0, downloaded: vd[d]?.downloaded || 0, active: activeDays.get(d)?.size || 0 })),
  };
}

// Plain-English notes from the numbers, so the page says what to look at first. Rules only, nothing invented:
// each note quotes the figures it is based on and stays quiet when there is too little data.
export function notesFrom(d) {
  const notes = [];
  const join = d.landing.sections.find((s) => s.key === "join_buttons");
  if (d.landing.visitors >= 20 && join?.all != null && join.all < 60)
    notes.push(`Only ${join.all}% of people who open the home page scroll far enough to see the Join buttons${join.phone != null ? ` (${join.phone}% on phones)` : ""}. The top-menu Join and the phone Join bar are the main way in for everyone else.`);
  const steps = d.funnel.filter((s, i) => i > 0 && d.funnel[i - 1].n >= 10 && s.ofPrevious != null);
  const worst = steps.sort((a, b) => a.ofPrevious - b.ofPrevious)[0];
  if (worst && worst.ofPrevious < 70) {
    const before = d.funnel[d.funnel.findIndex((s) => s.key === worst.key) - 1];
    notes.push(`The biggest drop is between "${before.label}" and "${worst.label}": ${Math.round(100 - worst.ofPrevious)}% stop there (${before.n} → ${worst.n}).`);
  }
  if (d.headline.signups.n >= 5 && d.headline.activated.n != null && d.headline.activated.n < 50)
    notes.push(`${d.headline.activated.n}% of new members posted or commented in their first week. Members who never post rarely come back, so the first post matters most.`);
  if (d.composer.opened >= 10 && d.composer.share < 60) notes.push(`${d.composer.opened} members opened the post box but only ${d.composer.posted} (${d.composer.share}%) went on to post.`);
  if (d.waiting.length) notes.push(`${d.waiting.length} recent post${d.waiting.length === 1 ? "" : "s"} or question${d.waiting.length === 1 ? " has" : "s have"} no reply yet. A reply from you in the first hours makes a new member far more likely to stay.`);
  const top = d.sources.filter((s) => s.source !== "Direct")[0];
  if (top && top.visitors >= 10) notes.push(`${top.source} sends the most visitors from other sites (${top.visitors}); ${top.conversion ?? 0}% of them signed up.`);
  const all = d.devices.phone + d.devices.tablet + d.devices.desktop;
  if (all >= 20) notes.push(`${Math.round((d.devices.phone / all) * 100)}% of visitors are on phones. Check every change at phone size first.`);
  if (d.problems[0]?.times >= 5) notes.push(`The message people saw most often was "${d.problems[0].message}" (${d.problems[0].times} times, ${d.problems[0].people} people).`);
  return notes;
}
