# Security fixes log

Security fixes on `development`, asked for by the founder on 2026-11-29 ("Fix security holes").
Each fix keeps the **live app (old APK) working**: the app never calls the locked admin, delete-account
or maintenance endpoints, and the password-reset fix uses exactly the requests the app already sends.
**Live since 2026-11-29 7:23 PM** (Render deploy of `b713431`, PR #1); checked on the live server afterwards.

| # | Hole | Fix | How it was checked |
|---|---|---|---|
| X1 | Anyone could create an admin account (`POST /admin/registerAdmin`) | Requires an admin login (`verifyUser, isAdmin`). One admin account exists, so new admins can still be created by it | No login: `401`; normal user: `403` |
| X2 | Admin pages without login: list/approve/reject investors, list/delete reported posts, **export all users**, ratings, user counts | Same admin requirement on all of them. Still public on purpose: admin login, the APK download links, and the newsletter routes (they already required a normal login; the app uses them) | No login: `401` on all 7; normal user: `403`; newsletters still `200` for a normal user |
| X3 | Anyone could delete any account (`POST /api/deleteUserAccount/:id`) | Login required, and only your own account (or any as admin) | No login: `401`; normal user deleting another id: `403` (tested with a fake id so nothing could be deleted) |
| X4 | Anyone could reset anyone's password knowing only the email (`POST /api/forgotPassword` never checked the OTP) | `verifyOtp` now keeps a correct code as "verified" instead of deleting it; `forgotPassword` only works if that email was verified in the last 15 minutes, then removes the record (one use). A new `sendOtp` starts unverified. Also: user not found gives `404` instead of a crash `500`, and the user record is no longer printed to the log | No verified code: `403`; after verifying: passes (fake email, so `404` no account); reusing the code: refused |
| X5 | 4-digit OTP with unlimited guesses (could be guessed in minutes) | After 5 wrong guesses the code is cancelled (`attempts` field on `otps`) | 5 wrong guesses, then the right code: refused, record gone |
| X6 | `POST /test/addField` (database maintenance) without login | Admin only | No login: `401` |
| X7 | Session signing key written in the public code | `SESSION_KEY` setting, else a random key per start (nothing in the app reads sessions) | Server starts and answers |
| X8 | `backend/userdetails.csv` (53 real users' names and emails) in the repository | Removed from `development` | `git rm`. **Still in git history and on `develop/backend`**; making the repository private is the real fix |
| X9 | Profile (`GET /api/getUsersProfiles/:id`), user search and newsletter answers included other users' **password hashes and login refresh tokens** (found 2026-12-02, Phase 2) | `password` and `refreshToken` are hidden from every database read (`select: false`); only login, admin login, password check and `/api/refreshToken` ask for them | Throwaway test server: those answers contain no `password`/`refreshToken`; login, wrong password (401), refresh, password check and follow still work |
| X10 | Any logged-in user could **delete anyone's post**, lock / rename / change the photo of **any community**, remove its members, and read **any job's applicants** with email and phone (found 2026-12-02) | Owner checks before those 6 routes (`middleware/ownership.middleware.js`): post author, community admin (or the member removing themselves), job author; admins pass | Test server: member → `403` on each; owner and admin → `200`; bad id → `403` |
| X11 | Admin rights came from the database role "Admin" plus a hard-coded list of three usernames (anshgala, rajaschaudhari, yogeshvkarma) | Founder's decision 2026-12-02: **only `rajaschaudhari`** is an admin, everywhere (admin pages, admin-panel logins, owner checks, account deletion). One list: `backend/src/config/admins.js`, setting `ADMIN_USERNAMES` | Test server: listed account `200` and token `isAdmin: true`; unlisted, the old usernames, and an Admin-role account not on the list `403` / `404` |

Tests used fake ids and a fake email (`selftest@example.invalid`); the one temporary OTP record was
deleted afterwards. A login token for an existing non-admin account was made locally by the test
script (no password used).

## Still open (need the founder)

- **Make the GitHub repository private** (GitHub → Settings → General → Danger zone): the user file and
  the old session key stay readable in history until then.
- Admin panel (`admin/`): done on 2026-11-29. Every admin page now sends the saved login token
  (`admin/src/adminFetch.js`); a refused login (401) logs the panel out. The panel still signs in with
  `POST /api/authenticate` (`isAdmin: true`, three allowed usernames), so the account used must also
  have role `Admin` in the database, or the pages answer `403`. Checked locally with a fake token
  (header sent, refused, logged out); not yet checked with a real admin sign-in.
- CORS `*`, refresh token stored in plain form, app screens printing tokens: lower risk, not changed.

## R1 security fixes (2026-12-03, plan `docs/RESTRUCTURE_R1.md` §1)

Most of §1 was already live (helmet, rate limits, CORS allow-list, delete-account owner check, OTP-checked
password reset with 5 tries and expiry, session key from `SESSION_KEY`). Added on `development-app`:
- `POST /admin/registerAdmin` removed (admins come from `config/admins.js`) and its controller deleted.
- `POST /test/addField` (one-off maintenance) removed and its controller deleted.
- `POST /admin/createNewsletter` now admin-only (it was any logged-in user; only the admin panel calls it).
- Debug logging (`console.log/info/debug`, 188 lines, many printing user records and tokens) is off unless
  `LOG_DEBUG=1`; warnings and errors still go to the log.
- `backend/userdetails.csv` is not in the current tree; it remains in git history (founder TODO: make the
  repo private or rewrite history, and rotate keys).
Checked on the throwaway test server: both removed routes 404, newsletter creation 403 for a member, newsletter
list and feed still 200 for a member.
