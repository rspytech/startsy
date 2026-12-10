// Builds the web server: shared middleware (CORS, JSON/form parsing, cookies, sessions),
// the real-time chat connection (Socket.IO), and which URL prefix goes to which route file.
// Example: everything starting with /posts is handled by routes/post.routes.js.
// The full list of endpoints is in CLAUDE.md, section 8.

import express from "express";
import http from "http";
import { configureSocketIO } from "./socket/socketIo.js";
import cors from "cors";
import cookieParser from "cookie-parser";
import bodyParser from "body-parser";
import cookieSession from "cookie-session";
import compression from "compression";
import helmet from "helmet";
import { corsOrigin, strictLimiter, generalLimiter, accountLimiter, sanitizeInput, hidePrivateFields, errorHandler } from "./middleware/security.middleware.js";
import crypto from "crypto";

import authRoute from "./routes/auth.routes.js";
import investorRoute from "./routes/investor.routes.js";
import founderRoute from "./routes/founder.routes.js";
import communityMemberRoute from "./routes/communityMember.routes.js";
import postRoute from "./routes/post.routes.js";
import chatRoute from "./routes/chat.routes.js";
import googleAuthRoute from "./routes/google.auth.routes.js";
import connectionsRoute from "./routes/connection.routes.js";
import adminRoute from "./routes/admin.routes.js";
import notificationRoute from "./routes/notifications.routes.js";
import groupChatRoute from "./routes/groupChat.routes.js";
import healthRoute from "./routes/health.routes.js";
import reportRoute from "./routes/report.routes.js";
import TestRoute from "./routes/test.route.js";

const app = express();
const server = http.createServer(app); // Create the HTTP server
configureSocketIO(server); // Configure Socket.IO with the server

// Middleware
app.set("trust proxy", 1); // Render sits in front: use the visitor's real IP for rate limits
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })); // security headers
app.use(compression()); // gzip responses: the feed downloads about 5x smaller on mobile data
app.use(
    cors({
        origin: corsOrigin, // only startsy.in and local dev from browsers; the app sends no Origin
    })
);
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(sanitizeInput); // drop "$..." and dotted keys from user input (NoSQL injection)
app.use(hidePrivateFields); // no passwords, tokens, PAN details, push tokens or other people's contact details in answers
app.use(generalLimiter);
app.use(
    ["/api/authenticate", "/api/register", "/api/checkemail", "/api/checkCurrentPassword", "/api/changePassword",
     "/api/sendOtp", "/api/verifyOtp", "/api/forgotPassword", "/admin/login"],
    strictLimiter
);
app.use(["/api/authenticate", "/api/sendOtp", "/api/verifyOtp", "/api/forgotPassword", "/admin/login"], accountLimiter);
app.get("/", (req, res) => {
    res.send("Hello, World!");
});
app.use(
    cookieSession({
        name: "session",
        // Was a key written in the (public) code. Nothing reads sessions, so a random key per start is enough;
        // set SESSION_KEY to keep sessions across restarts.
        keys: [process.env.SESSION_KEY || crypto.randomBytes(32).toString("hex")],
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
    })
);

// Routes
app.use("/api", authRoute);
app.use("/investor", investorRoute);
app.use("/founder", founderRoute);
app.use("/communityMember", communityMemberRoute);
app.use("/posts", postRoute);
app.use("/chats", chatRoute);
app.use("/auth", googleAuthRoute);
app.use("/connections", connectionsRoute);
app.use("/admin", adminRoute);
app.use("/notification", notificationRoute);
app.use("/groupChat", groupChatRoute);
app.use("/health", healthRoute);
app.use("/report", reportRoute);
app.use("/test", TestRoute);
app.use(errorHandler); // last: answers unexpected errors without internals

export default server; // Export the server instead of starting it here
