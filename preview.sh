#!/usr/bin/env bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "→ Assembling _site/..."
cd "$ROOT"
rm -rf _site
mkdir -p _site
cp -r index.html 404.html robots.txt sitemap.xml favicon.ico favicon.svg apple-touch-icon.png Pushkar-resume.pdf headshot.jpg blog public home llms.txt _site/
python3 tools/forward.py _site

echo "→ Serving at http://localhost:8000"
echo ""
# Same server as "python3 -m http.server", with a longer connection queue: the default of 5
# resets connections when the home page asks for its modules and images all at once.
cd _site && exec python3 -c '
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ThreadingHTTPServer.request_queue_size = 128
ThreadingHTTPServer(("", 8000), SimpleHTTPRequestHandler).serve_forever()'
