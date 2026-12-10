// POST /api/refreshToken { refreshToken } -> { accessToken }
// Lets a signed-in client get a fresh access token without the password. The refresh token must be the
// one the server stored at the user's last login (so logging in elsewhere invalidates older ones).
// Added in Phase 2 (2026-12-02); the Android app does not use it.
import jwt from "jsonwebtoken";
import { User } from "../../models/user.model.js";
import { sameRefreshToken } from "../../utils/tokens.js";

export const refreshAccessToken = async (req, res) => {
    const { refreshToken } = req.body || {};
    if (typeof refreshToken !== "string" || !refreshToken) {
        return res.status(400).json({ message: "Refresh token required" });
    }
    try {
        const { _id } = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET, { algorithms: ["HS256"] });
        const user = await User.findById(_id).select("+refreshToken");
        if (!user || !sameRefreshToken(user.refreshToken, refreshToken)) {
            return res.status(401).json({ message: "Session expired. Please log in again." });
        }
        return res.status(200).json({ accessToken: user.generateAccessToken() });
    } catch {
        return res.status(401).json({ message: "Session expired. Please log in again." });
    }
};
