# R1 release report (2026-12-03)

**Status: released.** startsy.in runs the new website; it has its own server and its own accounts.

| What | Where | Commit |
|---|---|---|
| App server security fixes | production-app, Render `startsy` (Oregon) | PR #7, 2e298b6 |
| New website | production-web, GitHub Pages (startsy.in) | PR #8, 791a455 |
| Website server | Render `startsy-web` (Singapore, free), https://startsy-web.onrender.com | follows production-web |
| Website secrets | Render group `startsy-web-secrets` (copied inside Render from `startsy`, plus its own `WEB_JWT_SECRET`) | |

Live checks passed: app login answers "Invalid credentials" for a wrong password; removed admin routes answer 404;
newsletter creation needs a login; every startsy.in page answers 200 (unknown pages 404); the website's server
answers health checks, only accepts requests from startsy.in, and rejects a wrong password. No APK was built
(no `frontend/` change). Not tested live: a full sign-up, because the code email goes to a real inbox (see step 2).

## Check this on startsy.in
1. Open https://startsy.in on your phone: the landing page shows the Startsy logo and two "Join" choices.
2. Tap Join, sign up with **rajaschaudhari9@gmail.com** (this email is the website's only admin). The 6-digit code arrives by email.
3. Finish the profile; you land on Community. Write a first post.
4. Open https://startsy.in/admin: Overview, Moderation, Users, Articles, Topics.
5. Write an **Article** from Community: it appears under Blog (the public blog page is rebuilt on the next website release).
6. Old admin panel still at https://startsy.in/admin-legacy (logs in to the app's server as before).

## Founder to-dos
- The website's server is on Render's free plan: after 15 idle minutes it sleeps and the first visit waits ~50 s ("Waking up Startsy…").
- Privacy and Terms pages are drafts: have them reviewed.
- Make the GitHub repo private and rotate keys (repo was public). Render builds `startsy-web` from the public repo address, so connect Render to GitHub first.
- The APK server's flood limit may count all phones as one visitor (load test: 650 rapid requests all passed). Look at next.
- Old branch `release/backend-2026-12-02` is still on GitHub; can be deleted.

Rollback: revert PR #8 / #7 on GitHub (local tags `pre-r1-20261203-1759-web` / `-app`).
