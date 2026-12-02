import { isAdminUser } from "../config/admins.js";
// Admin check: only lets the request through if the logged-in user is on the admin list (config/admins.js).
// Must run after verifyUser (it relies on req.user).

export const isAdmin = (req, res, next) => {
    const user = req.user;
    if (!isAdminUser(user)) {
        return res.status(403).send("Access denied: Admins only");
    }
    next();
};
