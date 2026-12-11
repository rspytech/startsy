import { Otp } from "../../models/otp.model.js";
import { OTP_LIMITS } from "./sendOtp.js";

export const verifyOtp = async (req, res) => {
    const { email, otp } = req.body;

    if (!email || !otp || typeof email !== "string") return res.status(400).json({ message: "Email and OTP are required" });

    try {
        const otpRecord = await Otp.findOne({ email });

        if (!otpRecord || otpRecord.verifiedAt || (otpRecord.lockedUntil && otpRecord.lockedUntil > new Date())) {
            return res.status(400).json({ message: "Invalid OTP" });
        }

        if (otpRecord.otp !== String(otp)) {
            // After 5 wrong guesses the code is cancelled; after 10 wrong guesses in total (across new codes)
            // the email gets no codes for 24 hours. The record is kept so the count survives a new code.
            const failed = (otpRecord.failedTotal || 0) + 1;
            const update = { $inc: { attempts: 1 }, $set: { failedTotal: failed } };
            if (otpRecord.attempts + 1 >= 5) update.$set.expiresAt = new Date(0);
            if (failed >= OTP_LIMITS.maxWrong) {
                update.$set.lockedUntil = new Date(Date.now() + OTP_LIMITS.lockMs);
                update.$set.failedTotal = 0;
                update.$set.expiresAt = new Date(0);
            }
            await Otp.updateOne({ _id: otpRecord._id }, update);
            return res.status(400).json({ message: "Invalid OTP" });
        }

        if (new Date() > otpRecord.expiresAt) {
            return res.status(400).json({ message: "OTP expired" });
        }

        // Keep the record, marked verified, so forgotPassword can check the email was really verified.
        await Otp.updateOne({ _id: otpRecord._id }, { $set: { verifiedAt: new Date(), failedTotal: 0 } });

        return res.json({ message: "OTP verified successfully" });
    } catch (error) {
        res.status(500).json({ message: "Error verifying OTP" });
    }
};
