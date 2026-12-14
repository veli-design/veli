import {
  clamp,
  clamp01,
  lerp,
  smooth,
  easeOutCubic,
  easeInOutCubic,
  mulberry32,
  mixHex,
  hexRgb,
} from './design-math.js';
import { NF_DOTS, LY_RINGS, CR_TEXTURE, CT_LOGO } from './design-artwork.js';
import { initDigitalSand } from './design-sand.js';

const portrait = matchMedia('(max-width:1100px)');
function createGroove() {
  const cellSize = 6,
    radius = 15,
    decayTime = 0.9;
  let grid = new Float32Array(0),
    columns = 0,
    rows = 0,
    strength = 0;

  function stamp(x0, y0, x1, y1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3));
    for (let s = 0; s <= n; s++) {
      const x = lerp(x0, x1, s / n),
        y = lerp(y0, y1, s / n);
      const ax = Math.max(0, Math.floor((x - radius) / cellSize)),
        bx = Math.min(columns - 1, Math.ceil((x + radius) / cellSize));
      const ay = Math.max(0, Math.floor((y - radius) / cellSize)),
        by = Math.min(rows - 1, Math.ceil((y + radius) / cellSize));
      for (let cy = ay; cy <= by; cy++)
        for (let cx = ax; cx <= bx; cx++) {
          const d = Math.hypot(cx * cellSize - x, cy * cellSize - y);
          if (d >= radius) continue;
          const v = 1 - (d / radius) ** 2,
            c = cy * columns + cx;
          if (v > grid[c]) grid[c] = v;
        }
    }
    strength = 1;
  }
  const offset = [0, 0];
  function groovePush(x, y) {
    // how far a grain at (x, y) is eased out of the groove
    offset[0] = offset[1] = 0;
    if (strength < 0.03) return offset;
    const fx = clamp(x / cellSize, 0, columns - 1.001),
      fy = clamp(y / cellSize, 0, rows - 1.001),
      ix = fx | 0,
      iy = fy | 0,
      tx = fx - ix,
      ty = fy - iy,
      c = iy * columns + ix;
    const g00 = grid[c],
      g10 = grid[c + 1],
      g01 = grid[c + columns],
      g11 = grid[c + columns + 1];
    const g = (g00 * (1 - tx) + g10 * tx) * (1 - ty) + (g01 * (1 - tx) + g11 * tx) * ty;
    if (g < 0.03) return offset;
    const gx = (g10 - g00) * (1 - ty) + (g11 - g01) * ty,
      gy = (g01 - g00) * (1 - tx) + (g11 - g10) * tx,
      gl = Math.hypot(gx, gy);
    if (gl < 1e-5) return offset;
    const push = g * radius * 0.9;
    offset[0] = (-gx / gl) * push;
    offset[1] = (-gy / gl) * push;
    return offset;
  }

  return {
    stamp,
    push: groovePush,
    resize(width, height) {
      columns = Math.ceil(width / cellSize) + 2;
      rows = Math.ceil(height / cellSize) + 2;
      grid = new Float32Array(columns * rows);
      strength = 0;
    },
    fade(dt) {
      if (strength <= 0.01) return false;
      const decay = Math.exp(-dt / decayTime);
      for (let i = 0; i < grid.length; i++) grid[i] *= decay;
      strength *= decay;
      return true;
    },
  };
}

export function initDesignPreviews(runtime) {
  initDigitalSand(runtime);
  initStatement(runtime);
  initForces(runtime);
  initResponse(runtime);
  initLayers(runtime);
  initCrystalline(runtime);
  initThaana(runtime);
  initMark(runtime);
  const movement = document.querySelector('.movement');
  runtime.observe(movement, (visible) =>
    movement.classList.toggle('play', visible && !runtime.motion.reduced),
  );
}

function initStatement({ motion, anim, EASE_OUT }) {
  const section = document.querySelector('.statement');
  if (!section) return;
  const words = [...section.querySelectorAll('.design-word')],
    mid = (words.length - 1) / 2;
  section.addEventListener('reveal', () => {
    if (motion.reduced) return;
    words.forEach((w, i) =>
      anim(
        w,
        [
          { opacity: 0, transform: `translateX(${(i - mid) * 64}px)`, filter: 'blur(6px)' },
          { opacity: 1, transform: 'none', filter: 'blur(0)' },
        ],
        { duration: 1600, delay: 120 + Math.abs(i - mid) * 60, easing: EASE_OUT },
      ),
    );
  });
}

function initForces({ motion, onFrame, onTheme, onStill, isDark, cssVar }) {
  const section = document.querySelector('.forces');
  if (!section) return;
  const card = section.querySelector('.forces-card'),
    canvas = card.querySelector('.forces-field'),
    ctx = canvas.getContext('2d');
  const buttons = [...section.querySelectorAll('.forces-btn')],
    minis = [...section.querySelectorAll('.forces-mini i')];
  const forces = ['reef', 'ocean', 'wind'],
    fieldWidth = 1352,
    fieldHeight = 496,
    radius = 1.5;
  const tints = { reef: '#fc96fd', ocean: '#008bff', wind: '#49ddb9' };

  // positions packed 4 base64 chars per dot: 11 bits x, 9 bits y, both +4 (Figma card space)
  const patterns = {};
  // the reef group covers x 139–1194 of the card, so it's mirrored at both edges to fill the rest seamlessly
  const REEF_EDGES = [139, 1194];
  for (const f of forces) {
    const b = atob(NF_DOTS[f]),
      pts = [];
    for (let i = 0; i < b.length; i += 3) {
      const v = (b.charCodeAt(i) << 16) | (b.charCodeAt(i + 1) << 8) | b.charCodeAt(i + 2);
      pts.push([(v >> 9) - 4, (v & 511) - 4]);
    }
    if (f === 'reef')
      for (const [x, y] of pts.slice())
        for (const e of REEF_EDGES) {
          const mx = 2 * e - x;
          if (
            Math.abs(x - e) > 3 &&
            mx > -4 &&
            mx < fieldWidth + 4 &&
            (mx < REEF_EDGES[0] || mx > REEF_EDGES[1])
          )
            pts.push([mx, y]);
        }
    const n = pts.length,
      xs = new Float32Array(n),
      ys = new Float32Array(n),
      ph = new Float32Array(n);
    pts.forEach(([x, y], i) => {
      xs[i] = x;
      ys[i] = y;
      ph[i] = (((x * 12.9898 + y * 78.233) % 6.2832) + 6.2832) % 6.2832;
    });
    patterns[f] = { n, xs, ys, ph, a: f === 'ocean' ? 1 : 0, t0: 0 };
  }
  let width = 0,
    height = 0,
    dpr = 1,
    k = 1,
    ox = 0,
    oy = 0,
    t = 0,
    force = 'ocean',
    started = false,
    grey = '#b9bcb6';
  let palettes = {};
  const pointer = { x: 0, y: 0, on: false, a: 0 };
  // drawing in the sand, as in Digital sand: the cursor presses a groove, grains ease to its sides, and it's gone in ~3s
  const groove = createGroove();
  const pen = { x: 0, y: 0, ok: false };
  function layout() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 10) return;
    width = r.width;
    height = r.height;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    k = Math.max(width / fieldWidth, height / fieldHeight);
    ox = (width - fieldWidth * k) / 2;
    oy = (height - fieldHeight * k) / 2; // cover the card, as Figma's frame does
    groove.resize(width, height);
    palette();
  }
  function palette() {
    grey = cssVar('--forces-dot');
    for (const f of forces)
      palettes[f] = [0, 1, 2, 3].map((j) =>
        mixHex(grey, tints[f], (j / 3) * (isDark() ? 0.9 : 0.8)),
      );
  }
  // the gentle motion inside each pattern: ocean swells, wind gusts along its streaks, reef sways from the floor
  function offset(f, x, y, ph) {
    if (motion.reduced) return [0, 0];
    if (f === 'ocean') return [0, Math.sin(t * 0.9 - x * 0.011 + y * 0.004) * 1.6];
    if (f === 'wind')
      return [Math.sin(t * 1.1 - x * 0.009 + y * 0.02) * 2.2, Math.sin(t * 0.7 + ph) * 0.4];
    return [Math.sin(t * 0.7 + y * 0.03 + x * 0.002) * 1.3 * (1 - y / fieldHeight), 0];
  }
  const maxPoints = Math.max(...forces.map((f) => patterns[f].n)),
    drawX = new Float32Array(maxPoints),
    drawY = new Float32Array(maxPoints),
    batches = new Int8Array(maxPoints);
  function draw() {
    if (!width || !height) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const TAU = Math.PI * 2,
      cx = width / 2,
      cy = height / 2;
    for (const f of forces) {
      const pattern = patterns[f],
        isOn = f === force;
      if (pattern.a <= 0.002 && !isOn) continue;
      // a pattern arrives as a ripple out from the buttons in the middle; one that's leaving just fades
      const front = isOn && !motion.reduced ? (t - pattern.t0) * 900 : 1e9;
      for (let i = 0; i < pattern.n; i++) {
        const fx = pattern.xs[i],
          fy = pattern.ys[i],
          x = ox + fx * k,
          y = oy + fy * k,
          d = Math.hypot(x - cx, y - cy);
        let a = Math.min(pattern.a, smooth(d - 40, d + 120, front));
        if (!motion.reduced) a *= 0.82 + 0.18 * Math.sin(t * 1.2 + pattern.ph[i]); // a faint shimmer, grain by grain
        if (a < 0.05) {
          batches[i] = -1;
          continue;
        }
        let h = 0;
        if (isOn && pointer.a > 0.01) {
          const dp = Math.hypot(x - pointer.x, y - pointer.y);
          if (dp < 120) h = Math.max(h, pointer.a * (1 - dp / 120) ** 1.5);
        }
        const [dx, dy] = offset(f, fx, fy, pattern.ph[i]),
          gp = groove.push(x, y);
        drawX[i] = x + dx + gp[0];
        drawY[i] = y + dy + gp[1];
        batches[i] = Math.min(3, Math.round(h * 3)) * 4 + Math.min(4, Math.ceil(a * 4)) - 1;
      }
      for (let bk = 0; bk < 16; bk++) {
        ctx.fillStyle = palettes[f][bk >> 2];
        ctx.globalAlpha = ((bk & 3) + 1) / 4;
        ctx.beginPath();
        let any = false;
        for (let i = 0; i < pattern.n; i++)
          if (batches[i] === bk) {
            ctx.moveTo(drawX[i] + radius, drawY[i]);
            ctx.arc(drawX[i], drawY[i], radius, 0, TAU);
            any = true;
          }
        if (any) ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  function setForce(f) {
    if (f === force) return;
    force = f;
    patterns[f].t0 = t;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.force === f)));
    minis.forEach((m) => m.classList.toggle('on', m.dataset.force === f));
    if (motion.reduced) {
      for (const g of forces) patterns[g].a = g === f ? 1 : 0;
      draw();
    }
  }
  onFrame(card, (dt) => {
    if (!started || !width || motion.reduced) return;
    t += dt;
    const kf = 1 - Math.exp(-dt / 0.35);
    for (const f of forces) patterns[f].a += ((f === force ? 1 : 0) - patterns[f].a) * kf;
    pointer.a += ((pointer.on ? 1 : 0) - pointer.a) * (1 - Math.exp(-dt / 0.25));
    groove.fade(dt);
    draw();
  });
  // hover, focus or tap a force to show its pattern (in grey); colour only appears around the cursor over the dots
  buttons.forEach((b) => {
    const on = () => setForce(b.dataset.force);
    b.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') on();
    });
    b.addEventListener('focus', on);
    b.addEventListener('click', on);
  });
  card.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.on = !e.target.closest('.forces-pill');
    if (!pointer.on || motion.reduced || !width) {
      pen.ok = false;
      return;
    }
    groove.stamp(pen.ok ? pen.x : pointer.x, pen.ok ? pen.y : pointer.y, pointer.x, pointer.y);
    pen.x = pointer.x;
    pen.y = pointer.y;
    pen.ok = true;
  });
  card.addEventListener('pointerleave', () => {
    pointer.on = false;
    pen.ok = false;
  });
  section.addEventListener('reveal', () => {
    started = true;
    patterns[force].t0 = t;
  });
  new ResizeObserver(() => {
    layout();
    draw();
  }).observe(card);
  onTheme.push(() => {
    palette();
    draw();
  });
  onStill.push(() => {
    started = true;
    groove.resize(width, height);
    pointer.a = 0;
    for (const g of forces) patterns[g].a = g === force ? 1 : 0;
    draw();
  });
  minis.forEach((m) => m.classList.toggle('on', m.dataset.force === force));
}

function initResponse({ motion, anim, EASE_OUT }) {
  const section = document.querySelector('.responds');
  if (!section) return;
  const parts = [...section.querySelectorAll('.responds-w, .responds-dot')];
  section.addEventListener('reveal', () => {
    if (motion.reduced) return;
    parts.forEach((el, i) =>
      anim(
        el,
        el.classList.contains('responds-dot')
          ? [
              { opacity: 0, transform: 'scale(0)' },
              { opacity: 1, transform: 'scale(1.6)', offset: 0.6 },
              { opacity: 1, transform: 'scale(1)' },
            ]
          : [
              { opacity: 0, transform: 'translateY(16px)', filter: 'blur(4px)' },
              { opacity: 1, transform: 'none', filter: 'blur(0)' },
            ],
        {
          duration: el.classList.contains('responds-dot') ? 500 : 900,
          delay: 250 + i * 160,
          easing: EASE_OUT,
        },
      ),
    );
  });
}

function initLayers({ motion, onFrame, onStill, anim, EASE_OUT }) {
  const section = document.querySelector('.layers');
  if (!section) return;
  const stage = section.querySelector('.layers-stage'),
    canvas = stage.querySelector('.layers-dots'),
    ctx = canvas.getContext('2d');
  const parts = [...stage.querySelectorAll('.layers-part')];
  const order = ['veli', 'coral', 'reef', 'islands', 'atolls'],
    viewLeft = 80,
    viewWidth = 1352,
    axis = 410,
    stagger = 0.45;

  const hexA = (h, a) => {
    const [r, g, b] = hexRgb(h);
    return `rgba(${r},${g},${b},${a.toFixed(3)})`;
  };
  // each dot's colour, from its ring's gradient; Figma's white stops read as transparent so they also work on dark
  function colourAt(stops, t) {
    let k = 0;
    while (k < stops.length - 1 && stops[k + 1][0] < t) k++;
    const [o0, c0] = stops[k],
      [o1, c1] = stops[Math.min(k + 1, stops.length - 1)];
    const f = o1 > o0 ? clamp01((t - o0) / (o1 - o0)) : 0;
    if (t <= stops[0][0]) return c0 ? hexA(c0, 1) : 'rgba(0,0,0,0)';
    if (!c0) return hexA(c1, f);
    return mixHex(c0, c1 || c0, f);
  }
  const random = mulberry32(5);
  const dots = [];
  order.forEach((k, li) => {
    const ring = LY_RINGS[k];
    for (const [x, y, t] of ring.dots) {
      const a = random() * Math.PI * 2,
        ox = x - 274,
        oy = y - axis,
        d = Math.hypot(ox, oy) || 1;
      dots.push({
        x,
        y,
        li,
        c: colourAt(ring.stops, t),
        ripple: li * stagger + 0.15 + Math.abs(y - axis) / 900, // from the icon on the axis, up and down the arc
        sx: (ox / d) * 0.6 + Math.cos(a) * 0.8,
        sy: (oy / d) * 0.6 + Math.sin(a) * 0.8 - 0.35,
        sd: 60 + random() * 180,
        sr: random(),
      });
    }
  });
  let width = 0,
    height = 0,
    k = 1,
    dpr = 1,
    t0 = -1,
    out = 0,
    lastOut = -1,
    need = true;
  function layout() {
    const r = stage.getBoundingClientRect();
    if (r.width < 10) return;
    width = r.width;
    height = r.height;
    k = portrait.matches ? 138 / 223 : width / viewWidth;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    need = true;
  }
  function draw(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!motion.reduced && t0 === -1) return false;
    const t = motion.reduced || t0 === null ? 99 : (now - t0) / 1000,
      rr = 2.5 * k; // nothing until the intro starts
    for (const d of dots) {
      const e = motion.reduced ? 1 : clamp01((t - d.ripple) / 0.5);
      if (e <= 0) continue;
      const p = motion.reduced ? 0 : clamp01(out * 1.5 - d.sr * 0.5),
        q = p * p;
      const a = (1 - p) * Math.min(1, e * 1.4);
      if (a <= 0.01) continue;
      // Rotate the orbit coordinates around the first icon for the vertical mobile diagram.
      const dx = d.x + d.sx * d.sd * q,
        dy = d.y + d.sy * d.sd * q;
      const x = portrait.matches ? width / 2 + (dy - axis) * k : (dx - viewLeft) * k;
      const y = portrait.matches ? 38 + (dx - 274) * k : dy * k;
      const s = e < 1 ? easeOutCubic(e) * (1 + 0.5 * Math.sin(e * Math.PI)) : 1; // each dot swells a touch as it lands
      ctx.globalAlpha = a;
      ctx.fillStyle = d.c;
      ctx.beginPath();
      ctx.arc(x, y, rr * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return t < order.length * stagger + 1.4; // still rippling in
  }
  function intro() {
    if (motion.reduced) {
      t0 = null;
      return;
    }
    t0 = performance.now();
    order.forEach((key, i) => {
      stage.querySelectorAll(`.layers-part[data-layer="${key}"]`).forEach((el) => {
        const icon = el.classList.contains('layers-icon');
        anim(
          el,
          icon
            ? [
                { opacity: 0, transform: 'scale(0.6)' },
                { opacity: 1, transform: 'scale(1.06)', offset: 0.65 },
                { opacity: 1, transform: 'scale(1)' },
              ]
            : [
                { opacity: 0, transform: 'translateX(-8px)' },
                { opacity: 1, transform: 'none' },
              ],
          {
            duration: icon ? 700 : 600,
            delay: (i * stagger + (icon ? 0 : 0.2)) * 1000,
            easing: EASE_OUT,
            fill: 'backwards',
          },
        );
      });
    });
  }
  // scrolling on: the diagram holds until about 30% of it has left the top of the screen, then scatters over the next 40%
  function outro() {
    const r = stage.getBoundingClientRect();
    return motion.reduced ? 0 : clamp01((-r.top - r.height * 0.3) / (r.height * 0.4));
  }
  onFrame(stage, () => {
    if (!width) return;
    out = outro();
    const fade = 1 - smooth(0.25, 0.85, out);
    if (Math.abs(out - lastOut) > 0.001) {
      parts.forEach((el) => {
        el.style.opacity = fade < 1 ? fade.toFixed(3) : '';
        el.style.transform =
          out > 0
            ? `translateY(${(-18 * out).toFixed(1)}px) scale(${(1 - 0.04 * out).toFixed(3)})`
            : '';
      });
      need = true;
      lastOut = out;
    }
    if (need || (t0 !== null && draw.rippling)) {
      draw.rippling = draw(performance.now());
      need = false;
    }
  });
  section.addEventListener('reveal', () => {
    intro();
    need = true;
  });
  new ResizeObserver(() => {
    layout();
    draw(performance.now());
  }).observe(stage);
  onStill.push(() => {
    t0 = null;
    lastOut = -1;
    out = 0;
    parts.forEach((el) => {
      el.style.opacity = '';
      el.style.transform = '';
    });
    draw(performance.now());
  });
}

function initCrystalline({ motion, onFrame, onStill, observe, anim, EASE_OUT, EASE_IN_OUT }) {
  const section = document.querySelector('.crystalline');
  if (!section) return;
  const stage = section.querySelector('.cr-stage'),
    canvas = section.querySelector('.cr-texture'),
    ctx = canvas.getContext('2d');
  const tags = [...section.querySelectorAll('.cr-tags button')],
    layer = (k) => stage.querySelector(`.cr-layer[data-layer="${k}"]`);

  const width = 355.56,
    height = 373.1,
    radius = 1.45,
    random = mulberry32(9);
  const dots = CR_TEXTURE.map(([x, y]) => ({
    x,
    y,
    ph: random() * Math.PI * 2,
    sp: 0.6 + random() * 0.8,
    d: Math.hypot(x - 178, y - 230),
  }));
  let dpr = 1,
    t = 0,
    t0 = -1;
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  // texture: each grain glints in its own time, and the field surfaces from the glow outward
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#7ffb6d';
    const front = motion.reduced ? 1e9 : t0 < 0 ? -1 : (t - t0) * 260;
    for (const d of dots) {
      const e = clamp01((front - d.d) / 80);
      if (e <= 0) continue;
      ctx.globalAlpha = e * (motion.reduced ? 1 : 0.62 + 0.38 * Math.sin(t * d.sp + d.ph));
      ctx.beginPath();
      ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const order = ['light', 'texture', 'motion'],
    autoDuration = 3600,
    pickedDuration = 9000;
  // one at a time: light, then texture, then motion, each on its own with its tag lit, round and round.
  // Each layer plays its entrance whenever its turn comes; pick a tag to jump to it (and hold it a while).
  let current = -1,
    remaining = 0;
  function enter(k) {
    const plane = layer(k);
    if (k === 'light')
      anim(
        plane,
        [
          { opacity: 0, transform: 'scale(0.6)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 1400, easing: EASE_OUT, fill: 'backwards' },
      );
    if (k === 'texture') t0 = t;
    if (k === 'motion') {
      plane.querySelectorAll('.cr-curve').forEach((c) =>
        anim(c, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], {
          duration: 1100,
          easing: EASE_IN_OUT,
          fill: 'backwards',
        }),
      );
      plane.querySelectorAll('.cr-dot').forEach((d) =>
        anim(
          d,
          [
            { opacity: 0, transform: 'scale(0)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 450,
            delay: (parseFloat(d.style.getPropertyValue('--d')) / 2.4) * 1000,
            easing: EASE_OUT,
            fill: 'backwards',
          },
        ),
      );
      plane.querySelectorAll('.cr-knob, .cr-hand-l, .cr-line-r').forEach((h, j) =>
        anim(
          h,
          [
            { opacity: 0, transform: 'scale(0.4)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 600, delay: 700 + j * 120, easing: EASE_OUT, fill: 'backwards' },
        ),
      );
    }
  }
  function show(i, hold) {
    remaining = hold ? pickedDuration : autoDuration;
    if (i !== current) {
      current = i;
      order.forEach((k, j) => {
        const plane = layer(k);
        plane.classList.toggle('on', j === i);
        plane.setAttribute('aria-hidden', String(j !== i));
      });
      tags.forEach((b, j) => {
        b.classList.toggle('on', j === i);
        b.setAttribute('aria-pressed', String(j === i));
      });
      if (!motion.reduced) enter(order[i]);
      if (order[i] === 'texture' && motion.reduced) {
        t = 2;
        t0 = 0;
        draw();
      }
    }
  }
  size();
  stage.classList.add('cycling');
  observe(stage, (visible) => {
    section.classList.toggle('live', visible && !motion.reduced);
    if (visible && current < 0) show(0);
  });
  onFrame(stage, (dt) => {
    if (current < 0) return;
    if (order[current] === 'texture') {
      t += dt;
      draw();
    }
    remaining -= dt * 1000;
    if (remaining <= 0) show((current + 1) % order.length);
  });
  tags.forEach((button, index) => button.addEventListener('click', () => show(index, true)));
  onStill.push(() => {
    if (current < 0) show(0);
    if (order[current] === 'texture') {
      t = 2;
      t0 = 0;
      draw();
    }
  });
}

function initThaana({ motion, onFrame, onStill, anim, EASE_OUT }) {
  const section = document.querySelector('.thaana');
  if (!section) return;
  const grey = [...section.querySelectorAll('.th-l')],
    green = [...section.querySelectorAll('.th-g')];

  const at = (el) => +getComputedStyle(el).getPropertyValue('--x'),
    row = (el) => +getComputedStyle(el).getPropertyValue('--y');

  let next = 2.6;
  onFrame(section, (dt) => {
    next -= dt;
    if (next > 0) return;
    next = 0.9 + Math.random() * 1.4;
    const visibleLetters = grey.filter((el) => el.getClientRects().length);
    const letter = visibleLetters[Math.floor(Math.random() * visibleLetters.length)];
    if (!letter) return;
    letter.classList.add('lit');
    setTimeout(() => letter.classList.remove('lit'), 1600);
  });
  onStill.push(() => grey.forEach((el) => el.classList.remove('lit')));
  section.addEventListener('reveal', () => {
    if (motion.reduced) return;
    grey.forEach((el) =>
      anim(
        el,
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        {
          duration: 700,
          delay: 150 + ((1440 - at(el)) / 1440) * 1300 + (row(el) / 591) * 220,
          easing: EASE_OUT,
          fill: 'backwards',
        },
      ),
    );
    green.forEach((el, i) =>
      anim(
        el,
        [
          { opacity: 0, transform: 'scale(0.3) rotate(-8deg)' },
          { opacity: 1, transform: 'scale(1.12)', offset: 0.6 },
          { opacity: 1, transform: 'none' },
        ],
        {
          duration: 800,
          delay: 1500 + ((1440 - at(el)) / 1440) * 500 + i * 60,
          easing: EASE_OUT,
          fill: 'backwards',
        },
      ),
    );
    const w = section.querySelector('.th-word');
    if (w)
      anim(
        w,
        [
          { opacity: 0, transform: 'translateX(12px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 900, delay: 1300, easing: EASE_OUT, fill: 'backwards' },
      );
  });
}

function initMark({ motion, onFrame, onStill, observe }) {
  const section = document.querySelector('.closing');
  if (!section) return;
  const panel = section.querySelector('.closing-panel'),
    canvas = section.querySelector('.closing-logo'),
    ctx = canvas.getContext('2d');
  const panelWidth = 573,
    panelHeight = 439,
    radius = 1.47,
    random = mulberry32(21);
  const b = atob(CT_LOGO),
    grains = [],
    centerX = 287,
    centerY = 209; // centre of the mark in the panel
  for (let i = 0; i < b.length; i += 3) {
    const v = (b.charCodeAt(i) << 16) | (b.charCodeAt(i + 1) << 8) | b.charCodeAt(i + 2),
      x = v >> 10,
      y = v & 1023;
    // each grain starts further out along its own line from the mark's centre (with a slight swirl), so the sand
    // gathers inward without crossing paths
    const dx = x - centerX,
      dy = y - centerY,
      s = 1.7 + random() * 0.9,
      sw = (random() - 0.5) * 0.35,
      c = Math.cos(sw),
      sn = Math.sin(sw);
    grains.push({
      x,
      y,
      sx: centerX + (dx * c - dy * sn) * s + (random() - 0.5) * 24,
      sy: centerY + (dx * sn + dy * c) * s + (random() - 0.5) * 24,
      d: (Math.hypot(dx, dy) / 260) * 0.9 + random() * 0.35,
    });
  }
  let width = 0,
    height = 0,
    k = 1,
    ox = 0,
    oy = 0,
    dpr = 1,
    t = 0,
    t0 = -1;
  // drawing in the sand, as elsewhere on the page: a groove the grains ease out of, smoothed over in ~3s
  const groove = createGroove();
  const pen = { x: 0, y: 0, ok: false };
  function layout() {
    const r = panel.getBoundingClientRect();
    if (r.width < 10) return;
    width = r.width;
    height = r.height;
    k = Math.min(width / panelWidth, height / panelHeight);
    ox = (width - panelWidth * k) / 2;
    oy = (height - panelHeight * k) / 2;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    groove.resize(width, height);
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#9af366';
    const tt = motion.reduced ? 99 : t0 < 0 ? -1 : t - t0;
    for (const d of grains) {
      const e = easeInOutCubic(clamp01((tt - d.d) / 2.4));
      if (e <= 0 && tt < 0) continue;
      let x = ox + lerp(d.sx, d.x, e) * k,
        y = oy + lerp(d.sy, d.y, e) * k;
      const [dx, dy] = groove.push(x, y);
      x += dx;
      y += dy;
      ctx.globalAlpha = 0.25 + 0.75 * e; // the scattered sand is faint, and firms up as it settles
      ctx.beginPath();
      ctx.arc(x, y, radius * k, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  onFrame(panel, (dt) => {
    if (!width || motion.reduced || t0 < 0) return;
    t += dt;
    const gathering = t - t0 < 4.2;
    const drawing = groove.fade(dt);
    if (gathering || drawing || needsRestFrame) {
      draw();
      needsRestFrame = drawing;
    }
  });
  let needsRestFrame = true;
  observe(panel, (visible) => {
    if (visible && t0 < 0) t0 = t;
  });
  panel.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || motion.reduced) return;
    const r = panel.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    groove.stamp(pen.ok ? pen.x : x, pen.ok ? pen.y : y, x, y);
    pen.x = x;
    pen.y = y;
    pen.ok = true;
  });
  panel.addEventListener('pointerleave', () => {
    pen.ok = false;
  });
  new ResizeObserver(() => {
    layout();
    draw();
  }).observe(panel);
  onStill.push(() => {
    t = 5;
    t0 = 0;
    groove.resize(width, height);
    draw();
  });
}
