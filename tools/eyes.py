#!/usr/bin/env python3
"""Pack his closed eyes for the blink (home/live/eyes.js).

  uv run --with opencv-python-headless --with numpy --with pillow python tools/eyes.py FOLDER

FOLDER holds one edit per picture, <n>.png: the square head crop CROP[n] of home/media/me/<n>.webp, at any
size, with the eyes closed by an image model and nothing else changed. Each edit is lined up with
the picture, made as sharp as the cheek below it and blended at its edge, and only the eyes are kept. Writes home/media/live/eyes.webp and prints
the table for eyes.js. Measure CROP and EYES again (macOS Vision, VNDetectFaceLandmarksRequest) when a picture changes.
"""
import sys, pathlib, numpy as np, cv2
from PIL import Image

CROP = {0: (782, 86, 671), 1: (861, 98, 471), 2: (972, 179, 553), 3: (738, 63, 479), 4: (706, 32, 484), 5: (930, 87, 380)}      # x, y, side
EYES = {0: [(1021, 1081, 356, 372), (1154, 1216, 356, 373)], 1: [(1032, 1075, 278, 289), (1134, 1177, 295, 303)], 2: [(1176, 1224, 401, 409), (1291, 1345, 414, 422)],
        3: [(907, 951, 253, 265), (1004, 1049, 254, 267)], 4: [(876, 919, 232, 244), (972, 1014, 221, 234)], 5: [(1064, 1098, 237, 247), (1141, 1176, 237, 246)]}      # left, right, upper lid, lower lid
fine = lambda v: v.astype(np.float32) - cv2.GaussianBlur(v.astype(np.float32), (0, 0), 1.2)      # the finest detail
folder, me = pathlib.Path(sys.argv[1]), pathlib.Path('home/media/me')
cells, table = [], {}
for n, eyes in EYES.items():
    x, y, side = CROP[n]
    pic = cv2.cvtColor(np.array(Image.open(me / f'{n}.webp').convert('RGB')), cv2.COLOR_RGB2BGR); a = pic[y:y + side, x:x + side]
    b = cv2.resize(cv2.imread(str(folder / f'{n}.png')), (side, side), interpolation=cv2.INTER_AREA)
    look = np.zeros((side, side), np.uint8); look[side // 5:side * 4 // 5, side // 6:side * 5 // 6] = 255
    for l, r, t, q in eyes: cv2.rectangle(look, (l - x - 20, t - y - 24), (r - x + 20, q - y + 22), 0, -1)
    ga, gb = (cv2.cvtColor(v, cv2.COLOR_BGR2GRAY) for v in (a, b))
    score, W = cv2.findTransformECC(ga, gb, np.eye(2, 3, dtype=np.float32), cv2.MOTION_AFFINE, (3, 200, 1e-6), look, 5)
    b = cv2.warpAffine(b, W, (side, side), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    table[n] = []
    grain = lambda v: np.median(np.abs(fine(v)))                 # the median: lashes and creases do not count
    skin = [grain(a[q - y + 14:q - y + 14 + (r - l) // 3, l - x:r - x]) / grain(b[t - y - 4:(t + q) // 2 - y + 1, l - x:r - x]) for l, r, t, q in eyes]
    more = float(np.clip(np.mean(skin) - 1, 0, 0.7))
    for l, r, t, q in eyes:
        w, cx, cy = r - l, (l + r) / 2 - x, (t + q) / 2 - y
        rx, ry = w * 0.5 + w * 0.26, (q - t) * 0.5 + w * 0.24
        mask = np.zeros((side, side), np.uint8); cv2.ellipse(mask, (round(cx), round(cy)), (round(rx), round(ry)), 0, 0, 360, 255, -1)
        bx, by, bw, bh = cv2.boundingRect(mask)
        closed = cv2.seamlessClone(b, a, mask, (bx + bw // 2, by + bh // 2), cv2.NORMAL_CLONE)
        closed = np.clip(closed + more * fine(closed), 0, 255).astype(np.uint8)
        yy, xx = np.mgrid[0:side, 0:side]; d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
        alpha = np.clip((1 - d) / 0.24, 0, 1); alpha = alpha * alpha * (3 - 2 * alpha)
        cell = np.dstack([cv2.cvtColor(closed, cv2.COLOR_BGR2RGB), (alpha * 255).round().astype(np.uint8)])[by:by + bh, bx:bx + bw]
        cells.append(cell); table[n].append([x + bx, y + by, bw, bh, 0, 0, t, q])
    print(n, 'lined up %.4f' % score, 'moved %.2f %.2f' % (W[0, 2], W[1, 2]), 'sharpened by %.2f' % more)
# one row per picture
W = max(sum(c[2] for c in v) for v in table.values()) + 2 * 4; H = sum(max(c[3] for c in v) + 4 for v in table.values())
sheet = np.zeros((H, W, 4), np.uint8); top = 2; k = 0
for n, v in table.items():
    left = 2
    for c in v: sheet[top:top + c[3], left:left + c[2]] = cells[k]; c[4], c[5] = left, top; left += c[2] + 4; k += 1
    top += max(c[3] for c in v) + 4
Image.fromarray(sheet).save('home/media/live/eyes.webp', quality=92, method=6, exact=True)
print('sheet', W, H, pathlib.Path('home/media/live/eyes.webp').stat().st_size, 'bytes'); print(str(list(table.values())).replace(' ', '').replace('],[[', '],\n  [['))
