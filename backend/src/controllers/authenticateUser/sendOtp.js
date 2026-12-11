import crypto from "crypto";
import { sendEmail } from "../../utils/sendEmail.js";
import { Otp } from "../../models/otp.model.js";

export const OTP_LIMITS = { cooldownMs: 30_000, perHour: 5, maxWrong: 10, lockMs: 24 * 60 * 60_000 };

export const sendOtp = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email || typeof email !== "string") {
            return res.status(400).json({ message: "Email is required." });
        }

        const now = Date.now();
        const rec = await Otp.findOne({ email }).lean();
        if (rec?.lockedUntil && rec.lockedUntil > now) {
            return res.status(429).json({ message: "Too many wrong codes for this email. Try again tomorrow." });
        }
        if (rec?.lastSentAt && now - rec.lastSentAt < OTP_LIMITS.cooldownMs) {
            return res.status(429).json({ message: "A code was just sent. Wait 30 seconds before asking again." });
        }
        const newWindow = !rec?.sendWindowStart || now - rec.sendWindowStart > 60 * 60_000;
        if (!newWindow && (rec.sendCount || 0) >= OTP_LIMITS.perHour) {
            return res.status(429).json({ message: "Too many codes for this email. Try again in an hour." });
        }

        const otp = crypto.randomInt(1000, 10000).toString();
        const expiresAt = new Date(now + 5 * 60000);

        await Otp.findOneAndUpdate(
            { email },
            {
                otp,
                expiresAt,
                attempts: 0,
                lastSentAt: new Date(now),
                ...(newWindow ? { sendWindowStart: new Date(now), sendCount: 1 } : { $inc: { sendCount: 1 } }),
                $unset: { verifiedAt: 1 }, // a new code starts unverified
            },
            { upsert: true, new: true }
        );

        await sendEmail(email, otp);

        return res.json({ message: "OTP sent successfully" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error while sending OTP" });
    }
};
