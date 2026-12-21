#!/usr/bin/env python3
"""Screenshot a page in headless Chromium on the real GPU, with WebGPU switched on.

  uv run --with playwright python tools/shoot.py URL OUT.png [--size 1440x900] [--wait 1.5]
                                                 [--ready "window.__ready === true"] [--dpr 1]

Prints page errors, console warnings/errors, failed requests and, when the page exposes
window.__app (the flow world does), the backend, draw calls and triangles of the last frame.
Exits 1 on a page error or a failed request.
"""
import argparse, json, sys, time
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("url"); ap.add_argument("out")
ap.add_argument("--size", default="1440x900")
ap.add_argument("--wait", type=float, default=1.5)
ap.add_argument("--ready", default="window.__ready === true")
ap.add_argument("--dpr", type=float, default=1)
ap.add_argument("--full", action="store_true", help="full-page screenshot")
a = ap.parse_args()
w, h = (int(v) for v in a.size.split("x"))
flags = ["--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-webgpu", "--enable-features=WebGPU",
         "--use-angle=metal", "--disable-gpu-sandbox"]
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(args=flags, channel="chromium")
    page = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=a.dpr)
    page.on("pageerror", lambda e: (bad.append(str(e)), print("PAGE ERROR:", e)))
    page.on("console", lambda m: print(f"console.{m.type}:", m.text) if m.type in ("error", "warning") else None)
    page.on("requestfailed", lambda r: (bad.append(r.url), print("REQUEST FAILED:", r.url, r.failure)))
    page.on("response", lambda r: print("HTTP", r.status, r.url) if r.status >= 400 else None)
    page.goto(a.url, wait_until="load")
    try:
        page.wait_for_function(a.ready, timeout=45000, polling=100)
    except Exception:
        print("NEVER READY:", a.ready)
    time.sleep(a.wait)
    info = page.evaluate("""() => { const A = window.__app; if (!A) return null; const i = A.renderer.info;
      return { backend: A.world && A.world.backend, quality: A.world && A.world.quality,
               calls: i.render.calls, drawCalls: i.render.drawCalls, triangles: i.render.triangles,
               gpu: !!navigator.gpu }; }""")
    print("INFO", json.dumps(info))
    page.screenshot(path=a.out, full_page=a.full)
    b.close()
sys.exit(1 if bad else 0)
