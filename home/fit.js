// ============================================================
// "Will it fit on my GPU?": an estimate of the memory a model needs.
//   weights  parameters x bits
//   cache    2 x layers x key-value heads x head size x 2 bytes, for every token of every user
//   runtime  about 1.5 GB
// Parameter counts and shapes are the published ones (config.json on Hugging Face).
// ============================================================
const MODELS = { 'Qwen3 8B': [8190735360, 36], 'Qwen3 14B': [14768307200, 40], 'Qwen3 32B': [32762123264, 64], 'Qwen2.5 72B': [72706203648, 80] };   // parameters, layers; all have 8 key-value heads of 128
const BITS = { '16-bit': 16, '8-bit': 8.5, '4-bit': 4.5 };                      // the smaller ones carry their scales along
const CARDS = [['RTX 5090', 32, 34.19e9], ['H100', 80, 85.52e9], ['DGX Spark', 128, 128e9]];
const CELL = 0.5, RUN = 1.5e9;                                                 // one square is half a gigabyte
const gb = (b) => { const g = b / 1e9; return `${g < 10 ? g.toFixed(1) : Math.round(g)} GB`; };

export function need(model, bits, context, users) {
  const [params, layers] = MODELS[model];
  return { weights: (params * BITS[bits]) / 8, cache: 2 * layers * 8 * 128 * 2 * context * users };
}

export function initFit(root) {
  const $ = (s) => root.querySelector(s), form = $('form'), out = $('.fit-cards'), say = $('.fit-say');
  const pick = { model: 'Qwen3 32B', bits: '4-bit' };
  const seg = (host, list, key) => list.forEach((name) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.addEventListener('click', () => { pick[key] = name; paint(); }); host.append(b); });
  seg($('#fitModel'), Object.keys(MODELS), 'model'); seg($('#fitBits'), Object.keys(BITS), 'bits');
  const cards = CARDS.map(([name, size, bytes]) => {
    const li = document.createElement('li'), h = document.createElement('p'), c = document.createElement('canvas'), t = document.createElement('p');
    h.className = 'fit-name'; h.innerHTML = `<strong>${name}</strong> <span>${size} GB</span>`; t.className = 'fit-verdict'; c.setAttribute('aria-hidden', 'true'); li.append(h, c, t); out.append(li);
    return { li, c, t, bytes, cells: size / CELL, shown: [0, 0] };
  });
  const context = () => 2 ** Number(form.elements.context.value) * 1024, users = () => 2 ** Number(form.elements.users.value);
  let raf = 0;
  function draw(card, w, k) {
    const cols = 16, rows = card.cells / cols, s = 9, g = 2, c = card.c, d = 2;
    if (c.width !== (cols * (s + g) - g) * d) { c.width = (cols * (s + g) - g) * d; c.height = (rows * (s + g) - g) * d; }
    const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, c.width, c.height);
    for (let i = 0; i < card.cells; i++) { x.fillStyle = i < w ? '#15202B' : i < w + k ? '#FFC628' : '#D3D8DC'; x.fillRect((i % cols) * (s + g), (rows - 1 - Math.floor(i / cols)) * (s + g), s, s); }
  }
  function paint() {
    root.querySelectorAll('.seg').forEach((q) => q.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === pick.model || b.textContent === pick.bits))));
    const T = context(), U = users(), n = need(pick.model, pick.bits, T, U), total = n.weights + n.cache + RUN;
    $('#fitContext').textContent = `${T / 1024}k tokens`; $('#fitUsers').textContent = String(U);
    $('.fit-total').textContent = gb(total); $('.fit-parts').textContent = `${gb(n.weights)} for the model, ${gb(n.cache)} for the memory of the conversations, 1.5 GB to run.`;
    for (const c of cards) { const left = c.bytes - total; c.t.textContent = left >= 0 ? `Fits, ${gb(left)} free` : `${gb(-left)} too big`; c.li.classList.toggle('is-over', left < 0); c.want = [((n.weights + RUN) / c.bytes) * c.cells, (n.cache / c.bytes) * c.cells]; }
    say.textContent = n.cache > n.weights ? 'The conversations now take more memory than the model itself. Compressing it further won’t help much. Shorter context or fewer users will.'
      : pick.bits === '16-bit' ? 'At 16 bits every weight takes two bytes. Compressing to 4 bits cuts the model to less than a third.' : `Every extra user with a full ${T / 1024}k context adds ${gb(n.cache / U)}, whatever the compression of the model.`;
    if (!raf) raf = requestAnimationFrame(move);
  }
  function move() {
    raf = 0; let still = true; const quick = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const c of cards) { c.shown = c.shown.map((v, i) => { const q = quick || Math.abs(c.want[i] - v) < 0.4 ? c.want[i] : v + (c.want[i] - v) * 0.2; if (q !== c.want[i]) still = false; return q; }); draw(c, ...c.shown); }
    if (!still) raf = requestAnimationFrame(move);
  }
  form.addEventListener('input', paint); form.addEventListener('submit', (e) => e.preventDefault());
  root.hidden = false; paint();
}
