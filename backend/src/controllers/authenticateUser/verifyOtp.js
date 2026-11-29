import { Otp } from "../../models/otp.model.js";

export const verifyOtp = async (req, res) => {
    const { email, otp } = req.body;

    if (!email || !otp) return res.status(400).json({ message: "Email and OTP are required" });

    try {
        const otpRecord = await Otp.findOne({ email });

        if (!otpRecord || otpRecord.verifiedAt) {
            return res.status(400).json({ message: "Invalid OTP" });
        }

        if (otpRecord.otp !== otp) {
            // Count wrong guesses; after 5 the code is cancelled and a new one must be requested.
            if (otpRecord.attempts + 1 >= 5) await Otp.deleteOne({ email });
            else await Otp.updateOne({ email }, { $inc: { attempts: 1 } });
            return res.status(400).json({ message: "Invalid OTP" });
        }

        if (new Date() > otpRecord.expiresAt) {
            return res.status(400).json({ message: "OTP expired" });
        }

        // Keep the record, marked verified, so forgotPassword can check the email was really verified.
        await Otp.updateOne({ email }, { $set: { verifiedAt: new Date() } });

        return res.json({ message: "OTP verified successfully" });
    } catch (error) {
        res.status(500).json({ message: "Error verifying OTP", error });
    }
};
