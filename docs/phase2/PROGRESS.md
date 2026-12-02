# Phase 2 progress

Web work: branch `development-web` (folders `website/`, `admin/`, `docs/phase2/`).
Server work: branch `development-app` (`backend/`, its `docs/ENDPOINTS.md`).

## Phase 1: discovery
- [x] INVENTORY.md
- [x] DECISIONS.md (D1–D6)

## Phase 2: server (development-app)
- [ ] Local test server on a throwaway database + seed script
- [ ] helmet
- [ ] CORS: exact origins only (API and Socket.IO)
- [ ] Rate limits (strict on login, signup, OTP, password reset)
- [ ] Body size cap + NoSQL-injection guard
- [ ] Health: GET /health (no DB), GET /health/db
- [ ] Mongo pool size and timeouts, graceful shutdown
- [ ] Central error handler (no stack traces)
- [ ] npm audit (non-breaking fixes only)

## Phase 3: design system
- [ ] DESIGN.md + tokens (Impeccable)

## Phase 4: web app (development-web)
- [ ] Foundation: /app page, routing, API client, auth, protected routes
- [ ] Sign up + email OTP + create profile
- [ ] Forgot password
- [ ] Feed (read, upvote, comment, save, report)
- [ ] Create post
- [ ] Profiles (mine, others, follow, edit)
- [ ] Notifications + investor requests
- [ ] Newsletters + search
- [ ] Jobs
- [ ] Chat (live)
- [ ] Settings
- [ ] Admin redirect
- [ ] Cold-start "waking up" state, track() helper, feedback link
- [ ] Tests (unit + Playwright on the throwaway database)

## Phase 5–8
- [ ] Impeccable audit/polish, unslop copy, screenshots, Lighthouse
- [ ] SECURITY_REVIEW.md
- [ ] Load test + PERF_REPORT.md
- [ ] RUN_LOCALLY_WEB.md, DEPLOY_WEB.md, TESTER_CHECKLIST.md, PR_DESCRIPTION.md
