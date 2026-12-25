// GET /home: everything the Community page shows, in one answer (the website used to send eight requests).
// leaders: the top 3 of the levels game for each role (routes/play.js; the Android app shows them).
// world: the card of startsy world on top of the page (routes/world.js), null while the world is being loaded.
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
import { worldCard } from "./world.js";
import { unreadCache } from "../services/cache.js";

const r = Router();

const unreadFor = (userId) => unreadCache.get(String(userId), async () => {
  const [notifications, chats] = await Promise.all([unreadNotifications(userId), unreadChats(userId)]);
  return { notifications, chats };
});

r.get("/me/unread", requireUser, h(async (req, res) => res.json(await unreadFor(req.user._id))));

r.get("/home", requireUser, query(listQuery.extend({ checklist: z.enum(["1"]).optional() })), h(async (req, res) => {
  const me = req.user;
  const { checklist: wanted, ...q } = req.q;
  const [feed, pinned, topics, waiting, suggested, unread, checklist, leaders, world] = await Promise.all([
    listPosts(q, me), pinnedFor(me), activeTopics(), waitingFor(me), suggestedFor(me), unreadFor(me._id), wanted && checklistFor(me), topThree(),
    me.username ? worldCard(me, { wait: false }).catch((e) => (console.error("World card:", e.message), null)) : null, // the game's trouble is never the feed's
  ]);
  res.json({ feed, pinned, topics, waiting, suggested, unread, checklist, leaders, world });
}));

export default r;
