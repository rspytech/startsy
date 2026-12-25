// A member's player card in startsy world, made the first time they press Play. `tour`: where the guided tour stands
// (null = not finished yet).
import mongoose from "mongoose";

const worldPlayerSchema = new mongoose.Schema(
  {
    _id: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser" }, // the member's id
    home: { type: Number, required: true }, // the number of their home town in services/world/config.js
    path: { type: String, enum: ["found", "join", "look"], required: true },
    look: { type: String, default: "" }, // what their Dot wears
    tour: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);
export const WorldPlayer = mongoose.model("WorldPlayer", worldPlayerSchema);
