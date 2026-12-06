// Sends one notification email. Two drivers (EMAIL_DRIVER):
// - "console": prints it and keeps it in memory (PCs and the test server; nothing leaves the computer).
// - "brevo": Brevo's web API (BREVO_API_KEY), the same account as the code emails.
// Every email carries List-Unsubscribe headers, so mail apps show their own one-click "Unsubscribe".
import env from "../../config/env.js";

export const sentEmails = []; // console driver only: what would have been sent (newest last, max 200)

export async function sendEmail({ to, subject, html, text, unsubscribeUrl }) {
  const headers = { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
  if (env.emailDriver !== "brevo") {
    sentEmails.push({ to, subject, text, html, headers, at: new Date() });
    if (sentEmails.length > 200) sentEmails.shift();
    if (!env.isTest) console.warn(`[email:console] to ${to}: ${subject}`);
    return;
  }
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.brevoApiKey, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "startsy", email: env.notifySender }, to: [{ email: to }], subject, htmlContent: html, textContent: text, headers }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Brevo refused the email (${res.status})`);
}
