// The record of everything that happened in startsy world: money (with the balance after it), news for all players, the
// owner's changes (with what is needed to undo them) and what people said on the street (deleted after 14 real days).
import mongoose from "mongoose";

const Id = mongoose.Schema.Types.ObjectId;
const worldLineSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["money", "news", "admin", "street"], required: true },
    day: Number, at: { type: Date, default: Date.now },
    startupId: { type: Id, ref: "WorldStartup", default: null }, userId: { type: Id, ref: "WebUser", default: null }, personId: { type: Number, default: null },
    place: { type: Number, default: null }, mood: { type: String, default: "" }, text: String,
    amount: Number, balance: Number, parts: { type: mongoose.Schema.Types.Mixed, default: undefined },
    undo: { type: Buffer, default: undefined }, undone: { type: Boolean, default: undefined },
  },
  { versionKey: false },
);
worldLineSchema.index({ kind: 1, _id: -1 });
worldLineSchema.index({ startupId: 1, kind: 1, _id: -1 });
worldLineSchema.index({ at: 1 }, { expireAfterSeconds: 14 * 86400, partialFilterExpression: { kind: "street" } });
export const WorldLine = mongoose.model("WorldLine", worldLineSchema);
