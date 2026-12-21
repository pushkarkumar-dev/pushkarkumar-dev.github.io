#!/usr/bin/env python3
"""Capture the still images the home page shows before (or instead of) the live world:
the opening wide shot (landscape and phone), one per station, and the social card.

  python3 ~/.claude/skills/site-check/scripts/serve.py . --port 8100 &
  uv run --with playwright python tools/posters.py http://127.0.0.1:8100 home/media/poster

It shoots the real page with ?clean=1 (no copy, labels or nav), so every still has exactly the
framing the live canvas fades in over. Needs cwebp and magick. Run it again whenever the world,
the camera or the page's focus points change.
"""
import subprocess, sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright

base, out = sys.argv[1].rstrip("/"), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
FLAGS = ["--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-webgpu", "--enable-features=WebGPU", "--use-angle=metal"]
tmp = Path(tempfile.mkdtemp(prefix="posters-"))
bad = []


def shoot(browser, name, query, size, dpr=1, tries=5):
    bad.clear()
    page = browser.new_page(viewport={"width": size[0], "height": size[1]}, device_scale_factor=dpr)
    page.on("pageerror", lambda e: print("PAGE ERROR:", e))
    # a station that failed to load is drawn as a plain block: never keep a still of that
    page.on("console", lambda m: bad.append(m.text) if "placeholder" in m.text else None)
    page.goto(f"{base}/?{query}&quality=high", wait_until="load")
    page.wait_for_function("window.__ready === true", timeout=60000, polling=100)
    time.sleep(3.0)                      # the camera eases to its place and the canvas fades in
    png = tmp / f"{name}.png"
    page.screenshot(path=str(png))
    page.close()
    if bad:                              # small dev servers drop connections: try the shot again
        if tries <= 1:
            sys.exit(f"{name}: {bad[0]} (a station did not load)")
        print(f"{name}: a station did not load, trying again")
        return shoot(browser, name, query, size, dpr, tries - 1)
    return png


def webp(png, name, q=78):
    dst = out / f"{name}.webp"
    subprocess.run(["cwebp", "-quiet", "-q", str(q), str(png), "-o", str(dst)], check=True)
    print("wrote", dst, dst.stat().st_size // 1024, "KB")


with sync_playwright() as p:
    b = p.chromium.launch(args=FLAGS, channel="chromium")
    webp(shoot(b, "hero", "clean=1&t=-1", (1920, 1080)), "hero")
    webp(shoot(b, "hero-m", "clean=1&t=-1", (390, 844), dpr=2), "hero-m")
    for i in range(10):
        webp(shoot(b, f"station-{i}", f"clean=1&t={i}", (1920, 1080)), f"station-{i}")
    # the card that link previews show: the page as a visitor first sees it, without the photo
    # (shot larger and scaled down to 1200x630, so the copy leaves room for the world)
    card = shoot(b, "card", "noavatar=1&t=-1", (1600, 840))
    subprocess.run(["magick", str(card), "-resize", "1200x630", "-quality", "86", str(out / "hero.jpg")], check=True)
    print("wrote", out / "hero.jpg", (out / "hero.jpg").stat().st_size // 1024, "KB")
    b.close()
