// startsy world, kept as one record ("main"), so a full save can never be half done. The server works on it in memory
// (services/world/run.js). `people` is the gzipped list of about 5,000 residents; `past` is each company's history;
// `touched` holds what single people learned since the last full save. `seed` never leaves the server: this repo is public,
// and with the seed anybody could work out what everybody wants.
import mongoose from "mongoose";

const Any = mongoose.Schema.Types.Mixed;
const worldSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "main" },
    seed: { type: String, select: false },
    holder: String, // the running server that may save it: during a deploy two run side by side for a minute
    day: Number, startDay: Number, nextAt: Date, pace: Number, paused: Boolean, seenAt: Date,
    dials: Any, basics: Any, events: Any, companies: Any, past: Any, moves: Any, touched: Any,
    people: Buffer, peopleAt: Number, // peopleAt changes when residents are added or removed (the map asks for them again)
    ideas: Any, fund: Any,
  },
  { minimize: false, versionKey: false },
);
export const World = mongoose.model("World", worldSchema);
