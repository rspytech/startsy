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

## Follow-up release, 2026-12-03 evening: code emails

Found: Render's free plan blocks Gmail, so **every** code email failed with "Connection timeout" after 2 minutes,
on both the app server (sign-up and forgot password) and the website server (sign-up).
Fix (founder-approved): both servers send through **Brevo** (free, about 300 emails a day) when `BREVO_API_KEY` is set,
from `BREVO_SENDER` (rspymedia@gmail.com, confirmed in Brevo). PR #9 into production-app (e183202, server folder only,
no APK) and PR #10 into production-web (3d0e5eb, web-backend only, website pages unchanged). Settings are in Render:
the `startsy` service's Environment and the `startsy-web-secrets` group. Brevo key "startsy servers": email sending
only, no expiry date, but Brevo switches it off after 90 days with no emails sent.
Checked live: one code from each server reached the founder's inbox.
Later: codes come "from" a Gmail address, which Brevo marks "not recommended" (may land in Spam). Adding startsy.in
as a sender domain in Brevo (a few DNS records at GoDaddy) would fix that.

## Later the same evening: new design live, emails from startsy.in

- PR #11 (development-web into production-web, 97e1274): the old-style animated entry page, code-drawn cards,
  lowercase "startsy", READMEs. Checks before release: lint clean, build OK, browser tests 16/16. Live at 20:16.
- startsy.in is authenticated in Brevo. Four DNS records were added at GoDaddy (nothing existing was changed):
  TXT `@` brevo-code, CNAME `brevo1._domainkey` and `brevo2._domainkey` (email signatures), TXT `_dmarc`
  (`p=none`, reports to Brevo). Sender `no-reply@startsy.in` ("startsy") is verified; `BREVO_SENDER` on both
  Render servers now points to it. Test codes from both servers sent at 20:49.
