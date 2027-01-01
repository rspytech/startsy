// One member's place in startsy world: the startup they run at the moment and what stays with them when it ends. The game itself
// is kept as text: only src/world/engine.js reads it. Written by services/world/games.js, never directly.
import mongoose from "mongoose";

const Any = mongoose.Schema.Types.Mixed, Id = mongoose.Schema.Types.ObjectId;
const worldGameSchema = new mongoose.Schema(
  {
    _id: { type: Id, ref: "WebUser" }, // the member's id
    game: { type: String, default: null }, openedAt: { type: Date, default: null }, // openedAt: the real time of its first second
    rev: { type: Number, default: 0 }, n: { type: Number, default: 0 }, // rev: batches of moves played into it; n: every change of this record
    card: { type: Any, default: null }, books: { type: Any, default: null }, // what others see of it, and what only the owner of startsy sees: services/world/board.js
    me: { type: Any, default: {} }, // reputation, badges, friends, exits: they stay when a new startup begins
    by: { type: Id, default: null }, friends: { type: [Id], default: [] }, // whose invitation they followed, and who followed theirs
    letters: { type: [Any], default: [] }, asked: { type: [Any], default: [] }, // services/world/letters.js
    partners: { type: [Any], default: [] }, sent: { type: [Any], default: [] }, // partners: from before 2026-12-30; sent: what they have offered to whom: services/world/deals.js
    links: { type: [Any], default: [] }, // the deals of the startup they play: who supplies it and whom it supplies: services/world/deals.js
    cheered: { type: Any, default: {} }, invited: { type: Any, default: {} }, got: { type: [String], default: [] }, // got: presents from startsy they had
    rich: { type: Any, default: null }, bid: { type: String, default: null }, // { own, things }: their own account and what they have bought (services/world/board.js), and whose company they would like to buy (firms.js)
    garage: { type: [Any], default: [] }, // the companies they own and don't play at the moment: services/world/garage.js
    boss: { type: Id, default: null }, // a record that isn't a member's: it holds a company whose founder plays another one, for its co-founders
    fund: { type: Any, default: null }, // their last question to the startsy fund
    job: { type: Any, default: null }, // { at, h, since }: the founder they work for and the department they run there. Their own startup sleeps as long
    joins: { type: [Any], default: [] }, offers: { type: [Any], default: [] }, // real builders who have said yes and begin in a moment, and whom they have asked: services/world/crew.js
    venues: { type: Any, default: null }, // what they own in the attractions, { track: their racing team }: services/world/venues.js
    pay: { type: Any, default: null }, // what somebody would like to pay out, and who has agreed: services/world/payouts.js
    market: { type: [Any], default: [] }, // how their cities are split with others who do the same: services/world/market.js
    came: { type: [String], default: [] }, // the real days they played (India's dates), for the owner's "Do they come back?"
    seenAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false, minimize: false },
);
worldGameSchema.index({ seenAt: -1 });
export const WorldGame = mongoose.model("WorldGame", worldGameSchema);
