# startsy.in (`website/`)

The Startsy website: one React app (React 19, Vite, Tailwind) published as static files on GitHub Pages.
It gets its data from the website's own server, [`web-backend/`](../web-backend/README.md).

## Pages
| Address | What it is | Who can open it |
|---|---|---|
| `/` | landing page | everyone |
| `/blog`, `/blog/<article>` | articles written in Community | everyone |
| `/privacy`, `/terms` | legal pages (drafts) | everyone |
| `/signup`, `/login`, `/forgot` | create an account (email code → password → role → profile), log in, reset password | everyone |
| `/home` | Community: posts, questions, articles, filters | members |
| `/post/<id>`, `/u/<username>` | one post with comments; a member's profile | members |
| `/u/<username>/followers`, `/following` | who follows a member, whom they follow | members |
| `/messages`, `/messages/new-group`, `/messages/<id>` | chats list, new group, one chat (live; group info inside) | members |
| `/notifications`, `/settings` | notifications; edit profile, photo, log out | members |
| `/admin` | numbers, moderation, users, articles, topics | admins only |
| `/admin-legacy` | the old app admin panel (built from [`../admin`](../admin/README.md)) | admins of the app |

## Folders
| Folder | What is in it |
|---|---|
| `src/pages/public/` | pages anyone can see |
| `src/pages/app/` | pages for members |
| `src/pages/admin/` | the admin page |
| `src/components/` | shared pieces: header and menus (`Shell`), post card, composer, comments, small UI parts (`ui`) |
| `src/lib/` | talking to the server (`api`), who is logged in (`auth`), live chat updates (`live`), dates and labels (`format`), safe article text (`markdown`) |
| `src/styles.css` | colours, fonts and shared styles (see `../DESIGN.md`) |
| `public/` | files served as they are: logo, link-preview image, the Android app download (`Startsy111.apk`) |
| `scripts/postbuild.mjs` | after the build: one page per address (GitHub Pages needs it), a page per blog article, sitemap, robots.txt |
| `tests/e2e.mjs` | browser tests: every main flow at phone (360 px) and desktop (1280 px) size |

## Commands
```
npm install
npm run dev        # http://localhost:5173 (set VITE_API_URL=http://localhost:5300 to use the PC test server)
npm run lint       # code checks
npm run test:e2e   # browser tests; start their own test server, nothing live is touched
bash build-with-admin.sh   # the full live build (what GitHub Pages runs), output in dist/
```

## Settings
- `VITE_API_URL`: the server address. Empty means `https://startsy-web.onrender.com`. On GitHub it is the
  repository variable `VITE_API_URL` (optional).
- The page only allows connections to that server, including its `wss://` address for live chat (a security rule
  added at build time in `vite.config.js`).
- Logins: a short-lived key in memory plus a refresh key in the browser's storage (`startsy.web.refresh`).
