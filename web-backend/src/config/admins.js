// Who is an admin on the website.
// - The owner (this list): the founder. Can do everything, and can't be suspended, deleted or lose the role.
// - Admins the owner picked in Admin -> Users (WebUser.adminRole, founder's request 2026-12-20). They can do
//   everything except change who is an admin, delete accounts and send emails, and can't touch other admins.
// The server decides on every request; being an admin is never a sign-up or profile option.
export const ADMIN_EMAILS = ["rajaschaudhari9@gmail.com"];

export const isOwnerEmail = (email) => ADMIN_EMAILS.includes(String(email || "").toLowerCase());
export const isAdminUser = (user) => !!user && (isOwnerEmail(user.email) || user.adminRole === true);
export const ADMIN_FILTER = { $or: [{ email: { $in: ADMIN_EMAILS } }, { adminRole: true }] }; // database filter
