// Security guards added in Phase 2 (2026-12-02). All of them leave the Android app unaffected:
// the app sends no Origin header (so CORS does not apply) and its normal use stays far below the limits.
import rateLimit from "express-rate-limit";
import { isAdminUser } from "../config/admins.js";

// The visitor's real address. Render sits behind Cloudflare, which sets CF-Connecting-IP (and replaces any
// value a visitor sends); without it every phone could look like the same few proxy addresses.
export const clientIp = (req) => req.headers["cf-connecting-ip"] || req.ip;

// Websites allowed to call this server from a browser. Extra ones (e.g. a staging site) via the
// CORS_ORIGINS setting, comma separated.
export const allowedOrigins = [
    "https://www.startsy.in",
    "https://startsy.in",
    "http://localhost:5173", // website / web app dev server
    "http://localhost:4173", // vite preview
    "http://localhost:8888", // local static preview
    "http://localhost:3005", // admin panel dev
    "http://localhost:3006",
    ...(process.env.CORS_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
];

// No Origin = not a browser (the Android app, curl, Render's health check): allowed.
export const corsOrigin = (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin));

const message = { message: "Too many attempts. Please wait a few minutes and try again." };

// Login, sign-up, OTP and password endpoints: per IP + account, so one shared mobile IP (CGNAT)
// does not lock out everyone behind it.
export const strictLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: (req) => `${clientIp(req)}|${String(req.body?.identifier || req.body?.email || "").toLowerCase()}`,
    message,
});

// Everything else: a loose ceiling against floods.
export const generalLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: Number(process.env.RATE_LIMIT_PER_MIN) || 600, // the load test raises it on the throwaway server
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message,
    keyGenerator: clientIp,
});

// Blocks NoSQL injection: drops object keys that start with "$" or contain "." from user input,
// e.g. {"password": {"$ne": null}}.
const clean = (value) => {
    if (Array.isArray(value)) return value.map(clean);
    if (value && typeof value === "object" && !(value instanceof Date) && !Buffer.isBuffer(value)) {
        for (const key of Object.keys(value)) {
            if (key.startsWith("$") || key.includes(".")) delete value[key];
            else value[key] = clean(value[key]);
        }
    }
    return value;
};
export const sanitizeInput = (req, res, next) => {
    clean(req.body);
    clean(req.params);
    // req.query is a getter in some Express versions; clean its object in place.
    if (req.query) clean(req.query);
    next();
};

// Last-resort error handler: logs the error, answers without internals or stack traces.
export const errorHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error("Unhandled request error:", err?.message || err);
    res.status(status).json({ message: status >= 500 ? "Server error" : err.expose ? err.message : "Bad request" });
};

// Per account, whatever the address: stops guessing one person's password or code from many devices.
// 50 tries an hour is far above normal use (a person who forgets a password tries a handful of times).
export const accountLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 50,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: (req) => !String(req.body?.identifier || req.body?.email || ""),
    keyGenerator: (req) => `account|${String(req.body?.identifier || req.body?.email || "").toLowerCase()}`,
    message,
});

// Fields that never leave the server in an answer (except the login answer's own tokens, at the top level, and
// the admin pages, which need the PAN card photo to verify investors).
const ALWAYS_HIDDEN = new Set(["password", "refreshToken", "accessToken", "notificationToken", "panCard", "panCardPhoto", "hashedPan"]);
const TOP_LEVEL_ALLOWED = new Set(["accessToken", "refreshToken"]);
// Contact details: shown only to their owner (and app admins).
const CONTACT = new Set(["email", "contactInfo"]);
const looksLikePerson = (o) => !!o && typeof o === "object" && ("userName" in o || "user_id" in o || "fullName" in o || "role" in o);
const ownerOf = (o) => String(o.user_id?._id ?? o.user_id ?? o._id);

// Before 2026-12-10 opening any profile returned that person's email, phone, PAN card photo link and push token,
// and the same for everyone in their chat list. This removes those fields from every answer, in one place.
export const hidePrivateFields = (req, res, next) => {
    if (req.path.startsWith("/admin")) return next();
    const json = res.json.bind(res);
    res.json = (body) => {
        if (!body || typeof body !== "object") return json(body);
        const me = req.user ? String(req.user._id) : null;
        const myProfile = req.user?.roleId ? String(req.user.roleId._id ?? req.user.roleId) : null; // in case a profile lacks user_id
        const admin = isAdminUser(req.user);
        let root;
        const text = JSON.stringify(body, function (key, value) {
            if (key === "") return (root = value);
            const top = this === root;
            // Internal error details (database messages, error objects) never go out; the "message" still does.
            if (top && key === "error" && (typeof value !== "string" || res.statusCode >= 500))
                return typeof value === "string" ? "Server error" : undefined;
            if (ALWAYS_HIDDEN.has(key) && !(top && TOP_LEVEL_ALLOWED.has(key))) return undefined;
            if (CONTACT.has(key) && !admin && looksLikePerson(this) && ownerOf(this) !== me && String(this._id) !== myProfile)
                return undefined;
            return value;
        });
        if (!res.get("Content-Type")) res.type("json");
        return res.send(text);
    };
    next();
};
