// Live updates for chat (Socket.IO). The connection only carries news FROM the server to the browser
// ("new message in chat X"); everything people do (send, delete, add members) goes through the normal
// /web/v1 addresses, with their checks and rate limits. Each signed-in browser joins the room "u:<user id>".
import { Server } from "socket.io";
import { verifyAccess } from "./tokens.js";
import { memberById } from "../middleware/auth.js";
import { unreadCache } from "./cache.js";

const MAX_TABS_PER_PERSON = 10;
let io = null;

export function startLive(httpServer, allowedOrigins) {
  io = new Server(httpServer, {
    path: "/web/v1/live",
    serveClient: false,
    maxHttpBufferSize: 1e4, // browsers never send anything big; this keeps abuse cheap
    cors: { origin: (o, cb) => cb(null, !o || allowedOrigins.includes(o)) },
  });
  // A connection needs a valid website login (the same short token the website uses for /web/v1).
  io.use(async (socket, next) => {
    try {
      const { sub } = verifyAccess(String(socket.handshake.auth?.token || ""));
      const user = await memberById(sub);
      if (!user || user.status !== "active") return next(new Error("Please sign in again."));
      const room = `u:${sub}`;
      if ((io.sockets.adapter.rooms.get(room)?.size || 0) >= MAX_TABS_PER_PERSON) return next(new Error("Too many open tabs."));
      socket.data.userId = sub;
      next();
    } catch {
      next(new Error("Please sign in again."));
    }
  });
  io.on("connection", (socket) => {
    socket.join(`u:${socket.data.userId}`);
    // Browsers have nothing to send; any message from them is ignored.
  });
  return io;
}

// Sends an event to every open tab of these people. Does nothing when live updates are not running.
export function emitTo(userIds, event, data) {
  if (event !== "world") for (const id of userIds) unreadCache.forget(String(id)); // everything else can change the numbers on the tabs
  if (!io) return;
  const rooms = [...new Set(userIds.map((id) => `u:${id}`))];
  if (rooms.length) io.to(rooms).emit(event, data);
}

// The ids of the members who have the app or the website open right now (for GET /public/pulse).
export const liveIds = () => (io ? [...io.sockets.adapter.rooms.keys()].filter((room) => room.startsWith("u:")).map((room) => room.slice(2)) : []);

// Closes every live connection of a person (used when an admin bans them).
export function disconnectUser(userId) {
  io?.in(`u:${userId}`).disconnectSockets(true);
}

export const stopLive = () => io?.close();
