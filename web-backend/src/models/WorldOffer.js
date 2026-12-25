// Something one player asks another in startsy world, open for three real days: a seat in the team, a builder who wants to
// join, a supply deal between two startups, money from the fund, or a founder asking the fund.
import mongoose from "mongoose";
import { offerCache, onWrite } from "../services/cache.js";

const Id = mongoose.Schema.Types.ObjectId;
const worldOfferSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["seat", "join", "supply", "money", "ask"], required: true },
    startupId: { type: Id, ref: "WorldStartup", required: true }, // for a supply deal: the startup that buys
    fromId: { type: Id, ref: "WebUser", required: true }, toId: { type: Id, ref: "WebUser", default: null }, // empty = the fund
    title: String, text: { type: String, default: "" }, pay: Number, shares: Number, // shares: % of the company after the grant
    amount: Number, later: { type: { _id: false, amount: Number, customers: Number, byDay: Number }, default: null },
    basic: String, sellerId: { type: Id, ref: "WorldStartup", default: null },
    counterOf: { type: Id, ref: "WorldOffer", default: null },
    status: { type: String, enum: ["open", "accepted", "declined", "countered", "expired", "withdrawn"], default: "open" },
    day: Number, expiresAt: { type: Date, required: true },
  },
  { timestamps: true, versionKey: false },
);
worldOfferSchema.index({ toId: 1, status: 1 });
worldOfferSchema.index({ startupId: 1, status: 1 });
worldOfferSchema.index({ status: 1, expiresAt: 1 });
onWrite(worldOfferSchema, () => offerCache.clear());
export const WorldOffer = mongoose.model("WorldOffer", worldOfferSchema);
