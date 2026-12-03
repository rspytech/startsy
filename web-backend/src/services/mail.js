// Sends the 6-digit codes by email (Gmail, same mailbox as the app). On the test server the code is
// printed and kept in memory instead (see scripts/test-server.mjs).
import nodemailer from "nodemailer";
import env from "../config/env.js";

export const sentCodes = new Map(); // test server only: last code per email

const transporter = env.isTest
  ? null
  : nodemailer.createTransport({ service: "gmail", auth: { user: env.emailUser, pass: env.emailPass } });

const SUBJECT = { signup: "Your Startsy sign-up code", reset: "Your Startsy password reset code" };

export async function sendCode(email, code, purpose) {
  if (env.isTest) {
    sentCodes.set(email, code);
    return console.warn(`[test] ${purpose} code for ${email}: ${code}`);
  }
  const html = `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px;background:#0A0A0A;color:#fff;border-radius:12px">
    <p style="font-size:20px;font-weight:bold;margin:0 0 16px"><span style="color:#1FD65C">S.</span> Startsy</p>
    <p style="margin:0 0 8px">Your code is</p>
    <p style="font-size:32px;letter-spacing:6px;font-weight:bold;color:#1FD65C;margin:0 0 16px">${code}</p>
    <p style="color:#aaa;font-size:13px;margin:0">It works for 10 minutes. If you didn't ask for it, ignore this email.</p></div>`;
  await transporter.sendMail({ from: `Startsy <${env.emailUser}>`, to: email, subject: SUBJECT[purpose], html });
}
