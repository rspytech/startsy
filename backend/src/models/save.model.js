import mongoose from "mongoose";

const saveSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    saveId: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Post",
        },
    ],
});

// Index: lets the database jump straight to matching rows instead of reading the whole collection.
saveSchema.index({ userId: 1 });

export const Save = mongoose.model("Save", saveSchema);
