// Who is an admin on the website. Founder's decision (R1, 2026-12-03): only this email.
// An admin is never a sign-up option; the server decides from this list on every request.
export const ADMIN_EMAILS = ["rajaschaudhari9@gmail.com"];

export const isAdminEmail = (email) => ADMIN_EMAILS.includes(String(email || "").toLowerCase());
