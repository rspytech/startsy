// One conversation of a player with a resident of startsy world, on one real day: what was asked and answered. Together
// they are the founder's notebook, and they say whom a player has met.
import mongoose from "mongoose";

const Id = mongoose.Schema.Types.ObjectId;
const worldTalkSchema = new mongoose.Schema(
  {
    userId: { type: Id, ref: "WebUser", required: true }, startupId: { type: Id, ref: "WorldStartup", default: null },
    personId: { type: Number, required: true }, date: { type: String, required: true }, day: Number, // date: India's date; day: the world's
    lines: { type: [{ _id: false, kind: String, ask: String, say: String, fact: String }], default: [] }, // fact: the short note in the notebook
  },
  { timestamps: true, versionKey: false },
);
worldTalkSchema.index({ userId: 1, personId: 1, date: 1 }, { unique: true });
worldTalkSchema.index({ userId: 1, createdAt: -1 });
export const WorldTalk = mongoose.model("WorldTalk", worldTalkSchema);
