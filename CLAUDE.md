# CLAUDE.md: the one guide to Startsy

The owner is a non-technical founder. Explain everything in plain English.

This is the **only** working document for the project (founder's decision, 2026-12-07). It replaced every
earlier handoff, log, plan and README. The one other document kept is the marketing handover,
`docs/marketing/WEB_APP_FEATURES.md` (on the web branches only); `README.md` is only a short public front page for
GitHub that points here. **Keep this file up to date** instead of
writing new docs: update the "Current state" and "Open items" sections whenever something changes, and keep
it the same on `development-app` and `development-web`. Older detail is in git history (`git log -- docs/`).

---

## 1. HARD RULES (never break these)

1. Never commit, merge, rebase, push, force-push, delete or rename anything on the production
   branches (`production-app`, `production-web`, and anything Render, Expo or GitHub Pages publishes
   from), nor on any branch of Anshgala333/Startsy or rspytech/Startsy-Production_Frontend,
   until the founder explicitly says so.
2. Every commit goes on `development-app` (app and server) or `development-web` (website and admin
   panel) only. Before every commit, run `git branch --show-current` and confirm it is one of them.
3. Push only `development-app` and `development-web` to origin. Never push any other branch or tag,
   and never use `--force`. (Founder-approved exceptions: 2026-11-10 created `production/frontend`;
   2026-12-01 created `production/website`; 2026-12-02 created the four current branches and deleted
   all the others; release branches pushed once per approved release. These used `--no-verify` because
   the local hooks block them.)
4. Never connect to or run anything against the production database. Never print, move
   or commit secrets (keys, passwords, database links). Refer to them by variable name only.
5. If anything is unclear or risky, stop and ask the founder.

Also:
- Never open a PR or merge anything unless the founder asks. A release is a Pull Request from a development
  branch into its production branch, merged only with the founder's OK.
- Never run `eas build`, `eas update` or publish anything without the founder's OK.
- Never type passwords, one-time codes or keys for the founder; the founder pastes secrets into Render/Brevo.
- **Test things yourself** (emulator, browser pane, test servers). Do not ask the founder to test.
- **Keep the old startsy.in look** (the animated entry page and its cards). Plug new features into it.
- The founder declined a separate test database (2026-11-29): do not keep suggesting one, and avoid
  changing real data unasked.

Local git hooks in `.githooks/` enforce rules 2 and 3. Enable them once per clone with:
`git config core.hooksPath .githooks`

---

## 2. What Startsy is

Startsy is a network for India's first-time founders and the people who join them. Two separate products:

| Product | Who uses it | Code | Server | Database |
|---|---|---|---|---|
| **Android app** (APK), live version | founders, investors, community members, job seekers | `frontend/` on `production-app` (React Native, Expo) | `backend/` on Render `startsy` (Oregon), https://startsy.onrender.com | MongoDB Atlas, the app database |
| **New Android app** (on `development-app` since 2026-12-15, not released) | the same people as the website | `frontend/` on `development-app`: a React Native copy of the startsy.in web app | `web-backend/` (the website's server) | `startsy_web` (shared with the website) |
| **Website** startsy.in | founders and builders | `website/` (React 19, Vite, Tailwind v4) on GitHub Pages | `web-backend/` on Render `startsy-web` (Singapore), https://startsy-web.onrender.com | same Atlas cluster, database `startsy_web` |

Website accounts and the live app's accounts are **separate** (decision D1). The **new app** on `development-app` uses
the website's server and accounts, so once it is released one login works in both (founder, 2026-12-15).

```
phone app ──> startsy.onrender.com (backend/) ──> MongoDB (app database)
                  ├─ Cloudinary (photos, videos)   ├─ Brevo (code emails)   └─ Expo push service

visitor ──> startsy.in (website/, static files on GitHub Pages)
               └──> startsy-web.onrender.com/web/v1 (web-backend/) ──> MongoDB startsy_web
                       ├─ Socket.IO /web/v1/live (instant chat)  ├─ Cloudinary  └─ Brevo
```

---

## 3. GitHub branches and hosting (since 2026-12-02)

Repo: **rspytech/startsy** (public: free GitHub Pages needs it). The founder asked for exactly four branches:

| Branch | Folders | What publishes from it |
|---|---|---|
| `production-app` (GitHub default) | `backend/`, `frontend/` | **Render `startsy`** runs `backend/` (root directory `backend`, start `node src/index.js`, autodeploy, Oregon, free). **Expo** builds an APK on every push that changes `frontend/` (`frontend/.eas/workflows/build-apk.yml`, `preview` profile, `buildType: apk`; Expo base directory `frontend`). Merging an approved release PR there **is** the build OK |
| `development-app` | `backend/`, `frontend/` | nothing |
| `production-web` | `website/`, `web-backend/`, `admin/` | **GitHub Pages** publishes startsy.in on every push (`.github/workflows/website-pages.yml` runs `website/build-with-admin.sh`; only this branch may use the `github-pages` environment). **Render `startsy-web`** redeploys `web-backend/` (root `web-backend`, build `npm ci`, start `npm start`, health check `/web/v1/health`) |
| `development-web` | `website/`, `web-backend/`, `admin/` | nothing |

- **Working copies on the founder's PC:** `C:\Users\rajas\OneDrive\Desktop\startsy` is on `development-app`;
  the worktree `C:\Users\rajas\OneDrive\Desktop\startsy\.wt-web` is on `development-web`. A leftover `.wt-release`
  folder may exist from older releases.
- **DNS (GoDaddy):** `startsy.in` A records 185.199.108–111.153, `www` CNAME `rspytech.github.io`. Brevo records
  (added 2026-12-03, nothing else changed): TXT `@` brevo-code, CNAME `brevo1._domainkey` and `brevo2._domainkey`,
  TXT `_dmarc` (`p=none`). The old Netlify site "startsy" is the previous host, kept as a backup.
- **gh CLI is not signed in** on this PC: PRs are opened and merged in the browser pane, where the founder
  is signed in to GitHub.
- **Old branches** (`develop/backend`, `production/frontend`, `production/website`, `development`, `main`, `Ansh`,
  `Ansh-Final`, intern branches) were deleted 2026-12-02. All are in
  `C:\Users\rajas\OneDrive\Desktop\startsy-github-backup-2026-12-02.bundle`
  (restore one with `git fetch <bundle> refs/remotes/origin/<name>:refs/heads/<name>`).
  `develop/backend` + `production/frontend` became `production-app`; `production/website` became
  `production-web`; `development` was split into `development-app` and `development-web`.

---

## 4. Current state (update this section after every release)

As of **2026-12-15** (app rebuild on `development-app` started the same day):

| What | Live | Development |
|---|---|---|
| App server `backend/` | `production-app` @ e6ba615 (PR #18, 2026-12-11); Render `startsy` | `development-app` @ same server code |
| App `frontend/` | `production-app` has the old app on SDK 58 (PR #2, #3, 2026-11-30). **No new APK has been published to users yet** | `development-app` has the **new app**, a copy of the startsy.in web app on the website's server (section 7; commits 371a5e9 … 13dd591, 2026-12-15: screens, then haptics, phone notifications and UI fixes) |
| Website `website/` | `production-web` @ 12c9c21 (PR #20, 2026-12-15: landing cards fixed on phones, Insights dashboard) | `development-web` @ same |
| Web server `web-backend/` | Render `startsy-web` runs 12c9c21 (PR #20, 2026-12-15: Insights dashboard numbers, HQ due-date fix) | `development-web` adds phone notifications for the new app (7c3b42f, not released) |
| Notification emails | **off** (`EMAIL_NOTIFICATIONS` not set) | built and tested |

Release history (all merged in the browser at the founder's request):

| PR | Into | What | Merge |
|---|---|---|---|
| #2, #3 | production/frontend (now production-app) | app on SDK 58; npm 10 package-list fix | 18a6684 |
| #4 | production-app | server security and speed fixes (X9, X10, helmet, CORS, rate limits, health, refresh token, faster feed) | 2683530 |
| #6 | production-app | only `rajaschaudhari` is an app admin (X11) | 294e420 |
| #7 | production-app | R1 server security fixes | 2e298b6 |
| #8 | production-web | R1: the new website with its own server and accounts | 791a455 |
| #9 / #10 | production-app / production-web | code emails through Brevo | e183202 / 3d0e5eb |
| #11 | production-web | old-style animated entry page, lowercase "startsy" | 97e1274 |
| #12 | production-web | follow, chat, group chats, block, report | 6b24ff2 |
| #13 | production-web | QA fixes (Following filter on phones, chat previews) | 851c1b2 |
| #14 | production-web | HQ / My Startup, 2026-12-06 audit fixes, dark HQ cards | 4fac1f9 |
| #15 | production-web | photo crop + gallery picker, people to follow in the feed, stage pill (website only) | 5162e4c |
| #16 | production-web | joining and first-post changes (phone Join bar, open preview posts, closing section, intro endings, Waiting for a reply), visit counter and Admin → Insights | 069b99d |
| #17 | production-web | website server login hardening (copied-token sign-out, 30 wrong tries an hour per email, same answer time for unknown emails, HS256) and faster group adds and HQ cards; short README | b30bb2f |
| #18 | production-app | app server security and speed fixes (section 11), new top-level README.md and CLAUDE.md, leftover root files removed; `frontend/` unchanged (no APK build) | e6ba615 |
| #19 | production-web | landing cards show Connect, Post and HQ with real app slices inside (`website/src/pages/public/FeatureCards.jsx`); server unchanged | 717f60b |
| #20 | production-web | landing cards no longer overlap on phones; Admin → Insights is a dashboard of numbers and charts (`dash` in `services/insights.js`); HQ items without a due date no longer show "Overdue · 1 Jan" | 12c9c21 |

Rollback tags (local only, never pushed): `pre-r1-20261203-1759-web` / `-app`, `pre-chat-20261203-web`,
`pre-qafix-20261203-web`, `pre-hq-20261206-web` (851c1b2), `pre-crop-20261206-web` (4fac1f9),
`pre-insights-20261210-web` (5162e4c), `pre-security-20261211-web` (069b99d),
`pre-security-20261211-app` (e183202), `pre-cards-20261215-web` (b30bb2f), `pre-dashboard-20261215-web` (717f60b). To undo a release,
revert its PR on GitHub (with the founder's OK); for the app server, Render → startsy → Events → Rollback.

Older snapshot tags: `production-snapshot-2026-11-07` (old back end 0b9f871), `production-snapshot-2026-11-10-frontend`
(old app b8f244a, SDK 52), `pre-sdk-upgrade-2026-11-10` (d223bed, last commit where `frontend/` was proven
identical to the old app).

---

## 5. Releasing

**Website (`development-web` → `production-web`):**
1. Checks on the exact code: `npm test` in `web-backend/`, `npm run lint` and `npm run test:e2e` in `website/`,
   and the full build (`bash build-with-admin.sh` in `website/`; in Git Bash run `export MSYS2_ENV_CONV_EXCL='*'` first).
2. Local rollback tag on the current `origin/production-web` (`pre-<topic>-<date>-web`), never pushed.
3. Open the PR in the browser pane, merge only on the founder's OK, then fast-forward `development-web` to the merge.
4. Live checks without creating accounts: `https://startsy-web.onrender.com/web/v1/health` shows the new `commit`
   (only when `web-backend/` changed), startsy.in pages answer 200, the new bundle file names are served, no console errors.
5. Add a row to the release table above.

**App server only (`backend/`):** make `release/backend-<date>` from `origin/production-app`, replace only
`backend/` with `development-app`'s (`git rm -r backend` then `git checkout origin/development-app -- backend`), one
commit, push that branch once with the founder's OK (`--no-verify`), PR in the browser. Before: route list compared,
clean `npm ci`, a throwaway test server. After: `/health`, `/health/db`, logins refused without a token.

**App (`frontend/`):** same pattern with `release/frontend-<date>`, replacing only `frontend/`. Merging starts the
Expo APK build by itself (uses one of the Expo plan's monthly builds). Because of the new Expo account (below), the
new APK has a **new signing key**: every user must uninstall the old app once and install the new one (accounts are
safe on the server). Android cannot install an older APK over a newer one, so keep the old APK file. After that,
small JavaScript-only changes could go out with `eas update` (OTA is enabled; treat it as a release).

**Expo account:** `rspytechs-team` (owner `rspytech`, signed up with Google as rspymedia@gmail.com), project
`@rspytechs-team/startsy`, ID `74bdac6b-700b-491c-8891-846ba788e502`. The old account `ansh333` belonged to the
former CTO. The EAS CLI on this PC is logged in as rspytech. Android package `com.rspytech.startsy`.

---

## 6. Running things on the founder's PC

### Website and web server (made-up data, never the live database)
```
cd web-backend && npm install && node scripts/test-server.mjs     # http://localhost:5300, in-memory database
                                                                  # email codes at http://localhost:5301/code?email=...
cd website && npm install && VITE_API_URL=http://localhost:5300 npm run dev    # http://localhost:5173
```
- Test accounts (password `Test@12345`): `founder0@example.com` … `founder9@`, `builder0@` … `builder9@`, and
  `rajaschaudhari9@gmail.com` (admin, test copy only).
- `DEMO=1` (set for `r1-web-api` in the main checkout's `.claude/launch.json`) adds 40 made-up demo members and 60 days
  of made-up visits, so Admin → Insights has something to show on a PC. The automated tests leave it off.
- Checks: `npm test` in `web-backend/` (54 tests, incl. `tests/security.test.mjs`), `npm run test:e2e` (22 browser tests, phone 360 px and desktop
  1280 px, start their own test server) and `npm run lint` in `website/`. One e2e run can be flaky; rerun once.
- The test server returns the same placeholder URL for every upload, so lists of images need index-based React keys.
- `VITE_API_URL` empty means `https://startsy-web.onrender.com`. The page's CSP (added in `vite.config.js`) only allows
  that server, including its `wss://` address.
- Old app admin panel (`admin/`, Create React App): no longer built into startsy.in (it leaked source maps).
  Run it on a PC: `cd admin && npm install && REACT_APP_URL=<app server> npm start`. It approves investors, handles
  reported posts, newsletters, user numbers, beta ratings and Excel export, using an app admin login.

### App server (`backend/`)
- `backend/.env` (git-ignored) holds the **live production settings**: the founder chose (2026-11-07) to test locally
  against the live database. This is the only exception to rule 4; never print its values. Two timers start with the
  server: a ping to the live server every 10 minutes and a midnight upvote reset, so a local server touches real data.
- Start (PowerShell, in `backend/`): `$env:NODE_OPTIONS='--require C:\Users\rajas\code\local-dev\use-router-dns.cjs'; npm run dev`
  (the helper fixes Node's broken DNS on this PC for the Atlas `mongodb+srv` address). `http://localhost:5000/` says `Hello, World!`.
- Settings (names only): `MONGODB_URI`, `DB_NAME`, `PORT`, `ACCESS_TOKEN_SECRET`, `ACCESS_TOKEN_EXPIRY`,
  `REFRESH_TOKEN_SECRET`, `REFRESH_TOKEN_EXPIRY`, `AES_KEY` (64-hex, server will not start without it),
  `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `EMAIL_USER`, `EMAIL_PASS`, `BREVO_API_KEY`,
  `BREVO_SENDER`, `NODE_ENV`, optional `SESSION_KEY`, `ADMIN_USERNAMES`, `LOG_DEBUG=1` (debug logs), unused
  `GOOGLE_CLIENT_ID/SECRET`, `DEFAULT_PROFILE_PHOTO`.
- For safe checks without the database, use a throwaway test server or static checks (syntax, imports resolve,
  route list). `node scripts/security-check.mjs` (22 attack checks, in-memory database) must pass before any
  `backend/` release; `node scripts/compare-answers.mjs` prints the answers of the rewritten pages for an old/new
  comparison (run it on both versions and diff). Format with `npx prettier@3.3.3 --write "src/**/*.js" "*.js"`.

### App (`frontend/`)
- No phone needed: the **Android emulator** `Pixel_8a_API_35` with Expo Go 58 is set up; start it with `-gpu angle_indirect`;
  if Expo Go sticks on "Downloading 100%", retry.
- The new app talks to the website's server. To test on a PC without touching real data, start the website's test
  server first (section 6, "Website and web server"), then (PowerShell, in `frontend/`):
  `$env:REACT_NATIVE_PACKAGER_HOSTNAME='<PC Wi-Fi IP>'; $env:EXPO_NO_TYPESCRIPT_SETUP='1'; $env:EXPO_PUBLIC_WEB_API_URL='http://<PC Wi-Fi IP>:5300'; npx expo start --offline --clear`.
  Without `EXPO_PUBLIC_WEB_API_URL` the app uses the live website server (`https://startsy-web.onrender.com`).
  Check the Wi-Fi IP first (`Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias 'Wi-Fi'`): it flips between
  `192.168.29.114` and `.132`; a stale one gives an endless loading screen. `--offline` avoids an Expo login prompt.
  Test accounts are the website's (`founder0@example.com` ... with `Test@12345`); codes at `http://<PC>:5301/code?email=`.
- Phone checks need the **Expo Go that matches the SDK** (58 = the Play Store version).
- Expected harmless messages in Expo Go: notification-channel errors and SafeAreaView warnings.
- Inside Expo Go, Android shrinks the whole app when the keyboard opens; a real APK may draw the keyboard over the
  app instead. `useKeyboardSpace` in `src/components/ui.js` handles both (it measures the app's outer frame).
- Claude's sandbox cannot reach the PC's Wi-Fi address: test that address with the sandbox off.

---

## 7. App front end (`frontend/`)

### The new app (on `development-app` since 2026-12-15)
The founder asked (2026-12-15) for "the new startsy app with the same logic" as startsy.in, "exactly same as the
startsy.in webapp", built at development level, using the website's database; the old app database is to be deleted
and started fresh once the new app is good to go. The founder chose a real app (not the website inside an app).

- It is a screen-by-screen React Native copy of the website's member area (`website/src/pages/app`), with the same
  server calls (`web-backend`, `/web/v1/...`), wording, colours, fonts and Lucide icons. Each file's first comment names
  the website file it copies. Not copied: the landing page (the app has a short Welcome screen with the landing's
  opening lines), the blog, and the admin pages (admin stays on startsy.in).
- Layout: `index.js` (gesture root, safe area, reports the app's height for the keyboard) -> `src/App.js` (fonts,
  sign-in state, screens). Signed out: Welcome, Login, Signup (`AccountStep`), Forgot. Signed in with an unfinished
  profile: the profile steps. Signed in: tabs Home, Messages, Notifications, Profile, Settings, and the screens they open
  (Post, Profile, People, Chat, NewGroup, Hq, HqHome, HqSetup, HqJoin, HqItem, ChangePassword).
- `src/lib/`: `api.js` (same as the website's; refresh token in the phone's secure storage via `expo-secure-store`),
  `auth.js`, `live.js` (Socket.IO at `/web/v1/live`; closes after 5 minutes in the background), `useFeed.js`,
  `markdown.js`, `upload.js` (gallery via expo-image-picker, upload as form data), `format.js`, `theme.js` (design tokens
  from section 9), `config.js` (server address). `src/components/`: `ui.js` (text, buttons, fields, states, `Screen`,
  `useKeyboardSpace`), `sheets.js` (dropdowns, action sheets, confirm, `ask()` replaces `window.prompt`), `PostCard`,
  `Composer`, `Comments`, `FeedList`, `HqCard`, `ContactPicker`, `TabBar`, `TopBar`, `icons.js` (each Lucide icon imported
  on its own; importing from the package root pulls in all 1,600). Screens in `src/screens/` and `src/screens/hq/`.
- Checked on the emulator against the website's test server (2026-12-15): sign-up with code and profile, intro post,
  upvote, comment, profile, follow back, message and live reply, notifications, HQ setup, invite, items, hand-in, Ship it,
  settings save. Not checked yet: a cloud APK build, photo upload on a phone, phone notifications on a real phone.
- Haptics (`src/lib/haptics.js`, expo-haptics): a light tick on tabs, chips, upvote, follow, send and pull to refresh;
  success on posted, commented, saved, signed up, handed in, shipped; warning before delete/block/leave (`confirm`);
  error whenever a `FormError` shows.
- Phone notifications (`src/lib/push.js`, expo-notifications): after sign-in the app asks once and sends this phone's
  Expo push token to the website server (`POST /me/push-token`); log out removes it. Tapping one opens the post,
  profile, chat or HQ item; a chat's own messages do not pop up while that chat is open. White "S." status-bar icon
  `assets/images/notification-icon.png`. They cannot arrive in Expo Go on Android: they need a real APK, and Android
  delivery needs a Firebase (FCM V1) service account key uploaded to Expo (founder, see section 13). The old app's
  `@react-native-firebase` packages were removed from the new app (they clash with expo-notifications).
- UI (2026-12-15): page names in the top bar on the tabs (logo on Home), Messages' New group / New message as top-bar
  icons, solid sticky filter bar, grey placeholder rows while lists load (`Skeleton`), tapping the current tab scrolls
  to the top, pull to refresh on Messages, post photos open full screen (`PhotoViewer`).
- `frontend/.env` and `eas.json` (all profiles) set `EXPO_PUBLIC_USE_RN_FETCH=1`: keeps React Native's own `fetch`.
  Without it every photo upload fails (E9). Do not remove.
- Packages: `npm install` in `frontend/`. Many versions are **pinned on purpose** (navigation packages, the `overrides`
  block); change them only as part of an SDK step. Cloud builds use npm 10: check with `npm ci --dry-run` there. Many
  packages the old app needed are still in `package.json` (open item).
- Release builds strip `console.log` (`babel.config.js`). Full bundle: `npx expo export --platform android`.
  `expo prebuild` hangs on this PC.

### The old app (still on `production-app`, the version users have)
Upgraded from SDK 52 to 58 in Nov 2026 (founder-approved 2026-11-10): steps 52 → 53 (83c3015) → 54 (e19ab87), Expo
Router removed (ebc121b), video player replaced (3e5c77e), 58 (1a58977). It started from `index.js` with
`compat/legacyWindow.js` (old Android layout) and `app/index.tsx` (all screens in `SCREENS/`, home `Main2`). That code
is in git history (`git show production-app:frontend/...`) and is replaced on `development-app` by the new app.

Fixes in the old app, found on the emulator and in cloud builds: E1 invisible sheet backdrop ate every tap (`components/SheetBackdrop.js`);
E2 feed tab names cut off; E3/E8 expo-blur needs a blur target (`BlurTargetView`); E4 `cachePolicy="memory-disk"`;
E5 undefined `setloading` removed; E6 keyboard counted twice on Android 15+; E7 Settings media permission removed;
E9 uploads (see `EXPO_PUBLIC_USE_RN_FETCH`); E10 keyboard hid lower form fields. Cloud builds also needed
`react-native-date-picker`, `react-native-document-picker`, `react-native-fs` and `react-native-linear-gradient`
removed (unused; broke Gradle).

UI polish done (stage 3): merged near-duplicate colours; frosted bottom bar; post, job, forum, Q&A card sizes;
icons that showed "?" after @expo/vector-icons renamed AntDesign icons; create-post sheet and screens
(`components/ScreenHeader.js`); everyday icons moved to Feather; notification rows.

**Cleanup history (Nov 2026):** `backend/` and the old `frontend/` were cleaned with proofs that nothing changed
(102 endpoints identical; 173 live read-only requests identical; Android bundle byte- or program-identical). Rules
that still apply to `backend/`: same behaviour, no route/field/env-name/error-message changes unless the founder asks
for a fix. 24 front-end screens were deliberately left unformatted because Prettier re-wraps on-screen JSX text.

---

## 8. App server (`backend/`)

Express + Mongoose (ES modules), Socket.IO chat, Cloudinary uploads, Brevo code emails (Gmail is blocked on Render's
free plan), Expo push. Start file `src/index.js`; `src/app.js` maps prefixes to route files; controllers are grouped
by topic in `src/controllers/`.

| Prefix | Route file area |
|---|---|
| `/api` | sign-up, login (`/api/authenticate`), OTP, passwords, profiles, onboarding forms, push token, `/api/refreshToken` |
| `/investor`, `/founder`, `/communityMember` | role-specific features |
| `/posts` | posts, jobs, communities, upvotes, comments, saves, feed (optional paging) |
| `/chats`, `/groupChat` | one-to-one and community chat |
| `/connections` | follow / unfollow, followers |
| `/notification` | notifications |
| `/admin` | admin panel, newsletters (create is admin-only), APK links |
| `/report`, `/test`, `/auth`, `/health` | reports; leftovers (`/test/getInvestorStatus` is used); Google sign-in (not wired); `/health`, `/health/db` |

To follow a request, read its route file, then the named controller. The app calls 68 addresses; 67 exist (see bugs).

Admins: only `rajaschaudhari` (`backend/src/config/admins.js`, setting `ADMIN_USERNAMES`).

Speed work done (Nov 2026): one database trip per post type in the feed, chat lists without message ids, indexes on
the live database (non-unique, each can be dropped), gzip, parallel group-message pushes, password/token logging
removed, feed list render limits in the app. 2026-12-10 (`src/utils/batchLoad.js`): founder/investor chat lists and
the community chat list in one query instead of one per chat; profile posts per type, not per post; two leftover
queries removed that loaded every profile on each profile view; reported posts in one query; sending a message no
longer loads the whole message history (answers proven identical with `scripts/compare-answers.mjs`). Biggest remaining speed-up: run Render in the same region as Atlas
(the server is in Oregon, the database near India), or a paid instance.

---

## 9. Website (`website/`) and its server (`web-backend/`)

### What the website has
- Public: `/` landing (old animated design), `/blog` + `/blog/<article>` (pages built at publish time), `/privacy`,
  `/terms` (drafts), `/signup` (email → 6-digit code → password → role Founder/Builder/both → profile), `/login`, `/forgot`.
- Members: `/home` Community feed (posts, questions incl. anonymous, articles, topics, upvotes, comments with one level
  of replies, "Following" filter, pinned posts, first-login checklist, "People you may want to know" after the 3rd post),
  `/post/<id>`, `/u/<username>` (+ followers/following), `/messages` (instant chat, groups), `/notifications`,
  `/settings` (profile, photo, email preferences), `/hq` (My Startup).
- Admin `/admin` (only emails in `web-backend/src/config/admins.js`: rajaschaudhari9@gmail.com): numbers, **Insights**,
  moderation queue (3 reports hide a post), users and bans, official articles, topics, up to 3 pinned posts.
- Conversion (released 2026-12-10): landing top bar turns solid on scroll; phones get a Join bar after the first
  screen (hidden while the page's own Join buttons show); preview posts open; a closing "Find the people to build it
  with" section. Community: "Write intro" scrolls to the composer and offers one-tap endings ("I'm here to …"); a
  "Posted" line with a link; "Waiting for a reply" in the feed (newcomers' intros and unanswered questions, 14 days).
- Posting photos: the button opens the phone's gallery (up to 4), each photo goes through a crop step
  (`components/ImageCropper.jsx`: Original, Square, Portrait 4:5, Wide 1.91; drag, pinch, zoom; JPEG ≤ 1600 px; GIFs skip
  cropping). One photo shows whole; several show as square tiles.

### Visit counter and Admin → Insights (released 2026-12-10)
- `website/src/lib/track.js` sends small batches to `POST /web/v1/events` (our own server, so the CSP is unchanged):
  page opened/left (time on screen, scroll depth), presses on any element with `data-cta="name"` (labels in
  `CTA_LABEL`, `web-backend/src/services/insights.js`), landing sections seen (`seenRef`), sign-up steps
  (`code_sent`, `code_ok`, `account`, `profile`), post box opened, and error messages shown by `FormError` / `ErrorState`.
- Privacy: random visitor id in localStorage (`startsy.vid`), visit ends after 30 quiet minutes, no IP stored, page
  addresses stored as patterns (`/u/:username`), emails/links/@names removed from error text, records deleted after
  90 days (TTL index on `Event`). Off with Do Not Track / Global Privacy Control, and in any browser where the admin
  signed in (`startsy.notrack`); the server also ignores batches sent with an admin token. Described in the Privacy draft.
- `GET /admin/insights?days=7|30|90` builds everything from the `Event` records plus the real member, post, comment,
  follow and message records: headline numbers vs the previous period, day-by-day, the visit-to-member funnel,
  sources (utm_source or the sending site), devices, home-page scroll reach, button presses, first steps, post box
  opened vs posted, weekly retention, feature counts, pages, errors, posts waiting for a reply, and plain-English
  notes. Its `dash` block feeds the page. Page: `website/src/pages/admin/Insights.jsx`, since 2026-12-15 a dashboard of
  numbers and charts only, as the founder asked (no notes): home page opened, scrolled to the end (`page_end` seen),
  Join / Log in pressed (groups in `WAY_IN`: founder, builder, other Join, Log in), members by role, active members
  (people who posted, commented, upvoted, followed, messaged or handed in HQ work), a day-by-day chart, visit-to-member
  bars, sources and devices. Plain SVG, no chart library.
- Counting started on 2026-12-10 (release day); numbers from before are only the member records.

### Folders
`website/src/pages/{public,app,admin}/`, shared parts in `src/components/` (`Shell`, `PostCard`, `Composer`,
`FeedList`, `HqCard`, `ImageCropper`, `ui`), `src/lib/` (`api`, `auth`, `live`, `format`, `markdown`), `src/styles.css`
(design tokens), `scripts/postbuild.mjs` (one page per address for GitHub Pages, blog pages, sitemap, robots),
`tests/e2e.mjs`. `web-backend/src/` has `config/` (`env.js`, admins, topics), `models/`, `routes/` (`auth`, `users`,
`posts`, `notifications`, `social`, `chats`, `discover`, `email`, `hq`, `admin`, `events`), `middleware/`, `services/`
(tokens, codes, uploads, text cleaning, `social`, `live`, `hq`, `linkPreview`, `insights`, `email/`), `scripts/`, `tests/`.

### Server facts
- Every address starts with `/web/v1/`; `GET /web/v1/health` answers `{ ok, commit }`.
- Login: short-lived Bearer token in memory + rotating refresh token in localStorage (`startsy.web.refresh`), strict
  CSP, sanitised markdown, no third-party scripts (D7).
- Code emails: 1 per 30 s and 3 per hour per email, 10 per hour per visitor; same answer whether or not the email has
  an account.
- Chat: one-to-one only between mutual follows; groups up to 50, made by any member with mutual follows; owner renames,
  adds, removes; an owner who leaves hands over to the longest member. Delete own messages; report others' (admin
  queue); block removes follows both ways. Live events on Socket.IO path `/web/v1/live` (`message`, `message:update`,
  `chat`, `chat:removed`, `read`), at most 10 tabs per person, closed after a tab is hidden 5 minutes.
- Phone notifications for the new app (`services/push.js`, `routes/push.js`; not released yet): `POST`/`DELETE
  /me/push-token` keeps up to 5 Expo push tokens per account (`pushTokens`, never sent out; a token moves to the account
  that registers it last). Every new in-app notification except upvotes and the welcome note (hook in
  `models/Notification.js`, new ones only) and every chat message (to the other members) is sent through Expo's free push
  service; dead tokens are removed. `PUSH_DRIVER=memory` keeps them in memory (default in tests; test server side door
  `/pushes`). Tests: `tests/push.test.mjs`.
- Notification emails (`services/email/`, rules in `plan.js`): followers, comments/replies, messages unread 15 min,
  daily upvote digest, weekly digest Mondays 9:00 IST; at most 5 a day per person, 200 a day in total.
  Off unless `EMAIL_NOTIFICATIONS=on`; `EMAIL_DRIVER=console` prints instead of sending.
- Render settings (names only; values in Render group `startsy-web-secrets`): `MONGODB_URI`, `WEB_JWT_SECRET`,
  `EMAIL_USER`, `EMAIL_PASS`, `BREVO_API_KEY`, `BREVO_SENDER` (`no-reply@startsy.in`), `CLOUDINARY_*`; optional
  `WEB_DB_NAME` (must start with `startsy_web`), `CORS_ORIGINS`, `RATE_LIMIT_PER_MIN` (300), `EMAIL_NOTIFICATIONS`,
  `NOTIFY_SENDER`, `EMAIL_DAILY_LIMIT`, `EMAIL_DRIVER`, `SITE_URL`, `PUBLIC_API_URL`.
- Free plan: sleeps after 15 idle minutes; the first request then takes up to ~50 s (the site shows "Waking up startsy…").
- Capacity (load test 2026-12-03): about 300 people active at once. The real ceilings: Render's 750 free hours a month
  shared by both servers (an open tab keeps `startsy-web` awake), and Brevo's 300 emails a day.

### HQ / "My Startup" (released 2026-12-06)
A founder sets up one HQ for their startup: team (by username or invite link; up to 15 people; a builder can be on 3
teams), a team chat that always matches the team (`syncChatMembership` in `services/hq.js`; someone removed loses it
at once), action items (task, people, due date, status To do / Doing / In review / Shipped), submissions with text,
link preview cards (SSRF-safe `services/linkPreview.js`: https on 443 only, no private addresses, 3 s timeout) and
image/PDF uploads, **Ship it** / **Request changes** (a submission waiting for review has status `submitted`), a Ship
Log, and 7-day reports on demand. Profiles show the HQ card under "Building"; members show "Building at …".
Models: Startup, Membership, Invite, ActionItem, Submission, WeeklyReport. Pages: `website/src/pages/app/hq/`
(`HqHome`, `HqSetup`, `HqJoin`, `Hq` with tabs Overview · Items · Team · Ship Log · Reports (founder) · Chat,
`HqItem`, `parts`). Not built yet: usage tracking, automatic weekly report emails, editing items, extra admins.

### Design (website)
North star "The Night Shift Ledger": a dark, calm workspace; one green means "go". No gradients, glows, glass, emoji
labels, purple, uppercase tracked labels or exclamation marks.
- Colours: night `#0A0A0A`, surface `#141515`, surface-raised `#1E2020`, hairlines `rgba(255,255,255,0.08/0.14)`,
  text `#FFFFFF` / `#cccccc` / muted `#a1a1aa`, go-green `#00DE62` (pressed `#00C457`, text on green `#0A0A0A`),
  alert-red `#f26d6d`. Cards are dark (`bg-surface`, `border-line-strong`), never white.
- Type: Roboto for reading and tapping; Alata for page titles, the wordmark and primary buttons; weights 400/500.
- Shapes: buttons and chips are pills; fields 8 px, cards 12 px, sheets 16 px.
- Layout: one column at 360 px with a bottom tab bar; from 1024 px a 240 px left rail and a 640 px column; wide
  screens add a 320 px right column. Check at 360, 768, 1280, 1440.
- Motion 150–250 ms, transform and opacity only, off with reduced motion. Focus: 2 px green outline.
- Entry page (kept from the 2025 site): Lenis glide scrolling, the big green "startsy." word that opens and zooms,
  three code-drawn cards (green marble, white, grey plastic) floating at different speeds, each showing one feature
  with a real slice of the web app inside (Connect, Post, HQ; `pages/public/FeatureCards.jsx`, released 2026-12-15), "Starting made easy." with
  a moving focus frame, hero `#16181A`. The name is always lowercase: **startsy**.

---

## 10. Decisions (founder)

| # | Decision |
|---|---|
| D1 | Website users get separate accounts in `startsy_web`; app accounts do not log in on the web (until the new app is released: see 2026-12-15) |
| D2 | Website admin: rajaschaudhari9@gmail.com only |
| D3 | (R1 release only) Claude could merge the R1 PRs once every check was green |
| D4 | Two Render servers: app `startsy` (Oregon) and website `startsy-web` (Singapore) |
| D6 | The web server has its own secrets; the founder pastes private values, Claude never handles them |
| D7 | Bearer token + refresh token in localStorage (GitHub Pages cannot proxy `/api`) |
| D8 | `/admin` is the website admin; the old app admin panel is no longer served (run `admin/` on a PC) |
| D11 | Website chat is instant (Socket.IO) |
| D12 | Website chat is separate from the app's chat |
| D13 | Direct messages only between people who follow each other; groups as described in section 9 |
| D14 | Block a person, report a message, delete your own message |
| 2026-11-29 | New Expo account `rspytechs-team` (users reinstall once); no separate test database |
| 2026-12-02 | Only `rajaschaudhari` is an app admin; four branches |
| 2026-12-06 | Keep the old landing design; dark (not white) HQ cards; Instagram-style photo crop |
| 2026-12-07 | This file is the single doc; only the marketing handover is kept besides it |
| 2026-12-15 | New app = a real Android app copying the startsy.in web app, on the website's server and database (`startsy_web`, shared accounts). Once it is good to go, the old app database is deleted and the app starts fresh |

---

## 11. Security status

Fixed and live on the app server: anyone could create an admin, reset a password without the OTP, delete any
account, open admin pages and export users without login (X1–X8); profile/search/newsletter answers leaked password
hashes and refresh tokens (X9, now `select: false`); anyone could delete others' posts, change any community or read
any job's applicants (X10, owner checks in `middleware/ownership.middleware.js`); admin list cut to one (X11);
`/admin/registerAdmin` and `/test/addField` removed, newsletter creation admin-only, debug logs off unless
`LOG_DEBUG=1` (R1). Also live: helmet, CORS allow-list for startsy.in, rate limits, injection guard, error handler,
OTP-checked password reset (5 tries, expiry), session key from `SESSION_KEY`.

Fixed and live since 2026-12-11 (PR #18; proof: `backend/scripts/security-check.mjs`, 22 checks, 16 of which failed on
the old code): exact admin check and no Admin sign-up or look-alike names; live chat sender taken from the login token
and community chats only for members; chat-list adds only after a job application; only real requests can be
accepted; community join rules applied; reset codes limited (30 s apart, 5 an hour, 24 h lock after 10 wrong guesses);
answers never carry passwords, tokens, PAN details, push tokens or other people's email/phone (own details and admin
pages unchanged); no internal error text on 401/500; JWTs pinned to HS256; refresh tokens stored as fingerprints (old
ones still accepted); rate limits by the visitor's real address plus per-account limits on login and codes.

Website server, live since 2026-12-11 (PR #17): a copied refresh token signs out that whole
sign-in; 30 wrong tries an hour per email for login, code check and reset; an unknown email takes as long to answer
as a wrong password; JWTs pinned to HS256. Earlier: CSP, refuses to be framed (script stopgap), no source maps,
code-email limits, sanitised markdown, strict input checks, owner checks on posts and comments.

Still open:
- **Replace three app-server keys.** `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` and `AES_KEY` on Render `startsy`
  need new values (they were exposed; details stay out of this public file). Render → startsy → Environment → Edit;
  make each value with `$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); ($b | ForEach-Object { $_.ToString('x2') }) -join '' | Set-Clipboard`
  (64 characters 0–9/a–f; Render's Generate button is wrong for `AES_KEY`), paste, Save and deploy. Every app user
  signs in again once; nothing else breaks (no code reads old PAN copies; the PAN duplicate check uses no key).
- **The repo is public.** `backend/userdetails.csv` (53 real users' names and emails) and an old session key remain in
  git history. Make the repo private (needs Render connected to GitHub first, and a GitHub Pages plan) or rewrite
  history.
- App screens print tokens to the log in development builds (release builds strip `console.log`); the app server
  allows any origin for non-browser calls (the app sends none).
- Website security headers (`frame-ancestors`, HSTS, nosniff, Referrer-Policy) need Cloudflare in front of GitHub Pages.
- Uploads are checked by the type the phone reports, not by reading the file (Cloudinary stores them).

## 12. Known bugs (not fixed; also in the live app)

- `signup5.js` / `signup6.js` upload the picture to a developer's home address `192.168.1.7`.
- `signup8.js` calls `/freelancerInfo` instead of `/api/freelancerInfo` (freelancer sign-up fails).
- Google sign-in is not configured; duplicate `groupPhoto` route; the Logout screen is misleading.
- A missing or bad `AES_KEY` crashes the server; the midnight upvote reset and keep-awake ping run in every copy.
- Video posts inside shared posts read an undeclared `isVideoPlaying`; 37 undeclared names (`compat/check-undeclared.cjs`).
- An 87 MB APK file is in git (`backend/src/APK/Startsy.apk`, served by `GET /admin/ApkFromAssets`; the old app with
  the old signing key); `GET /admin/apkForWebsite` answers "artifact not found".
- The app's chat screens open their live connection on the server's main address, not `/chatScreen`, and without a
  login, so live chat in the app never worked; messages go through the normal requests. Left as it is.
- Possible conflict between expo-notifications and firebase messaging in a real build; R8 keep rules unchecked.
- `app.json` `android.adaptiveIcon.resizeMode` is an old field (harmless warning).

## 13. Open items and founder to-dos

- **New app (development-app):** a cloud test build (needs the founder's OK); check photo upload, the keyboard and
  phone notifications in a real APK; links like startsy.in/hq/join/... could open the app (not set up); release the
  website server's phone notifications (`development-web`, 7c3b42f) before or with the app; **founder:** in the
  Firebase console (project of `frontend/google-services.json`) create a service account key and upload it in Expo
  (expo.dev → startsy → Credentials → Android → FCM V1), or Android phones get no notifications; remove the old app's unused packages from `package.json` (carefully, with an `npm ci --dry-run` and a cloud
  build); then the release plan: delete the old app database, publish the APK.

0. **Urgent, founder:** replace three app-server keys in Render (section 11). Both servers' 2026-12-10 security
   fixes are live (PR #17 website, PR #18 app server).
1. **Publish the new APK**: `frontend/` on `development-app` is now the new app (see the first item above). When it is
   good to go: release it, let Expo build it, delete the old app database, then publish the download link with
   "uninstall the old app first". Decide where users get it (link or Play Store).
2. Make the repo private and rotate keys (section 11).
3. Render hours: stop the old server's keep-awake ping, or pay for an always-on `startsy-web`. Consider moving the app
   server to Singapore.
4. To switch on notification emails: in Brevo add the sender `notifications@startsy.in`; on Render `startsy-web` set
   `NOTIFY_SENDER=notifications@startsy.in` and `EMAIL_NOTIFICATIONS=on`.
5. Cloudinary: if a PDF link fails in HQ, turn on "Allow delivery of PDF and ZIP files" in its security settings.
6. Cloudflare in front of startsy.in for security headers; optional Turnstile CAPTCHA and "Continue with Google"
   (need accounts and keys only the founder can create).
7. Have the Privacy and Terms drafts reviewed.
8. New blog articles get their own page only at the next publish: re-run the "Publish startsy.in" workflow
   (GitHub → Actions) after posting one.
9. Community: pin a weekly "What are you building this week?" thread (Admin → Pinned).
10. Old branch `release/backend-2026-12-02` (and other `release/*` branches) can be deleted from GitHub with the founder's OK.
11. Not measured yet: a Lighthouse score for startsy.in.
12. Admin → Insights is live since 2026-12-10. Share every marketing link with `?utm_source=<channel>` so Insights
    can say which channel brings members, and check Insights weekly.
13. Marketing ideas from the 2026-12-10 review, not built: a short line under the first screen of the landing page is
    off the table (the founder keeps the old first screen); worth trying next are a "Continue with Google" sign-up
    (item 6), an invite-a-friend link, and emailing members whose intro got its first reply (needs item 4).

---

## 14. Working method

- One small concern per commit, with a clear message (e.g. `fix(web): ...`, `docs: ...`).
- After each change, check it: tests, lint, build, and for anything visible a look in the browser pane or emulator.
- Explain results to the founder in plain English; say what was not checked.
- Before any change to live data or anything outward-facing, ask.
- Update sections 4, 12 and 13 of this file as things change, on both development branches.
