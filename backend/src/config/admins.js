// Who is an admin: ONLY these usernames (founder's decision, 2026-12-02), whatever role the account has in the
// database. Change with the ADMIN_USERNAMES setting on Render (comma separated); default: rajaschaudhari.
export const ADMIN_USERNAMES = (process.env.ADMIN_USERNAMES || "rajaschaudhari")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

export const isAdminUser = (user) => !!user?.userName && ADMIN_USERNAMES.includes(String(user.userName).toLowerCase());
