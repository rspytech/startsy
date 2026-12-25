// Sends the 6-digit codes by email, from the same mailbox as the app (EMAIL_USER).
// On Render it goes through Brevo's web API (BREVO_API_KEY): Render's free plan blocks direct Gmail
// sending (found 2026-12-03: "Connection timeout"). Without that key it falls back to Gmail (works on a PC).
// On the test server the code is printed and kept in memory instead (see scripts/test-server.mjs).
import env from "../config/env.js";

export const sentCodes = new Map(); // test server only: last code per email

async function sendWithGmail(to, subject, html) { // never on Render, so its package is only loaded here
  const { default: nodemailer } = await import("nodemailer");
  const mailbox = nodemailer.createTransport({ service: "gmail", auth: { user: env.emailUser, pass: env.emailPass }, connectionTimeout: 15000 }); // fail in 15 s instead of hanging for 2 minutes
  await mailbox.sendMail({ from: `startsy <${env.emailUser}>`, to, subject, html });
}

async function sendWithBrevo(to, subject, html) {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.brevoApiKey, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "startsy", email: env.brevoSender || env.emailUser }, to: [{ email: to }], subject, htmlContent: html }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Brevo refused the email (${res.status}): ${(await res.text()).slice(0, 200)}`);
}

const SUBJECT = { signup: "Your startsy sign-up code", reset: "Your startsy password reset code" };

export async function sendCode(email, code, purpose) {
  if (env.isTest) {
    sentCodes.set(email, code);
    return console.warn(`[test] ${purpose} code for ${email}: ${code}`);
  }
  const html = `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px;background:#0A0A0A;color:#fff;border-radius:12px">
    <p style="font-size:20px;font-weight:bold;margin:0 0 16px"><span style="color:#00de62">startsy.</span></p>
    <p style="margin:0 0 8px">Your code is</p>
    <p style="font-size:32px;letter-spacing:6px;font-weight:bold;color:#1FD65C;margin:0 0 16px">${code}</p>
    <p style="color:#aaa;font-size:13px;margin:0">It works for 10 minutes. If you didn't ask for it, ignore this email.</p></div>`;
  await (env.brevoApiKey ? sendWithBrevo : sendWithGmail)(email, SUBJECT[purpose], html);
}
