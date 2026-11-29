import mongoose from "mongoose";

const OtpSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
    },
    otp: {
        type: String,
        required: true,
    },
    expiresAt: {
        type: Date,
        required: true,
    },
    // Wrong guesses so far; the code is cancelled after 5 (a 4-digit code could otherwise be guessed).
    attempts: {
        type: Number,
        default: 0,
    },
    // When the code was checked successfully; a password reset is allowed for 15 minutes after that.
    verifiedAt: {
        type: Date,
    },
});

export const Otp = mongoose.model("Otp", OtpSchema);
