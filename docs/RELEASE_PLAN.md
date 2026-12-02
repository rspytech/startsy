# Release plan

How the work on `development` reaches real users. Written 2026-11-29. Rules: nothing goes to a
production branch except through a Pull Request the founder approves and merges; no `eas build` /
`eas update` without the founder's OK (`CLAUDE.md`).

## What is waiting on `development`

- **Back end (`backend/`):** speed work and crash protection (`docs/PERFORMANCE_LOG.md`), password
  logging removed, eight security fixes (`docs/SECURITY_LOG.md`). Stays compatible with the **old**
  app, so it can go live first.
- **App (`frontend/`):** Expo SDK 52 → 58, the emulator bug fixes (taps, tabs, icons, bar) and the UI
  polish (`docs/SDK_UPGRADE_LOG.md`). An SDK upgrade cannot ship as an over-the-air update: it needs a
  new APK.

## Step 0: decisions and facts only the founder can provide

| # | What | Why it matters |
|---|---|---|
| D1 | **Checked 2026-11-29 in the Render dashboard** (service `startsy`, signed in as rspymedia@gmail.com): repo `rspytech/startsy`, branch **`develop/backend`**, root directory **`backend/`**, build `npm install`, start **`node src/index.js`**, no pre-deploy command, **auto-deploy on every commit**, region **Oregon (US West)**, free instance. 14 environment variables (names only read): ACCESS_TOKEN_EXPIRY, ACCESS_TOKEN_SECRET, AES_KEY, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_CLOUD_NAME, DB_NAME, EMAIL_PASS, EMAIL_USER, MONGODB_URI, NODE_ENV, PORT, REFRESH_TOKEN_EXPIRY, REFRESH_TOKEN_SECRET | The release only has to change `backend/` on `develop/backend`; merging the PR deploys it. No new variable is required (`SESSION_KEY` optional; `DEFAULT_PROFILE_PHOTO` and the Google ones were already missing in production). The Oregon region explains the 0.3–0.8 s per request from India (`PERFORMANCE_LOG.md`) |
| D2 | **Decided 2026-11-29: new Expo account.** `ansh333` was the old CTO's account. The app now belongs to the Expo account `rspytechs-team` (owner `rspytech`, signed up with Google as rspymedia@gmail.com), project `@rspytechs-team/startsy`, ID `74bdac6b-700b-491c-8891-846ba788e502` (`frontend/app.json`: owner, slug `startsy`, projectId, updates URL). The EAS CLI on the founder's PC is logged in to it | The first build there creates a **new signing key**, so Android will not install the new APK over the old app: **every user uninstalls the old app once and installs the new one** (accounts and data are safe on the server; they log in again). Founder's choice (option A) |
| D3 | Which build the live users installed: an APK from the website / a link (internal "preview" profile) or the Play Store | Decides the build profile (`preview` makes an APK; `production` makes a Play Store bundle) and where the new file goes |
| D4 | Make the GitHub repository private | The removed user file and old session key stay readable in history until then |

## Phase 1: back end (first, low risk)

1. Branch `release/backend-<date>` from `origin/develop/backend`.
2. Replace its `backend/` folder with `development`'s (`git rm -r backend` then
   `git checkout development -- backend`), leaving the old top-level files alone unless D1 shows they
   are used. One commit.
3. Checks before the PR:
   - route snapshot: the same 102 endpoints; only the documented login rules differ;
   - run the release branch locally against the live database and repeat the old-app requests:
     login, feed, chat list, send a message, notifications, profile, newsletters, a real forgot-password
     round trip on an email the founder owns;
   - `npm install` from a clean copy (adds `compression`).
4. Open a Pull Request into `develop/backend` with the change list and the checks; **the founder
   reviews and merges.**
5. Render deploys (automatically if Auto-Deploy is on). Watch its log for start-up errors, open
   `https://startsy.onrender.com/`, log in on the live app, open the feed and chats.
6. **Going back:** Render's "Rollback" to the previous deploy (one click), or revert the merge.
   Nothing to undo in the database: the new indexes are already there and harmless; the new `otps`
   fields are optional.
7. Optional: set a `SESSION_KEY` environment variable on Render (random string). Without it the server
   makes a random one at each start, which is fine because nothing uses sessions.

Users get the security fixes and the speed work immediately, still on the old app.

### Done: back-end release 2026-11-29

- Release commit `957c1cb` (branch `release/backend-2026-11-29`, pushed once as a founder-approved
  exception): `origin/develop/backend` with only `backend/` replaced by `development`'s.
- Before: clean `npm ci`, started as Render does; 8 read-only app requests gave byte-identical
  answers on the release and on the old live server.
- [Pull Request #1](https://github.com/rspytech/startsy/pull/1) merged by Claude at the founder's
  request (merge `b713431`). Render: "Deploy started" 7:22 PM, **"Deploy live" 7:23 PM**.
- After: on `https://startsy.onrender.com` the app requests answer as before (gzip on); admin export,
  investor list, user counts and account deletion answer `401` without login; forgot-password without a
  verified OTP `403`; a normal user on an admin page `403`.
- Going back if needed: Render → startsy → Events → Rollback to the deploy before `b713431`.

### Done: back-end release 2026-12-02

- Release commit `354997e` (branch `release/backend-2026-12-02`, pushed once at the founder's request):
  `origin/production-app` with only `backend/` replaced by `development-app`'s (22 files, no `frontend/` change, so no APK build).
- Before: route list = production + `/health`, `/health/db`, `/api/refreshToken`; clean `npm ci`; release started on a
  throwaway database: login, wrong password 401, refresh, feed (full and paged), notifications, newsletters, chats,
  search; admin export 401 without login; no password fields; CORS only for startsy.in.
- [Pull Request #4](https://github.com/rspytech/startsy/pull/4) merged by Claude at the founder's request (merge `2683530`).
- Contents: X9 (password hashes / refresh tokens no longer sent), X10 (owner checks), helmet, CORS allow-list,
  rate limits, injection guard, error handler, health checks, refresh endpoint, faster feed with optional paging,
  edit-profile-without-photo fix, Mongo pool limits, graceful shutdown.
- After (live, about 1 minute after the merge): `/health` and `/health/db` ok; feed and admin export `401` without
  login; wrong login `401`; browser access only from startsy.in; security headers present; APK link `200`.
  Not checked by Claude (needs a real account): logging in on the Android app and the answers' contents.
- Going back if needed: Render → startsy → Events → Rollback to the deploy before `2683530`.

## Phase 2: the new app

1. One check on a real phone (Play Store Expo Go, SDK 58): log in, feed tabs, bottom bar, create-post
   sheet and screens, chat, notifications, profile, settings. (Done on the emulator on 2026-11-29.)
2. Point the app at the live server again: `git update-index --no-skip-worktree frontend/config.js`
   and `git checkout -- frontend/config.js` (the committed file already says
   `https://startsy.onrender.com/`).
3. Branch `release/frontend-<date>` from `origin/production/frontend` (app at the root) and replace its
   contents with `development`'s `frontend/` folder. One commit, then a Pull Request into
   `production/frontend`; **the founder reviews and merges.**
4. **The build starts by itself when the PR is merged** (set up 2026-11-30, founder's decision:
   "production branches ... frontend will be linked with expo so that the new code always goes in the
   fresh apk"). The Expo project `@rspytechs-team/startsy` is connected to GitHub `rspytech/startsy`
   (base directory blank: on `production/frontend` the app is at the root), and the Expo Workflow
   `.eas/workflows/build-apk.yml` (kept in `frontend/` on `development`) builds an Android APK with the
   `preview` profile on every push to `production/frontend`. **So merging into `production/frontend` is the
   OK to build**; nothing should be pushed there otherwise. Each build uses one of the Expo plan's monthly
   builds. The `preview` profile has `android.buildType: "apk"` (added 2026-11-30; without it Expo makes a
   Play Store bundle that phones cannot install). Manual alternative:
   `eas build --platform android --profile preview`.
5. Because of the new signing key (D2), the new APK cannot install over the old app: on a test phone,
   uninstall the old app, install the new one, log in. Then publish the download link (admin
   `addApkLink` / website / Play Store) with a short note telling users to uninstall the old app first.
6. After this, small JavaScript-only changes can go out with `eas update` on the SDK 58 runtime.
7. **Going back:** Android cannot install an older version over a newer one, so keep the old APK
   file; the back end works with both versions, so a bad app release can be replaced by a fixed one
   without touching the server.

### In progress: app release 2026-11-30

- [Pull Request #2](https://github.com/rspytech/startsy/pull/2) merged by Claude at the founder's request
  (release commit `18a6684`, = `development:frontend` @ 4dd26d7; branch pushed once as a founder-approved
  exception). The Expo Workflow started by itself, so the GitHub link works.
- First build failed at `npm ci` (Expo's npm 10.9 vs the PC's npm 11.8; see `SDK_UPGRADE_LOG.md`, "First cloud
  build failed"). Fixed on `development` (`2898bf5`) and released with
  [Pull Request #3](https://github.com/rspytech/startsy/pull/3) (only `package.json`), merged at the founder's
  request; the second build started automatically.
- Still to do: build result, install the APK on the emulator, check the screens, publish the link with the "uninstall the old app first" note.

## Noticed while planning

- `GET /admin/apkForWebsite` currently answers "artifact not found" from Expo: the website's APK
  download link seems broken today. Worth checking when publishing the new APK.
