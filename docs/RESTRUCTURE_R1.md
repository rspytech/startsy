# Startsy Restructure: Release 1 (autonomous run)

This file has three parts:
- **Part A** is for Rajas, before leaving home (about 10 minutes).
- **Part B** is the product restructure: what Startsy becomes.
- **Part C** is for Claude Code: build, self-test locally, release to production, then notify.

---

## PART A: Before you leave (Rajas)

### 1. Fill in these setup facts (Claude Code reads them)
```
APP_REPO_PATH      = C:\Users\rajas\code\startsy
WEB_REPO_PATH      = ____________________   (startsy.in website repo)
GITHUB_USERNAME    = ____________________   (for the backup notification issue)
ADMIN_EMAILS       = ____________________   (emails that get admin access on the web app)
APP_PROD_BRANCH    = production
WEB_PROD_BRANCH    = production
RENDER_BACKEND     = auto-deploys from APP repo "production", root "backend"?   yes / no
RENDER_WEBSITE     = auto-deploys from WEB repo "production"?                    yes / no
WEBSITE_SERVICE    = static site / web service
LOCAL_MONGOD       = C:\Users\rajas\code\mongodb-8.0.34\bin\mongod.exe   (check this path)
```

### 2. Keep the laptop awake
- Plugged in, with sleep set to "Never" when plugged in.
- Lid close set to "Do nothing" in Windows power settings.
- Pause Windows Update for today, and stay on stable Wi-Fi.

### 3. Check GitHub
- Run `gh auth status` in a terminal. It should show you logged in with rights to merge.
- Branch protection on `production` must allow you to merge a PR without another reviewer. Otherwise the final merge will block.

### 4. Set up notifications to your phone (Remote Control)
1. Install the Claude app on your phone, sign in with the same account, and allow notifications.
2. In the Claude desktop app: Settings → Claude Code → turn on remote control by default. Or type `/remote-control` inside the session.
3. In the session, run `/config` and turn on **"Push when Claude decides"** and **"Push when actions required"**. If it says "No mobile registered", open the Claude app on your phone once.
4. From office: open the Claude app → **Code**, then find the session. A green dot means your laptop is online. You can watch, answer and approve from there.

### 5. Start the session
1. Save this file to `docs/RESTRUCTURE_R1.md` in the app repo, on the `development` branch.
2. Open the Code tab on `C:\Users\rajas\code\startsy`.
3. Permission mode: accept edits. Approve command prompts from your phone when pushed.
4. Send this message:
   `Read docs/RESTRUCTURE_R1.md and execute Part C. If docs/release/R1_PROGRESS.md exists, resume from it.`

### 6. What to expect
- **Usage limit:** if Claude hits it, it stops and can't notify you. Check the session from your phone. After the limit resets, type "continue".
- **Notifications:** you'll get a push for "✅ live", "⛔ blocked" or "↩️ rolled back". A GitHub issue assigned to you is the backup.

---

## PART B: The product restructure

### What Startsy becomes on the web
A focused network for student and first-time founders in India and the people who build with them.

**Two roles only:**
- **Founder:** I'm building something.
- **Builder:** I want to join or help a startup.

A person can hold both roles. Admin is a server-side flag, never a signup option.

**Removed on the web:** the investor role, investor swipe, KYC/PAN, boosts, ads, e-sign, the freelancer and community-member roles, the separate forum, Q&A, media and newsletter tabs, and daily upvote limits.

### One Community instead of separate sections
| Old section | New home |
|---|---|
| Media feed | **Post** (text, image, link) |
| Forums | **Topics** on any post (e.g. Building, Tech, Design, Marketing, Fundraising, Hiring, Campus) |
| Anonymous Q&A | **Question**, with an optional anonymous toggle (author hidden publicly, stored privately for moderation) |
| Blog, newsletters | **Article** (long-form; public SEO page at `/blog/:slug`). Official Startsy articles carry a badge. |

One feed, one composer with three types, filters by type and topic, sorted by Latest or Top this week.

### Site map
- **Public:**
  - `/` landing page
  - `/blog` and `/blog/:slug` (public articles)
  - `/login`, `/signup`, `/privacy`, `/terms`
- **Signed in:**
  - `/home` (Community feed and composer)
  - `/post/:id`
  - `/u/:username` (profile)
  - `/notifications`
  - `/settings`
- **Admin:** `/admin` (moderation queue, users, posts, official articles, topics, metrics)
- **Release 2:** `/teams` (Team Calls, builder discovery, requests). Specified in `docs/STARTSY_PRODUCT_ROADMAP.md`, P1/P2.

### New signup (3 steps, under 2 minutes)
1. **Email**, then a 6-digit code, then a password. The code is verified on the server.
2. **"What brings you here?"** Founder, Builder, or both.
3. **Minimal profile:** name, username, college or city, plus 2–3 fields for the role.
   - **Founder:** startup name, one-line description, stage (idea / prototype / launched)
   - **Builder:** skills (tags), hours per week, one proof link
   - A photo and bio are optional and can be added later.

After signup, users land on `/home` with a welcome card: "Introduce yourself" (prefilled post), "Ask your first question" and "Complete your profile".

### Roadmap
| Release | Scope |
|---|---|
| **R1 (this run)** | P0 security fixes; separate web database; new signup and auth; profiles; unified Community; notifications (in-app); admin and moderation; redesigned landing and app; privacy/terms drafts; release |
| **R2 (next run)** | Teams: Team Calls, builder discovery, requests and accept, contact reveal, day 7/30 check-ins |
| **R3** | Direct messages, weekly email digest, campus pages, reputation |
| **Later, after PMF signal** | Monetization tests; investor showcase of formed teams; decide the APK's future |

The APK stays in **maintenance mode**: security fixes only.

---

## PART C: For Claude Code

### 0. Mode and rules
- **The founder is away.** Run autonomously. Log every decision in `docs/release/R1_DECISIONS.md` and tick progress in `docs/release/R1_PROGRESS.md`. Commit after each task.
- **Read first:** the setup facts in Part A §1, `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/ENDPOINTS.md`, `docs/NOTICED_NOT_CHANGED.md`. Don't re-explore the codebase.
- **Branches:**
  - Build only on `development` in both repos.
  - You are authorized to promote to `production` **only** through §6 (all gates green), and **only** by merging a GitHub PR with `gh`.
  - Never push directly to `production`, never force-push, never disable or bypass git hooks, never rewrite history.
- **Keep the APK working.** It uses the same back end and old database, so old routes and response shapes stay unchanged, except the P0 security fixes.
- **Separate web database.**
  - All web data lives in a new MongoDB database, `startsy_web`. Open it with a second Mongoose connection that reuses the existing `MONGODB_URI` with `dbName: process.env.WEB_DB_NAME || "startsy_web"`.
  - Web code must never read or write the old database.
  - Run web code inside the existing Express service under `/web/v1/*`, in a new module `backend/src/web/` with its own models bound to that connection. One service means no extra Render instance hours.
- **No new production env vars** (you can't set them on Render).
  - Reuse the existing JWT secret, with tokens tagged `aud: "startsy-web"` and rejected by old routes.
  - Reuse the existing mail utility for OTP emails, and Cloudinary for images.
  - Admin access comes from `ADMIN_EMAILS` in Part A, kept in `backend/src/web/config/admins.js` (emails are not secrets).
- **Secrets:** never print, commit or put them in frontend bundles.
- **Never touch production data,** apart from §6 smoke tests: one test account `smoketest+<timestamp>@...`, deleted afterwards.
- **Usage:** skip node_modules and lock files, tail long output, don't re-read files.
- **When stuck:** after 2 identical failures, try one alternative. If still stuck, it's a BLOCKER (see §8).
- **HARD STOP → BLOCKER notification:**
  - Anything needing a Render, Atlas, DNS or paid-service change, or a new production env var
  - Branch protection blocking the merge
  - Any gate in §5 failing after reasonable fixes
  - Any risk to the old database or to APK behavior

### 1. P0 security (APP repo back end). Ships in this release.
1. **`/admin/registerAdmin`:** remove it.
2. **Other `/admin/*` routes:** require `verifyUser` + `isAdmin`, except truly public ones (`apkForWebsite`, `ApkFromAssets`) and the ones the APK calls with a user token (`getAllNewletters`, `getNewsletter`, `leaderboard`). Check `docs/SCREENS.md` before changing any.
3. **`/api/deleteUserAccount/:id`:** require login; only the owner or an admin can delete.
4. **`/api/forgotPassword`:** verify the OTP on the server (single-use, expiring, max 5 attempts). Give the same response for unknown emails. Keep the response shape the APK expects.
5. **`/test/addField`:** remove it.
6. **Session key:** read it from env if present, otherwise use the current value. Log the move to env as a founder TODO.
7. **Logging:** stop logging tokens, user records and push tokens.
8. **General hardening:** add helmet and rate limits on auth, OTP and reset routes. CORS: allow `https://startsy.in`, `https://www.startsy.in` and localhost for `/web/v1/*`, and keep the old routes' current behavior so the APK is unaffected.
9. **Leaked user data:** delete `backend/userdetails.csv` from the tree. Note that making the repo private and rewriting history are founder TODOs.

**Note in the report:** locking admin routes may break the old admin panel if it called them without login. That trade-off is accepted.

### 2. Web back end (`backend/src/web/`)
- **Models** (in `startsy_web`, with indexes):
  - **WebUser:** email (unique), passwordHash, emailVerified, username (unique), name, roles[founder, builder], isAdmin, college, city, bio, avatarUrl, links[]; `founder{startupName, oneLiner, stage}`; `builder{skills[], hoursPerWeek, openToJoin}`; status (active / banned); timestamps.
  - **Otp:** email, codeHash, purpose, expiresAt (TTL index), attempts.
  - **Post:** authorId, type (post / question / article), title, body (markdown), images[], topic, anonymous (questions only), upvoteCount, commentCount, status (visible / hidden / removed), isOfficial, slug (unique, articles), timestamps. Indexes on `{status, createdAt}`, `{topic, createdAt}`, `{type, createdAt}` and `{authorId}`.
  - **Comment:** postId, authorId, body, anonymous, parentId (one level of replies), status.
  - **Vote:** unique `{targetId, userId}`.
  - **Report:** targetType, targetId, reporterId, reason, status. Auto-hide content after 3 distinct reports, pending admin review.
  - **Notification:** userId, type, refs, read.
  - **Topic:** slug, name, order, active. Seed the 7 topics.
- **API** (`/web/v1`):
  - **Auth:** start (email → OTP), verify, set password, login, refresh, logout, forgot, reset. Short-lived access token plus refresh token, with a server-side refresh token hash and rotation.
  - **Users:** `GET/PATCH /me`, `GET /users/:username`.
  - **Posts:** list (cursor pagination, max 20, filters for type, topic and sort), create, get, delete own; vote; comments list/create/delete own; report.
  - **Notifications:** list, mark read.
  - **Admin (`isAdmin`):** users (ban), moderation queue, hide/restore content, official articles, topics, metrics (signups by role, weekly active users, posts by type, reports).
  - **`GET /web/v1/health`:** returns `{ok, commit}`. Use `RENDER_GIT_COMMIT` if Render provides it, otherwise a version stamped at build time.
- **Security:**
  - Validate every input with zod and cap body size.
  - Sanitize markdown on the server (sanitize-html) and render it safely on the client.
  - Never include an anonymous author's identity in any response, admin responses excepted.
  - Check ownership on every write.
  - Rate-limit posting (10 posts and 50 comments per hour).
  - Validate image type and size, and upload through Cloudinary.
- **Auth transport:** prefer same-site requests (e.g. a static-site rewrite of `/api/*` to the back end) if the hosting allows. Otherwise, use a Bearer access token kept in memory plus a refresh token, with strict CSP. Log the choice and its risk.

### 3. Web front end (WEB repo)
- **Framework:** use the existing framework if it's React-based; otherwise React + Vite. Keep the current hosting type; don't change Render settings.
- **Design:** use Impeccable (`/impeccable shape`, then build, then `/impeccable audit`, `critique`, `polish`) and `/unslop` on new code and copy.
  - Brand colors: black `#0A0A0A`, green `#1FD65C`, white `#FFFFFF`.
  - Mobile-first (360 px and up), WCAG AA, visible focus states.
  - Motion: 150–300 ms, transform/opacity only, respect `prefers-reduced-motion`.
  - Budgets: initial JS under 200 KB gzipped, LCP under 2.5 s on 4G, CLS under 0.1.
- **Landing page (`/`):**
  - One line: "The network for India's first-time founders and the builders who join them."
  - Founder and Builder sign-up buttons, a 3-step "how it works", and live recent public articles.
  - No fake numbers or testimonials. The APK link appears only as a small "Android app (beta)" footer link.
- **Screens:** build every page in Part B's site map with loading, empty, error and offline states. On page load, ping `/web/v1/health` so the back end wakes early, and show a branded "Waking up…" state if it's slow.
- **Legal pages:** draft `/privacy` and `/terms` in plain English, marked "Draft, under review". Add a founder TODO for legal review.

### 4. Local self-testing (never against production)
1. Start local MongoDB with `LOCAL_MONGOD` and a `--dbpath` under `%TEMP%\startsy-test-db`. Run the back end locally with `MONGODB_URI=mongodb://127.0.0.1:27017` and the web front end locally.
2. **Seed** the topics, 2 admins, 10 founders, 10 builders and 40 posts of all types.
3. **Automated tests:**
   - API integration tests for auth, posts, anonymity, permissions, admin and rate limits.
   - Playwright end-to-end tests at 360 px and 1280 px:
     - Signup as founder, as builder, and as both
     - Login, logout, forgot/reset password
     - Create a post, a question (anonymous and normal), and an article
     - Vote, comment, report and auto-hide
     - Admin login reaches `/admin`, moderation works, and non-admins are blocked
4. **APK contract check:** start the back end locally and call the APK's key old endpoints (login, getPosts, upvote, profile, notifications, chat list). Confirm status codes and response keys are unchanged from before your changes (compare against the `production` branch run locally). Write the results to `docs/release/R1_CONTRACT_CHECK.md`.
5. **Load test:** 100 concurrent users for 2 minutes on the local back end with the Node heap capped around 400 MB. Pass: 0 errors apart from intended 429s, p95 under 1 s on a warm instance.
6. **Quality checks:** Lighthouse mobile on `/`, `/signup` and `/home` meets the budgets; `npm audit` shows no high or critical issues in new dependencies; a production build succeeds for both repos; and a security self-review against §1–§2.

### 5. Release gate (every item must be green; record the evidence in `docs/release/R1_GATE.md`)
- [ ] All tests pass, twice in a row
- [ ] APK contract check unchanged (except the P0-intended changes)
- [ ] Load test passed
- [ ] Lighthouse budgets met (or a documented minor miss under 10%)
- [ ] No high or critical audit issues
- [ ] Security self-review passed
- [ ] No secrets in the diff or the frontend bundle (scan both)
- [ ] The diff touches no old models, and no old routes beyond P0

### 6. Release to production (back end first, then website)
1. Tag the current `production` tips in both repos `pre-r1-<YYYYMMDD-HHmm>` and push the tags.
2. **APP repo:**
   - `gh pr create` from `development` into `production`, with the release report as the body. Then `gh pr merge --merge`.
   - Poll `https://startsy.onrender.com/web/v1/health` for up to 15 minutes until `commit` matches. Wake it if it's asleep.
3. **Back end smoke tests (production):**
   - The old `/api/authenticate` route still answers correctly (send bad credentials and expect the normal rejection).
   - `/web/v1/health` returns ok.
   - Create the smoke test account, post once, delete the post and the account.
4. **WEB repo:** same PR and merge. Poll `https://startsy.in` until the new build is live (check a build ID in the HTML). Then run smoke tests: `/`, `/signup`, `/blog` load without console errors, and the API is reachable from the site (CORS works).
5. **If any production smoke test fails, roll back automatically:**
   - Open a revert PR (`git revert -m 1 <merge>`) into `production` and merge it. Do the website first if both changed.
   - Wait for the redeploy and re-run the smoke tests.
   - Notify **"↩️ Rolled back"** with the reason.

### 7. Report
Write `docs/release/R1_RELEASE_REPORT.md` (under 50 lines):
- What changed, in plain English
- **"Check this on startsy.in":** 6 steps with exact URLs. For example: sign up as a founder, post a question anonymously, publish an article, open `/admin` with an admin email.
- Known issues
- Founder TODOs:
  - Make the repo private, rotate keys, rewrite history
  - Move the session key to an env var
  - Legal review of privacy and terms
  - Consider moving the website to a static site and paying for the back end
  - Remove the back end's keep-awake ping if instance hours run short
- Decisions taken, and what's next (R2: Teams)

### 8. Notifications (always both channels)
1. **Push to Rajas's phone** with Claude Code's push notification tool, through Remote Control:
   - **"✅ Startsy R1 is live on startsy.in. Report: docs/release/R1_RELEASE_REPORT.md"**
   - **"⛔ Blocked: <one line>. Needs you."**
   - **"↩️ Rolled back: <one line>."**
   Don't push routine progress.
2. **Backup:** `gh issue create` in the app repo, assigned to `GITHUB_USERNAME`, titled the same as the push, with the report (or blocker details) as the body. GitHub notifies the assignee by email and in the GitHub app.

Start with §0, then §1, or resume from `docs/release/R1_PROGRESS.md`.
