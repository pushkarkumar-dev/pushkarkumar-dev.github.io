"""Forward the old study pages to AI Infra Academy, where these courses live since December 2026.
    python3 tools/forward.py _site
Writes dsa.html and system-design/<name>/index.html into the folder to publish; tools/forward.json lists them.
GitHub Pages can't answer with a redirect of its own, so each address is a tiny page that moves on at once.
Search engines read that as a permanent move."""
import json, pathlib, sys

ACADEMY = 'https://www.aiinfraacademy.com'
out = pathlib.Path(sys.argv[1])
old = json.loads(pathlib.Path(__file__).with_name('forward.json').read_text())


def page(to, find=''):
    refresh = f'<meta http-equiv="refresh" content="0; url={to}" />'
    if find:      # the script knows the exact page; without scripts, the course
        refresh = f"<script>location.replace('{to}' + {find});</script>\n  <noscript>{refresh}</noscript>"
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Moved to AI Infra Academy</title>
  <link rel="canonical" href="{to}" />
  {refresh}
  <style>body {{ margin: 15vh auto; padding: 0 24px; max-width: 34em; font: 1.125rem/1.55 Arial, sans-serif; background: #ECEEEF; color: #15202B; }} a {{ color: inherit; }}</style>
</head>
<body><p>This page moved. <a href="{to}">Open it on AI Infra Academy</a></p></body>
</html>
'''


def write(path, text):
    f = out / path
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(text)


# a problem was dsa.html#208: the number after the # never reaches a server, so the page itself looks it up
names = json.dumps(old['dsa'], separators=(',', ':'))
write('dsa.html', page(f'{ACADEMY}/dsa', f"(function (n) {{ return n ? '/' + n : ''; }})({names}[location.hash.slice(1)])"))
write('system-design/index.html', page(f'{ACADEMY}/system-design'))
for name in old['system-design']:
    write(f'system-design/{name}/index.html', page(f'{ACADEMY}/system-design/{name}'))
print(len(old['system-design']) + 2, 'old addresses forwarded,', len(old['dsa']), 'problems by number')
