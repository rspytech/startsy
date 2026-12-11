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
    // Limits per email that survive asking for a new code (2026-12-10). The app uses 4-digit codes, so without
    // these someone could keep asking for new codes and guess their way into a password reset.
    failedTotal: { type: Number, default: 0 }, // wrong guesses since the last success or lock
    lockedUntil: { type: Date }, // after 10 wrong guesses: no codes for 24 hours
    lastSentAt: { type: Date },
    sendWindowStart: { type: Date },
    sendCount: { type: Number, default: 0 }, // codes sent since sendWindowStart (max 5 an hour)
});

export const Otp = mongoose.model("Otp", OtpSchema);
