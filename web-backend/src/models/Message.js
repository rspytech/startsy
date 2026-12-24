// One chat message. kind "system" = a line the site writes itself ("Asha added Ravi").
// A deleted message keeps its row (status "deleted", body emptied) so others see "Message deleted".
import mongoose from "mongoose";

const cardSchema = new mongoose.Schema({ type: { type: String, enum: ["job", "result"] }, id: String }, { _id: false, id: false });
const messageSchema = new mongoose.Schema(
  {
    chatId: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "WebUser", default: null },
    kind: { type: String, enum: ["text", "system"], default: "text" },
    body: { type: String, default: "" },
    // A system line from startsy world can carry a card the website draws. `body` says the same in words, for the Android app.
    card: { type: cardSchema, default: undefined },
    status: { type: String, enum: ["visible", "deleted", "removed"], default: "visible" },
    reportCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);
messageSchema.index({ chatId: 1, _id: -1 });

export const Message = mongoose.model("Message", messageSchema);
