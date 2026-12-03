// A Community topic (Building, Tech, ...). Admins manage the list.
import mongoose from "mongoose";

const topicSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
});

export const Topic = mongoose.model("Topic", topicSchema);
