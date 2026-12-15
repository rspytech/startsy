// Where the app's server is: the website's server (web-backend), so app and startsy.in share accounts and data.
// For tests on a PC, start Expo with EXPO_PUBLIC_WEB_API_URL=http://<PC address>:5300 (web-backend's test server).
export const SERVER = (process.env.EXPO_PUBLIC_WEB_API_URL || "https://startsy-web.onrender.com").replace(/\/$/, "");
export const API = SERVER + "/web/v1";
export const SITE = "https://startsy.in";
