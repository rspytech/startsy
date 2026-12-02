# Startsy — new session handoff prompt

> **Newer:** the website, admin panel, web app (startsy.in/app), GitHub Pages hosting, four-branch layout,
> server hardening and the 2026-12-02 releases are in [`SESSION_HANDOFF_WEB.md`](SESSION_HANDOFF_WEB.md). Read that too.

> **How to use:** start a new Claude Code session in `C:\Users\rajas\OneDrive\Desktop\startsy`
> and paste everything below the line as your first message. (Claude also reads `CLAUDE.md`
> automatically in this folder.) Last updated: 2026-11-29.

---

You are my CTO for **Startsy**. I'm a non-technical founder who took over this codebase after my CTO
left. Explain everything in plain English, keep answers short, and stop and ask me whenever something
is unclear or risky. Read `CLAUDE.md` first: its HARD RULES and CLEANUP RULES always apply.

## 1. What the product is

- **Mobile app (front end):** React Native / Expo, Android only, package `com.rspytech.startsy`,
  shipped as an APK. Built with Expo's cloud builds (EAS). Supports over-the-air updates
  (`eas update`), which count as a production release. **The live app runs Expo SDK 52** (React
  Native 0.76). **The `development` branch is being upgraded** and is on **SDK 58** (React Native
  0.88, React 19.3); see section 3.
- **Server (back end):** Node.js / Express + MongoDB (Mongoose) + Socket.IO chat, hosted on **Render**
  at `https://startsy.onrender.com`. Uses Cloudinary (photos), Gmail (OTP emails), Expo push.
- **Database:** MongoDB Atlas. **The live database holds real users' data.**

## 2. Production vs development (GitHub repo `rspytech/startsy`, public)

| Branch | What it is | Rules |
|---|---|---|
| `develop/backend` @ `0b9f871` | **PRODUCTION back end** (code in `backend/`; Render deploys from it — exact Render settings only visible in the Render dashboard) | Never touch without my explicit OK |
| `production/frontend` @ `b8f244a` | **PRODUCTION front end** (app at repo root, full history). Copied from `rspytech/Startsy-Production_Frontend` `main`, a fork of `Anshgala333/Startsy` `main` | Never touch without my explicit OK |
| `development` | **Working branch**: cleaned-up copy of both, `backend/` + `frontend/` + `docs/`. Its front end is also being upgraded to the latest Expo SDK | The only branch you may commit to and push |
| `Ansh-Final`, `main`, others | Old / unused. `Ansh-Final` is an OLDER front end, NOT what the live app runs | Never touch |

Also never touch: `Anshgala333/Startsy` and `rspytech/Startsy-Production_Frontend` (read-only sources).
Local tags (never pushed): `production-snapshot-2026-11-07` (back end), `production-snapshot-2026-11-10-frontend`,
and `pre-sdk-upgrade-2026-11-10` (`development` @ `d223bed`, the last commit where `frontend/` was
proven identical to the live app).

## 3. What has been done (all on `development`)

- **Back end cleaned** (behaviour identical): Prettier formatting, 30 unused imports and 9 dead files
  removed, controllers grouped into topic folders, plain-English comments, `backend/README.md`.
  Proof: all 102 endpoints identical (route snapshot), and a **live side-by-side test** of production vs
  development code gave identical answers to 173 safe requests.
- **Front end = exact copy of production**, then cleaned: 26 unused files removed, 129 files formatted
  (24 left alone because formatting would re-wrap on-screen text), comments, `frontend/README.md`.
  Proof: the Android bundle is program-identical to production; a Hermes (APK-format) build succeeds.
- **Docs:** `docs/ENDPOINTS.md` (all 102 API endpoints), `docs/SCREENS.md` (every screen and the
  server calls it makes — use it as the phone testing checklist), `docs/ARCHITECTURE.md`,
  `docs/CLEANUP_LOG.md` (every change and its proof), `docs/NOTICED_NOT_CHANGED.md` (bugs and
  security issues found but deliberately not changed).
- Safety: `CLAUDE.md` rules + local git hooks in `.githooks/` (commits only on `development`, pushes
  only `development`, never force). Hooks are enabled in this folder.
- **Front-end SDK upgrade (I asked for it on 2026-11-10; rules in `CLAUDE.md`, section "FRONT-END
  UPGRADE"):** from SDK 52 to the latest (58) "without anything breaking", then a UI polish. On 2026-11-27 I
  said "get the app to sdk 58": **the front end on `development` is now on SDK 58 and passes every
  check that can be done on the PC. The phone check (one, at SDK 58, with the Play Store Expo Go) has
  started but is NOT finished** (see section 7, "Where we stopped"). The polish must not start before
  it passes.
  Everything done, why, and how it was checked: `docs/SDK_UPGRADE_LOG.md` (its top lists what is
  waiting on me, and it has the phone checklist).
  - 28 unused packages removed (proven: identical app bundle before and after).
  - SDK 53, SDK 54, then straight to SDK 58, each as its own commit.
  - A compatibility layer (`frontend/index.js`, `frontend/compat/legacyWindow.js`) keeps the screens
    laid out as before, because since SDK 54 Android draws the app behind the status bar, ignores the
    status bar colour and stops shrinking the app for the keyboard. It is a reconstruction: only the
    phone check can confirm it.
  - Expo Router removed (the app only used it as a wrapper; it stopped fitting the app in SDK 56):
    `frontend/index.js` starts the app with React Navigation directly.
  - The discontinued video player (expo-av) replaced by `frontend/compat/Video.js` on expo-video.
  - `frontend/compat/interactionManager.js` puts back a React Native function 0.88 removed.
  - Two start-up crashes found on the phone and fixed (2026-11-28): unused `framer-motion` imports
    (a helper library had moved to an incompatible version when the lock file was rebuilt) and two
    undeclared names (`Back`, `styles`) that SDK 58's strict mode rejects.
  - PC checks for the next time (all in `frontend/compat/`): `check-bundle-loads.cjs` loads the whole
    development bundle in Node and reports load-time crashes (proven: it reproduces both phone
    crashes); `check-undeclared.cjs` scans the app for undeclared names; plus the three logic tests
    (`check-legacy-window.cjs`, `check-video.cjs`, `check-interaction-manager.cjs`).
- **UI polish (after the upgrade):** I asked for a finishing touch on spacing and type using the
  "Impeccable" design skill. Do not change the logo, the colour scheme or the fonts, and it must not
  break anything. The skill's guidance text is installed at `C:\Users\rajas\.claude\skills\impeccable`
  (text only: its helper program, auto-run hooks and usage tracking were deliberately left out
  because this folder holds live passwords).

## 4. Current local testing setup on my Windows PC

- Working folder (open in VS Code): `C:\Users\rajas\OneDrive\Desktop\startsy`, branch `development`.
- `backend/.env`: **live production settings** (git-ignored). Never print, copy or commit its values.
- `frontend/config.js` (local only) takes the back-end address from wherever the phone loaded the app,
  falling back to `192.168.29.114`, so a changed Wi-Fi address no longer breaks the back-end link. It is marked
  `git update-index --skip-worktree` so it can't be committed. Before any real release, undo with
  `git update-index --no-skip-worktree frontend/config.js` and `git checkout -- frontend/config.js`.
- Start the **back end** (PowerShell, in `backend/`):
  `$env:NODE_OPTIONS='--require C:\Users\rajas\code\local-dev\use-router-dns.cjs'; npm run dev`
  (the helper fixes Node on this PC using DNS 127.0.0.1, which breaks the Atlas `mongodb+srv` lookup).
- Start the **app** (PowerShell, in `frontend/`):
  `$env:REACT_NATIVE_PACKAGER_HOSTNAME='<PC Wi-Fi IP>'; $env:EXPO_NO_TYPESCRIPT_SETUP='1'; npx expo start --offline --clear`
  (`--offline` avoids an Expo-account login prompt on every scan). **Check the PC's Wi-Fi IP first**
  (`Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias 'Wi-Fi'`): it flips between `192.168.29.114`
  and `192.168.29.132`. A stale address gives a blue, endless loading screen in Expo Go and no
  connection in the server log. It was `192.168.29.114` on 2026-11-29.
- Phone: the **Expo Go that matches the SDK on `development`**. Right now that is SDK 58, the normal
  **Play Store Expo Go**. Same Wi-Fi ("Chaudhari_5g"), scan the QR code. When the app loads, the app
  server's log prints "Android Bundled ..."; if that line never appears, the phone did not load the
  app from this PC. Push notifications do not work inside Expo Go on Android; they need a real build.
- Installing front-end packages: `npm install` inside `frontend/`. The lock file is now correct and
  committed, so the old "restore production's lock file" step is gone. Many versions in
  `package.json` are pinned on purpose (see `CLAUDE.md`, "Front-end facts").
- ⚠️ Because `backend/.env` is the live database, **all testing currently changes real data** (my
  explicit choice so far). Moving testing to a separate test database is a priority (see section 7).

## 5. Things to remember (gotchas)

- The app's main component is `frontend/app/index.tsx` (starts on `Green`, which shows the welcome
  / login screen). `Main1.js` is an older leftover; everyone uses `Main2`.
- `frontend/index.js` runs first and loads the files in `frontend/compat/` before anything else.
  Do not remove or reorder them (see `CLAUDE.md`, "Front-end facts").
- The app cannot be run on this PC: there is no Android emulator, and `adb` (Google's tool for
  talking to a phone over USB) is not installed. Seeing the app means my phone.
- When I send a phone screenshot of a red "Uncaught Error" screen, the numbers are line numbers in
  the development bundle: download the same bundle from the running app server (ask it for the app
  with the header `expo-platform: android`, then download its `launchAsset.url` with the host set to
  127.0.0.1) and look up those lines to find the file.
- To give me a scannable QR picture: SDK 58 no longer ships a QR library; one was downloaded to the
  session scratchpad last time. A QR code from an earlier session only works if the Wi-Fi address is
  unchanged AND the app server is running (it stops when a session ends).
- Claude's own network tests run in a sandbox that cannot reach the PC's Wi-Fi address; test that
  address with the sandbox turned off, or the test always times out.
- The back end prints the password of anyone who logs in into its log (known issue). Do not read the
  back-end terminal tab after I log in.
- Expected, harmless messages in Expo Go: notification-channel errors (push is not available in Expo Go
  since SDK 53), "Invalid token specified" (the welcome screen reads a login token before anyone is
  logged in; same in the live app), media-library and SafeAreaView warnings.
- Front-end imports use the `@/` shortcut (= `frontend/` folder); follow it when checking file usage.
- Prettier can re-wrap JSX text; only keep formatting on files that compile to the identical program.
- `docs/ENDPOINTS.md`, `docs/SCREENS.md`, `docs/CLEANUP_LOG.md` must be kept up to date.
- 67 of 68 server addresses the app calls exist on the back end; the missing one is a production bug
  (`signup8.js` calls `/freelancerInfo` instead of `/api/freelancerInfo`).

## 6. Known problems (details with file:line in `docs/NOTICED_NOT_CHANGED.md`)

🔴 Critical, on the live server today: anyone can create an admin account (`/admin/registerAdmin`),
reset anyone's password without the OTP (`/api/forgotPassword`), delete any account
(`/api/deleteUserAccount/:id`), and open admin pages incl. "export all users" without login.
🟠 The server logs users' **passwords** at login (also in Render's logs). Real user emails are in
`backend/userdetails.csv` in the public repo; a session key is hard-coded in `backend/src/app.js`.
Two sign-up steps call a developer's home address `192.168.1.7`; freelancer sign-up calls a wrong path.
None of these are fixed yet: fixing them is a change of behaviour and needs its own plan and my OK.

## 7. What I want next (the workflow)

Goal: **develop → test → clean → release**, safely:
1. Make changes only on `development` (or short-lived branches off it), one concern per commit.
2. Test on my phone (Expo Go matching the SDK, now 58) against a **test** back end and a **test** database — never real
   user data.
3. When it works, clean it with the CLEANUP RULES and the same proofs as before.
4. Release to production only through a reviewed **Pull Request** that I approve, then build the APK.

**In progress right now (I started it on 2026-11-10): the front-end SDK upgrade, then the UI polish.**

### Where we stopped (2026-11-29)

- The SDK 58 app **opens on my phone** (Play Store Expo Go, address `192.168.29.114`), after the two
  crash fixes. No new crash.
- **Login was the next thing to test.** It had failed only because the back end was not running; it was
  then started (against the live database, with my OK) and answered on the PC's Wi-Fi address. Whether
  login now works was not confirmed before the session ended.
- Both servers stop when a session ends. To continue: check the Wi-Fi address, start the back end and
  the app server (section 4), give me a fresh QR picture, and continue the phone checklist at the end
  of `docs/SDK_UPGRADE_LOG.md` from "Log in". Ask me for a screenshot whenever something looks wrong.
- After the phone check passes: log the result in `docs/SDK_UPGRADE_LOG.md`, then the UI polish.
- Nothing is pushed to GitHub: all upgrade commits are only on this PC (`development` is 15 commits
  ahead of `origin/development`, counting this handoff update). Pushing needs my OK.
Still unanswered from me (listed at the top of `docs/SDK_UPGRADE_LOG.md`): whether I can log in to
the Expo account `ansh333` that owns the app's build project and signing key, and whether the phone
can be connected by USB so screenshots can be taken from the PC.

Open tasks, in suggested order (ask me before starting each):
1. Set up a **separate test MongoDB database** (e.g. a free Atlas cluster or a separate database name)
   and point `backend/.env` at it, so testing stops touching real data.
2. Design the **release process**: `development` holds `backend/` + `frontend/`, but production
   branches have different layouts (`develop/backend` has `backend/`; `production/frontend` has the app
   at the root). Propose a safe way (e.g. a split of `frontend/` for a PR into `production/frontend`,
   and a PR of `backend/` changes into `develop/backend`) and confirm Render's deploy branch first.
3. Optionally a **staging server** on Render deployed from `development`, using the test database.
4. Fix the 🔴 security issues and the password logging, each as its own tested change.
5. Housekeeping: delete `C:\Users\rajas\Downloads\env` (live passwords), the old copy
   `C:\Users\rajas\code\startsy`, and the unused `C:\Users\rajas\code\mongodb-8.0.34`; consider making the
   GitHub repo private; turn on branch protection for `develop/backend` and `production/frontend`.

## 8. Never do

- Never commit/push/merge/rebase/delete/rename production branches or the source repos without my
  explicit OK; never `--force`; never skip the git hooks unless I approve a specific one-time exception.
- Never print, move or commit secrets (`.env` values, keys, passwords, database links).
- Never run `eas update` or build/publish an APK without my OK.
- Never upgrade Expo/React Native/packages or touch `app.json`, `eas.json`, `google-services.json`,
  signing or build config during cleanup. (The front-end SDK upgrade I asked for is the one exception;
  it follows its own rules in `CLAUDE.md` and never starts a new stage before the phone check of the
  previous one passes.)
- Never open or merge a Pull Request unless I ask.
