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
