# startsy

startsy is a network for India's first-time founders and the people who build with them.

- **Website:** [startsy.in](https://startsy.in): community feed, profiles, chat, and HQ for a startup's team
- **Android app:** founders, investors, community members and job seekers

## Branches

| Branch | What it holds | Published by |
|---|---|---|
| `production-app` | `backend/` (app server) and `frontend/` (Android app, Expo) | Render (server) and Expo (APK) |
| `development-app` | work in progress for the two folders above | nothing |
| `production-web` | `website/` (startsy.in), `web-backend/` (its server) and `admin/` | GitHub Pages and Render |
| `development-web` | work in progress for the three folders above | nothing |

Changes are made on a development branch and reach production only through a reviewed pull request.

## Running it on your own computer

Every local setup uses made-up data in an in-memory database. Nothing here needs live keys.

```
# website server and website (on the web branches)
cd web-backend && npm install && node scripts/test-server.mjs
cd website && npm install && VITE_API_URL=http://localhost:5300 npm run dev

# app server checks (on the app branches)
cd backend && npm install && node scripts/security-check.mjs
```

Tests: `npm test` in `web-backend/`, and `npm run lint` and `npm run test:e2e` in `website/`.

## More detail

[CLAUDE.md](CLAUDE.md) is the project's working guide: how everything fits together, how releases work, decisions
and open items.

## Security

Please report security problems privately to teamstartsy@gmail.com instead of opening a public issue.
