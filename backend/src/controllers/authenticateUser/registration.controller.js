import { User } from "../../models/user.model.js";
import { fingerprint } from "../../utils/tokens.js";

// Roles a person may pick at sign-up. "Admin" is not one of them: admins come from config/admins.js.
const SIGNUP_ROLES = ["Investor", "Founder", "Freelancer", "CommunityMember", "General", "Job seeker"];
// Usernames are compared ignoring capitals, so nobody can take "RajasChaudhari" next to "rajaschaudhari".
export const IGNORE_CASE = { locale: "en", strength: 2 };

export const registerUser = async (req, res) => {
    try {
        const { userName, password, role } = req.body;

        if (!userName || !password || !role) {
            return res.status(400).json({ message: "Please fill in all fields." });
        }
        if (typeof userName !== "string" || typeof password !== "string" || !SIGNUP_ROLES.includes(role)) {
            return res.status(400).json({ message: "Please fill in all fields." });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ userName }).collation(IGNORE_CASE);
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }

        // Create a new user
        const newUser = new User({
            userName,
            password,
            role,
            refreshToken: "",
        });

        // Save the user to the database
        await newUser.save();

        // Generate tokens
        const refreshToken = newUser.generateRefreshToken();
        const accessToken = newUser.generateAccessToken();

        // Update refreshToken in the database
        await User.updateOne(
            { userName: userName },
            { $set: { refreshToken: fingerprint(refreshToken) } }, // only a fingerprint is stored
            { upsert: false }
        );

        // Respond with Bearer tokens
        res.status(201).json({
            message: "User registered successfully",
            accessToken: `Bearer ${accessToken}`,
            refreshToken,
        });
    } catch (error) {
        console.error("Error registering user:", error);
        res.status(500).json({ message: "Server error while registering" });
    }
};
