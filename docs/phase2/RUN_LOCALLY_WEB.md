# Run the web app on this PC

Two parts, two branches: the server (`development-app`) and the website + web app (`development-web`).
Nothing here touches the live database, Cloudinary or Gmail.

## 1. Test server (throwaway database, made-up data)
From a checkout of `development-app`:

```powershell
cd backend
npm install
$env:PORT='5180'; node scripts/test-server.mjs
```

It starts MongoDB in memory, loads test accounts (password `Test@12345` for all): `testfounder`, `testinvestor`,
`testmember`, `testadmin`. Email codes are printed in this window instead of being emailed. Stop with Ctrl+C;
everything is wiped.

## 2. Web app
From a checkout of `development-web`:

```powershell
cd website
npm install
$env:VITE_API_URL='http://localhost:5180'; npx vite --port 4173
```

Open http://localhost:4173/app/ (landing page: http://localhost:4173/). Use port 4173 or 5173: the server only
accepts browsers from startsy.in and those local addresses.

## 3. Tests
```powershell
cd website
node --test tests/api.unit.test.js            # API client unit tests
npx playwright install chromium                # once
node --test --test-concurrency=1 tests/e2e.mjs # browser tests, phone + desktop, against the test server
# (Playwright's own test runner hangs on this PC while loading files, so e2e.mjs drives the browser directly.)
```

## Build like production
```powershell
cd website
bash build-with-admin.sh    # website + /app + /admin into dist/, as GitHub Pages does
```
