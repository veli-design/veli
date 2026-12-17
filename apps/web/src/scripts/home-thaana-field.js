// Reesha's v4 homepage handoff: wandering metaball zones ripple between
// Thaana glyphs and stipple grains on a fixed grid. Designing Veli retains
// its separate interactive Thaana illustration.
export function initHomeThaanaField(pane) {
  const cv = pane.querySelector('canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  let seed = 42813;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const LETTERS = 'ހށނރބޅކއވމފދތލގސޑޒޓޔޕޖޗ';
  const FONT = '700 21.9px "MV A Waheed"';
  // light: ink letters glowing in Veli green/500, 600 or 700; dark: white letters glowing green
  const INK = { light: [15, 37, 40], dark: [255, 255, 255] };
  const ACC = {
    light: [
      [94, 212, 35],
      [47, 179, 30],
      [15, 163, 32],
    ],
    dark: [[154, 243, 102]],
  };
  let ink = INK.light,
    acc = ACC.light;
  const tone = () => {
    const d = document.documentElement.dataset.theme === 'dark';
    ink = d ? INK.dark : INK.light;
    acc = d ? ACC.dark : ACC.light;
  };
  // each blob is a few soft circles wobbling round a centre that wanders on a slow curving path
  // ax/ay: path centre (0–1 of pane), rx/ry: path reach, w: path speeds, R: blob size (of the pane's short side)
  const BLOBS = [
    { ax: 0.28, ay: 0.28, rx: 0.2, ry: 0.16, w: [0.13, 0.17], ph: 0.0, R: 0.3, seed: 1 },
    { ax: 0.72, ay: 0.32, rx: 0.18, ry: 0.2, w: [0.11, 0.15], ph: 2.1, R: 0.31, seed: 2 },
    { ax: 0.4, ay: 0.74, rx: 0.26, ry: 0.14, w: [0.09, 0.19], ph: 4.2, R: 0.26, seed: 3 },
    { ax: 0.8, ay: 0.78, rx: 0.14, ry: 0.14, w: [0.16, 0.12], ph: 1.3, R: 0.21, seed: 4 },
  ];
  const LOBES = 5,
    CW = 26.5,
    CH = 32.8;
  let w = 0,
    h = 0,
    balls = [],
    t = 3,
    last = 0,
    raf = 0;
  const hash = (a, b, c) => {
    let x = (a * 374761393 + b * 668265263 + c * 1442695041) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967295;
  };
  const sm = (x) => x * x * (3 - 2 * x);
  const vn = (x, y, s) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      xf = sm(x - xi),
      yf = sm(y - yi);
    const a = hash(xi, yi, s),
      b = hash(xi + 1, yi, s),
      c = hash(xi, yi + 1, s),
      d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  const size = () => {
    const r = cv.getBoundingClientRect(),
      dpr = Math.min(2, devicePixelRatio || 1);
    if (w === r.width && h === r.height && cv.width === Math.round(r.width * dpr)) return;
    pane.removeAttribute('data-ready');
    w = r.width;
    h = r.height;
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const step = () => {
    const m = Math.min(w, h);
    balls = [];
    for (const B of BLOBS) {
      const cx =
        w * (B.ax + B.rx * Math.sin(t * B.w[0] + B.ph) + 0.05 * Math.sin(t * 0.31 + B.seed));
      const cy = h * (B.ay + B.ry * Math.sin(t * B.w[1] + B.ph * 1.7));
      const R = m * B.R * (0.9 + 0.15 * Math.sin(t * 0.23 + B.seed));
      for (let j = 0; j < LOBES; j++) {
        const s = B.seed * 10 + j,
          reach = R * (0.35 + hash(s, 2, 9) * 0.55),
          a = t * (0.25 + hash(s, 1, 9) * 0.45) + hash(s, 3, 9) * 6.283;
        balls.push({
          x: cx + reach * Math.cos(a) * (1 + 0.4 * Math.sin(t * 0.37 + j)),
          y: cy + reach * Math.sin(a * 1.3) * 0.8,
          r2: (R * (0.45 + hash(s, 4, 9) * 0.35)) ** 2,
        });
      }
    }
  };
  // summed metaball strength, with a little noise warp for ragged edges
  const field = (x, y) => {
    const wx = x + 27.5 * (vn(x * 0.012 + t * 0.15, y * 0.012, 21) - 0.5),
      wy = y + 27.5 * (vn(x * 0.012, y * 0.012 - t * 0.12, 22) - 0.5);
    let f = 0;
    for (const b of balls) {
      const dx = wx - b.x,
        dy = wy - b.y,
        v = 1 - (dx * dx + dy * dy) / (b.r2 * 2.2);
      if (v > 0) f += v * v;
    }
    return f / 0.35;
  };
  let G = null,
    cols = 0,
    rows = 0;
  const grid = () => {
    const c = Math.ceil(w / CW),
      r = Math.ceil(h / CH),
      n = c * r;
    if (G && c === cols && r === rows) return;
    cols = c;
    rows = r;
    const rnd = (f) => Float32Array.from({ length: n }, f);
    G = {
      a: new Float32Array(n),
      z: new Float32Array(n),
      hit: new Uint8Array(n),
      ch: Uint8Array.from({ length: n }, () => random() * LETTERS.length),
      flip: rnd(() => random() * 3),
      green: new Float32Array(n),
      mode: new Float32Array(n),
      rate: rnd(() => 1.5 + random() * 4),
      res: new Float32Array(n),
    };
  };
  const pick = () => Math.floor(random() * LETTERS.length);
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
  const draw = (dt) => {
    ctx.clearRect(0, 0, w, h);
    grid();
    G.hit.fill(0);
    G.z.fill(-9);
    for (let r = 0; r < rows; r++)
      for (let q = 0; q < cols; q++) {
        const f = field(q * CW + CW / 2, r * CH + CH / 2);
        if (f < 1) continue;
        // inside a blob only some cells light, re-rolled every few seconds, so blobs stay airy
        const epoch = Math.floor(t / (1.8 + hash(q, r, 40) * 2.6) + hash(q, r, 50) * 10);
        if (hash(q, r, epoch * 31 + 7) < 0.55) {
          const i = r * cols + q;
          G.hit[i] = 1;
          G.z[i] = Math.min(1, (f - 1) * 0.6) - 0.3;
        }
      }
    ctx.font = FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < G.a.length; i++) {
      const lit = G.hit[i] === 1,
        prev = G.a[i],
        q = i % cols,
        r = (i / cols) | 0;
      G.a[i] += ((lit ? 1 : 0) - prev) * Math.min(1, dt * (lit ? 18 : 9));
      // the moving front glows green, flips often flash green, and a few cells hold a steady green
      if (prev < 0.05 && lit) {
        G.ch[i] = pick();
        if (random() < 0.4) G.green[i] = 1;
      }
      if (lit && (G.flip[i] -= dt) <= 0) {
        G.ch[i] = pick();
        G.flip[i] = 0.6 + random() * 3;
        if (random() < 0.25) G.green[i] = 1;
      }
      if (G.green[i] > 0) G.green[i] = Math.max(0, G.green[i] - dt * 0.8);
      if (hash(q, r, 77) < 0.07) G.green[i] = Math.max(G.green[i], 0.9);
      // stipple zones: each cell eases between letter and dot at its own rate, so zones ripple
      const m0 = G.mode[i];
      G.mode[i] +=
        ((vn(q * 0.11 + t * 0.06, r * 0.13 - t * 0.04, 91) > 0.52 ? 1 : 0) - m0) *
        Math.min(1, dt * G.rate[i]);
      if (m0 > 0.5 && G.mode[i] <= 0.5 && lit) {
        G.ch[i] = pick();
        if (random() < 0.5) G.green[i] = 1;
      }
      if (prev > 0.6 && !lit) G.res[i] = 1;
      if (G.res[i] > 0) G.res[i] = Math.max(0, G.res[i] - dt * 0.6);
      const x = q * CW + CW / 2,
        y = r * CH + CH / 2,
        a = G.a[i];
      if (a < 0.03) {
        if (G.res[i] > 0.02) {
          ctx.fillStyle = rgba(ink, G.res[i] * 0.35);
          ctx.beginPath();
          ctx.arc(x, y, 1.75, 0, 6.283);
          ctx.fill();
        }
        continue;
      }
      const depth = lit ? Math.max(0.35, Math.min(1, 0.7 + G.z[i] * 0.3)) : 0.5,
        g = G.green[i];
      const ac = acc[Math.floor(hash(q, r, 5) * acc.length)];
      const c = g > 0.02 ? ac.map((v, k) => Math.round(ink[k] + (v - ink[k]) * g)) : ink;
      const al = a * Math.min(1, depth + g * 0.4) * 0.9,
        m = sm(Math.max(0, Math.min(1, G.mode[i])));
      if (m < 0.98) {
        ctx.fillStyle = rgba(c, al * (1 - m));
        ctx.fillText(LETTERS[G.ch[i]], x, y);
      }
      if (m > 0.02) {
        ctx.fillStyle = rgba(c, al * m);
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, 6.283);
        ctx.fill();
      }
    }
  };

  const root = document.documentElement;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let fontReady = false;
  const reduced = () =>
    root.dataset.reducedMotion === 'true' ||
    (root.dataset.reducedMotion === undefined && media.matches);
  const canRun = () => visible && fontReady && !document.hidden && !reduced();

  function frame(now) {
    raf = 0;
    if (!canRun()) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    step();
    draw(dt);
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function still() {
    if (!fontReady || !w || !h) return;
    tone();
    step();
    for (let k = 0; k < 40; k++) draw(0.05);
    pane.setAttribute('data-ready', '');
  }
  function sync() {
    if (!fontReady || !visible || document.hidden) {
      stop();
      return;
    }
    if (reduced()) {
      stop();
      still();
      return;
    }
    if (!pane.hasAttribute('data-ready')) still();
    if (!raf)
      raf = requestAnimationFrame((now) => {
        last = now;
        frame(now);
      });
  }

  let fontLoading = false;
  async function loadFont() {
    if (fontLoading || fontReady) return;
    fontLoading = true;
    try {
      const faces = await document.fonts.load(FONT, LETTERS);
      if (!faces.length) return;
      fontReady = true;
      size();
      sync();
    } catch {
      // Leave the locally hosted fallback image visible on font failure.
    } finally {
      fontLoading = false;
    }
  }
  new ResizeObserver(() => {
    if (!fontReady) return;
    size();
    if (visible && !document.hidden) still();
  }).observe(cv);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !fontReady) void loadFont();
    sync();
  }).observe(pane);
  window.addEventListener('veli:motion-change', sync);
  media.addEventListener('change', sync);
  window.addEventListener('veli:color-scheme-change', () => {
    tone();
    if (visible && !document.hidden && !raf) still();
  });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', sync);
}
