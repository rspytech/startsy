// A startup in startsy world: who made it, what it is, who works in it and who owns which shares. Its id is the id of its
// company in World.companies, where the money, quality, trust and customers live. `final` keeps the last numbers and the
// five closing lines once it has closed.
import mongoose from "mongoose";
import { forgetOne, lastCache, onWrite, startupCache, workCache } from "../services/cache.js";

const Any = mongoose.Schema.Types.Mixed, Id = mongoose.Schema.Types.ObjectId;
const seatSchema = new mongoose.Schema(
  {
    userId: { type: Id, ref: "WebUser", required: true },
    title: String, pay: Number, granted: Number, // rupees a month; shares promised, earned in 12 monthly parts
    bonus: { type: Number, default: 0 }, // a last month's pay when the founder closed on purpose
    sinceDay: Number, leftDay: { type: Number, default: null },
    real: { founder: { type: Boolean, default: false }, builder: { type: Boolean, default: false } }, // "Make it real": who said yes
  },
  { _id: false },
);
const worldStartupSchema = new mongoose.Schema(
  {
    founderId: { type: Id, ref: "WebUser", required: true },
    name: { type: String, required: true },
    industry: String, listed: { type: String, default: "" }, twist: { type: String, default: "" }, // listed: the idea's name, empty for an own idea
    idea: { type: String, default: "" }, reads: { type: String, default: "" }, // their words, and the world's words for it
    first: { type: Boolean, default: false }, // an own idea that was the first of its kind
    chatId: { type: Id, ref: "Chat", default: null },
    team: { type: [seatSchema], default: [] },
    shares: { total: Number, founder: Number, fund: Number },
    helper: { type: Boolean, default: false },
    status: { type: String, enum: ["open", "closed"], default: "open" },
    openedDay: Number, closedDay: { type: Number, default: null }, closedAt: { type: Date, default: null },
    final: { type: Any, default: null },
    back: { type: [String], default: [] }, // India's dates in the first week on which its founder looked in (Admin -> World)
  },
  { timestamps: true, versionKey: false },
);
worldStartupSchema.index({ founderId: 1, createdAt: -1 });
worldStartupSchema.index({ "team.userId": 1, status: 1 });
worldStartupSchema.index({ status: 1, createdAt: -1 });
onWrite(worldStartupSchema, (q) => { forgetOne(startupCache, q); if (q.founderId) lastCache.forget(String(q.founderId)); else lastCache.clear(); workCache.clear(); });
export const WorldStartup = mongoose.model("WorldStartup", worldStartupSchema);
