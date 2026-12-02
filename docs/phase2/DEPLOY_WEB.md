# Releasing the web app

The plan said "Render static site"; we chose GitHub Pages instead (D2): it already serves startsy.in, is free,
never sleeps and needs no DNS change. So releasing is just the existing website release.

## Release order: server first, then web
1. **Server** (`development-app` → `production-app`, Pull Request, your OK). Render redeploys `backend/` by itself.
   New settings on Render (Environment tab), all optional:
   - `CORS_ORIGINS`: extra websites allowed to call the server, comma separated (startsy.in is built in)
   - `SESSION_KEY`: keeps sessions across restarts (nothing uses sessions today)
   - `NODE_OPTIONS=--max-old-space-size=400`: keeps the server inside the free plan's 512 MB
   - Start command: unchanged.
   Check after deploy: https://startsy.onrender.com/health → `{"status":"ok"}`, /health/db → `"db":"ok"`,
   and log in on the Android app.
2. **Web** (`development-web` → `production-web`, Pull Request, your OK). The GitHub workflow
   `.github/workflows/website-pages.yml` builds `website/build-with-admin.sh` and publishes. Nothing to click.
   Optional build settings (GitHub → Settings → Secrets and variables → Actions → Variables), passed to the build:
   - `VITE_FEEDBACK_URL`: where "Send feedback" points (e.g. a Google Form)

## What gets published
- `/` landing page (unchanged), `/app` the web app, `/admin` the admin panel.
- Deep links (`/app/profile`, `/admin/login`) work through `404.html`, which hands the path to the right app.
- Security: the web app's page carries a Content-Security-Policy `<meta>` tag. GitHub Pages cannot send
  response headers, so `frame-ancestors` (clickjacking) and HSTS beyond GitHub's defaults are not possible here.

## DNS
No change. `startsy.in` and `www` already point at GitHub Pages.
