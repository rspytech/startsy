# Phase 2: web app and server hardening

## Server: `development-app` → `production-app`
**What:** security headers (helmet); browser allow-list (CORS) for the API and live chat; rate limits (20 / 15 min
on login, sign-up, OTP and password; 600 / min elsewhere); `$`/dotted-key injection guard; JSON error handler;
`GET /health`, `GET /health/db`; `POST /api/refreshToken`; Mongo pool limits and graceful shutdown; lighter feed query
with optional paging; **stops leaking password hashes and refresh tokens** in profile, search and newsletter answers.
**Compatibility:** the Android app sends no Origin header, stays well under the limits, and gets byte-identical feed
answers. All 105 endpoints keep their paths and answer shapes (docs/ENDPOINTS.md).
**Risks:** a shared mobile IP could hit the login limit (keyed per IP *and* account to avoid that); `NODE_OPTIONS`
should be set on Render (DEPLOY_WEB.md).
**Tested:** throwaway test server: logins, wrong password, refresh, password check, follow, leak check, CORS,
headers, rate limit, injection; load test (PERF_REPORT.md).

## Web: `development-web` → `production-web`
**What:** the web app at /app (React, same server and rules as the app), landing-page login for everyone (admins →
/admin), wake-up ping, restyled admin panel, GitHub Pages deep links.
**Risks:** login token in browser storage (CSP-protected); clickjacking headers impossible on GitHub Pages.
**Tested:** 4 unit + 6 browser tests passing (phone and desktop); screenshots of every screen; bundle about 80 KB
gzipped on first load.

**Order:** server first (the web app needs `/health`, `/api/refreshToken` and feed paging), then web.
