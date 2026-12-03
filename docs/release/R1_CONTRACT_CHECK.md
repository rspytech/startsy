# R1 contract check: the APK's server (production-app vs development-app)

Checked 2026-12-03, comparing `backend/` on origin/production-app with origin/development-app (commit e708934).

| | production-app | development-app |
|---|---|---|
| Routes | 100 | 98 |

The only differences, both planned (R1 §1):

- `POST /admin/registerAdmin` removed (anyone holding an admin login could make more admins; admins now come from `config/admins.js`).
- `POST /test/addField` removed (database maintenance tool, not used).
- `POST /admin/createNewsletter` now needs an admin login (before: any logged-in user).

Who calls them:
- The phone app (`frontend/` on production-app): **none of the three** (searched the whole folder).
- The old admin panel (`admin/`, at `/admin-legacy` after R1): calls `createNewsletter` only, and still works for an admin.

No other route, request or answer changed. Debug logging is off unless `LOG_DEBUG=1`.
