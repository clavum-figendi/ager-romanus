#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
npm ci --no-audit --no-fund
node tools/validate.mjs
npm test
npm run build
printf '\nOpen dist/Ager Romanus.html in a browser.\n'
