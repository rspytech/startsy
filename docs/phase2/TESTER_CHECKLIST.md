# Tester checklist: 15 flows

Do each on a phone (Chrome) and on a laptop. Mark ✓ / ✗ and note what went wrong.
Before release: on the local test server (RUN_LOCALLY_WEB.md). After release: on https://www.startsy.in/app.

| # | Flow | What should happen |
|---|---|---|
| 1 | Open startsy.in/app cold (server asleep) | "Waking things up" note, then the login page; never a blank screen |
| 2 | Sign up as a community member | Username and password checks, email code, profile, then the feed |
| 3 | Sign up as a founder | Same, plus photo and startup details |
| 4 | Sign up as an investor | Same, plus investor details and PAN; note about 24-hour review |
| 5 | Log in with a wrong password, then the right one | Clear error, then the feed |
| 6 | Forgot password | Email code, new password, log in with it |
| 7 | Feed: upvote, comment, save, report a post | Counts change at once; comment appears; report shows a thank-you |
| 8 | Create an update, a photo post, a question, a job | Each appears at the top of the feed |
| 9 | Open your profile, then someone else's; follow them | Your posts listed; follow button changes |
| 10 | Search a username; open a newsletter author | Results while typing; author profile opens |
| 11 | Notifications (founder: accept/decline an investor request) | List or "all caught up" |
| 12 | Message a mutual connection; reply from the Android app | Messages appear on both sides |
| 13 | Settings: change password, rate the app, saved posts, log out | Each works; log out returns to login |
| 14 | Log in with an admin account, open Settings | "Open admin panel" button opens the admin panel; normal accounts have no such button |
| 15 | Turn Wi-Fi off and use the app | "You are offline" note; actions fail with a clear message, nothing lost |
