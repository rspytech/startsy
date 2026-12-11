// Login token helpers shared by the login, sign-up, admin login and refresh endpoints and the chat socket.
// Refresh tokens are kept in the database only as a SHA-256 fingerprint, so a database leak does not hand
// out working sessions. Tokens saved before 2026-12-10 were stored as-is and are still accepted until they expire.

import crypto from "crypto";
import jwt from "jsonwebtoken";

export const fingerprint = (token) => "sha256:" + crypto.createHash("sha256").update(String(token)).digest("hex");

export const sameRefreshToken = (stored, token) =>
    typeof stored === "string" && !!stored && (stored === fingerprint(token) || stored === token);

// The user id inside a valid access token, or null.
export const userIdFromAccessToken = (raw) => {
    const token = String(raw || "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return null;
    try {
        return jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, { algorithms: ["HS256"] })._id || null;
    } catch {
        return null;
    }
};
