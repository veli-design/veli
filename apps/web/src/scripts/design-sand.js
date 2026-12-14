import { clamp, clamp01, lerp, smooth, mulberry32, mixHex } from './design-math.js';

// Seeded simplex noise for the two-dimensional flow field over time.
const PERM = new Uint8Array(512);
(() => {
  const p = Array.from({ length: 256 }, (_, i) => i);
  const r = mulberry32(7);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
})();
const G3 = [
  1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1,
  0, 1, -1, 0, -1, -1,
];
function noise3(x, y, z) {
  const F = 1 / 3,
    G = 1 / 6;
  const s = (x + y + z) * F,
    i = Math.floor(x + s),
    j = Math.floor(y + s),
    k = Math.floor(z + s);
  const t = (i + j + k) * G,
    x0 = x - i + t,
    y0 = y - j + t,
    z0 = z - k + t;
  let i1, j1, k1, i2, j2, k2;
  if (x0 >= y0) {
    if (y0 >= z0) {
      i1 = 1;
      j1 = 0;
      k1 = 0;
      i2 = 1;
      j2 = 1;
      k2 = 0;
    } else if (x0 >= z0) {
      i1 = 1;
      j1 = 0;
      k1 = 0;
      i2 = 1;
      j2 = 0;
      k2 = 1;
    } else {
      i1 = 0;
      j1 = 0;
      k1 = 1;
      i2 = 1;
      j2 = 0;
      k2 = 1;
    }
  } else {
    if (y0 < z0) {
      i1 = 0;
      j1 = 0;
      k1 = 1;
      i2 = 0;
      j2 = 1;
      k2 = 1;
    } else if (x0 < z0) {
      i1 = 0;
      j1 = 1;
      k1 = 0;
      i2 = 0;
      j2 = 1;
      k2 = 1;
    } else {
      i1 = 0;
      j1 = 1;
      k1 = 0;
      i2 = 1;
      j2 = 1;
      k2 = 0;
    }
  }
  const x1 = x0 - i1 + G,
    y1 = y0 - j1 + G,
    z1 = z0 - k1 + G;
  const x2 = x0 - i2 + 2 * G,
    y2 = y0 - j2 + 2 * G,
    z2 = z0 - k2 + 2 * G;
  const x3 = x0 - 1 + 3 * G,
    y3 = y0 - 1 + 3 * G,
    z3 = z0 - 1 + 3 * G;
  const ii = i & 255,
    jj = j & 255,
    kk = k & 255;
  let n = 0,
    tt,
    g;
  tt = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
  if (tt > 0) {
    g = (PERM[ii + PERM[jj + PERM[kk]]] % 12) * 3;
    tt *= tt;
    n += tt * tt * (G3[g] * x0 + G3[g + 1] * y0 + G3[g + 2] * z0);
  }
  tt = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
  if (tt > 0) {
    g = (PERM[ii + i1 + PERM[jj + j1 + PERM[kk + k1]]] % 12) * 3;
    tt *= tt;
    n += tt * tt * (G3[g] * x1 + G3[g + 1] * y1 + G3[g + 2] * z1);
  }
  tt = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
  if (tt > 0) {
    g = (PERM[ii + i2 + PERM[jj + j2 + PERM[kk + k2]]] % 12) * 3;
    tt *= tt;
    n += tt * tt * (G3[g] * x2 + G3[g + 1] * y2 + G3[g + 2] * z2);
  }
  tt = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
  if (tt > 0) {
    g = (PERM[ii + 1 + PERM[jj + 1 + PERM[kk + 1]]] % 12) * 3;
    tt *= tt;
    n += tt * tt * (G3[g] * x3 + G3[g + 1] * y3 + G3[g + 2] * z3);
  }
  return 32 * n;
}
function rampFn(r) {
  if (r >= 1) return 1;
  if (r <= 0) return 0;
  return (15 / 8) * r - (10 / 8) * r * r * r + (3 / 8) * r * r * r * r * r;
}
function textLineRects(el, ox = 0, oy = 0, pad = 0) {
  const range = document.createRange();
  range.selectNodeContents(el);
  const lines = [];
  for (const r of range.getClientRects()) {
    if (r.width < 1 || r.height < 1) continue;
    const L = lines.find((l) => Math.abs(l.cy - (r.top + r.bottom) / 2) < r.height * 0.4);
    if (L) {
      L.x0 = Math.min(L.x0, r.left);
      L.x1 = Math.max(L.x1, r.right);
      L.y0 = Math.min(L.y0, r.top);
      L.y1 = Math.max(L.y1, r.bottom);
    } else
      lines.push({ x0: r.left, x1: r.right, y0: r.top, y1: r.bottom, cy: (r.top + r.bottom) / 2 });
  }
  lines.sort((p, q) => p.y0 - q.y0);
  for (let k = 0; k + 1 < lines.length; k++) {
    const mid = (lines[k].y1 + lines[k + 1].y0) / 2;
    lines[k].y1 = lines[k + 1].y0 = mid;
  }
  return lines.map((l) => ({
    x0: l.x0 - ox - pad,
    y0: l.y0 - oy - pad,
    x1: l.x1 - ox + pad,
    y1: l.y1 - oy + pad,
  }));
}

export function initDigitalSand({ motion, onFrame, onTheme, onStill, isDark }) {
  const section = document.querySelector('.digital-sand');
  if (!section) return;
  const canvas = section.querySelector('.digital-sand-field'),
    ctx = canvas.getContext('2d');
  const buttons = [...section.querySelectorAll('[data-mode]')];
  // the home hero's values (hero-settings.json)
  const settings = {
    density: 80,
    dotLight: 3,
    dotDark: 2.3,
    gap: 0.05,
    flowSpeed: 3.04,
    flowScale: 493,
    detail: 0.14,
    turbulence: 0.81,
    circulation: 0.15,
    evolve: 0.0301,
    boundary: 38,
    banding: 0.86,
    fade: 0.568,
    bandCount: 2.41,
    bandWidth: 0.53,
    bandSoft: 0.55,
    inertia: 0.8,
    incompress: 0.5,
    maxSpeed: 1600,
    pad: 10,
    colorA: '#50cf00',
    heat: '#9af366',
    colorADark: '#2d7a00',
    heatDark: '#9af366',
  };
  // each word: how fast the hero flow runs, and which grains show
  const modes = {
    drift: { flow: 1, show: 'bands' },
    settle: { flow: 0.12, show: 'floor' },
    yield: { flow: 0, show: 'bands', hand: true },
    accumulate: { flow: 0.2, show: 'mounds' },
    disperse: { flow: 0.45, show: 'all' },
    scatter: { flow: 1, show: 'sparse', burst: true },
  };
  const autoDuration = 4.6,
    pickedDuration = 12,
    flowCell = 24;

  let width = 0,
    height = 0,
    count = 0,
    dpr = 1,
    radius = 1.5,
    spacing = 12,
    ready = false,
    started = false,
    time = Math.random() * 100,
    revealProgress = 0;
  let positionsX,
    positionsY,
    velocityX,
    velocityY,
    flowX,
    flowY,
    seeds,
    bandMask,
    visibility,
    heat,
    anchorX,
    anchorY,
    disturbance,
    anchorTime = 0;
  // drawing in the sand: the pointer presses a groove into a grid; grains are moved to its edges, where they pile up and show,
  // and the groove fills back in, so a stroke is gone in about three seconds
  const grooveCell = 6,
    grooveRadius = 15,
    grooveFade = 0.9,
    disturbanceFade = 1;
  let grooveGrid = new Float32Array(0),
    grooveColumns = 0,
    grooveRows = 0,
    grooveStrength = 0;
  const pen = { x: 0, y: 0, ok: false },
    hand = { x: 0, y: 0, ok: false };
  let flowField = new Float32Array(0),
    flowColumns = 0,
    flowRows = 0,
    head = new Int32Array(0),
    next = new Int32Array(0);
  let mode = 'drift',
    modeTime = 0,
    holdFor = autoDuration,
    solids = [],
    palette = [],
    mounds = [];
  const pointer = { x: 0, y: 0, on: false };
  const random = mulberry32(80);
  const flowSample = new Float32Array(3);

  function measureSolids() {
    const cr = canvas.getBoundingClientRect();
    solids = [];
    section
      .querySelectorAll('.design-lede h2, .design-lede p')
      .forEach((el) => solids.push(...textLineRects(el, cr.left, cr.top, 0)));
    const m = section.querySelector('.digital-sand-modes').getBoundingClientRect();
    solids.push({
      x0: m.left - cr.left,
      y0: m.top - cr.top,
      x1: m.right - cr.left,
      y1: m.bottom - cr.top,
    });
  }
  function buildPalette() {
    const dark = isDark(),
      base = dark ? settings.colorADark : settings.colorA,
      hotColor = dark ? settings.heatDark : settings.heat;
    palette = [0, 1, 2].map((h) => mixHex(base, hotColor, h / 2));
    radius = (dark ? settings.dotDark : settings.dotLight) / 2;
  }
  function layout() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 10 || !r.height) return;
    width = r.width;
    height = r.height;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    measureSolids();
    buildPalette();
    spacing = Math.max(
      Math.sqrt(10000 / settings.density) * 1.05,
      Math.sqrt((width * height) / 9600),
    );
    // start on an even jittered grid, as the hero field settles into
    const cols = Math.ceil(width / spacing),
      rows = Math.ceil(height / spacing);
    count = cols * rows;
    const allocate = () => new Float32Array(count);
    positionsX = allocate();
    positionsY = allocate();
    velocityX = allocate();
    velocityY = allocate();
    flowX = allocate();
    flowY = allocate();
    seeds = allocate();
    bandMask = allocate();
    visibility = allocate();
    heat = allocate();
    anchorX = allocate();
    anchorY = allocate();
    disturbance = allocate();
    for (let k = 0; k < count; k++) {
      positionsX[k] = ((k % cols) + 0.5 + (random() - 0.5) * 0.5) * spacing;
      positionsY[k] = (((k / cols) | 0) + 0.5 + (random() - 0.5) * 0.5) * spacing;
      seeds[k] = random();
    }
    grooveColumns = Math.ceil(width / grooveCell) + 2;
    grooveRows = Math.ceil(height / grooveCell) + 2;
    grooveGrid = new Float32Array(grooveColumns * grooveRows);
    grooveStrength = 0;
    flowColumns = Math.ceil(width / flowCell) + 2;
    flowRows = Math.ceil(height / flowCell) + 2;
    flowField = new Float32Array(flowColumns * flowRows);
    mounds = [0.1, 0.3, 0.5, 0.7, 0.9].map((u, k) => ({
      x: u * width,
      y: height * 1.02,
      rx: width * (0.1 + 0.025 * (k % 3)),
      ry: height * (0.3 + 0.1 * ((k + 1) % 3)),
    }));
    ready = true;
  }
  function buildFlow() {
    // the hero's streamfunction: noise, a gentle gyre, quiet at the edges
    const sc = settings.flowScale,
      t = time,
      tb = settings.boundary,
      circ = (settings.circulation * Math.min(width, height)) / (Math.PI * sc);
    for (let gy = 0; gy < flowRows; gy++) {
      const y = gy * flowCell,
        v = y / sc,
        gyre = Math.sin(Math.PI * clamp01(y / height));
      for (let gx = 0; gx < flowColumns; gx++) {
        const x = gx * flowCell,
          u = x / sc;
        const d = Math.min(x, width - x, y, height - y);
        const n =
          (noise3(u, v, t) + settings.detail * noise3(u * 2 + 5.2, v * 2 + 1.3, t * 1.7)) /
          (1 + settings.detail * 0.6);
        flowField[gy * flowColumns + gx] =
          rampFn(d / tb) *
          (settings.turbulence * n + circ * Math.sin(Math.PI * clamp01(x / width)) * gyre);
      }
    }
  }
  function sampleFlow(x, y) {
    const fx = clamp(x / flowCell, 0, flowColumns - 1.001),
      fy = clamp(y / flowCell, 0, flowRows - 1.001);
    const ix = fx | 0,
      iy = fy | 0,
      tx = fx - ix,
      ty = fy - iy,
      i = iy * flowColumns + ix;
    const p00 = flowField[i],
      p10 = flowField[i + 1],
      p01 = flowField[i + flowColumns],
      p11 = flowField[i + flowColumns + 1];
    flowSample[0] = (p00 * (1 - tx) + p10 * tx) * (1 - ty) + (p01 * (1 - tx) + p11 * tx) * ty;
    flowSample[1] = ((p10 - p00) * (1 - ty) + (p11 - p01) * ty) / flowCell;
    flowSample[2] = ((p01 - p00) * (1 - tx) + (p11 - p10) * tx) / flowCell;
  }
  // where grains show for each word (0–1); 'density' style like the hero, so edges break up grain by grain
  function shown(i) {
    const behaviour = modes[mode],
      x = positionsX[i],
      y = positionsY[i];
    let m;
    if (behaviour.show === 'bands') m = 1 - settings.banding * (1 - bandMask[i]);
    else if (behaviour.show === 'all') m = 1;
    else if (behaviour.show === 'sparse') m = seeds[i] < 0.4 ? 1 : 0;
    else if (behaviour.show === 'floor') {
      const s =
        height * (0.64 + 0.12 * noise3(x / 320, 0.5, 2.3) + 0.05 * Math.sin((x / width) * 9));
      m = smooth(s - 14, s + 14, y);
    } else {
      m = 0;
      for (const k of mounds) {
        const dx = (x - k.x) / k.rx,
          dy = (y - k.y) / k.ry;
        if (dy < 0.15) m = Math.max(m, 1 - smooth(0.82, 1.05, Math.hypot(dx, dy)));
      }
    }
    let v = Math.max(smooth(seeds[i] * 0.85, seeds[i] * 0.85 + 0.15, m), disturbance[i] * 0.95);
    // the field opens from the lower left the first time it's seen, like the hero's ripple
    const rr = revealProgress * Math.hypot(width, height) * 1.15,
      d = Math.hypot(x, height - y);
    v *= 1 - smooth(rr - 220, rr, d);
    for (const s of solids)
      if (
        x > s.x0 - settings.pad - 16 &&
        x < s.x1 + settings.pad + 16 &&
        y > s.y0 - settings.pad - 16 &&
        y < s.y1 + settings.pad + 16
      ) {
        v *= 0.0;
        break;
      }
    return v;
  }
  function burst() {
    // scatter: kicks the grains away from the pointer (or the middle of the field), then they spring back
    const cx = pointer.on ? pointer.x : width * 0.5,
      cy = pointer.on ? pointer.y : height * 0.6;
    for (let i = 0; i < count; i++) {
      const dx = positionsX[i] - cx,
        dy = positionsY[i] - cy,
        d = Math.hypot(dx, dy) || 1,
        f = 170 * (0.4 + seeds[i]) * Math.exp(-d / 280);
      anchorX[i] = positionsX[i];
      anchorY[i] = positionsY[i];
      velocityX[i] += (dx / d) * f * 4;
      velocityY[i] += (dy / d) * f * 4;
      heat[i] = 1;
    }
    anchorTime = 2.6;
  }
  function stamp(x0, y0, x1, y1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3));
    for (let k = 0; k <= n; k++) {
      const x = lerp(x0, x1, k / n),
        y = lerp(y0, y1, k / n);
      const ax = Math.max(0, Math.floor((x - grooveRadius) / grooveCell)),
        bx = Math.min(grooveColumns - 1, Math.ceil((x + grooveRadius) / grooveCell));
      const ay = Math.max(0, Math.floor((y - grooveRadius) / grooveCell)),
        by = Math.min(grooveRows - 1, Math.ceil((y + grooveRadius) / grooveCell));
      for (let cy = ay; cy <= by; cy++)
        for (let cx = ax; cx <= bx; cx++) {
          const d = Math.hypot(cx * grooveCell - x, cy * grooveCell - y);
          if (d >= grooveRadius) continue;
          const v = 1 - (d / grooveRadius) ** 2,
            c = cy * grooveColumns + cx;
          if (v > grooveGrid[c]) grooveGrid[c] = v;
        }
    }
    grooveStrength = 1;
  }
  function groove(dt) {
    const kd = Math.exp(-dt / grooveFade);
    for (let c = 0; c < grooveGrid.length; c++) grooveGrid[c] *= kd;
    grooveStrength *= kd;
    const kDis = Math.exp(-dt / disturbanceFade);
    for (let i = 0; i < count; i++) {
      disturbance[i] *= kDis;
      if (grooveStrength < 0.03) continue;
      const fx = clamp(positionsX[i] / grooveCell, 0, grooveColumns - 1.001),
        fy = clamp(positionsY[i] / grooveCell, 0, grooveRows - 1.001),
        ix = fx | 0,
        iy = fy | 0,
        tx = fx - ix,
        ty = fy - iy,
        c = iy * grooveColumns + ix;
      const g00 = grooveGrid[c],
        g10 = grooveGrid[c + 1],
        g01 = grooveGrid[c + grooveColumns],
        g11 = grooveGrid[c + grooveColumns + 1];
      const g = (g00 * (1 - tx) + g10 * tx) * (1 - ty) + (g01 * (1 - tx) + g11 * tx) * ty;
      if (g < 0.04) continue;
      let gx = (g10 - g00) * (1 - ty) + (g11 - g01) * ty,
        gy = (g01 - g00) * (1 - tx) + (g11 - g10) * tx;
      const gl = Math.hypot(gx, gy);
      if (gl < 1e-5) {
        gx = seeds[i] - 0.5;
        gy = 0.5 - seeds[i];
      } else {
        gx /= gl;
        gy /= gl;
      }
      const push = g * grooveRadius * 0.35; // eased out of the groove (no flinging), so the grains bank up along its sides
      positionsX[i] -= gx * push;
      positionsY[i] -= gy * push;
      velocityX[i] *= 1 - g * 0.6;
      velocityY[i] *= 1 - g * 0.6;
      if (g > disturbance[i]) disturbance[i] = Math.min(1, g * 1.4);
    }
  }
  function step(dt) {
    const behaviour = modes[mode];
    time += dt * settings.evolve * Math.max(0.15, behaviour.flow);
    anchorTime = Math.max(0, anchorTime - dt);
    buildFlow();
    const k = 1 - Math.exp(-dt / settings.inertia),
      speed = settings.flowSpeed * settings.flowScale * behaviour.flow;
    // yield: with no pointer, an unseen finger draws a slow wave across the sand
    if (behaviour.hand && !pointer.on) {
      const s = (modeTime * 0.2) % 1,
        hx = lerp(0.04, 0.96, s) * width,
        hy = height * (0.62 + 0.14 * Math.sin(s * Math.PI * 3.2));
      if (hand.ok && s > 0.002) stamp(hand.x, hand.y, hx, hy);
      hand.x = hx;
      hand.y = hy;
      hand.ok = s < 0.995;
    }
    const bc = settings.bandCount,
      bw = settings.bandWidth,
      bs = settings.bandSoft;
    for (let i = 0; i < count; i++) {
      sampleFlow(positionsX[i], positionsY[i]);
      const fvx = speed * flowSample[2],
        fvy = -speed * flowSample[1];
      flowX[i] = fvx;
      flowY[i] = fvy;
      let vx = velocityX[i] + (fvx - velocityX[i]) * k,
        vy = velocityY[i] + (fvy - velocityY[i]) * k;
      if (anchorTime > 0) {
        const ka = 3.2 * smooth(2.6, 1.6, anchorTime);
        vx += (anchorX[i] - positionsX[i]) * ka * dt * 6;
        vy += (anchorY[i] - positionsY[i]) * ka * dt * 6;
        anchorX[i] += flowX[i] * dt;
        anchorY[i] += flowY[i] * dt;
      }
      const sp = Math.hypot(vx, vy);
      if (sp > settings.maxSpeed) {
        vx *= settings.maxSpeed / sp;
        vy *= settings.maxSpeed / sp;
      }
      velocityX[i] = vx;
      velocityY[i] = vy;
      positionsX[i] += vx * dt;
      positionsY[i] += vy * dt;
      const f = flowSample[0] * bc,
        dist = Math.abs(f - Math.floor(f) - 0.5) * 2;
      bandMask[i] = 1 - smooth(bw * (1 - bs), bw + 1e-4, dist);
    }
    separate(dt);
    groove(dt);
    walls();
    const kFade = 1 - Math.exp(-dt / settings.fade),
      kUp = 1 - Math.exp(-dt / 0.12),
      kDown = 1 - Math.exp(-dt / 0.7);
    for (let i = 0; i < count; i++) {
      const ht = clamp01((Math.hypot(velocityX[i] - flowX[i], velocityY[i] - flowY[i]) - 40) / 500);
      heat[i] += (ht - heat[i]) * (ht > heat[i] ? kUp : kDown);
      visibility[i] += (shown(i) - visibility[i]) * kFade;
    }
  }
  // the hero's incompressible spacing: neighbours closer than the rest spacing push apart, so the dots stay evenly spread
  function separate(dt) {
    const cell = spacing,
      gw = Math.ceil(width / cell) + 1,
      gh = Math.ceil(height / cell) + 1,
      kS = settings.incompress * 90 * dt,
      min = 2 * radius + settings.gap;
    if (head.length < gw * gh) head = new Int32Array(gw * gh);
    if (next.length < count) next = new Int32Array(count);
    head.fill(-1, 0, gw * gh);
    for (let i = 0; i < count; i++) {
      const c =
        clamp((positionsY[i] / cell) | 0, 0, gh - 1) * gw +
        clamp((positionsX[i] / cell) | 0, 0, gw - 1);
      next[i] = head[c];
      head[c] = i;
    }
    for (let i = 0; i < count; i++) {
      const cx = clamp((positionsX[i] / cell) | 0, 0, gw - 1),
        cy = clamp((positionsY[i] / cell) | 0, 0, gh - 1);
      for (let oy = -1; oy <= 1; oy++) {
        const yy = cy + oy;
        if (yy < 0 || yy >= gh) continue;
        for (let ox = -1; ox <= 1; ox++) {
          const xx = cx + ox;
          if (xx < 0 || xx >= gw) continue;
          for (let j = head[yy * gw + xx]; j !== -1; j = next[j]) {
            if (j <= i) continue;
            let dx = positionsX[j] - positionsX[i],
              dy = positionsY[j] - positionsY[i];
            const d2 = dx * dx + dy * dy;
            if (d2 < spacing * spacing && d2 > 1e-6) {
              const d = Math.sqrt(d2),
                q = 1 - d / spacing,
                f = (kS * q * q * spacing) / d;
              velocityX[i] -= dx * f;
              velocityY[i] -= dy * f;
              velocityX[j] += dx * f;
              velocityY[j] += dy * f;
            }
            if (d2 < min * min) {
              const d = Math.sqrt(d2) || 1,
                c = (min - d) * 0.35;
              dx /= d;
              dy /= d;
              positionsX[i] -= dx * c;
              positionsY[i] -= dy * c;
              positionsX[j] += dx * c;
              positionsY[j] += dy * c;
            }
          }
        }
      }
    }
    const kw = settings.incompress * 90 * dt,
      h = spacing * 0.5;
    const wall = (d) => {
      if (d >= h) return 0;
      const q = 1 - Math.max(0, d) / h;
      return kw * q * q * h;
    };
    for (let i = 0; i < count; i++) {
      velocityX[i] += wall(positionsX[i]) - wall(width - positionsX[i]);
      velocityY[i] += wall(positionsY[i]) - wall(height - positionsY[i]);
    }
  }
  function walls() {
    for (let i = 0; i < count; i++) {
      if (!Number.isFinite(positionsX[i] + positionsY[i] + velocityX[i] + velocityY[i])) {
        positionsX[i] = random() * width;
        positionsY[i] = random() * height;
        velocityX[i] = velocityY[i] = 0;
      }
      if (positionsX[i] < radius) {
        positionsX[i] = radius;
        if (velocityX[i] < 0) velocityX[i] *= -0.35;
      } else if (positionsX[i] > width - radius) {
        positionsX[i] = width - radius;
        if (velocityX[i] > 0) velocityX[i] *= -0.35;
      }
      if (positionsY[i] < radius) {
        positionsY[i] = radius;
        if (velocityY[i] < 0) velocityY[i] *= -0.35;
      } else if (positionsY[i] > height - radius) {
        positionsY[i] = height - radius;
        if (velocityY[i] > 0) velocityY[i] *= -0.35;
      }
    }
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const TAU = Math.PI * 2;
    for (let h = 0; h < 3; h++)
      for (let a = 1; a <= 4; a++) {
        // batched by heat × alpha, as on the hero
        ctx.fillStyle = palette[h];
        ctx.globalAlpha = a / 4;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const v = visibility[i];
          if (
            v < 0.05 ||
            Math.min(4, Math.ceil(v * 4)) !== a ||
            Math.min(2, Math.round(heat[i] * 2)) !== h
          )
            continue;
          ctx.moveTo(positionsX[i] + radius, positionsY[i]);
          ctx.arc(positionsX[i], positionsY[i], radius, 0, TAU);
        }
        ctx.fill();
      }
    ctx.globalAlpha = 1;
  }
  function settleStill() {
    // reduced motion: let the field find its shape off screen, then hold it
    revealProgress = 1;
    buttons.forEach((button) => button.style.setProperty('--p', '1'));
    // Sample the resting bands directly instead of running 90 physics frames on the main thread.
    buildFlow();
    for (let i = 0; i < count; i++) {
      sampleFlow(positionsX[i], positionsY[i]);
      const phase = flowSample[0] * settings.bandCount;
      const distance = Math.abs(phase - Math.floor(phase) - 0.5) * 2;
      bandMask[i] =
        1 -
        smooth(settings.bandWidth * (1 - settings.bandSoft), settings.bandWidth + 1e-4, distance);
      disturbance[i] = 0;
      heat[i] = 0;
    }
    for (let i = 0; i < count; i++) visibility[i] = shown(i);
    draw();
  }
  function setMode(m, picked) {
    if (m === mode && !picked) return;
    mode = m;
    modeTime = 0;
    holdFor = picked ? pickedDuration : autoDuration;
    hand.ok = false;
    buttons.forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.mode === m));
      b.style.setProperty('--p', picked ? 1 : 0);
    });
    if (modes[m].burst && !motion.reduced) burst();
    if (motion.reduced && ready) settleStill();
  }
  onFrame(section, (dt) => {
    if (!ready || !started || motion.reduced) return;
    revealProgress = Math.min(1, revealProgress + dt / 2.2);
    modeTime += dt;
    if (modeTime > holdFor)
      setMode(
        buttons[(buttons.findIndex((b) => b.dataset.mode === mode) + 1) % buttons.length].dataset
          .mode,
      );
    if (holdFor === autoDuration)
      buttons
        .find((b) => b.dataset.mode === mode)
        .style.setProperty('--p', clamp01(modeTime / autoDuration).toFixed(3));
    step(dt);
    draw();
  });
  buttons.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode, true)));
  section.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !ready || motion.reduced) return;
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.on = true;
    if (e.target.closest('button, a')) {
      pen.ok = false;
      return;
    }
    stamp(pen.ok ? pen.x : pointer.x, pen.ok ? pen.y : pointer.y, pointer.x, pointer.y);
    pen.x = pointer.x;
    pen.y = pointer.y;
    pen.ok = true;
  });
  section.addEventListener('pointerleave', () => {
    pointer.on = false;
    pen.ok = false;
  });
  section.addEventListener('reveal', () => {
    started = true;
    setTimeout(measureSolids, 1000);
  });
  new ResizeObserver(() => {
    layout();
    if (motion.reduced && ready) settleStill();
  }).observe(canvas);
  onTheme.push(() => {
    buildPalette();
    if (ready) draw();
  });
  onStill.push(() => {
    if (ready) {
      started = true;
      settleStill();
    }
  });
  document.fonts.ready.then(measureSolids);
}
