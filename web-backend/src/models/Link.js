// A trackable link made in Admin -> Links. Visits are matched by `campaign` (utm_campaign), which is unique per link.
import mongoose from "mongoose";

const linkSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    campaign: { type: String, required: true, unique: true },
    source: { type: String, required: true }, // utm_source: where it is posted, e.g. instagram
    medium: { type: String, default: "" }, // utm_medium: the kind of place, e.g. bio
    path: { type: String, default: "/" }, // the page it opens
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null },
  },
  { timestamps: true }
);

export const Link = mongoose.model("Link", linkSchema);
