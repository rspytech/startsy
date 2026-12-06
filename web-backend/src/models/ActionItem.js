// A piece of work in an HQ: To do -> Doing -> In review -> Shipped.
import mongoose from "mongoose";

const actionItemSchema = new mongoose.Schema(
  {
    startupId: { type: mongoose.Schema.Types.ObjectId, ref: "Startup", required: true },
    title: { type: String, required: true },
    brief: { type: String, default: "" },
    assigneeIds: { type: [mongoose.Schema.Types.ObjectId], ref: "WebUser", default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    dueAt: { type: Date, default: null },
    priority: { type: String, enum: ["normal", "high"], default: "normal" },
    status: { type: String, enum: ["todo", "doing", "in_review", "shipped"], default: "todo" },
    week: { type: Number, default: 1 }, // the Build Week it belongs to
    shippedAt: { type: Date, default: null },
    dueNotifiedAt: { type: Date, default: null }, // "due tomorrow" notification sent
  },
  { timestamps: true }
);
actionItemSchema.index({ startupId: 1, status: 1, updatedAt: -1 });
actionItemSchema.index({ startupId: 1, assigneeIds: 1 });
actionItemSchema.index({ dueAt: 1, status: 1 });

export const ActionItem = mongoose.model("ActionItem", actionItemSchema);
