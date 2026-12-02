# Startsy Phase 2: Web App (night-run plan)

Two parts:
- **Part A** is for Rajas, before starting (about 15 minutes).
- **Part B** is the instruction set for Claude Code.

---

## PART A: Before you start (Rajas)

1. **Install the two skills yourself, once.** They are third-party code, so install them yourself rather than letting Claude do it at night.
   - **Impeccable:** run `npx impeccable install` and pick Claude Code and "all projects". It needs Node 18.19 or later.
   - **unslop:** run `npx skills add https://github.com/cursor/plugins --skill unslop --agent claude-code -g -y`
     Several skills share the name "unslop". This is the most-installed one, and it cleans AI-sloppy code. If you meant a different one, install that instead.
   - Restart Claude Code, type `/`, and confirm both skills appear.
2. **Add this file to the website repo.** Put it on the `development` branch at `docs/PHASE2_WEBAPP_PLAN.md`, then commit.
3. **Check staging.** The staging back end on Render should deploy the app repo's `development` branch and use the TEST Atlas database. If staging isn't set up, Claude will work locally only.
4. **Check that production is protected.** In GitHub, turn on branch protection for `production` in both repos, requiring a pull request to merge.
5. **Set the permission mode.** Use the most hands-off mode you're comfortable with. If Claude hits a permission prompt at 1 a.m., it waits there until morning.
6. **Choose the model.** Run `/model` and pick Sonnet for the night. It's enough for building and saves usage.
7. **Start message:**
   `Read docs/PHASE2_WEBAPP_PLAN.md and execute Part B. If docs/phase2/PROGRESS.md exists, resume from it.`
8. **Expect 2–4 nights.** When the usage limit hits, Claude stops. The next night, send the same start message and it resumes.
9. **In the morning,** read `docs/phase2/MORNING_REPORT.md` first.

---

## PART B: Instructions for Claude Code

### 0. Role and mode
You are Startsy's CTO. The founder is non-technical, so write plain English in every report.

**NIGHT MODE:** the founder is asleep.
- Do not stop for approval between phases. Make the reasonable call.
- Log every decision in `docs/phase2/DECISIONS.md`: what you decided, the options, why, and how to reverse it.
- Stop only at a HARD STOP (section 1). When you hit one, write it under "Needs your decision" in the morning report and move on to other work you can still do.

### 1. Hard rules
- **Branches.** Work only on `development` in each repo. Run `git branch --show-current` before every commit. Never commit, merge, push, rebase or force-push to `production`, and never open or merge pull requests into it.
- **Repos.** The WEB REPO is the website and holds this plan. The APP REPO holds the mobile app and the Express back end. If they're the same repo, apply the same rules. Back end changes go on the APP REPO's `development` branch.
- **Never touch production systems:** the production database, the production Render services, DNS, or billing.
- **Secrets.**
  - Never print, commit or hardcode them. Use env vars and keep `.env.example` files updated.
  - Anything in a frontend bundle (`VITE_*`, `NEXT_PUBLIC_*`, `EXPO_PUBLIC_*`) is public, so no secrets there.
- **The live APK must keep working.** Back end changes must be additive and backward compatible:
  - No renamed or removed routes, fields or collections.
  - No changed response shapes.
  - Keep the existing auth working.
  - Check every change against `docs/ENDPOINTS.md` in the APP REPO.
- **HARD STOPS:**
  - Any change to production branches or systems
  - Database migrations that change or delete existing fields or data
  - Anything that costs money or needs a new external account
  - Deleting files you're not certain are unused
  - Installing third-party skills or plugins
  - Changing the Android package name or signing

### 2. Checkpoints and usage (limited Pro usage)
- **`docs/phase2/PROGRESS.md`** is a checklist of every task below. Tick each task when done and commit after every task, so a stop at any moment loses nothing.
- **On resume:** read only PROGRESS.md, DECISIONS.md and `git log -15`. Never re-explore the whole codebase.
- **Save usage:**
  - Skip node_modules, lock files and build output.
  - Pipe long output through `tail -n 30`.
  - Don't re-read files you've already read.
  - Don't dump file contents into chat.
- **If something fails twice,** log it in the morning report and move to the next task. Don't loop.
- **Keep the morning report current.** Update `docs/phase2/MORNING_REPORT.md` at the end of each phase, not only at the end.

### 3. Context
- **Startsy** is an execution platform for first-time and student founders in India: startup operations, hiring, investor discovery and e-signature. It's pre-revenue. This web app is for PMF testing with a small group of early users.
- **Brand colors:** black `#0A0A0A`, green `#1FD65C`, white `#FFFFFF`.
- **Stack:**
  - Mobile app: React Native / Expo SDK 58.
  - Back end: Express.js + MongoDB Atlas, on Render's free plan.
  - The website is also on Render's free plan.
- **Render free plan limits** (design around these; check the Render docs if unsure):
  - A free web service gets 512 MB RAM and less than 1 CPU.
  - It sleeps after 15 minutes without traffic and takes about a minute to wake.
  - All free services in a workspace share 750 instance hours a month. If they run out, every free service is suspended.
  - The filesystem is temporary: uploads saved to disk disappear on redeploy.
  - **Free static sites never sleep** and support free custom domains.
  - Free *web services* may not support custom domains. Verify this.
- **Goal:** turn the website into a fully working web app of the Startsy app.
  - Same accounts, data, business logic and back end.
  - Signup, create profile and login on the website, then the same flows as the app.
  - Admin accounts logging in through the same page land on the admin area.
  - Production-quality UI/UX and animation.
  - Secure, and smooth for at least 100 concurrent users.

---

### PHASE 1: Discovery and decisions (read-only, then log)
1. Write `docs/phase2/INVENTORY.md` (one page):
   - Every app screen and user flow, in priority order
   - The API calls each screen makes
   - How auth works today (token type, storage, expiry, refresh)
   - User roles, and whether an admin role exists on the server
   - File uploads, and where they're stored
   - Every third-party service the app uses
   - The website's framework, routes, build and Render service type
2. **Architecture.** Decide and log in DECISIONS.md. Default:
   - Build the web app inside the WEB REPO, using the website's own framework if it's React-based (e.g. Next.js or Vite). Otherwise add a React + Vite app.
   - Serve it from `startsy.in/app` (or `app.startsy.in`), with `startsy.in` staying the landing page.
   - Deploy it as a **Render static site** (Next.js static export if Next.js), so it never sleeps and costs nothing.
   - Port the app's API client and validation rules into a shared `lib/` so business rules match exactly.
   - Don't use react-native-web unless the code reuse clearly outweighs the design limits.
3. **Auth for web.** Prefer first-party, httpOnly, Secure, SameSite=Lax cookies.
   - Cross-site cookies to `*.onrender.com` are blocked by browsers. So first check whether a Render static-site rewrite can proxy `/api/*` to the back end, or whether the back end can have a custom domain such as `api.startsy.in`.
   - If neither works: keep the access token in memory only, and store the refresh token in an httpOnly cookie on a same-site route. If that's also impossible, use the safest token setup and document the risk.
   - The app's current auth must keep working unchanged. Cookie support is added alongside it.
4. **Admin.** If the admin panel code exists in either repo, plan to merge it behind role-based routing. If it doesn't, build a minimal admin area covering what the back end already supports, and list what's missing.

### PHASE 2: Back end security and performance (APP REPO, `development`)
**Security:**
- **Headers:** add `helmet`.
- **CORS:** allow only exact origins (the web app, localhost dev, and staging). The mobile app doesn't need CORS.
- **Rate limiting:** add `express-rate-limit`. Be strict on login, signup, password reset and OTP, and loose elsewhere. In-memory storage is fine on a single instance.
- **Input validation:** validate every write route with the existing validator (or zod/joi). Cap body size.
- **NoSQL injection:** block `$`-prefixed and dotted keys in user input. Never pass raw `req.body` or `req.query` into Mongo queries.
- **Access control:**
  - Every route that reads or writes by ID must check the caller owns the resource (IDOR check).
  - Admin routes must check the admin role on the server.
- **Passwords:** use async bcrypt. Make password reset tokens single-use and time-limited. Use the same error message for "wrong email" and "wrong password".
- **JWT:** short expiry with refresh, strong secret from env. No secrets or stack traces in responses. Use one central error handler.
- **Uploads:** check file type and size. Don't rely on Render's disk. If uploads already go to cloud storage, keep that. If not, log it as a HARD STOP decision.
- **Dependencies:** run `npm audit`. Fix with non-breaking updates only, never `--force`.

**Performance** (target: 512 MB RAM, under 1 CPU, 100 concurrent users):
- **Response size:** add `compression`. Send only the fields needed (`.select()`), use `.lean()` on reads, and cap pagination limits (max 50).
- **Database connection:** Mongo pool `maxPoolSize` around 10–20 (Atlas free tier has connection limits), with timeouts and no reconnect storms.
- **Indexes:** add indexes for every frequent query filter and sort. Remove N+1 `populate` chains.
- **Caching:** cache hot read-only data in memory with a short TTL (single instance).
- **Request path:** no synchronous CPU-heavy work in requests. Login bcrypt is the main CPU cost: keep the cost factor around 10 for new hashes (old hashes still verify).
- **Health and shutdown:**
  - Add a lightweight `GET /health` that doesn't touch the database, and a `GET /health/db` that does.
  - Handle shutdown gracefully. Set the Node heap limit to about 400 MB.
- **Logging:** structured, never including passwords, tokens or personal data.

Commit each item separately. Re-check `docs/ENDPOINTS.md` after each commit.

### PHASE 3: Design system (use Impeccable)
1. Run Impeccable's setup/context step. Use `/impeccable shape` for the key flows and `/impeccable document` to produce `DESIGN.md` and tokens.
2. **Direction:**
   - A confident, fast, focused execution tool for young Indian founders, built on the brand colors.
   - It must not look like a generic SaaS template.
   - Choose dark-first or light-first and log why.
   - Meet WCAG AA contrast, keep focus states visible, and make everything keyboard-navigable.
3. **Layout:** mobile-first, since most testers will be on phones. Check at 360, 768, 1280 and 1440 px.
4. **Motion:**
   - Purposeful, 150–300 ms, animating only transform and opacity.
   - Subtle page and route transitions, micro-interactions on primary actions, and skeleton loaders.
   - Fully respect `prefers-reduced-motion`.
   - No layout shift.
5. **Budgets:** initial JS under 200 KB gzipped, LCP under 2.5 s on 4G, CLS under 0.1.

### PHASE 4: Build the web app (WEB REPO, `development`)
Build in this order, committing per feature and ticking each one in PROGRESS.md:
1. **Foundation:** app shell, routing, typed API client with timeouts and retry, auth (signup, login, logout, forgot/reset password if the back end supports it), create and edit profile, and protected routes.
2. **Core flows** at full parity with the app, in INVENTORY.md priority order. Use the same business rules and validation.
3. **Admin:** admin accounts are sent to `/admin` after login. The server must enforce the role on every request; hiding pages in the UI is not enough.
4. **Every screen needs:**
   - A loading skeleton
   - An empty state
   - An error state with retry
   - Inline form validation
   - An offline notice
   - No dead buttons
5. **Cold-start UX.** When the landing page loads, ping `/health` in the background so the back end starts waking while the user reads. If the API is slow, show a branded "Waking things up…" state with progress and retry, never a blank screen.
6. **PMF basics:**
   - A tiny `track(event, props)` helper that does nothing until a provider is chosen. Fire it on signup completed, profile completed, and each core action.
   - A "Send feedback" link whose URL comes from an env var.
   - List the suggested analytics tool under "Needs your decision".
7. **Back end changes:** only additive endpoints, made on the APP REPO's `development` branch, and added to `docs/ENDPOINTS.md`.
8. **Tests:**
   - Unit tests for the API client and auth.
   - Playwright end-to-end tests for signup → profile → login → each core flow → logout, plus admin login.
   - Run them against the local back end and the TEST database. Write a seed script for test data.

### PHASE 5: Polish
1. Run `/impeccable audit`, `/impeccable critique` and `/impeccable polish` (and its animate step). Fix findings by severity.
2. Run `/unslop` on the new code. Make all copy short, specific and human, with no AI filler.
3. Take Playwright screenshots of every screen at 360 px and 1280 px into `docs/phase2/screenshots/` for the morning review.
4. Run Lighthouse (or equivalent) on landing, login and the main screen. Meet the Phase 3 budgets or log why not.

### PHASE 6: Security review
Review both repos against the Phase 2 list, plus:
- XSS: no unsafe raw HTML.
- CSP and security headers on the static site.
- CSRF protection if cookies are used (SameSite plus origin check).
- No secrets in the frontend bundle (scan the build output).
- Open redirects.
- Clickjacking (`frame-ancestors`).

Write `docs/phase2/SECURITY_REVIEW.md` with each item marked fixed, accepted risk, or needs a decision.

### PHASE 7: Load test (never production)
1. Target the staging back end with the TEST database, or the local back end limited to 512 MB if staging isn't available.
2. Use autocannon or k6 with 100 concurrent users for 2 minutes, using a realistic mix of reads, writes and logins. Test a login burst separately.
3. **Pass criteria (warm instance):** 0 errors apart from intended 429s, p95 under 1 s, and memory under 450 MB.
4. If it fails, profile, fix and retest. Write `docs/phase2/PERF_REPORT.md` with before and after numbers.
5. State plainly in the report that cold starts (about 1 minute after 15 idle minutes) can't be fixed in code on the free plan.

### PHASE 8: Release prep (no merge, no PR)
Write these files:
- `docs/phase2/RUN_LOCALLY_WEB.md`: exact commands to run everything locally.
- `docs/phase2/DEPLOY_WEB.md`:
  - Click-by-click Render steps for the web app as a static site: build command, publish directory, rewrites (SPA fallback and `/api` proxy if used), and security headers.
  - The env var names it needs.
  - Custom domain DNS steps.
  - Any new back end env var names.
  - Release order: back end first, then web.
- `docs/phase2/TESTER_CHECKLIST.md`: 15 flows for the founder to test manually, desktop and phone.
- `docs/phase2/PR_DESCRIPTION.md`: a plain-English summary of changes, risks and test results for each repo, ready for when the founder promotes to production.

Then push the `development` branches.

### MORNING_REPORT.md format (keep under 40 lines)
1. **Done:** phases and features.
2. **Not done yet:** what's next. The next session starts here.
3. **Needs your decision:** HARD STOPS, the analytics tool, the paid-plan recommendation, anything blocked.
4. **Test this first:** top 5 checks, with URLs and commands.
5. **Risks and known issues.**
6. **Decisions made** (link to DECISIONS.md).

Start with Phase 1, or resume from PROGRESS.md.
