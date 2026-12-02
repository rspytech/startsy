# Phase 2 progress

Web work: branch `development-web` (folders `website/`, `admin/`, `docs/phase2/`).
Server work: branch `development-app` (`backend/`, its `docs/ENDPOINTS.md`, `docs/SECURITY_LOG.md`).

## Phase 1: discovery
- [x] INVENTORY.md
- [x] DECISIONS.md

## Phase 2: server (development-app)
- [x] Local test server on a throwaway database + seed script (`backend/scripts/test-server.mjs`)
- [x] helmet
- [x] CORS: exact origins only (API and Socket.IO)
- [x] Rate limits (strict on login, sign-up, OTP, password)
- [x] NoSQL-injection guard (body size already capped)
- [x] Health: GET /health (no DB), GET /health/db
- [x] Mongo pool size and timeouts, graceful shutdown
- [x] Central error handler (no stack traces)
- [x] npm audit (non-breaking fixes only; 3 packages need a decision)
- [x] Refresh endpoint POST /api/refreshToken
- [x] **Found and fixed:** password hashes and refresh tokens leaked in profile, search and newsletter answers (X9)
- [x] Feed: lean query + optional paging
- [ ] Owner check (IDOR) pass over every by-id endpoint
- [ ] Input validation on every write route
- [ ] Live chat login check (needs an app release first)

## Phase 3: design system
- [x] DESIGN.md (Impeccable "document", scan mode)

## Phase 4: web app (development-web)
- [x] Foundation: /app page, routing, API client, auth, protected routes
- [x] Sign up + email code + create profile (all four roles)
- [x] Forgot password
- [x] Feed (read, upvote, comment, save, report), paged
- [x] Create post (update, photo/video, question, job)
- [x] Profiles (mine, others, follow)
- [ ] Edit profile (endpoints differ per role; next session)
- [x] Notifications + investor requests
- [x] Newsletters + search
- [ ] Jobs: apply, my posted jobs, applicants (next session)
- [x] Chat (live, 1:1 and community)
- [x] Settings (saved posts, password, rating, feedback link, log out)
- [x] Admin login → /admin (web app and landing-page drawer)
- [x] Waking-up banner, offline notice, track() helper, feedback link
- [x] Tests: 4 unit + 6 browser (phone and desktop), all passing

## Phase 5–8
- [x] Screenshots 360 / 1280 (`docs/phase2/screenshots/`)
- [ ] Impeccable audit/critique/polish pass and unslop copy pass (light pass only; full pass next session)
- [ ] Lighthouse (not installed; bundle budget checked by hand: first load about 80 KB gzipped)
- [x] SECURITY_REVIEW.md
- [x] Load test + PERF_REPORT.md
- [x] RUN_LOCALLY_WEB.md, DEPLOY_WEB.md, TESTER_CHECKLIST.md, PR_DESCRIPTION.md, MORNING_REPORT.md
