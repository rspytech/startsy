// One chat message. kind "system" = a line the site writes itself ("Asha added Ravi").
// A deleted message keeps its row (status "deleted", body emptied) so others see "Message deleted".
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    chatId: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null },
    kind: { type: String, enum: ["text", "system"], default: "text" },
    body: { type: String, default: "" },
    status: { type: String, enum: ["visible", "deleted", "removed"], default: "visible" },
    reportCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);
messageSchema.index({ chatId: 1, _id: -1 });

export const Message = mongoose.model("Message", messageSchema);
