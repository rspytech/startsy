import { User } from "../../models/user.model.js";
import { Otp } from "../../models/otp.model.js";

export const forgotPassword = async (req, res) => {
    try {
        const { password, confirmPassword } = req.body;
        const { email } = req.body;

        if (!password || !confirmPassword) {
            return res.status(400).json({ message: "Please enter both password and confirm password." });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({ message: "Passwords do not match." });
        }

        // The email must have passed the OTP check (verifyOtp) in the last 15 minutes; used once.
        const verified = email
            ? await Otp.findOne({ email, verifiedAt: { $gte: new Date(Date.now() - 15 * 60000) } })
            : null;
        if (!verified) {
            return res.status(403).json({ message: "Please verify the OTP sent to your email first." });
        }

        const user = await User.findOne({ email: email });
        if (!user) {
            return res.status(404).json({ message: "No account found for this email." });
        }

        user.password = password;

        await user.save();
        await Otp.deleteOne({ email });

        return res.status(200).json({
            message: "Password updated successfully",
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to update password." });
    }
};
