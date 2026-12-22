// ============================================================
// The job matcher's interface. home/ask/match.js does the reading.
// The visitor's text becomes a marked-up document: yellow where this page backs a line,
// an underline where it does in part, a dashed line where it says nothing.
// ============================================================
import { match, parse } from './ask/match.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const EXAMPLE = `Senior AI infrastructure engineer (example posting)

What you'll do
• Design and run our GPU platform for serving large language models
• Own the scheduler that places jobs across our GPUs
• Bring new models into production with our research team
• Lead and mentor a small team of engineers

What you bring
• 6+ years of experience in backend or infrastructure engineering
• Strong skills in Python, Go or C++
• Experience with vLLM or a similar inference engine
• Experience with Kubernetes and Terraform
• Experience with PyTorch and CUDA
• Agents and tool use, for example MCP
• A degree in computer science or a related field`;
const STATE = { yes: 'On this page', near: 'Partly on this page', no: 'Not on this page' };

export function initMatch(root, { follow, gpu }) {
  const $ = (s) => root.querySelector(s);
  const form = $('.match'), input = $('#jobText'), sheet = $('.match-sheet'), doc = $('.match-doc'), card = $('.match-card'), side = $('.match-side'), note = $('.match-note'), sum = $('.match-sum'), tools = $('.match-tools'), wire = $('.match-wire'), copy = $('#matchCopy'), again = $('#matchAgain');
  const wide = matchMedia('(min-width: 900px)');
  let turn = 0, wants = [], marks = [], on = -1, plain = !gpu;
  const NOTE = gpu ? 'The model downloads once (23 MB) and runs on your graphics card. Your text never leaves this page.' : 'This browser has no WebGPU, so this compares words only and can miss a match. Your text never leaves this page.';
  note.textContent = NOTE;

  // the line from the marked words to the answer beside them
  function link() {
    const m = marks[on], path = wire.firstElementChild;
    if (!m || !wide.matches || root.dataset.state === 'empty') { path.setAttribute('d', ''); return; }
    const f = form.getBoundingClientRect(), s = sheet.getBoundingClientRect(), r = [...m.getClientRects()].reduce((a, b) => (b.right > a.right ? b : a)), c = card.getBoundingClientRect();
    if (!r) return;
    const y0 = r.top + r.height / 2, inside = y0 > s.top + 6 && y0 < s.bottom - 6;
    const x0 = r.right - f.left + 4, x1 = c.left - f.left - 2, y1 = c.top - f.top + 26, a = y0 - f.top, k = Math.max(24, (x1 - x0) * 0.45);
    path.setAttribute('d', inside ? `M${x0} ${a}C${x0 + k} ${a} ${x1 - k} ${y1} ${x1} ${y1}` : '');
  }

  function tell(w) {
    const quote = el('blockquote', 'match-quote'), kids = [el('p', `match-state is-${w.state}`, STATE[w.state])];
    if (w.quote) {
      quote.textContent = w.quote; const from = el('p', 'match-from'), a = el('a', '', `From ${w.from}`); a.href = w.href;
      if (/^http/.test(w.href)) { a.target = '_blank'; a.rel = 'noopener'; } else a.addEventListener('click', follow);
      from.append(a); kids.push(quote, from);
    } else { const p = el('p', 'match-none', 'Nothing here says so, and I won’t claim it. If it matters for the role, '), a = el('a', '', 'ask me'); a.href = 'mailto:pushkarkumar1005@gmail.com'; p.append(a, '.'); kids.push(p); }
    if (w.missing.length) kids.push(el('p', 'match-miss', `Not named on this page: ${w.missing.join(', ')}.`));
    if (w.note) kids.push(el('p', 'match-miss', w.note));
    card.replaceChildren(...kids);
  }
  function pick(i, { focus = false, scroll = true } = {}) {
    if (!wants[i]?.state) return;
    marks[on]?.removeAttribute('aria-current'); on = i;
    const m = marks[i]; m.setAttribute('aria-current', 'true'); tell(wants[i]);
    if (wide.matches) { if (card.parentElement !== side) side.prepend(card); } else m.closest('p').after(card);
    if (scroll && wide.matches) { const y = m.offsetTop - sheet.clientHeight * 0.45; sheet.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }); }
    if (focus) m.focus({ preventScroll: true });
    link();
  }

  function lay(d) {
    marks = [];
    doc.replaceChildren(...d.blocks.map((b, i) => {
      const title = i === 0 && b.parts.every((q) => q.want === undefined);
      const p = el('p', b.head || title ? 'jd-head' : b.bullet ? 'jd-item' : '');
      for (const q of b.parts) {
        if (q.want === undefined) { p.append(q.text); continue; }
        const m = el('mark', '', q.text.trimEnd()); marks[q.want] = m; m.tabIndex = -1; p.append(m, ' ');
        m.addEventListener('click', () => pick(q.want, { scroll: false }));
        m.addEventListener('keydown', (e) => {
          const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
          if (step) { e.preventDefault(); pick(Math.min(marks.length - 1, Math.max(0, q.want + step)), { focus: true }); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(q.want, { scroll: false }); }
        });
      }
      return p;
    }));
  }
  const tally = () => { const n = (s) => wants.filter((w) => w.state === s).length; return { yes: n('yes'), near: n('near'), no: n('no'), all: wants.length }; };

  async function read(text) {
    const id = ++turn, d = parse(text), late = () => id !== turn;
    if (!d.wants.length) { note.textContent = 'I found no requirements in that text. Paste the part that lists the responsibilities or qualifications.'; input.focus(); return; }
    wants = d.wants; on = -1; lay(d);
    root.dataset.state = 'reading'; sheet.scrollTop = 0; sum.textContent = `Reading ${wants.length} lines`; tools.hidden = true; card.replaceChildren(el('p', 'match-state', 'Starting')); side.prepend(card); link();
    const gap = reduced ? 0 : Math.min(150, Math.max(50, 2400 / wants.length));
    const onLine = async (i, w) => {
      if (late()) throw new Error('newer');
      marks[i].className = `is-${w.state}`; marks[i].tabIndex = 0; marks[i].setAttribute('role', 'button'); marks[i].setAttribute('aria-label', `${w.text}. ${STATE[w.state]}`);
      if (wide.matches) pick(i); else card.replaceChildren(); sum.textContent = `Reading line ${i + 1} of ${wants.length}`;
      if (gap) await wait(gap);
    };
    const onProgress = (p) => { if (!late()) card.replaceChildren(el('p', 'match-state', p < 1 ? `Getting the model, ${Math.round(p * 100)}%` : 'Starting the model on your graphics card')); };
    let r;
    try { r = await match(wants, { model: !plain, onLine, onProgress }); }
    catch (err) {
      if (late()) return;
      if (plain) { back(); note.textContent = 'The check could not load. My email is at the end of the page.'; return; }
      console.info('plain matching:', err.message); plain = true;
      try { r = await match(wants, { model: false, onLine }); } catch { if (!late()) { back(); note.textContent = 'The check could not load. My email is at the end of the page.'; } return; }
    }
    if (late()) return;
    root.dataset.state = 'done'; tools.hidden = false;
    const n = tally();
    sum.textContent = `This page backs ${n.yes} of ${n.all} lines${n.near ? `, and ${n.near} more in part` : ''}.${n.no ? ` It says nothing about ${n.no}.` : ''}`;
    if (!wide.matches) sum.textContent += ' Tap a line to see the sentence behind it.';
    note.textContent = `${r.model ? `Read in ${Math.round(r.ms)} ms by a small model on your ${r.gpu ? `${r.gpu} ` : ''}GPU.` : 'Compared by words only, without the model, so it can miss a match.'} Nothing was sent anywhere. Every answer is a sentence from this page.${d.cut ? ` Only the first ${n.all} lines were read.` : ''}`;
    if (wide.matches) pick(Math.max(0, wants.findIndex((w) => w.state === 'yes')));
  }
  function back() { turn += 1; root.dataset.state = 'empty'; side.prepend(card); note.textContent = NOTE; link(); input.focus({ preventScroll: true }); }

  form.addEventListener('submit', (e) => { e.preventDefault(); if (input.value.trim().length < 20) { note.textContent = 'Paste the text of a job description first, or try the example.'; input.focus(); return; } read(input.value); });
  $('#matchExample').addEventListener('click', () => { input.value = EXAMPLE; read(EXAMPLE); });
  again.addEventListener('click', back);
  copy.addEventListener('click', async () => {
    const at = (h) => new URL(h, 'https://pushkarkumar-dev.github.io/').href;
    const text = [`Pushkar Kumar, checked against the job description. Quotes are from https://pushkarkumar-dev.github.io/`, '', ...wants.map((w) => `${STATE[w.state]}: ${w.text}${w.quote ? `\n  "${w.quote}" (${w.from}, ${at(w.href)})` : ''}${w.missing.length ? `\n  Not named on the page: ${w.missing.join(', ')}` : ''}`)].join('\n');
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copying was blocked'; }
    setTimeout(() => { copy.textContent = 'Copy as text'; }, 1800);
  });
  sheet.addEventListener('scroll', link, { passive: true }); addEventListener('resize', () => { if (on >= 0 && root.dataset.state === 'done') pick(on, { scroll: false }); else link(); });
  root.dataset.state = 'empty'; form.hidden = false;
}
