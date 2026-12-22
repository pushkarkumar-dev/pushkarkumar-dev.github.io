// ============================================================
// Sound on the stage, made in the browser: no files. Off until someone
// presses Sound. The choice is shared with the DSA and system design pages.
//
//   a new picture  one short note as it comes out of the noise
//   the pictures   a scene in home/live tells what just happened, and that moment gets a quiet note
//   the question   one note when an answer is found
//
// Small sounds only: short notes, nothing that goes on.
// The pictures' notes get quieter after a few seconds, so nobody has to
// switch them off. A click on the picture, or a new picture, brings them back.
// ============================================================
import { createSound } from '../dsa-assets/run/sound.js';

export function createStageSound(button, flow) {
  const sound = createSound();
  let fresh = performance.now(), noisy = false, tokens = 0;
  const level = (floor) => Math.max(floor, Math.min(1, 1 - ((performance.now() - fresh) / 1000 - 8) / 12));     // full for 8 s, then down to its floor
  const note = (list, vol, long, floor = 0.35) => sound.note(list, { vol: vol * level(floor), long });

  const SCENES = {
    formed: (i) => note([3 + i], 0.07, 1.1),                    // 0: the points behind him have become something
    start: (gpu) => note([2 + gpu * 2], 0.07, 0.4),             // 1: a job reached a GPU, one pitch for each GPU
    token: (n) => { tokens += n; if (tokens >= 51) { tokens -= 51; note([6], 0.06, 0.3); } },       // 2: 51 tokens have landed, which takes one second
    call: () => note([3], 0.08, 0.35),                          // 3: a tool call leaves, and its result comes back
    back: () => note([7], 0.09, 0.6),
    sparks: () => note([9], 0.07, 0.2),
    answer: (right) => note([Math.round(1 + 8 * right)], 0.07, 0.45),     // 4: the nearer the network's answer, the higher
    learnt: () => note([5, 7, 9], 0.08, 0.9),
    scored: () => note([4], 0.03, 0.2),                         // 5: a package was scored, or flagged
    flagged: () => note([8, 11], 0.1, 0.7),
  };

  const paint = () => button.setAttribute('aria-pressed', String(sound.on));
  const press = () => { sound.toggle(); fresh = performance.now(); paint(); };
  button.addEventListener('click', press);
  // back from a study page where it was changed
  window.addEventListener('pageshow', (e) => { if (!e.persisted) return; let on = sound.on; try { on = localStorage.getItem('study-sound') === '1'; } catch { /* private window */ } if (on !== sound.on) press(); });
  paint();

  return {
    noise(i, s) {
      if (s > 0.5) noisy = true;
      else if (noisy && s < 0.2) { noisy = false; fresh = performance.now(); sound.note([4 + i], { vol: 0.13, long: 0.5 }); }
    },
    scene(what, v) { if (sound.on && window.scrollY < flow.offsetHeight * 0.5) SCENES[what]?.(v); },
    touched() { fresh = performance.now(); },
    found() { sound.note([9], { vol: 0.16, long: 1 }); },
    get on() { return sound.on; }, get state() { return sound.state; },
  };
}
