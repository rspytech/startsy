# Security review (Phase 2, 2026-12-02)

Server changes are on `development-app` (`backend/`), web app on `development-web` (`website/src/app`).
Nothing here is live until you approve a release. Status: **fixed**, **accepted risk**, or **needs a decision**.

## Server
| Item | Status | Notes |
|---|---|---|
| Security headers (helmet) | fixed | `backend/src/middleware/security.middleware.js` |
| CORS exact origins (API + live chat) | fixed | startsy.in + local dev; extra via `CORS_ORIGINS`. The app sends no Origin, so it is unaffected |
| Rate limits | fixed | 20 / 15 min per IP+account on login, sign-up, OTP, password; 600 / min elsewhere; `trust proxy` for Render |
| NoSQL injection | fixed | `$` and dotted keys stripped from body, params, query. A `{"$ne":null}` password now fails instead of matching |
| Body size | already fine | JSON bodies capped at Express's default 100 KB; uploads 50 MB, images/videos only (multer) |
| **Password hashes + refresh tokens in profile, search and newsletter answers** | fixed (X9) | Found during this work; hidden from every read (`select: false`) |
| Password reset single-use, OTP guess limit | fixed earlier (X4, X5) | Not yet released |
| Same message for wrong email / wrong password | already fine | "Invalid credentials" for both |
| Async bcrypt, cost 10 | already fine | |
| Central error handler, no stack traces | fixed | Unexpected errors answer `{ "message": "Server error" }` |
| Short access token + refresh | partly | `POST /api/refreshToken` added. Shortening `ACCESS_TOKEN_EXPIRY` on Render would log APK users out more often (the app has no refresh), so it is unchanged: **needs a decision** |
| Live chat has no login check | **needs a decision** | Anyone can send a Socket.IO message claiming any sender id. Fix = check the login token when connecting, but the current APK does not send one, so it needs an app release first |
| Owner checks on every by-id route (IDOR) | mostly | Fixed: delete-account and admin routes (earlier), delete post, community lock/rename/photo/member removal, job applicants (X10). Still open: chat mark-as-read takes ids from the body; community chat history is readable by any logged-in user |
| Input validation on every write route | not done | Next session |
| `npm audit` | partly | Safe fixes applied. Left: `xlsx` (critical, no fix exists; used for the admin export), `sharp` and `uuid` (fixes are major upgrades): **needs a decision** |
| Uploads | already fine | Cloudinary, not Render's disk |

## Web app
| Item | Status | Notes |
|---|---|---|
| XSS | fixed by design | React escapes all text; no `dangerouslySetInnerHTML`; user content shown as text only |
| CSP | fixed | `<meta>` CSP on `/app`: scripts only from startsy.in, network only to the API (GitHub Pages cannot set headers) |
| Clickjacking (`frame-ancestors`) | accepted risk | Cannot be set via `<meta>`, and GitHub Pages cannot send headers. Moving to a host with headers (e.g. Cloudflare Pages) fixes it |
| Token storage | accepted risk (D5) | Bearer token in localStorage, protected by the CSP and no raw HTML. httpOnly cookies need the API on `api.startsy.in` |
| CSRF | not applicable | No cookies are sent to the API; requests carry a bearer token |
| Secrets in the bundle | checked | Build output scanned: only the public API address and public settings |
| Open redirects | checked | After login the app only navigates to in-app paths from its own router state |
