// Every admin-only server address needs proof that an admin is logged in.
// This works like fetch(), but adds the login token saved at sign-in (the "admin" cookie)
// as "Authorization: Bearer <token>".
// If the server says the login is missing or expired (401), the cookie is removed and the
// admin is sent back to the login page.

import Cookies from "js-cookie";

export default async function adminFetch(url, options = {}) {
    const token = Cookies.get("admin");
    const response = await fetch(url, {
        ...options,
        headers: { ...(options.headers || {}), Authorization: `Bearer ${token}` },
    });

    if (response.status === 401) {
        Cookies.remove("admin");
        // PUBLIC_URL is "/admin" when the panel is served at startsy.in/admin, empty when run on its own.
        window.location.href = `${process.env.PUBLIC_URL}/login`;
    }
    return response;
}
