# Phase 2 decisions

Each: what, options, why, how to reverse.

## D1. Test data: throwaway database on this PC (founder, 2026-12-02)
Options: throwaway local MongoDB / new free Atlas test DB / skip DB tests.
Why: no test database exists and the live one must not be load-tested. Tests start an in-memory MongoDB
(`mongodb-memory-server`, dev-only) and seed it. Reverse: point the test scripts at a real test database URL.

## D2. Hosting: startsy.in/app on GitHub Pages (founder, 2026-12-02)
Options: GitHub Pages `/app` / Render static site `app.startsy.in`.
Why: already live, free, never sleeps, no badge, no DNS change. The web app is a second Vite page inside
`website/` (`website/app/index.html`), so it shares the site's packages and build. GitHub Pages has no rewrite
rules, so `404.html` sends `/app/...` and `/admin/...` links to their app with the path kept.
Reverse: deploy `website/dist` anywhere static.

## D3. Colours and fonts: match startsy.in (founder, 2026-12-02)
#16181a background, #00de62 accent, Roboto + Alata, same tokens as the admin panel (`admin/src/styles/theme.css`).
Dark-first, because the site and panel are dark and most testers arrive from the site. Reverse: edit the tokens file.

## D4. Back-end hardening allowed on `development-app` (founder, 2026-12-02)
Additive and backward compatible only; the live APK must keep working; nothing ships without a founder-approved release.

## D5. Web login: bearer token in localStorage (forced)
Options: httpOnly cookie (needs the API on a startsy.in subdomain: DNS change, a hard stop) / token in memory only
(log out on every refresh, poor for testers) / localStorage plus strict Content-Security-Policy.
Why: browsers block cookies to `*.onrender.com` from startsy.in, and there is no refresh endpoint. Risk: an XSS bug
could read the token, so: no raw HTML anywhere, a strict CSP meta tag, no third-party scripts.
Upgrade path: put the API on `api.startsy.in`, then move to an httpOnly cookie. Listed under "Needs your decision".

## D6. Admins log in on the same page
Everyone, admins included, logs into the web app. Accounts whose role is Admin in the database see an "Open admin
panel" button in Settings (founder, 2026-12-02), which saves the admin panel's cookie and opens `/admin`. The server
checks the Admin role on every admin page, so the button grants nothing by itself. Admins skip onboarding.

## D7. Browser tests drive Chromium directly (forced)
Playwright's test runner hangs on this PC while loading files (even with no tests). `website/tests/e2e.mjs` uses
Playwright's browser library with Node's built-in test runner instead: same coverage, phone and desktop sizes.
Reverse: move the steps back into a `*.spec.js` once the runner works.

## D8. Feed paging is opt-in
`GET /posts/getPosts?limit=N&before=<id>` pages the feed for the web app; without `limit` the app's answer is
byte-identical to before. Making the app page too needs an APK release (MORNING_REPORT, decision 2).
