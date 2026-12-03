#!/usr/bin/env bash
# Builds startsy.in. Used by the GitHub Pages workflow (.github/workflows/website-pages.yml). Runs inside website/.
#
# 1. Builds the website (website/ -> dist/), talking to the website's server (VITE_API_URL, default in vite.config.js).
# 2. scripts/postbuild.mjs: a page file for every fixed address and public article, 404.html, sitemap, robots.txt.
# 3. Builds the OLD admin panel (../admin, the Android app's users and data) for startsy.in/admin-legacy,
#    talking to the app's server, and copies it into dist/admin-legacy/.
set -euo pipefail

npm run build
node scripts/postbuild.mjs

cd ../admin
npm ci
# CI=false: build services set CI=true, which would stop the admin build on harmless code warnings.
PUBLIC_URL=/admin-legacy REACT_APP_URL=https://startsy.onrender.com CI=false npm run build
rm -rf ../website/dist/admin-legacy
cp -r build ../website/dist/admin-legacy
