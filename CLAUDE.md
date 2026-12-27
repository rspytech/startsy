# CLAUDE.md: the one guide to Startsy

The owner is a non-technical founder. Explain everything in plain English.

This is the **only** working document for the project (founder's decision, 2026-12-07). It replaced every
earlier handoff, log, plan and README. Two other documents are kept, on the web branches only: the marketing handover,
`docs/marketing/WEB_APP_FEATURES.md`, and how the game startsy world works, `docs/WORLD.md` (approved 2026-12-25);
`README.md` is only a short public front page for GitHub that points here. **For now also `docs/PLAN.md`** (web branch, 2026-12-27): what is left to
build and to test of the harder startsy world, step by step; it is deleted when that is done. **Keep this file up to date** instead of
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
| **Android app** (APK) | founders, builders, the same people as the website | `frontend/` (React Native, Expo): a copy of the startsy.in web app | `web-backend/` | `startsy_web` |
| **Website** startsy.in | founders and builders | `website/` (React 19, Vite, Tailwind v4) on GitHub Pages | `web-backend/` on Render `startsy-web` (Singapore), https://startsy-web.onrender.com | MongoDB Atlas, database `startsy_web` on **RspyCluster** in the founder's rspymedia's Org (since 2026-12-16) |

**One server, one set of accounts** (founder, 2026-12-16): the app and the website both use `web-backend/` and the
`startsy_web` database, so one login works in both. The old app, its server (`backend/`, Render `startsy`), its admin
panel (`admin/`) and its database were retired on 2026-12-16; their code is in git history (section 7).

```
phone app ─┐
           ├──> startsy-web.onrender.com/web/v1 (web-backend/) ──> MongoDB startsy_web
visitor ───┘       ├─ Socket.IO /web/v1/live (instant chat)  ├─ Cloudinary  ├─ Brevo  └─ Expo push service
  (startsy.in = website/, static files on GitHub Pages)
```

---

## 3. GitHub branches and hosting (since 2026-12-02)

Repo: **rspytech/startsy** (public: free GitHub Pages needs it). The founder asked for exactly four branches:

| Branch | Folders | What publishes from it |
|---|---|---|
| `production-app` (GitHub default) | `frontend/` | **Expo** builds an APK on every push that changes `frontend/` (`frontend/.eas/workflows/build-apk.yml`, `preview` profile, `buildType: apk`; Expo base directory `frontend`). Merging an approved release PR there **is** the build OK |
| `development-app` | `frontend/` | nothing |
| `production-web` | `website/`, `web-backend/` | **GitHub Pages** publishes startsy.in on every push (`.github/workflows/website-pages.yml` runs `website/build-with-admin.sh`; only this branch may use the `github-pages` environment). **Render `startsy-web`** redeploys `web-backend/` (root `web-backend`, build `npm ci`, start `npm start`, health check `/web/v1/health`) |
| `development-web` | `website/`, `web-backend/` | nothing |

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

As of **2026-12-28** (one server for the app and the website):

| What | Live | Development |
|---|---|---|
| App `frontend/` | `production-app` @ 15c16a6 (PR #35, 2026-12-21): login first with Dot, calmer type, update popup, saved feed, Search tab with the levels game; version 1.1.0, APK build 20ff9bbc | `development-app`: one small change, **not released**: founder or builder, never both (sign-up and Settings) |
| Old app server `backend/` | removed from `production-app` (PR #22); Render `startsy` **suspended** 2026-12-16 (Render → startsy → Resume brings it back) | removed |
| Website `website/` | `production-web` @ 42c9653 (PR #43, 2026-12-27: the last sign-up step says what is missing; #42: a page that breaks no longer takes the whole game down, a lost page file is asked for again three times, own dropdowns in the game and Admin → World, the stage on every page of the game; #41: every screen fits from 320 px to a wide laptop and on a phone held sideways, both versions of the summary email in Admin → Emails; #40: startsy world made anew with simpler screens, competition in a city and real builders, one role per member; #39 the waiting place with Dot's chai stall, a starting server signs nobody out; #38 startsy world, the game, on top of the Community and on `/`; #37 profile reminder emails in Admin → Emails; #34 speed work, Search page with the levels game, level tags, Settings top right; #29 admin controls, feedback, links, Emails page) | `development-web`, **not released**: the harder startsy world with its new screens, payouts every co-founder agrees to, the old home-page quiz removed (`docs/WORLD.md`; the last full checks are still to be confirmed, `docs/PLAN.md`) |
| Server `web-backend/` (website and app) | Render `startsy-web` runs b79791a (PR #41: startsy world in the summary email, section 9; #40: the server of the new game, one role per member, a reload no longer signs people out, section 11; #39: startsy world light enough for 100 players at once on the free plan, section 9; #38: startsy world; `GET /app/download`; #37: profile reminders, switched on; #36: `GET /public/pulse`, the totals for the phone widget) | `development-web`, **not released**: the server of the harder game, the summary email and Insights speak of it |
| Notification emails | **off** (`EMAIL_NOTIFICATIONS` not set) | built and tested |

Release history (all merged at the founder's request: up to #35 and #37 to #43 in the browser, #36 by Claude through GitHub):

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
| #21 | production-web | phone notifications for the app on the server; old app admin panel `admin/` removed; README/CLAUDE.md for one server | 3b501c9 |
| #22 | production-app | the new app (copy of the startsy.in web app on its server); old app server `backend/` removed; APK built by Expo | 7d3560e |
| #23 | production-web | landing cards wide on phones like the laptop view; unused picture removed; push tests run in `npm test`; README folder guide | 3cb5037 |
| #24 | production-app | app cleanup: 59 unused images, icons and fonts and old config files removed; README folder guide; APK build 2592cfe3 | ee643fa |
| #25 | production-web | Dot, the pixel mascot, greets and guides visitors on `/` and reacts to what they do; free search-engine changes (titles, canonicals, noindex, structured data, sitemap dates) | 627bdef |
| #26 | production-web | Dot's first hello in three steps: a new fact about startsy (53 lines), a happy Dot, a dancing Dot; server unchanged | f6ad621 |
| #27 | production-web | Dot's lines rewritten warmer, 308 in all (he teases himself, never the visitor); server unchanged | c7e40b0 |
| #28 | production-web | shorter landing paragraph under "Starting made easy.", "startsy is India's most accessible startup community" in green (founder's wording); same words in the search-engine copy; server unchanged | 0dbfb8c |
| #29 | production-web | admin: members and admins, Insights dates, trackable links, feedback inbox, Emails page (activity summary sent by hand through the team Gmail script); Feedback form; no email muting; Dot's one-page hello by source | b755754 |
| #30 | production-web | summary email: fits phones, green parts are pictures (bright in Gmail's dark mode), Open startsy on top | b1c9a51 |
| #31 | production-web | unread direct messages (who and how many, never the words) in the summary email | 0c5892a |
| #32 | production-web | Admin → Links: unique people per link and over all links; link addresses without redirects | c3c5e3b |
| #33 | production-web | the startup game on the home page (Dot, seven situations, lessons, players and ranking, name first); a live chat message is no longer lost while a chat loads | 25495ce |
| #34 | production-web | speed work (server memory, `/home` in one request, pages show at once on return); Search tab: levels game (L1-L3 per role), ranking, people search; level tags (L2 green, L3 gold); top 3 podium in the feed; Settings and Feedback top right | 1b8c511 |
| #35 | production-app | app 1.1.0: login first screen with animated Dot, calmer type and spacing, in-app dialogs, update popup, opens on the saved feed, Search tab (levels game, ranking, people search), level tags, top 3 on Home, Settings gear top right; APK build 20ff9bbc | 15c16a6 |
| #36 | production-web | public totals for the founder's phone widget (`GET /public/pulse`), released alone from `release/web-2026-12-24`; website unchanged; the profile reminder emails and the Download the Android app button stay unreleased | 0e4bc70 |
| #37 | production-web | automatic profile reminder emails (off until the owner switches them on in Admin → Emails), released alone from `release/web-2026-12-25`; the Download the Android app button stays unreleased | 769e9c7 |
| #38 | production-web | startsy world, the game: on top of the Community in place of the top 3, on `/` below the three cards in place of the quiz, Play through profile, player and tour; Admin → World and Fund; the Download the Android app button goes along, hidden while Admin → App is empty | b95fc43 |
| #39 | production-web | startsy world for 100 players at once on the free plan (memory, saving behind the answer, password checks in turns, a faster start); the waiting place with Dot's chai stall; a starting server signs nobody out; a closed startup, a removed name or a deleted member leaves the game's boards at once | 6d88977 |
| #40 | production-web | startsy world made anew: an idle game in a web app of its own (25 businesses, 52 cities), simpler screens in the game and in Admin → World, competition in a city, real builders hired for a salary; founder or builder, never both; a reload while the sign-in is renewed signs nobody out | 9ee2f56 |
| #41 | production-web | every screen fits from 320 px phones to wide laptops, also a phone held sideways; startsy world in the summary email (an announcement for members without a startup, news for those with one) | b79791a |
| #42 | production-web | "That did not load": a broken page leaves the rest of the game alone and says why, lost files are asked for again; own dropdowns in the game and Admin → World; the stage on every page of the game; server code unchanged | e6a57d5 |
| #43 | production-web | the last sign-up step: the button can always be pressed and marks what is missing (it was switched off without a word, for good when the username check got no answer); released alone from `release/web-2026-12-27` | 42c9653 |

Rollback tags (local only, never pushed): `pre-r1-20261203-1759-web` / `-app`, `pre-chat-20261203-web`,
`pre-qafix-20261203-web`, `pre-hq-20261206-web` (851c1b2), `pre-crop-20261206-web` (4fac1f9),
`pre-insights-20261210-web` (5162e4c), `pre-security-20261211-web` (069b99d),
`pre-security-20261211-app` (e183202), `pre-cards-20261215-web` (b30bb2f), `pre-dashboard-20261215-web` (717f60b), `pre-oneserver-20261216-web` (12c9c21),
`pre-oneserver-20261216-app` (e6ba615), `pre-phonecards-20261216-web` (3b501c9), `pre-dot-20261217-web` (3cb5037), `pre-dot3-20261217-web` (627bdef), `pre-dotlines-20261217-web` (f6ad621), `pre-paragraph-20261218-web` (c7e40b0), `pre-admin-20261220-web` (0dbfb8c), `pre-emaillook-20261220-web` (b755754), `pre-emaildms-20261220-web` (b1c9a51), `pre-uniquelinks-20261220-web` (0c5892a), `pre-game-20261220-web` (c3c5e3b), `pre-levels-20261221-web` (25495ce), `pre-search-20261221-app` (ee643fa), `pre-profile-20261225-web` (0e4bc70), `pre-world-20261225-web` (769e9c7), `pre-freeplan-20261225-web` (b95fc43), `pre-idle-20261226-web` (6d88977), `pre-worldmail-20261226-web` (9ee2f56), `pre-pages-20261226-web` (b79791a), `pre-signupfix-20261227-web` (e6a57d5). PR #36 has no tag: the live code before it was 1b8c511. To undo a release,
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
   When only part of `development-web` is approved: `release/web-<date>` from `origin/production-web` with just those
   commits (cherry-pick), test that branch, push it once, PR it, then merge `production-web` into `development-web`.
4. Live checks without creating accounts: `https://startsy-web.onrender.com/web/v1/health` shows the new `commit`
   (only when `web-backend/` changed), startsy.in pages answer 200, the new bundle file names are served, no console errors.
5. Add a row to the release table above.

**App (`frontend/`):** make `release/frontend-<date>` from `origin/production-app`, replace only `frontend/` with
`development-app`'s (`git rm -r frontend` then `git checkout origin/development-app -- frontend`), one commit, push that
branch once with the founder's OK (`--no-verify`), PR in the browser. Release any `web-backend/` change the app needs first. Merging starts the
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
- Checks: `npm test` in `web-backend/` (each file starts its own server and database, so files may run side by
  side), `npm run lint` and `npm run test:e2e` in `website/` (browser tests, phone 360 px and desktop 1280 px, start their own
  test server; `node --test --test-name-pattern="^phone:" tests/e2e.mjs` runs a part). Lint also fails when a page uses a part it
  never imports (`startsy/jsx-known` in `eslint.config.js`): the build does not notice that, the visitor would.
- Test server side doors (port 5301): `/code?email=`, `/pushes`, `/forget` (empties the short-term memory: everybody arrives for the
  first time), and for startsy world `/world-play?email=&biz=&city=&days=&who=casual&name=` (gives somebody a startup that has been
  played for so many days), `/world-older?email=&seconds=` (pretends a startup was opened that much earlier; `&gone=1` also that nobody has
  played it since), `/world-crew?email=&crew=&h=&part=` (makes somebody a co-founder of that startup), `/world-restart` (saves the games and forgets them, like a restart; `?crash=1` without saving).
- A test server that is killed leaves its made-up database behind (`mongo-mem-…` in the temp folder, 300 MB each). The next one
  deletes those whose server is gone. By 2026-12-25 there were 788 of them and the disk was full, hence this rule: keep it.
- The test server returns the same placeholder URL for every upload, so lists of images need index-based React keys.
- `VITE_API_URL` empty means `https://startsy-web.onrender.com`. The page's CSP (added in `vite.config.js`) only allows
  that server, including its `wss://` address.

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

### The app (built 2026-12-15, released 2026-12-16)
The founder asked (2026-12-15) for "the new startsy app with the same logic" as startsy.in, "exactly same as the
startsy.in webapp", built at development level, using the website's database; the old app database is to be deleted
and started fresh once the new app is good to go. The founder chose a real app (not the website inside an app).

- It is a screen-by-screen React Native copy of the website's member area (`website/src/pages/app`), with the same
  server calls (`web-backend`, `/web/v1/...`), wording, colours, fonts and Lucide icons. Each file's first comment names
  the website file it copies. Not copied: the landing page (the app opens on Login, with an animated Dot), the blog, and the admin pages (admin stays on startsy.in).
- Layout: `index.js` (gesture root, safe area, reports the app's height for the keyboard) -> `src/App.js` (fonts,
  sign-in state, screens). Signed out: Login (first screen), Signup ("Join startsy", `AccountStep`), Forgot. Signed in with an unfinished
  profile: the profile steps. Signed in: tabs Home, Search, Messages, Notifications, Profile, and the screens they open
  (Post, Profile, People, Chat, NewGroup, Hq, HqHome, HqSetup, HqJoin, HqItem, ChangePassword, Settings via the gear
  at the top right of every tab).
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
- Version 1.1.0 (released 2026-12-21, PR #35; founder: a simple, smooth login, calmer font sizes and spacing, an update
  popup, the website's Search page, and the server fast at 100 people at once):
  - Login is the first screen (email, password with a show/hide eye, Enter moves on; `screens/Login.js`, Dot drawn in SVG by
    `components/Dot.js` and `DotWordmark.js` from `lib/dot.js`); "No account? Join startsy" opens Signup.
  - Type scale in `theme.js`: body 14/20, small 13/18, xs 12/16, h3 16/22, h2 18/24, title 24/30; weights 400/500.
    Confirmations and reports are in-app dialogs (`sheets.js`), not Android pop-ups.
  - Opens at once: the last member and feed are kept on the phone (`lib/saved.js`, cleared at log out) and refreshed
    behind; no internet keeps you signed in (`renew()` in `api.js`).
  - Update popup (`lib/update.js`, `components/UpdatePopup.js`, on Home): when Admin → App on startsy.in
    (`GET/PUT /admin/app`, public `GET /app/version`) names a newer version than the app's, members see Download / Later
    (Later hides it for a day). Set the version and the APK link there after each new APK. `eas.json` preview has
    `autoIncrement`, so each build gets a new version code; raise `version` in `app.json` for each release.
  - Search tab (`screens/Search.js`): the levels game, its ranking and people search, same server calls as the website's
    `/search`; level tags (`components/RoleTag.js`, L2 green, L3 gold); top 3 podium on Home (`components/Leaders.js`);
    motion off with reduced motion (`lib/motion.js`).
- `frontend/.env` and `eas.json` (all profiles) set `EXPO_PUBLIC_USE_RN_FETCH=1`: keeps React Native's own `fetch`.
  Without it every photo upload fails (E9). Do not remove.
- Packages: `npm install` in `frontend/`. Many versions are **pinned on purpose** (navigation packages, the `overrides`
  block); change them only as part of an SDK step. Cloud builds use npm 10: check with `npm ci --dry-run` there. The
  old app's unused packages were removed on 2026-12-16 (27 left; bundle 1,355 modules), and its 59 unused images, icons and fonts too (`assets/` keeps the logo, icons and Alata).
- Release builds strip `console.log` (`babel.config.js`). Full bundle: `npx expo export --platform android`.
  `expo prebuild` hangs on this PC.

### The old app (retired 2026-12-16)
The app users had until 2026-12-16 (SDK 58, its own server `backend/` and database): code in git history, last on
`production-app` at e6ba615 (`git show e6ba615:frontend/...`, `git show e6ba615:backend/...`); old admin panel
`git show 12c9c21:admin/...`. Its fixes E1–E10 and the Nov 2026 cleanup are described in older versions of this file.

---

## 8. Old app server (`backend/`, retired)

Removed on 2026-12-16 at the founder's request (one server for the app and the website). Render service `startsy`
(Oregon) was suspended on 2026-12-16. The old app database (`startsy`) is kept for now (founder, 2026-12-16; section 13). The code stays in git history (e6ba615).

---

## 9. Website (`website/`) and its server (`web-backend/`)

### What the website has
- Public: `/` landing (old animated design), `/blog` + `/blog/<article>` (pages built at publish time), `/privacy`,
  `/terms` (drafts), `/signup` (email → 6-digit code → password → role Founder or Builder → profile), `/login`, `/forgot`.
- Members: `/world` (startsy world, the game: a web app of its own, open to visitors too; its own section below), `/search` (the levels game, its ranking and people search; section "Search page"), `/home` Community feed (startsy world on top, posts, questions incl. anonymous, articles, topics, upvotes, comments with one level
  of replies, "Following" filter, pinned posts, first-login checklist, "People you may want to know" after the 3rd post),
  `/post/<id>`, `/u/<username>` (+ followers/following), `/messages` (instant chat, groups), `/notifications`,
  `/settings` (profile, photo, role), `/hq` (My Startup).
- **One role** (founder, 2026-12-25: "people can either select founder or builder, not both, they can switch is if they want later but
  not both"): `roles` is a list of exactly one from now on, Settings switches it, the server refuses two. Members who had both keep
  them until they pick one; the live app 1.1.0 still offers two boxes and gets a friendly refusal. Levels and points of the other role
  wait, and rankings count only who has the role now. (Released 2026-12-26, PR #40; the app gets it with the next APK.)
- Admin `/admin` (the owner, whose email is in `web-backend/src/config/admins.js`, and the members the owner makes admins):
  numbers, **Insights**, **World** (owner only: Live, Startups, Control, Fund), **Links**, **Users**, **Feedback**, **Emails** (owner only), moderation queue (3 reports hide a
  post), official articles, topics, up to 3 pinned posts.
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

### Admin controls, feedback, links and the summary email (released 2026-12-20, PR #29)
- **Users** (`routes/admin-users.js`, `pages/admin/Users.jsx`): search, filters, one page per member with their numbers;
  edit profile, suspend, sign out everywhere; owner only: make/remove admin (`adminRole` on the member) and delete an
  account for good (`services/members.js`: posts, comments, votes, follows, messages; an HQ passes to a teammate or is
  deleted). Admins can't act on other admins; nobody can change the owner here. Admins see members' emails and who wrote
  anonymous posts.
- **Insights dates**: Today, Yesterday, 7/30/90 days or any dates in the last 90 (`from`/`to`; `parseRange`), one day is
  shown hour by hour; plus "Who was active" and "Your links".
- **Feedback**: `/feedback` (left rail, phone top bar, Settings): issue or suggestion, where, what exactly, one optional
  paragraph. Choices in `config/feedback.js`. Admin → Feedback: Open / Resolved. At most 10 an hour per person.
- **Links** (`models/Link.js`, `services/links.js`): name a link, pick the place and page, get an address with `utm_source`
  and a unique `utm_campaign` (www and a closing "/", so no redirects); unique people (per browser) per link and over all links, visits, Join / Log in presses, new members, day by day. Counted from `Event`, so
  the last 90 days only and never in a browser where an admin signed in.
- **Activity summary email** (`services/email/away.js`, `away-template.js`): what happened on a member's profile since
  their last summary (unread direct messages: who and how many, never the words, no groups; followers, upvotes, comments;
  at most 30 days back) and new posts. **The owner decides when**: Admin →
  Emails → Send now, to everyone or to members not here for 3 days (founder, 2026-12-20; replaced an automatic version
  before release). Nobody gets an empty one; 80 a day in total (`SUMMARY_PER_DAY`), the rest carry on the next day while
  the server is awake; Stop ends a send. Separate from `EMAIL_NOTIFICATIONS`.
  Sent from teamstartsy@gmail.com through a Google Apps Script in that account (`web-backend/scripts/gmail-relay.gs`,
  settings `GMAIL_RELAY_URL`, `GMAIL_RELAY_SECRET`, optional `TEAM_EMAIL`), because Render free blocks Gmail and Brevo
  swaps gmail.com senders for its own address. Without the script it goes from `NOTIFY_SENDER` with replies to the team.
  **startsy world in it** (founder, 2026-12-26: "Those who havent created it use it like an announcement. And those who have used it give the
  updates."; `services/email/world.js`): whoever has no startup gets the game as an announcement on top, once (Play startsy world, a picture of
  the town, how it works), later only a line; whoever runs or works in one reads worth, stage, rank, what happened to it (their notices of the
  game), letters waiting, and "New in the game" (the list `NEWS` there: add a line with its release day for each big change; everybody gets each
  once). Never the cash or debts. The member field `worldMail` remembers what the last email said. Links carry `utm_campaign=world`. Admin →
  Emails shows and tests both versions. New pictures must be live on startsy.in before a send (these are since PR #41). Not sent to anybody yet on 2026-12-26.
  Look (founder, 2026-12-20): "Open startsy" at the top, the numbers in one row on a laptop and two rows on a phone, and
  everything green is a picture from `website/public/email/` (drawn by `website/scripts/email-art.mjs`), because Gmail's
  dark mode on Android turns green text dull. The emails in `templates.js` still use green text.
- **No muting** (founder, 2026-12-20): Settings has no email choices and the server refuses "off"; the Android app's list
  comes from the server, so "Off" is gone there too. The unsubscribe link in each email stays (mail providers and
  privacy law expect it).

### Speed work (released 2026-12-21, PR #34)
The founder: "should not load even at 100 concurrent users. Its loading really slow, every page."
- Server: short-term memory for what many people ask at once (`services/cache.js`: members, name cards, feed, topics,
  blocks, the game; each dropped the moment its record changes), `GET /home` (the whole Community page in one answer:
  feed, pinned, topics, waiting, suggested, unread numbers, checklist, `leaders`) and `GET /me/unread`; login, refresh and
  set-password send the member along; the unread numbers come live over Socket.IO (`notification` event); limits count
  per signed-in person (one college Wi-Fi is many people), visitor limit 4 x 300 a minute per address; native bcrypt;
  database pool 50; the server answers before index checks finish. Load test `scripts/load-test.mjs` (`CLIENT=app|site`,
  `PEOPLE`, `SECONDS`, `THINK`, `DB_DELAY`): 100 people with a 30 ms database delay went from 2.8 s a page (4.2 s for the
  slowest 5 %) to about 0.15-0.2 s (0.3-0.37 s), from 7 requests a page to 3, no failures.
- Website: `src/lib/seen.js` keeps what each page showed while the site is open, so going back shows it at once and a
  quiet request updates it (`useLoad`, `useFeed`); the code for the main pages loads ahead; pictures come in the size
  shown (`sized()` in `format.js`); the server's address is pre-connected.
- Not solved by code: the free Render server sleeps after 15 quiet minutes (about a minute to wake) and has 0.1 of a
  processor. Options: $7/month plan (never sleeps, 5x the processor), and a database in Singapore next to the server.

### The free plan: 100 players at once (released 2026-12-25, PR #39; the new game measured 2026-12-26)
- Founder (2026-12-25): "optimize the game for the free plan as of now, first I want to see the user turn out for this
  ... The game should be such that 100 users can play it in the free plan itself without having to compromise on the
  UX or experience and fun of it ... if still at some places it's loading for more than 1 min keep something
  interesting and engaging for the users so that they stay, you can be honest with then about server being slow since
  this is a pilot." So the free plan stays for the pilot.
- **Measured** 2026-12-26 with the new game on Linux (GitHub's machines) at the free plan's size: a tenth of a processor, 512 MB, a
  made-up database 30 ms away that allows 100 calls a second. Everybody arrives within ten seconds, then plays; a wait is from the
  tap until everything is there (a tap inside the game itself never waits: it happens in the browser):

  | People at once | Usual wait | Slowest 5% | Longest | Over 3 s | Over a minute | Processor (limit 10%) | Memory |
  |---|---|---|---|---|---|---|---|
  | 100, 20 of them hired by others | 0.06 s | 0.6 s | 2.3 s | none | none | 5.6% | 117 MB |
  | the same, five minutes long | 0.04 s | 0.3 s | 8.3 s | 0.6% | none | 5.3% | 129 MB |
  | the same, all in one second | 0.06 s | 5.4 s | 12.5 s | 7.5% | none | 7.4% | 141 MB |
  | 100, all of them in pairs | 0.06 s | 2.2 s | 11.9 s | 3.2% | none | 7.1% | 130 MB |
  | 100 newcomers who sign up first, within a minute | 0.09 s | 0.4 s | 1.4 s | none | none | 5.2% | 115 MB |
  | 200, 40 of them hired | 0.26 s | 3.1 s | 28 s | 5% | none | 9.6% | 192 MB |
  | 300, 60 of them hired | 1.1 s | 30 s | 85 s | 16% | 30 of 1,349 | 10% | 172 MB |

  The long waits are the arriving, not the playing. GitHub's machines are not all equally fast: the first line gave 13 s as the longest wait
  the time before. In no run did the server disagree with a browser about a game. With 100 people the server answers a move in a shared
  startup within a few thousandths of a second (slowest 5%: 0.1 s). With 200 one move in nine waited more than 8 s (the browser then opens
  the game again by itself), and with 300 two people in one startup hardly hear of each other any more. Measure again with
  `web-backend/scripts/world-load.mjs` (its first lines list the settings; `NEW` = so many sign up first, `CREW` = so many work in another
  player's startup, `ARRIVE` = within so many seconds). On Windows the processor limit stops the server for a second at a time: believe
  only Linux (`SERVER=docker`).
- **How it got light.** The game is played in the browser with the server's own rules (taps too: one entry a second at most, however fast somebody taps, sent with the
  rest; in a startup several people run, at most every 3 seconds); every 28 seconds the browser sends its moves
  and the server plays them again (docs/WORLD.md, "One game, two places"). What a page needs is in the server's memory:
  `services/arrive.js` (everything about somebody who comes back, in one database call), `services/unread.js`,
  `services/world/games.js` (the games being played, saved every two minutes) and `board.js` (what is public about every startup).
  Answers are packed in one go (`middleware/packed.js`). The website sends the whole game to one address, `POST /w { path, method,
  body }`, because a browser asks permission before the first call to every address.
- **Passwords** (`services/passwords.js`): one check is a whole second of the free processor, so they take turns. A
  new password is stored with a light scramble at once and gets the strong one within seconds (minutes in a crowd), or
  at the next login if the server stopped before. Without that, making an account took 32 s, for some 83 s, when 100
  newcomers came in a minute.
- **Waking up:** our own part takes 7.5 s instead of 11 s (same machine); the rest of the minute is Render's.
  `web-backend/.npmrc` (npm does not look for a newer npm), `npm start` with `--single-threaded
  --max-old-space-size=256`, packages needed rarely load when needed, and the indexes are gone through once per new
  set of indexes (`Setting` "indexes": a fingerprint) instead of at every start. Tried and left out: one bundled file
  (2 s more, too many moving parts).
- **The waiting place** (`components/StatusBar.jsx`, `Waiting.jsx`, `Stall.jsx`, rules in `lib/waiting.js` and
  `lib/stall.js`, pictures in `lib/stall-art.js`): a page with nothing to show opens it by itself, after 4 seconds while the server
  wakes up and after 8 when it is only busy: "startsy is waking up" with the seconds so far, Dot saying that this is a pilot on a small
  free server, your last town (`startsy.town` in the browser) rising house by house, and a small game: hand people at
  Dot's chai stall what they ask for before they walk off (best round in `startsy.stall`). Whoever only watches goes
  on by themselves; whoever plays gets a button. Where a page is already in use, only a small note with "Play
  meanwhile" shows. New loading states: `Spinner` (add `aside` when the page is in use) or, for own placeholders,
  `<Stuck />`. Insights counts `wait_play`, `wait_again`.
- **A server that is starting signs nobody out** (`refresh()` in `lib/api.js` throws when nobody answered). Before,
  returning members landed on the login page.
- **What the free plan still limits** (Render's and Atlas's own pages, read 2026-12-25):
  - It sleeps after 15 quiet minutes and takes about a minute to wake. No trick to keep it awake: it is against the
    point of the free plan.
  - 750 free hours a month are enough for one server day and night (the old app server is suspended and uses none).
  - **5 GB of traffic a month**, answers and calls to the database together. One player of the new game uses about 2.6 MB an hour,
    so that is about 190 people playing 20 minutes every day, or about 19 hours a month with 100 at once. Above it
    Render stops the server until next month, or bills $0.15 a GB if a card is on file.
  - Brevo sends 300 emails a day, so at most 300 sign-ups a day; and 10 codes an hour go to one network address
    (`codePerIp`), so a class on one college Wi-Fi can't sign up together. The founder keeps it at 10 (2026-12-25):
    with more, one abuser could use up the day's emails faster. (The new game can be tried without an account.)
  - Atlas free: 100 calls a second (100 players need about 28, 88 in the busiest second), 0.5 GB, asleep after 30 days without a
    connection.

### Search page and the levels game (released 2026-12-21, PR #34)
- Founder (2026-12-21): Settings moved to the top right beside Feedback (phone and laptop: `Corner` in `Shell.jsx`); a
  Search tab in the bottom bar and the rail (Home, Search, Messages, Notifications, Profile). `/search` shows, in this
  order, the game, its ranking, then people to follow (`pages/app/Search.jsx`).
- The game: each member plays the game of their role (who still has both roles from before gets a switch). Three levels, L1 Easy,
  L2 Medium, L3 Hard. A round is 5 multiple-choice situations that fit any industry, picked from 15 per level so the
  next rounds bring new ones (3 rounds before any repeat), options mixed every time; after each answer: right or not,
  the right one and why; a streak, a speed-bonus bar, Dot reacting. 4 of 5 passes the level and opens the next.
  Questions: `web-backend/src/config/play.js` (the right answer first in each line; keep the wrong ones about as long,
  so "pick the longest" is no shortcut); marked on the server (`routes/play.js`, records `models/LevelPlay.js`; the repo
  is public, so the answers can be read on GitHub).
- Points: 10 x level per right answer plus up to 10 x level for speed, only for passed rounds; a member's points for a
  role = their best passed round on each level added up (most 360), so replaying can only help. Ranking per role (most
  points, then who got there first), top 10 and your own place. Members carry `levels` and `xp` per role.
- The tag (`components/RoleTag.jsx`): "L2 Founder · L1 Builder" wherever a role shows (posts, comments, profiles, chats,
  lists, articles, search); L1 in the normal colour, L2 startsy green, L3 gold `#f0bf45` (founder's choice).
- Top 3 at the top of the Community (`GET /play/leaders`, also in `/home`): a podium (2nd, 1st, 3rd) that rises once, a gold
  crown on number one; Founders and Builders. On the website until 2026-12-25, when startsy world took that place (PR #38;
  `components/Leaders.jsx` is in git history at 1b8c511); the Android app keeps it.
- People search: `GET /users/search?q=` (name, username, college, city, startup, skill; 20 at most; blocked people and
  yourself left out), Follow right there; without a search, the suggestions.
- Insights counts `play_start`, `play_next`, `play_again`, `search_follow`, `leaders_play`. Deleting an account deletes
  its rounds.
- The Android app has the same (version 1.1.0, PR #35; section 7).

### Profile reminder emails (released 2026-12-25, PR #37; on since the same day)
- Founder (2026-12-21): "send an automated mail to people who left their profile incomplete in a HTML template, the mail
  should be convincing enough for them to complete their profile". For people who made an account (email, code,
  password) but stopped before the profile step (no username), so nobody can find them.
- **The owner's switch**: Admin -> Emails -> Profile reminders (`Setting` "profile"; switching on asks first and says how
  many get one). Found on in the morning of 2026-12-25, the first five sent. While it is on: automatic, every 30 minutes with the summary worker: up to three per person, a
  day after sign-up, then 3 and 7 days after the one before (`NUDGES` in `services/email/profile.js`); they stop once
  the profile is done or the person unsubscribes (`emailPrefs.profile`, only through the email's link, not a setting).
  Oldest sign-ups first. From teamstartsy@gmail.com like the summary, sharing its daily limit (`SUMMARY_PER_DAY`, 80).
  Member fields `profileNudges`, `lastProfileNudgeAt`; `EmailLog` kind `profile`.
- The email (`profile-template.js`): "You're one step from startsy", why it matters (nobody can find, follow or message
  them), the green "Finish my profile" picture (`website/public/email/finish.png`, `node scripts/email-art.mjs finish`)
  to `/login`, "takes about a minute", what's waiting by the role they picked, real numbers (members, posts this week)
  and the newest members with a photo, a forgot-password link, reply to the team. Three subjects: "Your startsy profile
  is one step away", "<N> founders and builders are on startsy. Your profile isn't yet" (N from 20, else "People on
  startsy can't find you yet"), "Last reminder: finish your startsy profile". Links carry `utm_campaign=profile1..3`.
- Admin shows: profile not finished, due now, sent today, reminded so far, finished after one, unsubscribed; a preview
  of each of the three and "Send me a test".

### Download the Android app button (released 2026-12-25 with PR #38, hidden)
- **Hidden on purpose** (founder, 2026-12-21: "leave the apk as of now, dont put it on the website yet"). It shows by itself as
  soon as Admin → App has a version and a link, so filling those in for the app's update popup also puts it on the website.
- Founder (2026-12-21): "a button on my website as download apk and it should automatically download the app on the
  users phone, also put a metric in the insights for apk downloads".
- "Download the Android app" (`components/AppDownload.jsx`): on `/` under the Join buttons and in the closing section,
  and in Settings → Account. Shown only once Admin → App has a version and APK link (`GET /app/version`); hidden on
  iPhones and iPads (they can't install an APK).
- The button goes to `GET /web/v1/app/download` (`routes/app-update.js`), which records an `Event` "download" (visitor
  number, page, which button `from`: intro / end / settings, source, device from the browser; no IP) and sends the
  phone straight to the APK file, so the download starts at once. No APK set: back to startsy.in. The admin's browser
  (`startsy.notrack`) is not counted; with Do Not Track the download counts without the visitor number. Browsers can't
  send "download" through `POST /events`. Android still asks the person to allow the install.
- Admin → Insights: card "Downloaded the Android app" (people, downloads in all, change vs before; `dash.downloads`).
- The same link can be shared anywhere (`https://startsy-web.onrender.com/web/v1/app/download`); it is counted too.
- Expo's APK links stop working after a while: after each build, put the APK link in Admin → App (a GitHub Releases
  file lasts).

### Public totals for the phone widget (released 2026-12-24, PR #36)
- For the founder's Android home-screen widget "Startsy Pulse" (made in Claude). It asked for this address before the
  server had it, so it got a 404 and would not install. Until it has its first numbers it now asks `/health` first and
  skips this address while the server runs 1b8c511. Do not rename or remove this address: the widget would get a 404.
- `GET /web/v1/public/pulse` (`routes/pulse.js`): visitors for each of the last 7 days (India's day), logged in today,
  online now, members, new this week, founders, builders. Admins are left out, so members can be lower than in
  Admin → Overview. Kept for a minute.
- **No sign-in, so anyone with the address can read these totals** (the founder agreed, 2026-12-23). Totals only: never
  add a name, email, username or id.
- Logged in today = members whose `lastActiveAt` is today or who have a visit today (the Android app sends no visits to
  the counter). Online now = members with a live connection (`liveIds` in `services/live.js`).
- The widget waits 15 s for an answer, so while the free server wakes up it keeps showing its last numbers.
- Test: `tests/pulse.test.mjs`. Checked 2026-12-23 on GitHub's machines, on this branch and on the live code plus only
  this page (release code tree 2d41423): server tests, lint, full build and browser tests passed.
- Released alone on 2026-12-24 and checked live that morning: `/health` showed 0e4bc70 and this address gave real
  totals. On `production-web` the test is not in the `npm test` list yet; the next full release adds it (adding it
  alone would have caused a merge conflict).

### startsy world, the game (first version 2026-12-25, PR #38; made anew, released 2026-12-26, PR #40)
- **What it is, every rule, the 25 businesses and where the code is: `docs/WORLD.md`.** Here: what the rest of startsy has to do with it.
- The founder played the first version (one world of 5,000 people living on the server, 60 ideas) on 2026-12-25: "there is nothing to do
  on it and it's very confusing, when in startsy app, we click on open startsy world it should open a whole new webapp itself". The new
  one is an idle game: open one of 25 businesses in one of 52 cities, serve people by hand, buy levels, hire, raise money, up to the
  IPO; pages World, Product, Marketing, Finance, Admin; "Back to startsy" top left; pixel art in the pictures only.
- **Since 2026-12-26** (founder's wishes, all in `docs/WORLD.md`): simpler screens ("The game screen looks too complicated"; the rules every new
  screen has to keep are in its part 2); competition (startups with the same business share the customers of a city, the better strategy gets
  more); real builders (a founder picks one of all builders on startsy by their skills, both agree on a monthly salary, then they run one
  startup together; nobody is in two, an own one sleeps as long). This has nothing to do with the HQ teams.
- **Where startsy shows it:** `/world` (`website/src/world/`), a card on top of `/home` (`components/WorldCard.jsx`), the member's startup
  on every profile (`components/WorldProfile.jsx`), a scene on `/` right below the three cards (`pages/public/World.jsx`; in few words, founder,
  2026-12-26: a startup simulator game to fail in instead of in real life), notices
  (`world_…`), posts with the startup's pixel picture (`src/world/share.js`), Admin -> World (owner only). Those pages never load
  the game's rules: the server sends them names and icons, `src/world/light.jsx` draws them.
- **Getting in:** Play on `/` -> `/signup?play=1` (account, then profile; startup name and skills can wait) -> `/world`, where Dot shows the
  way. A friend's link (`/world/?by=<username>`) or `/world` itself without an account: play at once, "Save your startup" makes an
  account later (asked after 45 minutes of play). The startup goes into the new account; if that account has one already, that one stays.
- **Rules that must stay:** no real-world names (S Bank, S Tax, S Chat, S Pay, S Exchange, the S Office), a small i wherever a business
  word shows, money is S bills, the map of India is dots (green startups, white customers), no caste or religion, game money is never sold
  and there are no prizes (India's online gaming law).
- **Do they come back?** (Admin -> World): of the first ten members who open a startup, at least five should play on three more days of
  their first week. Look at that before building more.
- Deleting an account deletes the startup and its letters. Everybody starts fresh: the records of the first version stay in the
  database, unused (`docs/WORLD.md`, last lines). Undoing the release would bring them back.
- Insights: `world_play` and `world_save` (counted as Join), `world_home`, `world_visit`, `world_open`, `world_guest`, `world_invite`,
  `world_posted`, `world_deal`, `world_hire`, `world_job`, `world_leave`, `world_over`, `world_back`, section "startsy world".
- Tests: `tests/world-engine.test.mjs`, `tests/world.test.mjs`, browser tests on phone and desktop, and one for
  zooming the map with two fingers. The Android app does not have the game.
- **The harder game** (founder, 2026-12-27; on `development-web`, not released): bankruptcy, hiring by luck, money only from the startsy
  fund, co-founders for a part both agree on, buying another founder's company, personal money, homes, cars and more in the cities.
  With co-founders money is paid out only when all of them agree, only what the company has earned itself, set aside for one real day
  while they answer; only the highest part removes a co-founder. Rules in full: `docs/WORLD.md`.

### The startup game (on `/` from 2026-12-20, PR #33, to 2026-12-25, PR #38)
- **Gone from `/`** (founder, 2026-12-25: "you can skip the quiz on the main page"). Its page is in git history
  (`git show 25495ce:website/src/pages/public/Game.jsx`); the server side and the players' records stay. Below: how it worked.
- "Put your business sense to the test", on `/` between the cards and "Starting made easy." (`pages/public/Game.jsx`): seven
  situations for any industry (testing an idea, first customers, pricing, money per sale, runway, keeping customers, sharing
  ownership), four options each, no account needed. Dot stands on a path of seven squares and hops on with each answer; at the end he
  walks it again and the squares turn green or red. Tapping a square shows what your answer would have done, the right
  answer, how it works and one line to remember. `DotGuide` and the phone Join bar step aside while the game is on screen.
- The situations and answers are in `web-backend/src/config/game.js` (edit them there; keep 7, four options, `right` counted
  from 0). The server marks the game, so answers are never in the page (but this repo is public, so they can be read on GitHub). Routes: `routes/game.js`; records: `models/GamePlay.js`.
- People played = first finished game per browser. Ranking = most right answers, then fastest; top 10 (5 on
  phones) plus your own row. Later games are practice. A first game under 15 s (`GAME_MIN_MS`) can't be ranked. Someone
  who clears their browser can still play again as new; only accounts would stop that.
- A name is required before playing (founder, 2026-12-20): 2 to 20 letters, no links, phone numbers or rude words. It goes on the
  public ranking by itself; the player can take it off after the game, and an
  admin signed in on `/` sees a small x beside each name. Deleting an account clears its name too.
- Insights counts `game_play`, `game_again`, `game_join` and the section "Game".

### Dot and search engines (released 2026-12-17, PR #25, #26 and #27)
- **Changed 2026-12-20 (PR #29):** the hello is **one page** for everyone (it was three steps, described below), with
  Join / Just looking at once. `hello()` in `dotLines.js` opens with where the visitor came from (`cameFrom`: utm_source,
  else the sending site, else the app's built-in browser; Instagram, WhatsApp, LinkedIn, X, YouTube, Facebook, Reddit, email,
  poster, search, other), and the line under it changes every time: `pick` goes through a whole list before repeating.
  WhatsApp often hides itself, so use links from Admin → Links there.
- **Dot**, the founder's pixel mascot (square full stop of the logo; the founder's `DOT.md` and `dot.js` on the Desktop;
  copy in `website/src/lib/dot.js`), greets visitors on `/`: `pages/public/DotIntro.jsx` (the hello), `DotGuide.jsx`
  (after "Just looking" he waits in the bottom corner, asks you to scroll, rides the top edges of the three cards
  and comments on each part of the page; parts opt in with `data-dot="..."`), `dotLines.js` (every line; several
  choices per moment, picked at random, never the one this browser saw last, stored in `startsy.dot`). The founder
  asked for an obviously witty, sarcastic Dot who talks and can be poked, and (2026-12-17) about 300 lines that draw
  people in, never push them away: he teases himself and founder life, never the visitor (308 lines now). Who sees what: first visit = three steps
  (founder, 2026-12-17: something new about startsy from 53 lines, a happier Dot glad they clicked, then the
  happiest Dot dancing with Join / Just looking; step 1 waits for a click); later visits by non-members = a short nudge; signed-in browsers = "why scroll this again?
  press Open startsy". On every visit to `/` (founder, 2026-12-17). Never with reduced motion or for robots/automated
  browsers (so the e2e tests never see him); `?intro=first|back|member` forces one. Small Skip at the top (or Esc):
  he goes to his corner and stays as the guide. His first line fits the visitor (`opener` in `dotLines.js`: where they
  came from by `utm_source`/referrer, visit number in `startsy.visits`, time of night). As the guide he stands beside
  each card (the side with more room) pointing at it, at least 24 px from the screen edge, and minds the shop
  (founder: "the website is my store, Dot greets the customer"): `BEHAVIOUR` lines for scrolling too fast, going up and
  down, resting on Join / Log in, heading for the tab bar, coming back from another tab, copying, frantic clicks,
  resizing, going quiet (dozes off, wakes when they move), and reaching the end fast or slowly; one remark at a time,
  each kind at most twice a visit. Bubbles stay about 9 s (founder: hold them longer). Presses counted in Insights (`intro_skip`, `intro_join`, `intro_open`,
  `intro_stay`, `guide_hide`).
- **Search engines** (free): `index.html` has the canonical address, Open Graph/Twitter tags and Organization +
  WebSite structured data; `scripts/postbuild.mjs` gives every public page its own title, description and canonical
  (addresses end in `/`), marks member-only pages `noindex`, puts readable home-page text inside `#root` (it looks
  like the hero's first frame, so nobody sees a flash), adds Article data to blog pages and dates to the sitemap.

### Folders
`website/src/pages/{public,app,admin}/`, shared parts in `src/components/` (`Shell`, `PostCard`, `Composer`,
`FeedList`, `HqCard`, `ImageCropper`, `ui`), `src/lib/` (`api`, `auth`, `live`, `format`, `markdown`), `src/styles.css`
(design tokens), `scripts/postbuild.mjs` (one page per address for GitHub Pages, blog pages, sitemap, robots),
`tests/e2e.mjs`. `web-backend/src/` has `config/` (`env.js`, admins, topics), `models/`, `routes/` (`auth`, `users`,
`posts`, `notifications`, `social`, `chats`, `discover`, `email`, `hq`, `admin`, `events`, `home`, `game`, `play`, `pulse`), `middleware/`, `services/`
(tokens, passwords, codes, `cache`, `arrive`, uploads, text cleaning, `social`, `live`, `hq`, `linkPreview`, `insights`, `email/`, `world/`), `scripts/`, `tests/`.
startsy world has its own folders: `website/src/world/` (the web app), `web-backend/src/world/` (the rules, used by the website and
the server) and `web-backend/src/services/world/`. When a page's file does not arrive (weak connection, a release
in between) the site loads itself again, up to three times; asking again without a reload is no use, the browser remembers the failure. A page that
crashes says so with the reason in small (`components/Broken.jsx`); in the game only that page goes, the frame around it stays.

### Server facts
- Every address starts with `/web/v1/`; `GET /web/v1/health` answers `{ ok, commit }`.
- Login: short-lived Bearer token in memory + rotating refresh token in localStorage (`startsy.web.refresh`; one that was
  swapped counts until its successor is used, section 11), strict CSP, sanitised markdown, no third-party scripts (D7).
- Code emails: 1 per 30 s and 3 per hour per email, 10 per hour per visitor; same answer whether or not the email has
  an account.
- Chat: one-to-one only between mutual follows; groups up to 50, made by any member with mutual follows; owner renames,
  adds, removes; an owner who leaves hands over to the longest member. Delete own messages; report others' (admin
  queue); block removes follows both ways. Live events on Socket.IO path `/web/v1/live` (`message`, `message:update`,
  `chat`, `chat:removed`, `read`), at most 10 tabs per person, closed after a tab is hidden 5 minutes.
- Phone notifications for the new app (`services/push.js`, `routes/push.js`; live since PR #21): `POST`/`DELETE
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
- Free plan, capacity and its ceilings: section "The free plan" above.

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
  alert-red `#f26d6d`, gold `#f0bf45` (only for level 3 and number one in the game). Cards are dark (`bg-surface`, `border-line-strong`), never white.
- Type: Roboto for reading and tapping; Alata for page titles, the wordmark and primary buttons; weights 400/500.
- Shapes: buttons and chips are pills; fields 8 px, cards 12 px, sheets 16 px.
- Layout: one column at 360 px with a bottom tab bar; from 1024 px a 240 px left rail and a 640 px column; wide
  screens add a 320 px right column. Between 768 and 1023 px the column is in the middle. Check at 320, 360, 390, 768, 1280, 1440 and on its
  side (844 x 390): there the game has the picture left, the page right and its pages as a rail (end of `world.css`).
- Motion 150–250 ms, transform and opacity only, off with reduced motion. Focus: 2 px green outline.
- Entry page (kept from the 2025 site): Lenis glide scrolling, the big green "startsy." word that opens and zooms,
  three code-drawn cards (green marble, white, grey plastic) floating at different speeds, each showing one feature
  with a real slice of the web app inside (Connect, Post, HQ; `pages/public/FeatureCards.jsx`, released 2026-12-15; landscape on phones too since 2026-12-16), "Starting made easy." with
  a moving focus frame and, under it, a short paragraph whose middle line "startsy is India's most accessible startup
  community" is green (founder, 2026-12-18: the message is accessibility, not "free"), hero `#16181A`. The name is always lowercase: **startsy**.

---

## 10. Decisions (founder)

| # | Decision |
|---|---|
| D1 | Website users get separate accounts in `startsy_web`; app accounts do not log in on the web (until the new app is released: see 2026-12-15) |
| D2 | Website owner: rajaschaudhari9@gmail.com; since 2026-12-20 the owner can make other members admins |
| D3 | (R1 release only) Claude could merge the R1 PRs once every check was green |
| D4 | Two Render servers: app `startsy` (Oregon) and website `startsy-web` (Singapore) |
| D6 | The web server has its own secrets; the founder pastes private values, Claude never handles them |
| D7 | Bearer token + refresh token in localStorage (GitHub Pages cannot proxy `/api`) |
| D8 | `/admin` on startsy.in is the only admin (the old app admin panel was removed 2026-12-16) |
| D11 | Website chat is instant (Socket.IO) |
| D12 | Website chat is separate from the app's chat |
| D13 | Direct messages only between people who follow each other; groups as described in section 9 |
| D14 | Block a person, report a message, delete your own message |
| 2026-11-29 | New Expo account `rspytechs-team` (users reinstall once); no separate test database |
| 2026-12-02 | Only `rajaschaudhari` is an app admin; four branches |
| 2026-12-06 | Keep the old landing design; dark (not white) HQ cards; Instagram-style photo crop |
| 2026-12-07 | This file is the single doc; only the marketing handover is kept besides it |
| 2026-12-15 | New app = a real Android app copying the startsy.in web app, on the website's server and database (`startsy_web`, shared accounts). Once it is good to go, the old app database is deleted and the app starts fresh |
| 2026-12-20 | The owner can make members admins; the owner sends the activity summary by hand; members can't mute emails in Settings; Dot's hello is one page, by source |
| 2026-12-25 | startsy world: on top of Home in place of the top 3, on `/` right below the three cards in place of the quiz; Play leads to the account, the profile and the game. `docs/WORLD.md` is kept: how the game works |
| 2026-12-25 | startsy world made anew: a web app of its own inside startsy with a way back, an idle game, pages World, Product, Marketing, Finance, Admin, real business words each with a small i, S bills as money, startsy names instead of real ones, the map in dots, modern buttons and line icons with pixels only in the pictures, 25 businesses from the founder's blueprint, issues and calamities, starting over in Settings |
| 2026-12-25 | The owner sees and changes everything in the game (Admin -> World); a refused pitch can carry a note |
| 2026-12-25 | A member is a founder or a builder, never both, and can switch in Settings |
| 2026-12-25 | The free plan stays while the pilot shows how many people come; where somebody has to wait, the site says so honestly and gives them something to play |
| 2026-12-25 | At most 10 sign-ups an hour from one network: stays as it is |
| 2026-12-26 | Simpler screens in the game and in Admin -> World, without losing its essence: clear within 3 seconds, three or four numbers, at most two rows of navigation, one green button, the rest behind a tap |
| 2026-12-26 | Competition: startups with the same business in a city share its customers, and the better strategy gets more |
| 2026-12-26 | Founders can hire real builders in the game: all builders with their skills, a monthly salary both agree on, then one startup together. No moonlighting: whoever works in somebody else's startup has no own one until they leave |
| 2026-12-26 | The clock of the game stays: one real minute is one hour there (asked for twice, taken back twice) |
| 2026-12-27 | startsy world gets hard: every bill higher, eight hours below zero is bankrupt, with the reasons and a new start; everything open from the first day; hiring is luck, letting go costs; money only from the startsy fund, answered by the founder in Admin -> World; real people join as co-founders for a part both agree on, founders and builders alike; founders can buy each other's companies; an account of one's own, homes, cars, planes, boats, islands and gifts that stand in the cities, the richest list; every achievement can be posted. Current players keep everything except their team, which is let go once |
| 2026-12-27 | startsy world payouts: the founder or any co-founder asks, every co-founder has to agree, paid by each one's part, only from what the company has earned, the sum set aside for one real day; only whoever has the highest part removes a co-founder. A player's own money is theirs to use as they like, also in somebody else's startup (not built yet) |
| 2026-12-16 | One server for the app and the website (`web-backend/`); the old app server, its admin panel and code removed; old app server suspended the same day; old app database `startsy` kept for now |

---

## 11. Security status

The old app server (`backend/`) and its fixes X1–X11 and PR #18 are history since 2026-12-16 (section 8).

Website server, live since 2026-12-11 (PR #17): a copied refresh token signs out that whole
sign-in; 30 wrong tries an hour per email for login, code check and reset; an unknown email takes as long to answer
as a wrong password; JWTs pinned to HS256. Earlier: CSP, refuses to be framed (script stopgap), no source maps,
code-email limits, sanitised markdown, strict input checks, owner checks on posts and comments.

**Found 2026-12-25, fixed and live since 2026-12-26 (PR #40):** whoever reloaded or closed a page in the moment its sign-in
was being renewed, or opened two tabs at once, was signed out, because the browser came back with the key that had just been swapped.
Now that key counts for one more minute (`REUSE_GRACE_MS` in `services/tokens.js`), and after that as long as nobody has used the one
that came after it (which then is void). A copied key still ends the whole sign-in, at the latest the next time either of the two is
used, and logging out ends all of it at once. The app gains from it too, without a new APK.

Still open:
- **The repo is public.** `backend/userdetails.csv` (53 real users' names and emails) and an old session key remain in
  git history. Make the repo private (needs Render connected to GitHub first, and a GitHub Pages plan) or rewrite
  history.
- Website security headers (`frame-ancestors`, HSTS, nosniff, Referrer-Policy) need Cloudflare in front of GitHub Pages.
- Uploads are checked by the type the phone reports, not by reading the file (Cloudinary stores them).

## 12. Known bugs (not fixed)

- Uploads on the website server's test copy all return one placeholder picture (test server only).
- `app.json` `android.adaptiveIcon.resizeMode` is an old field (harmless warning).
- On Linux `npm run test:e2e` prints every result but never ends (the site's dev server stays running): run it there with
  `--test-force-exit`.

## 13. Open items and founder to-dos

- **App:** check photo upload, the keyboard and phone notifications in the first real APK; links like
  startsy.in/hq/join/... could open the app (not set up); **founder:** in the Firebase console (project of
  `frontend/google-services.json`) create a service account key and upload it in Expo (expo.dev → startsy → Credentials
  → Android → FCM V1), or Android phones get no notifications.

- **Database moved to the founder's own Atlas (2026-12-16).** From 01:20 to about 03:00 IST startsy.in and the app were
  down: the old cluster (`cluster0.8htul`, in the former CTO's Atlas account) stopped accepting the server's password.
  After its owner reset it, `startsy_web` was copied (21 collections with indexes, counts matching) first into the
  Startsy cluster (`startsy.0v0kb`, Startsy's Org), then, at the founder's request, into **RspyCluster**
  (`rspycluster.l0uba`, project `rspy`, **rspymedia's Org - 2024-03-27**, Mumbai, free tier). Render
  `startsy-web-secrets` → `MONGODB_URI` points to RspyCluster (only database user: `startsy-web`; network access
  `0.0.0.0/0`, Render free has no fixed address). New visits were seen landing there. The password in that line must be
  URL-coded (`@` → `%40`, `#` → `%23`), or the server cannot find the database. A copy of the line is in the
  git-ignored `web-backend/.env` (as `LIVE_MONGODB_URI`, on the founder's PC, `.wt-web`) at the founder's request,
  to be removed later. **Founder to-dos:** (1) the `startsy-web` password was typed in chat: change it in Atlas
  (rspy → Database Access → Edit → Edit Password) and update Render and the local `.env`; (2) the Startsy cluster
  (Startsy's Org) and the old cluster both still hold a copy: delete them once you're happy (ask the old cluster's
  owner for that one). Free-tier clusters pause after 30 days with no connections (the live server keeps it active).

- **The harder startsy world is built on `development-web` and not released** (2026-12-28). Before a release: the final full checks and
  the founder's "Release"; a release also changes the server. Not checked on a real phone. After it: use of a player's own money in
  other players' startups (decided, section 10); running bought companies with a few choices was suggested, not decided.

- **The new startsy world is live since 2026-12-26 (PR #40):**
  - Everybody started fresh; the records of the first version (PR #38 and #39) stay in the database.
  - Taking the release back brings the first game back (tried on 2026-12-26 with both versions behind one address).
  - The first thing to watch is Admin -> World, "Do they come back?". The fund needs the founder every day or two: a pitch
    nobody answers closes after three days, with a small present. Names that break the rules can be taken away there.
  - Look at the traffic once people play: Render -> Billing (5 GB a month are free, section 9).
  - Not checked on a real phone (only in browsers of phone size, with real touch events). Left out for now: shares in other players'
    startups, speed and pause, the Android app (`docs/WORLD.md`, last section).
  - Rupees stay outside the game: the levels game (`config/play.js`) and the HQ card on `/`.
- **"That did not load" on the founder's phone (2026-12-26, 6:58 PM, `/world/ranks`):** not reproduced with the live ranking, the live files, every stage
  of a game and a translated page. Two ways to that screen were found and closed (a page file lost several times, a picture the phone refuses to
  draw). Live since PR #42. If it comes back, the small line under it names the reason: ask for a screenshot.
- **The town uses more and more memory on the live site** (found 2026-12-27: about 360 MB an hour of open game, the likely reason for the page above): fixed on `development-web` (9291224), goes live with the next release.
- **One role in the app:** `development-app` has it, the next APK brings it. Until then the live app's second tick gets "Pick one". Sign-up and
  Settings with it were only bundled and read, not looked at on the emulator yet: do that before the APK.

1. **Share the new APK**: every user of the old app must uninstall it first (new signing key) and sign up again on
   the new app (old accounts are gone). Decide where users get it (link or Play Store). Version 1.1.0 (build 20ff9bbc)
   installs over 1.0.0 without uninstalling (same signing key), but 1.0.0 has no update popup, so send 1.1.0 by hand
   once; after that, put each new version and its APK link in Admin → App and the app asks members itself. **Admin → App
   is empty on the live site (2026-12-25)**: until the founder fills it in, the website's Download button stays hidden.
2. Make the repo private (section 11).
3. The free plan stays for the pilot (founder, 2026-12-25). If the minute of waking up costs too many people, $7 a month ends it and gives 5x the
   processor. The Android app still waits with a plain loading screen: the waiting place is only on the website.
4. To switch on notification emails: in Brevo add the sender `notifications@startsy.in`; on Render `startsy-web` set
   `NOTIFY_SENDER=notifications@startsy.in` and `EMAIL_NOTIFICATIONS=on`.
   **Activity summary email: working since 2026-12-20.** The Gmail script lives in the teamstartsy@gmail.com account
   (script.google.com, "Untitled project"); its address and key are on Render `startsy-web-secrets` (`GMAIL_RELAY_URL`,
   `GMAIL_RELAY_SECRET`). The founder sent the test from Admin → Emails and it looked right in Gmail on the phone.
   Nothing had been sent to members at that point.
   **2026-12-26:** `GMAIL_RELAY_URL` was gone from `startsy-web-secrets` (nobody knows why), so emails would have come from `no-reply@startsy.in`.
   Put back with the founder's OK on the service itself (Render → `startsy-web` → Environment), not in the group; the right `GMAIL_RELAY_SECRET`,
   pasted by the founder, is there too and wins over the old one in the group. Both versions of the summary went to the owner as a test that evening. Look at "Sent from" there before a send.
5. Cloudinary: if a PDF link fails in HQ, turn on "Allow delivery of PDF and ZIP files" in its security settings.
6. Cloudflare in front of startsy.in for security headers; optional Turnstile CAPTCHA and "Continue with Google"
   (need accounts and keys only the founder can create).
7. Have the Privacy and Terms drafts reviewed (since 2026-12-25 both have a paragraph on startsy world).
8. New blog articles get their own page only at the next publish: re-run the "Publish startsy.in" workflow
   (GitHub → Actions) after posting one.
9. Community: pin a weekly "What are you building this week?" thread (Admin → Pinned).
10. Old branch `release/backend-2026-12-02` (and other `release/*` branches) can be deleted from GitHub with the founder's OK.
11. Not measured yet: a Lighthouse score for startsy.in.
    **Search engines (free, founder):** add startsy.in to Google Search Console (search.google.com/search-console)
    and Bing Webmaster Tools, verify with a DNS TXT record in GoDaddy (or send Claude the meta-tag code), and submit
    `https://www.startsy.in/sitemap.xml`. Without that, Google still finds the site, only more slowly.
12. Admin → Insights is live since 2026-12-10. Make every marketing
    link in Admin → Links.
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
