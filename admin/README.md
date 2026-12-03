# Old admin panel (`admin/`)

The admin panel for the **Android app**, kept as it was. It lives at **startsy.in/admin-legacy** and talks to the
app's server (`https://startsy.onrender.com`), using an app admin login. The website's own admin is at
startsy.in/admin (in [`../website`](../website/README.md)).

What it can do: approve or reject investors, see and delete reported posts, create newsletters, see user
numbers and beta ratings, download user data as Excel.

Built with Create React App, React 19, Redux and Bootstrap.

## Commands
```
npm install
REACT_APP_URL=http://localhost:5180 npm start   # http://localhost:3000, against a PC test copy of the app server
npm run build                                   # output in build/
```
On the live site it is built by `../website/build-with-admin.sh` with `PUBLIC_URL=/admin-legacy` and
`REACT_APP_URL=https://startsy.onrender.com`. `admin/.env` (not in git) can hold `REACT_APP_URL` for local use.

## Files
| File | What it is |
|---|---|
| `src/Route.js` | the list of admin pages |
| `src/component/` | one file per page (Login, Home, investors, reports, newsletter, beta ratings, user numbers) |
| `src/adminFetch.js` | adds the login key (the `admin` cookie) to every request; sends you back to log in when it expires |
| `src/Redux/` | remembers who is logged in |
| `src/styles/theme.css` | Startsy colours, so it looks like startsy.in |
