# Startsy — handoff: website, admin panel, web app and server hardening (chat of 2026-11-29 → 2026-12-02)

> **How to use:** start a new Claude Code session in `C:\Users\rajas\OneDrive\Desktop\startsy` and paste
> everything below the line as your first message. Claude also reads `CLAUDE.md` automatically.
> This file covers one long chat; the older app/SDK history is in `docs/SESSION_HANDOFF.md`.

---

You are my CTO for **Startsy**. I'm a non-technical founder. Explain in plain English, keep answers short,
and ask me before anything risky. Read `CLAUDE.md` first: its HARD RULES always apply.

## 1. Where things live now

**Repo** `rspytech/startsy` (public; GitHub Pages needs it public). Four working branches (CLAUDE.md):

| Branch | Contents | Publishes |
|---|---|---|
| `production-app` | `backend/` (server), `frontend/` (Android app) | Render runs the server from `backend/`; Expo builds an APK when `frontend/` changes |
| `development-app` | same + `docs/` | nothing (my working branch for server/app) |
| `production-web` | `website/` (startsy.in, React+Vite), `admin/` (admin panel, CRA), web app at `website/src/app` | **GitHub Pages** builds `website/build-with-admin.sh` on every push (`.github/workflows/website-pages.yml`) |
| `development-web` | same + `docs/phase2/` | nothing (my working branch for website/web app) |

On this PC: main checkout = `development-app`; **`.wt-web/`** is a git worktree of `development-web`
(excluded via `.git/info/exclude`). A leftover folder `.wt-release/` could not be deleted (file lock);
remove it with `git worktree remove --force .wt-release` / delete the folder.

**Hosting:** startsy.in and www → **GitHub Pages** (GoDaddy DNS: `@` A 185.199.108–111.153, `www` CNAME
`rspytech.github.io`; GoDaddy texts the founder a code for every DNS change). HTTPS enforced in GitHub Pages.
Old hosts: Netlify site "startsy" (team rspytech, builds **stopped**, kept as backup; free plan forced a
"Powered by Netlify" badge, which is why we left); Ansh's old Netlify site no longer holds the domain.
Server: Render, `https://startsy.onrender.com` (free plan: sleeps after 15 min idle, ~1 min wake).

## 2. What this chat built (chronological)

1. Imported founder's zips: `admin/` (from Anshgala333/StartsyAdmin) and `website/` (from jashDevkar/startsy-web).
2. Admin panel: sends the admin login token on every request (`admin/src/adminFetch.js`); served at `/admin`;
   restyled to the website theme (#16181a / #00de62, Roboto + Alata; `admin/src/styles/theme.css`).
3. Website: Login button → drawer under it (`website/src/LoginDrawer.jsx`); moved hosting to GitHub Pages.
4. **Phase 2 plan** (`docs/PHASE2_WEBAPP_PLAN.md` on development-web): **web app at startsy.in/app**,
   server hardening. Founder's choices (D1–D8 in `docs/phase2/DECISIONS.md`): throwaway in-memory DB for
   tests, GitHub Pages `/app`, website colours, back-end hardening allowed.
5. Web app (`website/src/app/`, second Vite page `website/app/index.html`): login, sign-up (4 roles) + email
   code + profile, forgot password, feed (paged; upvote, comment, save, report), create (update, photo/video,
   question, job), profiles + follow + edit profile, notifications + investor requests, search + newsletters,
   jobs (apply, your posts, applicants), live chat (Socket.IO `/chatScreen`), settings. Design system:
   `DESIGN.md` (Impeccable). Polished with unslop (polish mode).
6. **Admins:** everyone logs into the web app (also via the landing-page drawer). Settings shows
   **"Open admin panel"** only when the login token has `isAdmin`. Founder's rule: **only `rajaschaudhari`
   is an admin** (`backend/src/config/admins.js`, setting `ADMIN_USERNAMES`).
7. Server (`backend/`): helmet, CORS allow-list (startsy.in + localhost dev; app unaffected), rate limits
   (20/15 min login/OTP/password per IP+account; 600/min general, `RATE_LIMIT_PER_MIN`), NoSQL-injection
   guard, JSON error handler, `GET /health`, `GET /health/db`, `POST /api/refreshToken`, feed `lean()` +
   optional paging `?limit&before` (app's answer byte-identical), Mongo pool limits, graceful shutdown.
   **Security fixes found and fixed:** X9 password hashes/refresh tokens leaked in profile, search and
   newsletter answers; X10 anyone could delete any post, change any community, read any job's applicants;
   edit-profile-without-photo crash; X11 single admin list. Log: `docs/SECURITY_LOG.md` (development-app).

## 3. Release status (2026-12-02, end of chat)

| What | State |
|---|---|
| Server release #1 (all hardening, X9, X10) | **LIVE** — PR #4 merged, Render deployed, live checks passed (`docs/RELEASE_PLAN.md`) |
| Server release #2: only rajaschaudhari is admin (X11) | **PR #6 open** (`release/backend-2026-12-02-admins` → `production-app`), waiting for founder's OK |
| Web release: web app + any-account login + admin button | **PR #5 open** (`development-web` → `production-web`), waiting; **merge #6 first** (button needs `isAdmin`) |
| Founder's own login test | Founder was testing the production build locally (`localhost:8888/app/login` → live server) |

Founder earlier got "Invalid credentials" on the **old** live drawer (admin-only; sends `isAdmin:true`,
only listed usernames pass). PR #5 replaces it with a normal login for every account.

## 4. How to run and test (details: `docs/phase2/RUN_LOCALLY_WEB.md` on development-web)

- Test server (throwaway DB, made-up data, never live): `cd backend; $env:PORT='5180'; node scripts/test-server.mjs`
  (or the `startsy-test-api` entry in `.claude/launch.json`). Accounts `testfounder`, `testinvestor`,
  `testmember`, `testadmin`, password `Test@12345`. OTP codes printed; side door `GET :5181/otp?email=`.
  Uses `mongodb-memory-server-core`; Cloudinary/email are faked when `NODE_ENV=test`.
- Web app dev: `cd .wt-web/website; $env:VITE_API_URL='http://localhost:5180'; npx vite --port 4173`
  (`webapp-dev` in launch.json). Only ports 4173/5173/8888/3005/3006 pass the server's CORS.
- Tests: `node --test tests/api.unit.test.js` (4) and `node --test --test-concurrency=1 tests/e2e.mjs` (8),
  in `website/`. Playwright's own runner hangs on this PC (D7), so e2e drives Chromium directly.
- Screenshots: `node tests/screenshots.mjs` → `docs/phase2/screenshots/`.
- Production build: `bash website/build-with-admin.sh` (in Git Bash set `MSYS2_ENV_CONV_EXCL='*'`, otherwise
  `/admin` gets mangled into a Windows path).

## 5. Release procedure that worked (server)

Server-only release: branch `release/backend-<date>` from `origin/production-app`, replace only `backend/`
with `origin/development-app:backend`, check route list (only planned additions), clean `npm ci`, smoke test
on a throwaway DB, commit, push with `--no-verify` (local hook allows only development branches; needs the
founder's explicit OK, and the session safety check may ask), open PR in the browser (gh CLI is not logged
in), founder approves, merge in the browser, watch `https://startsy.onrender.com/health`.
Web release: PR `development-web` → `production-web`; GitHub Pages publishes in ~1 min.

## 6. Open items and decisions for the founder

1. Merge **#6 then #5**, then check live: `/health`, admin pages refuse non-admins, startsy.in/app login.
2. APK loads the whole feed every time (p95 ~2–3 s under load; `docs/phase2/PERF_REPORT.md`): app should use
   `?limit` paging → needs a new APK.
3. Live chat (Socket.IO) has no login check: anyone can send as anyone → needs a new APK to send a token.
4. `npm audit`: `xlsx` (critical, no fix; admin export), `sharp`, `uuid` need major upgrades.
5. Analytics for `track()` (suggestion: PostHog free); `VITE_FEEDBACK_URL` for "Send feedback".
6. Render paid plan to stop sleeping; keep repo public (Pages) vs private (old user data in history).
7. Not done: input validation on every write route; owner checks on chat mark-as-read and community chat
   history; Lighthouse. Checklist: `docs/phase2/PROGRESS.md`; morning report: `docs/phase2/MORNING_REPORT.md`.

## 7. Things that bit us (save time)

- Windows line endings: many backend files are CRLF; edit with tools that keep them (python with `newline=""`).
- Vite plugins: `configureServer` must not return the middleware (Vite would call it as a post-hook).
- GitHub Pages has no rewrites: `404.html` (generated in `build-with-admin.sh`) sends `/app/...` to the web
  app (`?p=`) and serves the admin panel for `/admin/...`.
- GitHub "custom domain" form needs a fresh page load and a real click to save; "DNS check in progress" can
  hang: remove and re-add the domain, re-run the publish workflow.
- The auto-mode safety check refused: minting real login tokens, and pushing release branches with `--no-verify`
  until the founder allowed it.
- Founder preferences: test things yourself (don't ask the founder to test), live DB only for local testing,
  never type passwords or codes for them (they enter GoDaddy/GitHub codes themselves).
