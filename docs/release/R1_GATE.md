# R1 gate: evidence before release

Everything below was run on the founder's PC on 2026-12-03, against throwaway test servers (in-memory database). Nothing touched the live database.

| Check | Result |
|---|---|
| web-backend API tests (`npm test` in `web-backend/`) | 10 / 10 pass |
| Browser tests at 360 px and 1280 px (`npm run test:e2e` in `website/`): public pages; sign up as founder, builder, both; log in / out; forgot + reset password; post, question (normal + anonymous), article; vote, comment, report, auto-hide after 3 reports; admin reaches `/admin`, others are sent away | 16 / 16 pass, no browser-console errors |
| Full site build (`build-with-admin.sh`): route pages, blog pages, sitemap, old admin at `/admin-legacy` | builds; first-load JavaScript 81.6 KB compressed |
| Load test, 100 signed-in users for 2 minutes, reading feed / articles / topics | 11,847 requests, 0 errors, half under 5 ms, 95% under 10 ms, 99% under 16 ms; server memory 273 MB (limit 400 MB) |
| Package security (`npm audit --omit=dev`) | web-backend 0, website 0 (react-router and vite updated within the same version) |
| Secret scan of the R1 changes and the built site | no keys, passwords or database links (only made-up test passwords in test files) |
| APK server contract check | see `R1_CONTRACT_CHECK.md`: only the 3 planned changes; the phone app uses none |
| Logo and fonts | real `startsyLogo.svg` logo and favicon, Alata + Roboto, as on the live site |

Not done on this PC: a Lighthouse score (no Lighthouse installed; would need a download). The live Render
server's speed will be slower than this PC (free plan, sleeps when idle), so the site shows "Waking up Startsy…"
when the first request is slow.

Still to do before release (needs the founder): create the Render web service and paste its secrets.
