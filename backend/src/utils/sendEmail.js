// Sends the OTP verification email (sign-up and forgot password), from the EMAIL_USER mailbox.
// When BREVO_API_KEY is set (on Render) it goes through Brevo, from BREVO_SENDER (a sender confirmed in Brevo),
// else EMAIL_USER; it uses Brevo's web API: Render's free plan blocks
// direct Gmail sending (found 2026-12-03: every code email failed with "Connection timeout" after 2 minutes).
// Without that key it uses Gmail with EMAIL_USER / EMAIL_PASS, as before (works on a PC).

import nodemailer from "nodemailer";
import { VERIFICATION_EMAIL_TEMPLATE } from "./template/emailTemplate.js";

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
    connectionTimeout: 15000, // fail in 15 s instead of hanging for 2 minutes
});

const sendWithBrevo = async ({ from, to, subject, html }) => {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": process.env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ sender: { name: "startsy", email: process.env.BREVO_SENDER || from }, to: [{ email: to }], subject, htmlContent: html }),
        signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Brevo refused the email (${res.status}): ${(await res.text()).slice(0, 200)}`);
};

export const sendEmail = async (email, otp) => {
    // Throwaway test server only (scripts/test-server.mjs): print the code instead of emailing it.
    if (process.env.NODE_ENV === "test") return console.log(`[test] OTP for ${email}: ${otp}`);
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Your OTP Code",
        //     text: `We received a request to reset your password for your Startsy account. To proceed, please use the following One-Time Password (OTP):

        // 🔑 [${otp}]

        // This OTP is valid for 5 minutes. If you did not request a password reset, please ignore this email.

        // For security reasons, do not share this OTP with anyone. If you need any assistance, feel free to contact our support team at teamstartsy@gmail.com.`,
        html: VERIFICATION_EMAIL_TEMPLATE.replace("{verificationCode}", otp),
    };

    if (process.env.BREVO_API_KEY) return sendWithBrevo(mailOptions);
    await transporter.sendMail(mailOptions);
};
