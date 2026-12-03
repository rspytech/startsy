// 6-digit email codes: stored as a keyed hash, valid 10 minutes, cancelled after 5 wrong tries.
import crypto from "node:crypto";
import env from "../config/env.js";
import { Otp } from "../models/Otp.js";

const hash = (email, code) => crypto.createHmac("sha256", env.jwtSecret).update(`${email}:${code}`).digest("hex");

export async function createCode(email, purpose) {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await Otp.findOneAndUpdate(
    { email, purpose },
    { codeHash: hash(email, code), attempts: 0, expiresAt: new Date(Date.now() + 10 * 60_000) },
    { upsert: true }
  );
  return code;
}

// true if the code is right (and then it is used up), false otherwise.
export async function checkCode(email, purpose, code) {
  const row = await Otp.findOne({ email, purpose });
  if (!row || row.expiresAt < new Date()) return false;
  const ok = crypto.timingSafeEqual(Buffer.from(row.codeHash), Buffer.from(hash(email, String(code))));
  if (ok) {
    await Otp.deleteOne({ _id: row._id });
    return true;
  }
  if (row.attempts + 1 >= 5) await Otp.deleteOne({ _id: row._id });
  else await Otp.updateOne({ _id: row._id }, { $inc: { attempts: 1 } });
  return false;
}
