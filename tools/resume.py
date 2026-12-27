"""Write Pushkar-resume.pdf: the page's own print version, one Letter page. Run it after changing copy on index.html.
    python3 -m http.server 8000      (in another terminal)
    python3 tools/resume.py [http://localhost:8000/index.html]"""
import pathlib, re, sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8000/index.html'
with sync_playwright() as p:
    b = p.chromium.launch()
    q = b.new_page(viewport={'width': 1280, 'height': 800})
    q.goto(url + '?still=1')
    q.evaluate('document.fonts.ready')
    q.wait_for_timeout(1000)
    q.evaluate("document.title = 'Pushkar, résumé'")
    pdf = q.pdf(prefer_css_page_size=True, tagged=True)
    b.close()
pages = len(re.findall(rb'/Type\s*/Page[^s]', pdf))
assert pages == 1, f'{pages} pages: the résumé must stay on one'
pathlib.Path('Pushkar-resume.pdf').write_bytes(pdf)
print(round(len(pdf) / 1e3), 'KB, 1 page')
