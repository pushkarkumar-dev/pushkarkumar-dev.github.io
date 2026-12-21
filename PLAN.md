# Next-level portfolio: plan

Branch: `next-level-portfolio`. Nothing here touches `main` until it is merged.

## Status (2026-12-20)

Built and wired into the page:

- **Page shell**: `index.html`, `home/home.css`, `home/home.js`. One sticky stage, ten station
  labels, four case panels and six pass cards, then lab, film, teaching, experience, tools and
  contact, plus the print résumé. `home` is in both copy lists (`deploy.yml`, `preview.sh`).
- **World core**: `home/world/index.js`, `kit.js`, `route.js`, `camera.js`, `dev.html`. WebGPU
  with WebGL 2 fallback, quality tiers, night-to-day change, label placement.
- **All ten stations**: `home/world/stations/*.js`.
- **AI short film**: `home/media/film/` (25 s, five shots, score, manifest).
- **Posters and study-page screenshots**: `home/media/poster/` (from `tools/posters.py`) and
  `home/media/sites/`.

Deferred, at Pushkar's request: the **Blender rig** (renderer 2 of the idea below). The page
ships without it; see "Deferred: Blender rig" at the end. Everything else in "Done means" is
the checklist for the branch.

Where this plan and the code disagree, the code and `CLAUDE.md` are right: this file records
the intent and how the work was split.

## The idea

One story told by three renderers.

The home page already says what Pushkar does with one image: a package's trip from port to
doorstep, where the yellow steps are systems he built. The redesign keeps that idea and its
rule (yellow means "I built this") and makes the trip real:

1. **Real-time (three.js WebGPU).** The hero is a live night-shift logistics world: ten
   stations from port to doorstep, parcels streaming between them, the four systems he
   built lit in safety yellow. Scrolling flies the camera along the route. At each built
   system the camera settles and the case study opens beside it. At the doorstep the sun
   comes up, the world turns from ink to paper, and the page carries on in the light theme.
2. **Path-traced (Blender Cycles).** The home lab section pins an exploded view of the
   three-GPU rig, rendered offline and scrubbed by scroll, with labels that track the parts.
3. **Generative (the lab's own models).** A 25-second short film of the same trip, stills
   and motion and score all generated on the three GPUs through his own gateway, shown with
   the real generation data.

Below that the page is a résumé a recruiter can read in a minute: experience, tools,
teaching, contact, plus a print stylesheet that turns the page into a one-page résumé.

What makes it read as senior work is what it does when things go wrong: a poster shows
before any JavaScript runs, WebGPU falls back to WebGL 2 and then to still images, the
loop stops when the canvas is off screen, quality drops by itself on slow GPUs,
reduced-motion visitors get a still world and ordinary scrolling, and every word is in the
HTML for search engines and screen readers.

## Page, in order (ids stay stable)

| Section | id | What changes |
| --- | --- | --- |
| Nav | `#nav` | Same links. Light text over the night world, ink on paper after it. |
| Hero | `#top` | Name, the existing lede, the live world in a wide establishing shot. |
| Work | `#work`, `#case-inventory`, `#case-fraud`, `#case-logistics`, `#case-delay` | The flight. Cases appear in route order (inventory, fraud, carrier integrations, delay). Same copy and numbers as today. |
| Home lab | `#lab` | Blender exploded rig, what the lab runs, the AI short film. |
| Teaching | `#teaching` | Same content; resource rows get real screenshots of the pages they link to. |
| Experience | `#experience` | Same content, newest first; "Print résumé". |
| Tools | `#skills` | Same content. |
| Contact | `#contact` | Same content. |

Copy rule: every fact, number and sentence about Pushkar's work comes from the current
page. New sentences are only allowed for things that are checkably true of this build
(what the world is, how the film was made). Anything new is listed in the delivery note.

## Design rules (unchanged where not stated)

- Type: Archivo only. Headings wide (`'wdth' 112–125`, 700–800), big numbers condensed
  (`'wdth' 72`), body 18px.
- Colour: paper `#ECEEEF`, ink `#15202B`, ink-2 `#4A5560`, rule `#C5CBD0`, rule-strong
  `#7D8994`, signal `#FFC628` (hover `#F2B300`). New, for the night world only: night
  `#0B1118`, night-2 `#111B26`, text on night `#ECEEEF`, secondary text on night `#9AA6B2`.
- Yellow still means something: in the world it is only on the four built systems (and the
  parcels they have handled); in the page it marks real state. Ink text on yellow, never
  yellow text.
- Still avoided: italic or coloured accent words in headings, all-caps tracked labels,
  `§ 01` numbering, middle-dot meta strings, arrows appended to links, mono labels,
  fade-up reveals on every section, custom cursors, magnetic buttons.
- Text over the world sits on a dark plate (night-2 at 78–86% opacity) with no glow.
  Words never go through bloom: every label is HTML above the canvas.
- Lenis stays. No `scroll-behavior: smooth` on `html`.

## Files and who owns them

```
index.html                 shell        markup, importmap, small boot script
home/home.css              shell        all page styles
home/home.js               shell        nav, Lenis, anchors, journey scroll mapping, rig scrubber, film player
home/world/index.js        world core   createWorld(): renderer, loop, quality tiers, public API
home/world/kit.js          world core   shared uniforms, materials, geometry helpers, instancing
home/world/route.js        world core   the route, station placement, parcels
home/world/camera.js       world core   vantages and journey interpolation
home/world/stations/*.js   stations     one module per station (ten)
home/world/dev.html        world core   harness: one station or the whole world, deep-linkable
home/media/poster/*.webp   capture      stills of the world (first paint, fallback, social card)
home/media/rig/*           blender      exploded rig frames + manifest.json
home/media/film/*          film         short film, stills, score, manifest.json
home/media/sites/*.webp    shell        screenshots of the linked study pages
tools/                     everyone     scripts that made the assets (not deployed)
```

`home` is added to the copy lists in `.github/workflows/deploy.yml` and `preview.sh`.

## World API (the contract between shell and world)

```js
import { createWorld } from './world/index.js';

const world = await createWorld({
  canvas,                      // <canvas> inside the sticky stage
  labels,                      // NodeList of elements with data-station="0..9"; the world moves them (transform) and toggles .is-off
  reducedMotion,               // boolean
  quality,                     // 'auto' | 'high' | 'balanced' | 'fast'
  avoid,                       // added later: elements a label must not land on in the opening shot
  forceWebGL,                  // added later: start on the WebGL 2 backend
});

world.setJourney(t);           // -1 = hero wide shot, 0..9 = station i framed, 10 = dawn wide shot; fractions interpolate
world.setFocus(fx, fy);        // where on screen (0..1) the framed subject should sit; default .5, .5
world.backend;                 // 'webgpu' | 'webgl2'
world.dispose();
```

- `createWorld` rejects if no backend can start; the shell then stays on posters.
- The world pauses itself when the canvas is off screen and under `document.hidden`.
- Station order and ids: `0 inbound`, `1 inventory*`, `2 fulfillment`, `3 checkout`,
  `4 fraud*`, `5 carriers-hub*`, `6 carriers`, `7 tracking`, `8 delay*`, `9 doorstep`
  (`*` = built by Pushkar, yellow).
- Dawn runs from t = 9.05 to 9.85 (`DAWN` in `camera.js`, and the `--dawn` line in `home.js`):
  the doorstep is still night, and the sun comes up as the camera lifts away from it.
- For checks: `window.__ready = true` after the first real frame; `window.__app = { renderer, world }`.
- Deep links the shell supports for checks: `?t=<journey>` freezes the journey there,
  `?quality=`, `?webgl=1` (force the WebGL 2 backend), `?still=1` (poster mode, no world).

## Station module contract

```js
// home/world/stations/<id>.js
export default function build(ctx) {
  // ctx: { THREE, tsl, M (materials), U (uniforms), G (geometry helpers), rng, built: boolean, glow: uniform float 0..1 }
  return { group, anchor: new THREE.Vector3(x, y, z), update?(time, dt) {} };
}
```

- Local space: metres at miniature scale, footprint 16 x 16 centred on the origin, ground at
  y = 0, max height 14. The route enters at (-8, 0, 0) and leaves at (+8, 0, 0); leave a
  2.4-wide lane clear along z = 0 at ground level, or build over it.
- At most 14 meshes per station (about +28 draw calls, since each mesh is drawn for colour and
  for shadow) and +50k triangles: merge by material, instance repeats.
- `anchor` is where the HTML label hangs (above the roofline).

## Sub-agents

| Agent | Model | Job |
| --- | --- | --- |
| main | Fable | plan, world core, review, assembly, checks |
| shell | fork (Fable) | `index.html`, `home.css`, `home.js`, site screenshots, deploy lists |
| stations A–D | builder | ten station modules against the kit and a reference station |
| blender | Fable | exploded rig sequence |
| film | builder | AI short film, stills, score, manifest |

At most two heavy CPU jobs at a time (the Blender render is one of them).

## Done means

- `site-check` passes at 1440, 768 and 390 in Chromium and WebKit: no errors, no blank
  canvas, no overflow, reduced-motion pass clean.
- Frame time under 16.7 ms on this Mac at 1440x900; the world drops a tier by itself when slow.
- First paint shows the poster and the name without waiting for three.js.
- Every still with text on it checked for readable, glow-free words.
- `./preview.sh` serves the branch build at http://localhost:8000.

## Deferred: Blender rig

Stopped on 2026-12-20 during look-dev, at Pushkar's request, to finish the code first. Nothing
was rendered for the site: `home/media/rig/` does not exist, and the page has the rig switched
off (`data-rig="off"` on `#rig` in `index.html`), so the lab copy stands alone and no rig file
is requested.

### What exists

- `tools/rig/build_rig.py` (about 1270 lines, parses). Run headless:
  `blender -b -P tools/rig/build_rig.py -- --out <dir> [--frames 1,32,64,96] [--check] [--samples 96]`.
  It builds the whole rig from numbers (open frame, motherboard, power supply, three cards with
  fans, cables), animates a 96-frame exploded view (parts are fully apart by frame 64, the
  camera keeps moving to 96), fits the camera, and can check framing and intersections
  (`--check`). Cycles on the Metal GPU, 1600x900, transparent film with a shadow-catcher floor.
- It writes `rig-0001.png` … (RGBA) and `manifest.json` into `--out`. It does **not** write
  WebP, the half-size set or `poster.webp`: those steps are still to do (below).
- Two look-dev rounds of four test frames (1, 32, 64, 96), in
  a scratch folder outside the repo (`rig/t0`, `rig/t1`; may be gone, re-render them): `rig-*.png`
  (transparent) and `c-*.png` (the same frames flattened for review). That folder is temporary
  and may be gone; the script reproduces them.
- The agent was stopped while changing the lighting (`build_lighting()`), so treat the look as
  unfinished and the last edit as untested: run the four test frames before a full render.

### What the page expects (`rig` in `home/home.js`, markup in `#rig`)

- `home/media/rig/manifest.json`: `count` and `pattern` are required (without them the page
  falls back to the poster). `mobilePattern` is used on screens under 700px wide. `anchors`
  holds, for each of `gpu1`, `gpu2`, `gpu3`, `psu`, `board`, one `[x, y]` per frame as
  fractions of the frame's width and height from the top left; the five callouts in
  `#rigCallouts` ride those points and fade in between 60% and 74% of the scroll.
  The script's manifest already has this shape: `count` 96, `width` 1600, `height` 900,
  `pattern` `rig-%04d.webp`, `mobilePattern` `m/rig-%04d.webp`.
- Frames: `home/media/rig/rig-0001.webp` … `rig-0096.webp` at 1600x900 and
  `home/media/rig/m/rig-0001.webp` … at 800x450. Numbers are 1-based and zero-padded. They are
  drawn on a 16:9 canvas over the paper background, so they need alpha (or exact paper
  `#ECEEEF` behind them).
- `home/media/rig/poster.webp`: one still of the rig apart, shown under reduced motion and when
  the manifest cannot be loaded.
- The page loads frame 1, then every eighth frame, then the rest, six at a time, starting when
  the section is within 1.6 screens. The scroll track is 240svh tall (260svh from 900px wide).

### To finish and switch it on

1. Test frames: `blender -b -P tools/rig/build_rig.py -- --out <scratch>/rig/t2 --frames 1,32,64,96 --check`.
   Look at them on paper, settle the lighting and the yellow accent (`--accent rings|strip`).
2. Full render of all 96 frames into a scratch folder. It is one heavy job; keep to two at a time.
3. Convert: `cwebp -q 82 -alpha_q 90` each PNG into `home/media/rig/`, the same with
   `-resize 800 450` into `home/media/rig/m/`, copy `manifest.json`, and make `poster.webp`
   from a fully exploded frame. Check the total weight of both sets before committing.
4. In `index.html` change `<div class="rig" id="rig" data-rig="off">` to
   `<div class="rig rig--live" id="rig">` (the comment above it says the same). Optionally put
   back a `<noscript>` poster image inside `#rigFrame`; it was removed with the switch-off.
5. Check `#lab` at 1440, 768 and 390: frames scrub with scroll, callouts sit on their parts,
   reduced motion shows the poster, no failed requests. Then update the rig paragraph in
   `CLAUDE.md`.
