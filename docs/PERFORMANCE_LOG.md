# Performance and stability log

Speed and crash-safety work asked for by the founder on 2026-11-29 ("make it such that even if many
users login and use the app at the same time, the loading time would be lowest and the app wont
crash"). Behaviour, API routes and response shapes are unchanged unless a row says otherwise.

## What the measurements showed (2026-11-29)

- The live database is small: 74 users, 67 posts, 333 messages, 339 notifications. Queries take
  milliseconds; the database is not what makes the app feel slow today.
- The live server takes 0.3–0.8 s to answer a plain "hello" (no database work), measured from the
  founder's PC in India. Cloudflare answers from Mumbai, but the Render server itself is probably in
  a US region (to confirm in the Render dashboard). The database answers the PC in about 40 ms, so
  it is probably near India. If both are true, every database trip the server makes crosses the
  ocean, and the feed makes several in a row.
  **Biggest single speed-up: run the Render server in the same region as the Atlas database**
  (e.g. Render Singapore + Atlas Mumbai/Singapore). This is a hosting change only the founder can make.
- Render's free plan: one small machine that sleeps when idle (a self-ping every 10 minutes keeps it
  awake). It is the hard limit on "many users at once"; a paid instance removes it.

## Back end (`backend/`)

| # | Change | Why | How it was checked |
|---|---|---|---|
| S1 | `registerUser` chat handler wrapped in try/catch; `process.on("unhandledRejection")` logs instead of exiting | One failed database call in that handler stopped the whole server on Node 15+ | syntax check; server restarted and answered |
| S2 | Feed (`getPosts`): job and community posts filled in with one database trip per type instead of one per post; per-post log lines removed | N trips per feed load | old vs new code run side by side on live data (read-only): **identical responses** for 3 users |
| S3 | Founder, investor and group chat lists: `.select("-messages")` | Each lookup loaded the conversation's full list of every message id, which these lists never use | side by side on live data: **identical responses** for 13 users |
| S4 | Indexes: `generals.user_id`, `saves.userId`, `posts.user_id`, `conversations.members`, `conversations.communityId`, `messages.{receiverId,senderId,status}`, `notifications.receivingUserId`, `comments.postId`, `users.email`, `users.userName` | Most-searched fields had no index (full collection scans as data grows) | **Created on the live database** (founder's choice, 2026-11-29) when the local server restarted; listed afterwards. Non-unique, so they cannot reject any data; each can be dropped in seconds |
| S5 | `compression` package (gzip) | Responses were sent uncompressed | `Vary: Accept-Encoding` returned; feed 54 KB → 13 KB, chat lists 3–10x smaller |
| S6 | Group messages: offline members' push tokens fetched in one query and notifications sent in parallel (`Promise.allSettled`) | Was one database trip and one push call after another, per member. Small behaviour change: a deleted member no longer stops the rest from being notified | syntax check (needs a phone test with two accounts) |
| S7 | Removed 17 log lines that printed passwords (login, forgot password), login tokens, push tokens, whole request bodies and the admin user record | Security (passwords were in Render's logs) and log volume | grep: no remaining log of password/token/request body |

## Front end (`frontend/`)

| # | Change | Why | How it was checked |
|---|---|---|---|
| A1 | Feed list (`SCREENS/main-2/Scroll.js`): `initialNumToRender={5}`, `windowSize={10}`, `maxToRenderPerBatch={5}` switched back on | They were commented out, so the feed drew every post at once; the other lists already use these values | release bundle builds and loads (below); needs a phone scroll test |
| A2 | `babel.config.js` added back: Expo's preset plus `transform-remove-console` in release builds only (`console.error`/`warn` kept). Dev packages `babel-preset-expo@58.0.27`, `babel-plugin-transform-remove-console@6.9.4` | 880 `console.log` calls ran on the phone in the APK | `npx expo export --platform android`: builds; `console.log(` in bundle 880 → 1 (inside a library); `check-bundle-loads.cjs` passes; 3 logic tests pass |

## Not done (needs a decision)

- Feed in pages of 20 instead of every post at once: the real fix at scale, but it changes the API
  and the app together.
- Render region / paid instance (see measurements).
- Smaller photos through Cloudinary URL transformations: uses the plan's monthly credits.
- Video posts in the feed read an undeclared `isVideoPlaying` (known, also in the live app; see
  `NOTICED_NOT_CHANGED.md` / `check-undeclared.cjs`).
