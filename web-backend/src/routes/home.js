// GET /home: everything the Community page shows, in one answer (the website used to send eight requests).
// leaders: the top 3 of the levels game for each role (routes/play.js).
// GET /me/unread: the two numbers on the Messages and Notifications tabs.
// Each part also has its own address, which the Android app uses.
import { Router } from "express";
import { z } from "zod";
import { requireUser } from "../middleware/auth.js";
import { h, query } from "../middleware/validate.js";
import { activeTopics, listPosts, listQuery } from "./posts.js";
import { checklistFor, pinnedFor, suggestedFor, waitingFor } from "./discover.js";
import { unreadNotifications } from "./notifications.js";
import { unreadChats } from "./chats.js";
import { topThree } from "./play.js";

const r = Router();

async function unreadFor(userId) {
  const [notifications, chats] = await Promise.all([unreadNotifications(userId), unreadChats(userId)]);
  return { notifications, chats };
}

r.get("/me/unread", requireUser, h(async (req, res) => res.json(await unreadFor(req.user._id))));

r.get("/home", requireUser, query(listQuery.extend({ checklist: z.enum(["1"]).optional() })), h(async (req, res) => {
  const me = req.user;
  const { checklist: wanted, ...q } = req.q;
  const [feed, pinned, topics, waiting, suggested, unread, checklist, leaders] = await Promise.all([
    listPosts(q, me), pinnedFor(me), activeTopics(), waitingFor(me), suggestedFor(me), unreadFor(me._id), wanted && checklistFor(me), topThree(),
  ]);
  res.json({ feed, pinned, topics, waiting, suggested, unread, checklist, leaders });
}));

export default r;
