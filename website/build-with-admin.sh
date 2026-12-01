#!/usr/bin/env bash
# Netlify's build command for startsy.in is: bash build-with-admin.sh
# (set in Netlify → startsy → Build settings; it runs inside website/).
#
# 1. Builds the website (website/ -> dist/).
# 2. Builds the admin panel (../admin) for the address startsy.in/admin, talking to the live server,
#    and copies it into dist/admin/.
# Links like /admin/login work because of public/_redirects.
set -euo pipefail

npm run build

cd ../admin
npm ci
# CI=false: Netlify sets CI=true, which would stop the admin build on harmless code warnings.
PUBLIC_URL=/admin REACT_APP_URL=https://startsy.onrender.com CI=false npm run build
cp -r build ../website/dist/admin
