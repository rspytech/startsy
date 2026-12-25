// A piece of work in startsy world: the founder's own, the paid helper's, or a builder's. The engine runs the move
// (World.moves, same id); the short moments here decide how good the work is (services/world/jobs.js).
import mongoose from "mongoose";

const Any = mongoose.Schema.Types.Mixed, Id = mongoose.Schema.Types.ObjectId;
const worldJobSchema = new mongoose.Schema(
  {
    startupId: { type: Id, ref: "WorldStartup", required: true },
    kind: { type: String, required: true }, title: String,
    byId: { type: Id, ref: "WebUser" }, toId: { type: Id, ref: "WebUser", default: null }, // toId empty = the helper, or open to anyone
    open: { type: Boolean, default: false }, fee: { type: Number, default: 0 },
    money: { type: Number, default: 0 }, days: Number, params: { type: Any, default: {} },
    moments: { type: Any, default: [] }, quality: { type: Number, default: 0.45 },
    status: { type: String, enum: ["offered", "working", "done", "cancelled"], default: "working" },
    startDay: { type: Number, default: null }, endDay: { type: Number, default: null }, result: { type: String, default: "" },
  },
  { timestamps: true, minimize: false, versionKey: false },
);
worldJobSchema.index({ startupId: 1, createdAt: -1 });
worldJobSchema.index({ toId: 1, status: 1 });
worldJobSchema.index({ status: 1, open: 1, createdAt: -1 });
export const WorldJob = mongoose.model("WorldJob", worldJobSchema);
