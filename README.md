# startsy

startsy is a network for India's first-time founders and the people who build with them.

- **Website:** [startsy.in](https://startsy.in): community feed, profiles, chat, HQ for a startup's team, and startsy world.
- **startsy world:** a free game on the website about running a startup: open a business in an Indian city, serve customers,
  hire, raise money, find a co-founder, and try not to go bankrupt. How it works: [docs/WORLD.md](docs/WORLD.md).
- **Android app:** the same community on the phone, with the same accounts as the website (without the game).

## How the pieces fit

```
Android app (frontend/) ─┐
                         ├──> one server (web-backend/) ──> one database (MongoDB, startsy_web)
startsy.in  (website/) ──┘
```

The app and the website never talk to the database themselves. Both ask the one server, so a post, message or
sign-up made in one shows up in the other straight away, and one login works in both.

## Which folder holds what

The repo has four branches. The app branches hold the app; the web branches hold the website and the server.

| Folder | What it is | On branches | Goes live through |
|---|---|---|---|
| `frontend/` | The **Android app** (React Native, Expo). | `production-app`, `development-app` | Expo builds the APK when `production-app` changes |
| `website/` | **startsy.in**: the landing page, blog, member area and the admin pages (React, Vite). | `production-web`, `development-web` | GitHub Pages, when `production-web` changes |
| `web-backend/` | The **server** for both the website and the app: accounts, posts, chat, notifications, HQ (Node, Express, MongoDB). | `production-web`, `development-web` | Render (`startsy-web`), when `production-web` changes |
| `docs/WORLD.md` | How startsy world works: every rule, and where its code is. | web branches | nothing |
| `docs/marketing/` | The feature list handed to marketing. | web branches | nothing |
| `.github/workflows/` | The job that publishes startsy.in. | web branches | GitHub Actions |
| `.githooks/` | Local safety checks that stop commits and pushes to the production branches. | all | nothing |
| `CLAUDE.md` | The project's working guide: how it all fits, how releases work, decisions and open items. | all | nothing |

### Inside `frontend/` (the app)

| Path | What it holds |
|---|---|
| `index.js`, `src/App.js` | Starts the app: fonts, sign-in state, which screens are open. |
| `src/screens/` | One file per screen (Home, Messages, Profile, Settings, Chat, ...). `src/screens/hq/` holds the HQ screens. |
| `src/components/` | Pieces shared by the screens: post cards, the post box, comments, buttons, sheets, the tab bar. |
| `src/lib/` | Talking to the server (`api.js`), sign-in, live chat, phone notifications, photo upload, colours and fonts. |
| `assets/` | The logo, app icon, notification icon and the Alata font. |
| `app.json`, `eas.json`, `.eas/workflows/` | App name, icons and the Expo build settings. |

### Inside `website/` (startsy.in)

| Path | What it holds |
|---|---|
| `src/pages/public/` | Pages anyone can see: landing, blog, log in, sign up, privacy, terms. |
| `src/pages/app/` | The member area: feed, posts, profiles, messages, notifications, settings, HQ (`hq/`). |
| `src/pages/admin/` | The admin pages: numbers, Insights (visitors), World (the game), Links (trackable addresses), Users, Feedback, Emails, moderation, articles, topics, pins. |
| `src/world/` | startsy world, a web app of its own inside the site: its screens, pictures and sounds. |
| `src/components/`, `src/lib/` | Shared pieces and helpers (server calls, live chat, formatting). |
| `scripts/postbuild.mjs`, `build-with-admin.sh` | Build steps that make one page per address for GitHub Pages, plus the blog pages and sitemap. |
| `tests/e2e.mjs` | Browser tests on a phone-size and a desktop-size screen. |

### Inside `web-backend/` (the server)

| Path | What it holds |
|---|---|
| `src/routes/` | Every address the app and website call (all start with `/web/v1/`). |
| `src/world/` | The rules of startsy world. The browser and the server play by the same ones. |
| `src/models/` | The shape of what is stored: users, posts, comments, chats, notifications, HQ records. |
| `src/services/` | The work behind the addresses: sign-in tokens, emails, uploads, live chat, phone notifications, Insights. `services/world/` keeps the games. |
| `src/config/`, `src/middleware/` | Settings read from the environment, the admin list, login checks and rate limits. |
| `scripts/test-server.mjs` | A copy of the server with made-up data, for testing on a PC. |
| `tests/` | Automated tests (`npm test`). |

## Branches and releases

| Branch | What it holds | Published by |
|---|---|---|
| `production-app` | the live app (`frontend/`) | Expo (APK) |
| `development-app` | work in progress for the app | nothing |
| `production-web` | the live website and server (`website/`, `web-backend/`) | GitHub Pages and Render |
| `development-web` | work in progress for the website and server | nothing |

Changes are made on a development branch and reach production only through a pull request that the founder approves.

## Running it on your own computer

Every local setup uses made-up data in an in-memory database. Nothing here needs live keys.

```
# server and website (on the web branches)
cd web-backend && npm install && node scripts/test-server.mjs
cd website && npm install && VITE_API_URL=http://localhost:5300 npm run dev

# app (on the app branches), against the server above
cd frontend && npm install && EXPO_PUBLIC_WEB_API_URL=http://<this PC's address>:5300 npx expo start
```

Checks: `npm test` in `web-backend/`, and `npm run lint` and `npm run test:e2e` in `website/`.

## Security

Please report security problems privately to teamstartsy@gmail.com instead of opening a public issue.
