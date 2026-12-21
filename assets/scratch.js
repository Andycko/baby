/* ---------- scratch-off foil ----------
   Scratch.setup(el, { shape, threshold, label, onReveal })
   el contains a <canvas> (the foil) and an .under element (what gets revealed).
   el gets .ready once the foil is painted and .done once enough is scratched. */
const DPR = Math.min(window.devicePixelRatio || 1, 2);

function paintCoating(ctx, w, h, label) {
  // silver base
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#d9dde2'); g.addColorStop(.25, '#f4f5f7');
  g.addColorStop(.5, '#c4c9cf'); g.addColorStop(.75, '#eef0f2'); g.addColorStop(1, '#b9bec5');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // holographic sheen
  const holo = ctx.createLinearGradient(0, h, w, 0);
  ['#ffd1dc', '#fff4c2', '#c9f5d9', '#c9e8ff', '#e3d1ff', '#ffd1dc'].forEach((c, i, a) => holo.addColorStop(i / (a.length - 1), c));
  ctx.globalAlpha = .45; ctx.fillStyle = holo; ctx.fillRect(0, 0, w, h);
  // diagonal shimmer bands
  ctx.globalAlpha = .18; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(w, h) * .03;
  const step = Math.max(w, h) * .09;
  for (let x = -h; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h, 0); ctx.stroke(); }
  // glitter speckles
  ctx.globalAlpha = 1;
  for (let i = 0; i < w * h / 90; i++) {
    ctx.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.7)' : 'rgba(120,125,135,.25)';
    ctx.fillRect(Math.random() * w, Math.random() * h, DPR, DPR);
  }
  // label
  if (!label) return;
  const lines = label.split("\n"), fs = Math.round(Math.min(w, h) * (label.length === 1 ? .42 : .11));
  ctx.fillStyle = 'rgba(110,110,125,.55)';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `${fs}px "Lilita One", sans-serif`;
  lines.forEach((t, i) => ctx.fillText(t, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.25));
}

function setupScratch(el, opts = {}) {
  const { shape = 'circle', threshold = .55, label = 'SCRATCH\nHERE', brushSize = .13, onReveal = () => {} } = opts;
  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let drawing = false, last = null, done = false, strokes = 0;

  function size() {
    if (done) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const w = Math.round(r.width * DPR), h = Math.round(r.height * DPR);
    if (canvas.width === w && canvas.height === h) return;
    // keep already scratched areas when resizing
    let prev = null;
    if (canvas.width) { prev = document.createElement('canvas'); prev.width = canvas.width; prev.height = canvas.height; prev.getContext('2d').drawImage(canvas, 0, 0); }
    canvas.width = w; canvas.height = h;
    ctx.globalCompositeOperation = 'source-over';
    paintCoating(ctx, w, h, label);
    if (prev) {
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(prev, 0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
    }
    el.classList.add('ready');
  }

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * DPR, y: (e.clientY - r.top) * DPR };
  }

  function scratch(p) {
    const brush = Math.min(canvas.width, canvas.height) * brushSize;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = brush;
    ctx.beginPath();
    if (last) { ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
    ctx.arc(p.x, p.y, brush / 2, 0, Math.PI * 2); ctx.fill();
    last = p;
    if (++strokes % 6 === 0) check();
  }

  function check() {
    const { width: w, height: h } = canvas;
    if (!w) return;
    const data = ctx.getImageData(0, 0, w, h).data;
    const cx = w / 2, cy = h / 2, R = w / 2, step = Math.max(2, Math.round(w / 60));
    let total = 0, clear = 0;
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
      if (shape === 'circle' && (x - cx) ** 2 + (y - cy) ** 2 > R * R) continue;
      total++;
      if (data[(y * w + x) * 4 + 3] < 40) clear++;
    }
    if (total && clear / total > threshold) reveal();
  }

  function reveal() {
    if (done) return;
    done = true; drawing = false;
    el.classList.add('done');
    onReveal(el, canvas);
  }

  el.addEventListener('pointerdown', e => {
    if (done) return;
    drawing = true; last = null;
    el.setPointerCapture(e.pointerId);
    scratch(pos(e));
  });
  el.addEventListener('pointermove', e => {
    if (!drawing) return;
    (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => scratch(pos(ev)));
  });
  const stop = () => { if (drawing) { drawing = false; last = null; check(); } };
  el.addEventListener('pointerup', stop);
  el.addEventListener('pointercancel', stop);

  new ResizeObserver(size).observe(canvas);
  size();
  // repaint untouched foil once the label font has loaded
  if (document.fonts) document.fonts.ready.then(() => {
    if (done || strokes || !canvas.width) return;
    ctx.globalCompositeOperation = 'source-over';
    paintCoating(ctx, canvas.width, canvas.height, label);
  });
  return { reveal, get done() { return done; } };
}

/* ---------- confetti ---------- */
const cf = document.getElementById('confetti');
const cctx = cf.getContext('2d');
let parts = [], raf = null;
const BLUE_CONFETTI = ['#8ccfdc', '#5aa9bb', '#bfe6ee', '#ffffff', '#a6dae5', '#4f9fb2', '#fde7a8'];
function confetti(from, colors = BLUE_CONFETTI, amount = 1) {
  cf.width = innerWidth * DPR; cf.height = innerHeight * DPR;
  const r = from.getBoundingClientRect();
  const ox = (r.left + r.width / 2) * DPR, oy = (r.top + r.height / 2) * DPR;
  for (let i = 0; i < 220 * amount; i++) {
    const a = Math.random() * Math.PI * 2, s = (4 + Math.random() * 12) * DPR;
    parts.push({ x: ox, y: oy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 8 * DPR,
      w: (6 + Math.random() * 6) * DPR, h: (3 + Math.random() * 4) * DPR,
      rot: Math.random() * 6, vr: (Math.random() - .5) * .4,
      c: colors[i % colors.length], life: 0 });
  }
  // gentle rain from the top too
  for (let i = 0; i < 120 * amount; i++) {
    parts.push({ x: Math.random() * cf.width, y: -Math.random() * cf.height * .5, vx: (Math.random() - .5) * 2, vy: (2 + Math.random() * 3) * DPR,
      w: (6 + Math.random() * 6) * DPR, h: (3 + Math.random() * 4) * DPR,
      rot: Math.random() * 6, vr: (Math.random() - .5) * .3, c: colors[i % colors.length], life: 0 });
  }
  if (!raf) loop();
}
function loop() {
  cctx.clearRect(0, 0, cf.width, cf.height);
  parts = parts.filter(p => p.y < cf.height + 40 && p.life < 600);
  for (const p of parts) {
    p.vy += .25 * DPR; p.vx *= .985; p.vy *= .985;
    p.x += p.vx + Math.sin(p.life / 10) * .6; p.y += p.vy; p.rot += p.vr; p.life++;
    cctx.save(); cctx.translate(p.x, p.y); cctx.rotate(p.rot);
    cctx.fillStyle = p.c; cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.life / 8)) + 1);
    cctx.restore();
  }
  raf = parts.length ? requestAnimationFrame(loop) : (cctx.clearRect(0, 0, cf.width, cf.height), null);
}
