// Every setting the website's server reads, in one place. Values come from Render's Environment page
// (or web-backend/.env on a PC). Names only here; the values are private.
import "dotenv/config";

const env = {
  port: Number(process.env.PORT) || 5300,
  isTest: process.env.NODE_ENV === "test",
  isProduction: process.env.NODE_ENV === "production",
  mongoUri: process.env.MONGODB_URI, // same MongoDB account as the app...
  dbName: process.env.WEB_DB_NAME || "startsy_web", // ...but its own database
  jwtSecret: process.env.WEB_JWT_SECRET, // generated in Render; never shared with the app's server
  emailUser: process.env.EMAIL_USER,
  emailPass: process.env.EMAIL_PASS,
  brevoApiKey: process.env.BREVO_API_KEY, // sends the code emails on Render (see services/mail.js)
  brevoSender: process.env.BREVO_SENDER, // address confirmed in Brevo that codes come from (default EMAIL_USER)
  cloudinary: {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  },
  extraOrigins: (process.env.CORS_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
  commit: process.env.RENDER_GIT_COMMIT || process.env.BUILD_COMMIT || "dev",
};

// The website must never touch the app's database: refuse to start on any other database name.
if (!/^startsy_web/.test(env.dbName)) throw new Error("WEB_DB_NAME must start with startsy_web");
if (!env.mongoUri) throw new Error("MONGODB_URI is not set");
if (!env.jwtSecret || env.jwtSecret.length < 32) throw new Error("WEB_JWT_SECRET is missing or too short");

export default env;
