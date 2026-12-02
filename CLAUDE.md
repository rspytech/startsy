# CLAUDE.md — rules for working on Startsy

The owner is a non-technical founder. Explain everything in plain English.

## GitHub branches (since 2026-12-02)

The founder asked (2026-12-02) for exactly four working branches. Branch names cannot contain spaces.

| Branch | What it is | Folders | What publishes from it |
|---|---|---|---|
| `production-app` | Startsy app, production (GitHub's default branch) | `backend/` (Express + MongoDB server), `frontend/` (React Native / Expo app) | **Render** runs the live server (startsy.onrender.com) from `backend/` (Render's root directory is `backend`, so app-only changes do not redeploy it). **Expo** builds a new APK on every push that changes `frontend/` (`frontend/.eas/workflows/build-apk.yml`; Expo's GitHub base directory is `frontend`) |
| `development-app` | Startsy app, development (testing) | `backend/`, `frontend/`, `docs/` | nothing |
| `production-web` | Startsy website, production | `website/` (startsy.in, React + Vite), `admin/` (admin panel, Create React App) | **GitHub Pages** publishes startsy.in on every push (`.github/workflows/website-pages.yml` runs `website/build-with-admin.sh`, which also builds `admin/` into `/admin`; only `production-web` may deploy to the `github-pages` environment). GoDaddy DNS points `startsy.in` and `www` at GitHub; free Pages needs this repo to stay public |
| `development-web` | Startsy website, development (testing) | `website/`, `admin/`, `docs/` | nothing |

The website has no server of its own: the admin panel talks to the app's server (`REACT_APP_URL`, set
in `admin/.env`, git-ignored). A release is a Pull Request from a development branch into its
production branch, merged only with the founder's OK.

Old branches (`develop/backend`, `production/frontend`, `production/website`, `development`, `main`,
`Ansh`, `Ansh-Final` and the intern branches) were deleted from GitHub on 2026-12-02. Every one is in
the backup file `C:\Users\rajas\OneDrive\Desktop\startsy-github-backup-2026-12-02.bundle`
(restore one with `git fetch <bundle> refs/remotes/origin/<name>:refs/heads/<name>`). Where the
history below names them: `develop/backend` became `production-app` (`backend/`), `production/frontend`
became `production-app` (`frontend/`), `production/website` became `production-web`, and `development`
was split into `development-app` and `development-web`.

History of the folders: `admin/` was added 2026-11-29 from the founder's zip (originally
Anshgala333/StartsyAdmin `main` @ fbba1f6); `website/` likewise (originally jashDevkar/startsy-web
`main` @ 3b7a523 plus unsaved edits to `index.html` and `src/Sroll.jsx`). The Netlify site "startsy"
was the website's previous host. The production front end was copied 2026-11-10 from
rspytech/Startsy-Production_Frontend `main`, itself a fork of https://github.com/Anshgala333/Startsy.

Snapshots (local tags, never pushed):
- `production-snapshot-2026-11-07` → `develop/backend` @ 0b9f871 (back end)
- `production-snapshot-2026-11-10-frontend` → Anshgala333/Startsy `main` @ b8f244a (real production front end, = `production/frontend`)
- `production-snapshot-2026-11-07-frontend` → `Ansh-Final` @ ef8d040 (older front end, superseded)
- `pre-sdk-upgrade-2026-11-10` → `development` @ d223bed (last commit where `frontend/` was proven identical to production)

`frontend/` on `development` = production front end (`production/frontend` @ b8f244a, copied in
commit fa0eb9a) **plus a behaviour-identical cleanup** (commits 76c3372..dc3c251: 26 unused files
removed, 129 files formatted, comments, README; the Android bundle was proven program-identical).
**Since 2026-11-10 it is also being upgraded to the latest Expo SDK** (see FRONT-END UPGRADE below), so
it is no longer identical to production; the identical version is the tag `pre-sdk-upgrade-2026-11-10`.
`backend/` on `development` = `develop/backend` plus its cleanup (all 102 endpoints proven identical).
Full history and proofs: `docs/CLEANUP_LOG.md` and `docs/SDK_UPGRADE_LOG.md`. The earlier front-end
cleanup of `Ansh-Final` no longer applies.
New Claude session? Also read `docs/SESSION_HANDOFF.md`.

## HARD RULES (never break these)

1. Never commit, merge, rebase, push, force-push, delete or rename anything on the production
   branches (`production-app`, `production-web`, and anything Render, Expo or GitHub Pages publishes
   from), nor on any branch of Anshgala333/Startsy or rspytech/Startsy-Production_Frontend,
   until the founder explicitly says so.
2. Every commit goes on `development-app` (app and server) or `development-web` (website and admin
   panel) only. Before every commit, run `git branch --show-current` and confirm it is one of them.
3. Push only `development-app` and `development-web` to origin. Never push any other branch or tag,
   and never use `--force`. (Founder-approved exceptions: 2026-11-10 created `production/frontend`;
   2026-12-01 created `production/website`; 2026-12-02 created the four current branches and deleted
   all the others, with `--no-verify` because the local hooks block it.)
4. Never connect to or run anything against the production database. Never print, move
   or commit secrets (keys, passwords, database links). Refer to them by variable name only.
5. If anything is unclear or risky, stop and ask the founder.

Local git hooks in `.githooks/` enforce rules 2 and 3. Enable them once per clone with:
`git config core.hooksPath .githooks`

## CLEANUP RULES (for the development branches)

Goal: same behavior and logic as production, but cleaner and easier to understand.
Do not optimize, fix, upgrade or add features.

These rules apply in full to `backend/`. For `frontend/` they are partly replaced by the FRONT-END
UPGRADE section below (the founder's decision on 2026-11-10).

Allowed:
- Consistent formatting (add Prettier/ESLint config only if absent; auto-format only)
- Clearer names for files, variables and functions, when the rename is safe and every
  reference is updated
- Splitting very long files or functions into smaller ones with identical behavior
- Removing unused imports, variables and files, only when 100% sure they are unused
- Plain-English comments explaining what and why
- A logical folder structure (routes, controllers, models, utils) with imports updated
- README files explaining how to run things

Forbidden:
- Changing API routes or request/response shapes
- Changing database collection or field names
- Changing business logic or the authentication flow
- Changing environment variable names
- Changing dependency versions
- Changing user-facing error messages
- Adding or removing features

Front end, additionally (for cleanup work; the upgrade section below says what it replaces):
- No visible changes to screens, text, styling or navigation
- Do not upgrade Expo (SDK 52), React Native (0.76) or any package
- Do not touch `app.json`, `eas.json`, `google-services.json`, `babel.config.js`, signing or build config
- Prove every front-end change with a before/after Android bundle build (`npx expo export --platform android
  --no-bytecode`): byte-identical, or program-identical when only quote style differs.
- Prettier can re-wrap on-screen JSX text: keep formatting only on files that compile to the identical
  program (24 screens were deliberately left unformatted; see `docs/CLEANUP_LOG.md`).

## FRONT-END UPGRADE (founder-approved 2026-11-10)

On 2026-11-10 the founder asked for two things on `frontend/`:
1. Upgrade from Expo SDK 52 to the latest SDK (58) "without anything breaking".
2. Afterwards, a UI/UX polish (spacing, type sizes and similar). Do not change the logo, the colour
   scheme or the fonts, and the polish must not break anything.

For `frontend/` only, this replaces the cleanup rules that forbid changing dependency versions, making
visible changes, and touching `app.json` / `babel.config.js` / build config. Everything else still
applies: the HARD RULES, the back-end cleanup rules, and no changes to server calls, business logic,
on-screen text or features beyond what the upgrade forces.

How the upgrade is done:
- **Stages:** SDK 52 → 54, then (founder's change of plan on 2026-11-27: "get the app to sdk 58")
  straight from 54 to 58, with **one phone check at SDK 58** instead of one after each stage. The
  polish comes last, in separate commits. **`frontend/` is on SDK 58 now; the phone check is open.**
- **Before the polish starts**, SDK 58 must pass: `npx expo-doctor`, the type-check no worse than
  before, a full Android bundle build (`npx expo export --platform android`), the logic tests in
  `frontend/compat/`, and a check of every screen in `docs/SCREENS.md` on a phone.
- **Going back:** local tag `pre-sdk-upgrade-2026-11-10` (d223bed) is the last commit where `frontend/`
  was proven identical to production.
- **Log:** every change, why, and how it was checked goes in `docs/SDK_UPGRADE_LOG.md`. Open questions
  for the founder are listed at the top of that file.
- **Release:** an SDK upgrade cannot ship as an over-the-air update. It needs a new APK, which needs the
  founder's OK (never run `eas build`, `eas update` or publish anything without it).
- **Automatic APK builds (since 2026-11-30):** an Expo Workflow (`frontend/.eas/workflows/build-apk.yml`)
  builds an APK on every push to `production-app` that changes `frontend/`, so merging the founder-approved release PR there
  is the build OK. Never push anything else to that branch (see `docs/RELEASE_PLAN.md`, Phase 2).

## Front-end facts (code in `frontend/`)

- Main app component: `frontend/app/index.tsx` (registers every screen, starts on `Green`, sets up push
  notifications). `Main1.js` is never opened; everyone uses `Main2`. Screens and their server calls:
  `docs/SCREENS.md`. (The old leftover `app/(tabs)/index.tsx` was deleted in the upgrade.)
- Start-up, since the upgrade: `frontend/index.js` is the first file ("main" in `package.json`). It
  loads `compat/legacyWindow.js` (recreates the old Android layout: status bar strip, window height,
  shrinking for the keyboard) and `compat/interactionManager.js` (puts back a React Native function
  0.88 removed), then starts the app: touch root view, safe-area provider, React Navigation's
  container, the layout frame, `app/index.tsx`. **Do not remove or reorder these**: 68 screens size
  themselves from the window height the moment their file loads. The app no longer uses Expo Router
  (removed in the upgrade); the screens take `useFocusEffect` / `useNavigation` from
  `@react-navigation/native`. `compat/Video.js` replaces expo-av's video player. Why and how each was
  checked: `docs/SDK_UPGRADE_LOG.md`. Logic tests: `node compat/check-legacy-window.cjs`,
  `node compat/check-video.cjs`, `node compat/check-interaction-manager.cjs`.
- `frontend/.env` sets `EXPO_PUBLIC_USE_RN_FETCH=1` (keeps React Native's own `fetch`; do not remove).
- Imports use the `@/` shortcut (= the `frontend/` folder). Any "is this file used?" check must follow it.
- Packages: install with `npm install` inside `frontend/`. Since the upgrade started, `package.json` and
  `package-lock.json` are changed on purpose and committed (the old advice to restore production's lock
  file no longer applies). Many versions in `package.json` are **pinned on purpose**, including the
  navigation packages and the `overrides` block: left alone, npm picks 2026 releases that do not fit
  the SDK in use. Change them only as part of an SDK step, and log it.
- There is no `babel.config.js` any more (Expo's default is used; see the log, step 1.3).
- Test on a phone with the **Expo Go version that matches the SDK in `frontend/package.json`** (see the
  Status table in `docs/SDK_UPGRADE_LOG.md`). On this Windows PC start Expo with
  `$env:REACT_NATIVE_PACKAGER_HOSTNAME='<PC Wi-Fi IP>'; $env:EXPO_NO_TYPESCRIPT_SETUP='1'; npx expo start --offline --clear`.

## Local testing setup (founder's PC: `C:\Users\rajas\OneDrive\Desktop\startsy`)

- `frontend/config.js` is changed locally to point at the PC's back end and is hidden from git with
  `git update-index --skip-worktree`. It must never be committed; undo with `--no-skip-worktree` and
  `git checkout -- frontend/config.js` when testing ends.
- `backend/.env` (git-ignored) currently holds the **live production settings**: the founder explicitly
  chose (2026-11-07) to test locally against the live database. This is the only exception to rule 4;
  do not widen it, never print its values, and remind the founder that a separate test database is the
  priority. Start the back end with
  `$env:NODE_OPTIONS='--require C:\Users\rajas\code\local-dev\use-router-dns.cjs'; npm run dev`
  (fixes Node's broken DNS on this PC for the Atlas `mongodb+srv` address).

Method:
- One small concern per commit, with clear messages (e.g. `refactor: split user routes into controller`).
- After each commit, verify nothing broke. With no test database, do not start the server;
  use static checks (syntax check, lint, imports resolve, front-end bundles).
- Keep `docs/ENDPOINTS.md` (every API endpoint) and `docs/SCREENS.md` (every screen) up to date.
- Never open a PR or merge anything unless the founder asks.
