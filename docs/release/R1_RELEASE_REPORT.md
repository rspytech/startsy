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

## Later the same night: follow, chat and group chats live

- PR #12 (development-web into production-web, merge 6b24ff2, live at about 23:03 on 2026-12-03), approved by the
  founder ("release it and update the whole website code"). development-web was fast-forwarded to the same commit.
- What is new: follow / unfollow with counts and lists, a "Following" feed filter, one-to-one chat between people who
  follow each other, group chats, block, report a message, delete your own message; plus the website-polish
  session's styled dropdowns, motion and new entry-page paragraph (d2b7bca). Decisions D11 to D14.
- Checks before release: server tests 17/17, website lint clean, build OK, browser tests 20/20 on the exact code.
- Live checks (no accounts created, nothing written to the live database): startsy.in pages incl. /messages answer;
  the page allows the wss:// live connection; startsy-web runs 6b24ff2; the new chat and follow addresses refuse
  callers without a login; the live connection works through Render and refuses a bad login.
  Not tested live: a real conversation between two accounts (needs two real sign-ups).
- Rollback: revert PR #12 on GitHub (local tag `pre-chat-20261203-web` = production-web before the release).
- Watch: an open startsy.in tab keeps the free `startsy-web` server awake (closed after 5 hidden minutes), so
  Render's 750 free hours a month, shared with the app server, will be used faster.

## QA fixes live (2026-12-03, about 23:41)

- Full QA of follow, chat, groups, block, report and the new dropdowns: `QA_FOLLOW_CHAT.md` (56/56 after 2 fixes).
- PR #13 (merge 851c1b2), approved by the founder ("Yes, release fixes"): the Following filter now fits on phones;
  one-to-one chat previews no longer repeat the other person's name. Website only; `startsy-web` unchanged (6b24ff2).
- Checked live: www.startsy.in serves the same Home and Messages files as a local build of 851c1b2.
- Rollback: revert PR #13 (local tag `pre-qafix-20261203-web`). development-web fast-forwarded to 851c1b2.

## HQ (My Startup), audit fixes and polish live (2026-12-06)

- PR #14 (merge 4fac1f9), approved by the founder ("release the changes of today"). development-web fast-forwarded
  to the same commit.
- What is new: HQ / My Startup (`docs/hq/RELEASE_REPORT.md`), the 2026-12-06 audit fixes (`AUDIT_2026-12-06.md`),
  dark HQ cards and alignment polish. Notification emails stay off (`EMAIL_NOTIFICATIONS` not set).
- Checks before release: server tests 44/44, browser tests 22/22 (with the full HQ flow), lint, build.
- Live checks (no accounts created, nothing written to the live database): `startsy-web` runs 4fac1f9; HQ addresses
  answer 401 without a login; `/public/preview` answers; www.startsy.in serves the new bundle with the HQ pages,
  `/hq/` answers 200, the APK file is gone (404), no console errors on the landing page. The "Happening on startsy"
  preview is hidden because the live Community has no recent posts (by design).
  Not tested live: a real HQ with two accounts, and a PDF upload (Cloudinary free accounts can block PDF delivery;
  if a PDF link fails, turn on "Allow delivery of PDF and ZIP files" in Cloudinary's security settings).
- Rollback: revert PR #14 (local tag `pre-hq-20261206-web` = production-web before the release, 851c1b2).

## Photo crop, people to follow in the feed, stage pill live (2026-12-06, later)

- PR #15 (merge 5162e4c), approved by the founder ("Yes, release"). Website only; `startsy-web` unchanged (4fac1f9).
- What is new: the photo button opens the phone's gallery (up to 4 photos), an Instagram-style crop step for each
  photo, posted photos shown whole; "People you may want to know" inside the feed; the startup stage as a pill.
- Checks before release: browser tests 22/22 (now with a two-photo crop), lint, build; crop output checked by hand.
- Rollback: revert PR #15 (local tag `pre-crop-20261206-web` = production-web before the release, 4fac1f9).
