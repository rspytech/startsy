# Morning report: Phase 2 web app (2026-12-02)

## 1. Done
- **Web app at startsy.in/app** (not live yet): log in, sign up with email code and profile for all four roles,
  forgot password, feed (upvote, comment, save, report), create posts, profiles and follow, notifications and
  investor requests, search and newsletters, live chat, settings. Admins land on /admin. The landing-page Login
  drawer signs anyone in.
- **Server hardening** (`development-app`): security headers, browser allow-list, rate limits, injection guard,
  error handler, health checks, refresh tokens, faster feed with paging. **Found and fixed (live today):**
  password hashes and login tokens in profile, search and newsletter answers (X9); anyone could delete any post,
  change any community or read any job's applicants (X10); editing a profile without a new photo crashed.
- Design system (DESIGN.md), tests (4 unit + 6 browser, all pass), load test, security review, release docs.

## 2. Not done yet (next session starts here)
Input validation on every write route; owner checks on chat mark-as-read and community chat history;
Lighthouse. Checklist: PROGRESS.md. (Done since the first report: edit profile, jobs, unslop polish, owner checks.)

## 3. Needs your decision
1. **Release the server fixes soon**: the leaks and missing owner checks (X9, X10) are live until `development-app` ships.
2. **APK feed paging**: the app loads the whole feed every time; p95 stays ~2–3 s under load (PERF_REPORT.md).
3. **Live chat has no login check**: anyone can send as anyone; fixing needs a new APK.
4. **Packages**: `xlsx` (critical, no fix; admin export), `sharp`, `uuid` need major upgrades.
5. **Analytics tool** for `track()`: suggestion PostHog free tier (EU/US cloud, events + funnels).
6. **Paid plan?** Render's free server sleeps (about 1-minute wake-ups). The Starter instance removes that.
7. Keep the GitHub repo public (free Pages) vs private (old user data in its history): pick one.

## 4. Test this first
1. Read `docs/phase2/screenshots/` (every screen, phone and desktop).
2. Run it locally (RUN_LOCALLY_WEB.md), log in as `testfounder` / `Test@12345`.
3. Sign up as a new founder; the email code is printed in the test-server window.
4. `node --test --test-concurrency=1 tests/e2e.mjs` in `website/`: 8 passing.
5. Walk TESTER_CHECKLIST.md on your phone.

## 5. Risks and known issues
Web login token lives in browser storage (D5; protected by CSP). GitHub Pages cannot set clickjacking headers.
Playwright's own test runner hangs on this PC; tests drive the browser directly instead.

## 6. Decisions made
See DECISIONS.md (D1–D8).
