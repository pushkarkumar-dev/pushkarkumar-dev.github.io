#!/usr/bin/env bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "→ Building system-design section..."
cd "$ROOT/system-design"
npm run build

echo "→ Assembling _site/..."
cd "$ROOT"
rm -rf _site
mkdir -p _site

# Portfolio static files
cp index.html 404.html robots.txt sitemap.xml favicon.ico favicon.svg apple-touch-icon.png Pushkar-resume.pdf dsa.html headshot.jpg _site/ 2>/dev/null || true
cp -r blog dsa-assets public home llms.txt _site/ 2>/dev/null || true

# Astro build output under /system-design/
mkdir -p _site/system-design
cp -r system-design/dist/. _site/system-design/

echo "→ Serving at http://localhost:8000"
echo "   Portfolio:     http://localhost:8000/"
echo "   System design: http://localhost:8000/system-design/"
echo ""
# Same server as "python3 -m http.server", with a longer connection queue: the default of 5
# resets connections when the home page asks for its modules and images all at once.
cd _site && exec python3 -c '
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ThreadingHTTPServer.request_queue_size = 128
ThreadingHTTPServer(("", 8000), SimpleHTTPRequestHandler).serve_forever()'
