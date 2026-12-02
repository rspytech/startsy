// Security guards added in Phase 2 (2026-12-02). All of them leave the Android app unaffected:
// the app sends no Origin header (so CORS does not apply) and its normal use stays far below the limits.
import rateLimit from "express-rate-limit";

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
    keyGenerator: (req) => `${req.ip}|${String(req.body?.identifier || req.body?.email || "").toLowerCase()}`,
    message,
});

// Everything else: a loose ceiling against floods.
export const generalLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: Number(process.env.RATE_LIMIT_PER_MIN) || 600, // the load test raises it on the throwaway server
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message,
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
