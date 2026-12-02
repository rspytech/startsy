#!/usr/bin/env bash
# Builds startsy.in. Used by the GitHub Pages workflow (.github/workflows/website-pages.yml);
# Netlify's build command was also set to "bash build-with-admin.sh". Runs inside website/.
#
# 1. Builds the website (website/ -> dist/).
# 2. Builds the admin panel (../admin) for the address startsy.in/admin, talking to the live server,
#    and copies it into dist/admin/.
# 3. Makes dist/404.html, so admin links like /admin/login work on GitHub Pages: GitHub shows
#    404.html for any address it has no file for. That page is the admin panel, which then shows
#    the right admin page; any other unknown address is sent to the home page.
#    (Netlify uses public/_redirects for the same thing.)
set -euo pipefail

npm run build

cd ../admin
npm ci
# CI=false: build services set CI=true, which would stop the admin build on harmless code warnings.
PUBLIC_URL=/admin REACT_APP_URL=https://startsy.onrender.com CI=false npm run build
cp -r build ../website/dist/admin

cd ../website
# /app/... links: hand the path to the web app (src/app/main.jsx restores it). Other unknown paths: home page.
sed 's#<head>#<head><script>var p=location.pathname;if(p.indexOf("/app")===0){location.replace("/app/?p="+encodeURIComponent(p+location.search+location.hash))}else if(p.indexOf("/admin")!==0){location.replace("/")}</script>#' \
  dist/admin/index.html > dist/404.html
