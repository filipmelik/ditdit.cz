#!/bin/sh
# Serves ./dist and runs pa11y-ci (axe + HTML_CodeSniffer, WCAG 2 AA)
# on every page listed in the sitemap.
set -e
PORT=4322
node scripts/serve.mjs $PORT >/tmp/serve.log 2>&1 &
PREVIEW=$!
trap 'kill $PREVIEW 2>/dev/null || true' EXIT
node -e "
  const t = Date.now();
  (async function wait() {
    try { await fetch('http://127.0.0.1:$PORT/'); }
    catch { if (Date.now() - t > 30000) process.exit(1); setTimeout(wait, 500); }
  })();"
echo "Checking pages from sitemap"
npx pa11y-ci --config .pa11yci.cjs \
  --sitemap "http://127.0.0.1:$PORT/sitemap-0.xml" \
  --sitemap-find "https://ditdit.cz" \
  --sitemap-replace "http://127.0.0.1:$PORT"
