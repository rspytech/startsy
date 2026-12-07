#!/usr/bin/env bash
# Builds startsy.in. Used by the GitHub Pages workflow (.github/workflows/website-pages.yml). Runs inside website/.
#
# 1. Builds the website (website/ -> dist/), talking to the website's server (VITE_API_URL, default in vite.config.js).
# 2. scripts/postbuild.mjs: a page file for every fixed address and public article, 404.html, sitemap, robots.txt.
# The OLD admin panel (../admin, the Android app's users) is no longer published here (2026-12-06 audit: it
# exposed its source code at /admin-legacy). Run it on a PC from admin/ if needed (see CLAUDE.md, section 6).
set -euo pipefail

npm run build
node scripts/postbuild.mjs

# Safety check: nothing user-facing about the APK, and no source maps.
if grep -rqi "\.apk" dist --include=*.html --include=*.js; then echo "APK link found in the build" >&2; exit 1; fi
if find dist -name "*.map" | grep -q .; then echo "Source map found in the build" >&2; exit 1; fi
