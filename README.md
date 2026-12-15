# startsy

startsy is a network for India's first-time founders and the people who build with them.

- **Website:** [startsy.in](https://startsy.in): community feed, profiles, chat, and HQ for a startup's team
- **Android app:** the same community on the phone, with the same accounts as the website

Both talk to one server, `web-backend/`.

## Branches

| Branch | What it holds | Published by |
|---|---|---|
| `production-app` | `frontend/` (Android app, Expo) | Expo (APK) |
| `development-app` | work in progress for the app | nothing |
| `production-web` | `website/` (startsy.in) and `web-backend/` (the server for the website and the app) | GitHub Pages and Render |
| `development-web` | work in progress for the two folders above | nothing |

Changes are made on a development branch and reach production only through a reviewed pull request.

## Running it on your own computer

Every local setup uses made-up data in an in-memory database. Nothing here needs live keys.

```
# server and website (on the web branches)
cd web-backend && npm install && node scripts/test-server.mjs
cd website && npm install && VITE_API_URL=http://localhost:5300 npm run dev

# app (on the app branches), against the server above
cd frontend && npm install && EXPO_PUBLIC_WEB_API_URL=http://<this PC's address>:5300 npx expo start
```

Tests: `npm test` in `web-backend/`, and `npm run lint` and `npm run test:e2e` in `website/`.

## More detail

[CLAUDE.md](CLAUDE.md) is the project's working guide: how everything fits together, how releases work, decisions
and open items.

## Security

Please report security problems privately to teamstartsy@gmail.com instead of opening a public issue.
