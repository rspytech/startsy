# Startsy: website (startsy.in)

This branch holds the **Startsy website** and everything it needs. The Android app and its server live on the
app branches (`production-app`, `development-app`).

| Folder | What it is | Where it runs |
|---|---|---|
| [`website/`](website/README.md) | startsy.in: landing page, blog, sign-up, Community, profiles, notifications, settings, admin (`/admin`) | GitHub Pages |
| [`web-backend/`](web-backend/README.md) | the website's own server and database (`startsy_web`); website accounts are separate from app accounts | Render service `startsy-web` (Singapore) |
| [`admin/`](admin/README.md) | the **old** admin panel for the app (investor approvals, reports, newsletters, user numbers) | startsy.in/admin-legacy, talks to the app's server |
| `docs/` | plans, decisions, release notes ([index](docs/README.md)) | |
| `DESIGN.md` | the website's colours, fonts and look | |

## Branches
- `development-web`: work and testing. Publishes nothing.
- `production-web`: live. Every push publishes startsy.in (GitHub Pages, `.github/workflows/website-pages.yml`)
  and redeploys `startsy-web` on Render when `web-backend/` changes.
- A release is a pull request from `development-web` into `production-web`, merged only with the founder's OK.

## How the pieces talk
```
visitor ──> startsy.in (website/, static files on GitHub Pages)
               │  sign-in, posts, comments, admin
               └──> https://startsy-web.onrender.com/web/v1  (web-backend/, Render, database startsy_web)

founder ──> startsy.in/admin-legacy (admin/) ──> https://startsy.onrender.com (the app's server)
```

## Try everything on a PC (made-up data, never the live database)
```
cd web-backend && npm install && node scripts/test-server.mjs      # server on http://localhost:5300
cd website && npm install && VITE_API_URL=http://localhost:5300 npm run dev   # site on http://localhost:5173
```
Checks: `npm test` in `web-backend/` (server tests), `npm run test:e2e` and `npm run lint` in `website/`.

Rules for working here (branches, secrets, what needs the founder's OK) are in [`CLAUDE.md`](CLAUDE.md).
