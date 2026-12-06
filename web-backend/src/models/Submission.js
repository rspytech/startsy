// Work handed in for an action item: text (markdown, cleaned) and attachments with their preview cards.
import mongoose from "mongoose";

const submissionSchema = new mongoose.Schema(
  {
    actionItemId: { type: mongoose.Schema.Types.ObjectId, ref: "ActionItem", required: true },
    startupId: { type: mongoose.Schema.Types.ObjectId, ref: "Startup", required: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", required: true },
    body: { type: String, default: "" },
    attachments: {
      type: [{ provider: String, url: String, preview: { title: String, image: String, meta: String }, _id: false }],
      default: [],
    },
    status: { type: String, enum: ["submitted", "changes_requested", "approved"], default: "submitted" },
    reviewComment: { type: String, default: "" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null },
  },
  { timestamps: true }
);
submissionSchema.index({ actionItemId: 1, createdAt: -1 });

export const Submission = mongoose.model("Submission", submissionSchema);
