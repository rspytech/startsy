// Security checks for the 2026-12-10 fixes, run against the REAL server code on a THROWAWAY database
// (in memory, wiped on exit). Never touches the live database, Cloudinary or email.
//
//   node scripts/security-check.mjs        (from backend/; exits 1 if any check fails)
//
// Each check tries one of the attacks that worked before the fixes and expects it to be refused.
import { MongoMemoryServer } from "mongodb-memory-server-core";
import crypto from "node:crypto";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
process.chdir(here); // no .env here, so no live setting can load
const mongo = await MongoMemoryServer.create();
const PORT = 5190 + Math.floor(Math.random() * 500);
Object.assign(process.env, {
    NODE_ENV: "test",
    PORT: String(PORT),
    MONGODB_URI: mongo.getUri().replace(/\/$/, ""),
    DB_NAME: "startsy_security_check",
    ACCESS_TOKEN_SECRET: crypto.randomBytes(32).toString("hex"),
    ACCESS_TOKEN_EXPIRY: "1d",
    REFRESH_TOKEN_SECRET: crypto.randomBytes(32).toString("hex"),
    REFRESH_TOKEN_EXPIRY: "10d",
    AES_KEY: crypto.randomBytes(32).toString("hex"),
    CLOUDINARY_CLOUD_NAME: "test-not-real",
    CLOUDINARY_API_KEY: "test-not-real",
    CLOUDINARY_API_SECRET: "test-not-real",
    EMAIL_USER: "test-not-real@example.invalid",
    EMAIL_PASS: "test-not-real",
    ADMIN_USERNAMES: "testadmin",
});

const mongoose = (await import("mongoose")).default;
const { seed } = await import("./seed-test-data.mjs");
await import("../src/index.js");
await new Promise((ok) => mongoose.connection.once("open", ok));
await seed();
await new Promise((ok) => setTimeout(ok, 300)); // let the server start listening

const { User } = await import("../src/models/user.model.js");
const { Community } = await import("../src/models/community.model.js");
const { Conversation } = await import("../src/models/conversation.model.js");
const { Message } = await import("../src/models/message.model.js");
const { Otp } = await import("../src/models/otp.model.js");

const base = `http://127.0.0.1:${PORT}`;
const call = async (method, url, { token, body } = {}) => {
    const res = await fetch(base + url, {
        method,
        headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try {
        json = JSON.parse(text);
    } catch {}
    return { status: res.status, json, text };
};
const login = async (identifier) => (await call("POST", "/api/authenticate", { body: { identifier, password: "Test@12345" } })).json;

let failed = 0;
const check = (name, ok, detail = "") => {
    if (!ok) failed++;
    console.warn(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? `  (${detail})` : ""}`);
};

const founder = await User.findOne({ userName: "testfounder" });
const investor = await User.findOne({ userName: "testinvestor" });
const member = await User.findOne({ userName: "testmember" });
const F = await login("testfounder");
const M = await login("testmember");

// 1. Admin by capital letters: sign-up must refuse a different-capitals copy of an existing name.
let r = await call("POST", "/api/register", { body: { userName: "TestAdmin", password: "x12345678", role: "Founder" } });
check("sign-up refuses 'TestAdmin' next to 'testadmin'", r.status === 400, `got ${r.status}`);
await User.create({ userName: "TESTADMIN", password: "Test@12345", role: "Admin", email: "imposter@example.invalid" });
const imp = await login("TESTADMIN");
r = await call("GET", "/admin/getUserCounts", { token: imp.accessToken });
check("an account named 'TESTADMIN' is not an admin", r.status === 403, `got ${r.status}`);
r = await call("POST", "/api/register", { body: { userName: "someone_new", password: "x12345678", role: "Admin" } });
check("sign-up refuses the Admin role", r.status === 400, `got ${r.status}`);

// 2. Login checks do not explain why a token failed.
r = await call("GET", "/api/PFP", { token: "not-a-token" });
check("bad token answer has no internal error text", r.status === 401 && !/jwt|malformed|ERROR/i.test(r.text), r.text);
r = await call("GET", "/api/PFP");
check("missing token is refused with 401", r.status === 401, `got ${r.status}`);

// 3. Refresh tokens are stored as fingerprints and still work.
const stored = await User.findById(founder._id).select("+refreshToken").lean();
check("refresh token is stored as a fingerprint", String(stored.refreshToken).startsWith("sha256:"));
r = await call("POST", "/api/refreshToken", { body: { refreshToken: F.refreshToken } });
check("refresh still gives a new access token", r.status === 200 && !!r.json?.accessToken, `got ${r.status}`);

// 4. Other people's private details never come back.
r = await call("GET", `/api/getUsersProfiles/${investor._id}`, { token: F.accessToken });
const leaks = ["notificationToken", "panCardPhoto", "panCard", "contactInfo", "refreshToken", "password", "@example.invalid", "900000000"].filter((k) =>
    r.text.includes(k)
);
check("someone else's profile has no email, phone, PAN or push token", r.status === 200 && leaks.length === 0, `status ${r.status}, found ${leaks}`);
r = await call("GET", `/api/getUsersProfiles/${founder._id}`, { token: F.accessToken });
check("your own profile still shows your email", r.status === 200 && r.text.includes("testfounder@example.invalid"), `status ${r.status}`);
r = await call("GET", "/api/getProfileDetailsForEditProfile", { token: F.accessToken });
check("the edit-profile page still gets your own phone number", r.status === 200 && r.text.includes("9000000000"), `status ${r.status}`);

// 5. Community chats only for members.
const community = await Community.create({ communityName: "Builders", communityAdmin: founder._id, communityMembers: [founder._id], communityRules: "No rules" });
await Conversation.create({ isGroup: true, communityId: community._id, members: [founder._id] });
await Message.create({ senderId: founder._id, groupId: community._id, message: "members-only secret" });
r = await call("GET", `/groupChat/getGroupChatMessage/${community._id}`, { token: M.accessToken });
check("non-member cannot read a community chat (groupChat)", r.status === 404 && !r.text.includes("secret"), `got ${r.status}`);
r = await call("GET", `/chats/getMessage/group/${community._id}`, { token: M.accessToken });
check("non-member cannot read a community chat (chats)", r.status === 404 && !r.text.includes("secret"), `got ${r.status}`);
r = await call("GET", `/groupChat/getGroupChatMessage/${community._id}`, { token: F.accessToken });
check("a member can still read the community chat", r.status === 200 && r.text.includes("secret"), `got ${r.status}`);

// 6. No adding yourself to strangers' chat lists, no accepting requests that were never sent.
r = await call("POST", `/chats/addToChatDirectly/${investor._id}`, { token: M.accessToken });
check("cannot add yourself to a stranger's chat list", r.status === 403, `got ${r.status}`);
r = await call("POST", `/founder/acceptRequest/${member._id}`, { token: F.accessToken });
check("cannot accept a request nobody sent", r.status === 404, `got ${r.status}`);

// 7. Reset codes: wait between codes, and 10 wrong guesses lock the email for a day.
const email = "testmember@example.invalid";
r = await call("POST", "/api/sendOtp", { body: { email } });
const again = await call("POST", "/api/sendOtp", { body: { email } });
check("a second code within 30 seconds is refused", r.status === 200 && again.status === 429, `got ${r.status}/${again.status}`);
const code = (await Otp.findOne({ email }).lean()).otp;
const wrong = code === "1000" ? "1001" : "1000";
for (let i = 0; i < 10; i++) await call("POST", "/api/verifyOtp", { body: { email, otp: wrong } });
r = await call("POST", "/api/verifyOtp", { body: { email, otp: code } });
check("after 10 wrong guesses even the right code is refused", r.status === 400, `got ${r.status}`);
await Otp.updateOne({ email }, { $set: { lastSentAt: new Date(0) } });
r = await call("POST", "/api/sendOtp", { body: { email } });
check("a locked email gets no new codes", r.status === 429, `got ${r.status}`);

// 8. Live chat: without a token nothing happens; with one, the sender is always the token's owner.
const require = createRequire(path.join(here, "../../frontend/package.json"));
let ioc = null;
try {
    ioc = require("socket.io-client");
} catch {}
if (!ioc) console.warn("SKIP  live chat checks (socket.io-client is not installed in ../frontend)");
else {
    const connect = (token) =>
        new Promise((ok) => {
            const s = ioc.io(`${base}/chatScreen`, { transports: ["websocket"], auth: token ? { token } : {} });
            s.on("connect", () => ok(s));
        });
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const anon = await connect(null);
    anon.emit("privateMessage", { senderId: String(investor._id), receiverId: String(member._id), message: "fake" });
    anon.emit("joinGroup", { groupId: String(community._id), userId: String(member._id) });
    await wait(500);
    check("no message can be sent without a login", !(await Message.exists({ message: "fake" })));
    const conv = await Conversation.findOne({ communityId: community._id }).lean();
    check("nobody can join a community chat without a login", !conv.members.some((m) => String(m) === String(member._id)));
    const s = await connect(M.accessToken);
    s.emit("privateMessage", { senderId: String(investor._id), receiverId: String(founder._id), message: "who sent this" });
    s.emit("groupMessage", { senderId: String(founder._id), groupId: String(community._id), message: "intruder" });
    await wait(700);
    const sent = await Message.findOne({ message: "who sent this" }).lean();
    check("a message is always sent as the logged-in person", sent && String(sent.senderId) === String(member._id), sent ? String(sent.senderId) : "not saved");
    check("a non-member cannot write in a community chat", !(await Message.exists({ message: "intruder" })));
    anon.close();
    s.close();
}

console.warn(failed ? `\n${failed} check(s) FAILED` : "\nAll security checks passed");
await mongoose.disconnect().catch(() => {});
await mongo.stop();
process.exit(failed ? 1 : 0);
