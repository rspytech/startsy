// Sends one notification email. Two drivers (EMAIL_DRIVER):
// - "console": prints it and keeps it in memory (PCs and the test server; nothing leaves the computer).
// - "brevo": Brevo's web API (BREVO_API_KEY), the same account as the code emails.
// Every email carries List-Unsubscribe headers, so mail apps show their own one-click "Unsubscribe".
import env from "../../config/env.js";

export const sentEmails = []; // console driver only: what would have been sent (newest last, max 200)

// fromTeam: send from the team's Gmail (env.teamEmail) through the Google script in scripts/gmail-relay.gs. Brevo
// can't do that: it swaps a gmail.com sender for an address of its own. Without the script, Brevo sends it from
// notifySender and replies go to the team's Gmail.
export const teamSender = () => (env.emailDriver !== "brevo" ? "console" : env.gmailRelayUrl && env.gmailRelaySecret ? "gmail" : "brevo");

async function sendWithGmail({ to, subject, html, text }) {
  const res = await fetch(env.gmailRelayUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ secret: env.gmailRelaySecret, to, subject, html, text }),
    signal: AbortSignal.timeout(30000),
  });
  const out = await res.json().catch(() => null); // the script always answers 200; its JSON says how it went
  if (!out?.ok) throw Object.assign(new Error(`The Gmail script refused the email: ${String(out?.error || res.status).slice(0, 200)}`), { refused: !!out });
}

export async function sendEmail({ to, subject, html, text, unsubscribeUrl, fromTeam = false }) {
  const headers = { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
  if (env.emailDriver !== "brevo") {
    sentEmails.push({ from: fromTeam ? env.teamEmail : env.notifySender, to, subject, text, html, headers, at: new Date() });
    if (sentEmails.length > 200) sentEmails.shift();
    if (!env.isTest) console.warn(`[email:console] to ${to}: ${subject}`);
    return;
  }
  if (fromTeam && teamSender() === "gmail") return sendWithGmail({ to, subject, html, text });
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.brevoApiKey, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "startsy", email: env.notifySender }, to: [{ email: to }], subject, htmlContent: html, textContent: text, headers, ...(fromTeam ? { replyTo: { email: env.teamEmail, name: "startsy" } } : {}) }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw Object.assign(new Error(`Brevo refused the email (${res.status})`), { refused: true });
}
