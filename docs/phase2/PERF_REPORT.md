# Load test report (2026-12-02)

**Where:** the real server code on this PC, throwaway in-memory database, server capped at 400 MB of memory
(`--max-old-space-size=400`, like Render's 512 MB free plan). Never the live server or database.
Tool: autocannon. Data: 4 test accounts + 303 posts (feed answer 113 KB).
Caveat: the database, server, load tool and a browser all shared one PC, so absolute numbers are rough.

## Results
| Test | Before | After | Target |
|---|---|---|---|
| 100 users non-stop for 2 min (feed, profile, notifications, health, comments) | 66 req/s, p95 3.4 s | 88 req/s, p95 2.9 s | p95 < 1 s ✗ |
| Errors (not counting intended 429s) | 0 | 0 | 0 ✓ |
| Peak server memory | 467 MB | 468 MB | < 450 MB ✗ (just over) |
| Realistic pace: 100 users, 30 req/s total, 1 min | — | p50 0.37 s, p95 2.0 s, 0 errors | p95 < 1 s ✗ |
| Login burst: 50 at once, same account, 15 s | (test was broken) | 20 logins OK, rest 429 in 19 ms p95 | 429s intended ✓ |

One endpoint at a time, 100 non-stop connections (p50 / p97.5):
`/health` 15 / 29 ms · paged feed (`?limit=20`, web app) 343 / 646 ms · profile 409 / 636 ms ·
notifications 190 / 343 ms · **full feed (Android app) 829 / 948 ms**.

## What was changed
- Feed query uses `lean()` (plain objects): +33% throughput; the app's answer is byte-identical (checked old vs new code on the same data).
- Feed paging for the web app (`?limit`, max 50, `?before`).
- Mongo pool 15 with timeouts; graceful shutdown; gzip was already on.

## Why it still misses the target
The Android app asks for **the entire feed** on every open: every post plus every comment id stored inside each
post. It grows with every post and comment (after the first test, one post carried 660+ comment ids). Fixing that
needs the app to ask for pages (`?limit=20`), which means a new APK: **needs a decision**. The web app already pages.

## Cold starts
On Render's free plan the server sleeps after 15 idle minutes and takes about a minute to wake. No code can fix
that. The website now pings `/health` as soon as anyone opens startsy.in, and the web app shows "Waking things
up" instead of a blank screen. Only a paid instance removes it.

## Live test (2026-12-03, founder-approved)

**Where:** the live server (startsy.onrender.com, Render free plan, Oregon) and live database, with no real
users on at the time. Read-only: web feed (`?limit=20`), full feed (Android app), notifications, own profile;
nothing was written. Run from the founder's logged-in browser on this PC (India). `RATE_LIMIT_PER_MIN` was set
to 1000000 on Render for the test, then removed; afterwards the server again answered `ratelimit-policy: 600;w=60`.

| Simulated users | Requests/s | Typical wait (p50) | Slowest 1 in 20 (p95) | Errors |
|---|---|---|---|---|
| 1 | 0.5 | 2.2 s | 3.4 s | 0 |
| 10 | 3.9 | 2.6 s | 4.0 s | 0 |
| 25 | 6.5 | 3.8 s | 6.1 s | 0 |
| 50 | 7.4 | 6.5 s | 11.4 s | 0 |
| 100 | 7.7 | 13.3 s | 24.5 s | 0 |

Baselines: `/health` (no database) 0.25 s from India; `/health/db` (one database round trip) 0.5 s, so each
database trip costs about 0.25 s. Slowest endpoint: own profile (p50 3.4 s alone, 23 s at 100 users).

**Findings**
1. Even one user waits about 2 s per screen: the server and the database are far apart, and each request makes
   several database trips one after another. Putting both in the same region is the biggest single win.
2. The ceiling is about 7–8 requests a second. That fits 15 database connections (`maxPoolSize`) × about 4 trips
   a second each over that distance. It does not crash (0 errors at 100 users); it queues.
3. To check: 650 parallel `/health` pings from one PC all got 200 just after the limit was restored, while one
   connection sees the 600 limit. The limiter may be keyed on a Cloudflare/Render hop instead of the visitor's IP
   (`trust proxy` is 1).
