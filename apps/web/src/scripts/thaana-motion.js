import { C } from './design-preview-curve.js';

// Shared, original Designing Veli lens, hover, touch, pin and keyboard motion.
const THAANA = {
  lens: 150, // pt, radius of the lens
  swell: 0.55, // letters at the lens centre grow by this much
  bloom: 4.2, // a bloomed letter's scale
  catch: 48, // pt, the pointer catches the nearest letter within this distance
  green: '#9AF366', // the painted letters' colour
  ease: 10, // response rate (1/s): higher = snappier
};
export function wireThaana(
  card,
  labels,
  letters,
  spacing,
  { add, wake, motionEnabled, svgPoint, scaleAbout },
) {
  const glyphs = letters.map((g) => ({
    ...g,
    s: 1,
    b: 0,
    pinned: false,
    fill: g.el.getAttribute('fill') || '#10100F',
    top: false,
  }));
  const noHover = matchMedia('(hover: none)');
  let pressed = false;
  let idleAfter = 0;
  // Only time spent visibly idle advances the sequence. The site-wide
  // Reduce motion control stops the loop and restores the complete still.
  let ambient = null,
    previous = null,
    elapsed = -0.7;
  function ambientProgress(dt, now) {
    if (
      !noHover.matches ||
      ptr ||
      hot ||
      pressed ||
      now < idleAfter ||
      glyphs.some((g) => g.pinned)
    ) {
      ambient = null;
      elapsed = -0.85;
      return 0;
    }
    elapsed += dt;
    if (elapsed < 0) return 0;
    if (!ambient) {
      const matrix = card.getScreenCTM();
      if (!matrix) return 0;
      // On a short phone the grid can extend below the viewport. Choose
      // an on-screen small letter, not a hidden one or the previous one.
      const candidates = glyphs.filter((g) => {
        if (g === previous) return false;
        const pt = new DOMPoint(...g.c).matrixTransform(matrix);
        return pt.y >= 24 && pt.y <= innerHeight - 24;
      });
      if (!candidates.length) {
        elapsed = -0.25;
        return 0;
      }
      ambient = previous = candidates[Math.floor(Math.random() * candidates.length)];
      elapsed = 0;
    }
    const rise = 0.72,
      hold = 0.42,
      fall = 0.86;
    const t = elapsed < rise ? elapsed / rise : 1 - Math.max(0, elapsed - rise - hold) / fall;
    if (t <= 0 && elapsed >= rise) {
      ambient = null;
      elapsed = -(0.8 + Math.random() * 0.65);
      return 0;
    }
    return t * t * (3 - 2 * t);
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, p) =>
    '#' +
    hex(a)
      .map((v, i) =>
        Math.round(v + (hex(b)[i] - v) * p)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  let ptr = null,
    hot = null;

  const toSvg = (event) => {
    if (!motionEnabled()) return null;
    const point = svgPoint(card, event);
    return point ? [point.x, point.y] : null;
  };
  const inCard = ([x, y]) => {
    const box = card.viewBox.baseVal;
    return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
  };
  const pick = (pt) => {
    let best = null,
      bd = THAANA.catch * spacing;
    for (const g of glyphs) {
      const d = Math.hypot(g.c[0] - pt[0], g.c[1] - pt[1]);
      if (d < bd) {
        bd = d;
        best = g;
      }
    }
    return best;
  };
  card.addEventListener('pointerdown', () => {
    pressed = true;
    wake();
  });
  card.addEventListener('pointermove', (e) => {
    const p = toSvg(e);
    if (!p) return;
    wake();
    ptr = inCard(p) ? p : null;
    hot = ptr && pick(ptr);
  });
  card.addEventListener('pointerleave', () => {
    wake();
    ptr = null;
    hot = null;
  });
  card.addEventListener('click', (e) => {
    const p = toSvg(e);
    if (!p || !inCard(p)) return;
    const g = pick(p);
    if (g) {
      g.pinned = !g.pinned;
      g.el.setAttribute('aria-pressed', String(g.pinned));
      wake();
    }
  });
  const releaseThaanaPointer = () => {
    pressed = false;
    idleAfter = performance.now() / 1000 + 1.2;
    ptr = hot = null;
    wake();
  };
  card.addEventListener('pointercancel', releaseThaanaPointer);
  card.addEventListener('pointerup', (event) => {
    pressed = false;
    if (event.pointerType !== 'mouse') releaseThaanaPointer();
  });
  setupThaanaKeyboard(card, glyphs, spacing, (g) => {
    ptr = g?.c ?? null;
    hot = g;
    wake();
  });
  let last = performance.now() / 1000;
  add(card, () => {
    const now = performance.now() / 1000,
      dt = Math.min(0.05, now - last);
    last = now;
    const k = 1 - Math.exp(-THAANA.ease * dt);
    const auto = ambientProgress(dt, now);
    for (const g of glyphs) {
      let ts = 1;
      if (ptr) {
        const d = Math.hypot(g.c[0] - ptr[0], g.c[1] - ptr[1]);
        const f = Math.max(0, 1 - d / (THAANA.lens * spacing));
        ts = 1 + THAANA.swell * f * f * (3 - 2 * f);
      }
      const tb = g === hot || g.pinned ? 1 : 0;
      g.b += (tb - g.b) * k;
      g.s += (ts - g.s) * k;
      const bloom = Math.max(C.settle(g.b), g === ambient ? auto : 0);
      const s = g.s * (1 + (THAANA.bloom - 1) * bloom);
      if (Math.abs(s - 1) < 0.002 && g.b < 0.002) {
        if (g.el.hasAttribute('transform')) {
          g.el.removeAttribute('transform');
          g.el.setAttribute('fill', g.fill);
        }
        continue;
      }
      g.el.setAttribute('transform', scaleAbout(g.c[0], g.c[1], s));
      g.el.setAttribute(
        'fill',
        mix(g.fill, THAANA.green, Math.max(Math.min(1, g.b * 1.4), g === ambient ? auto : 0)),
      );
      // a blooming letter is lifted above the others (and above the painted ones)
      if (g.b > 0.05 && !g.top && g.el !== document.activeElement) {
        labels.parentNode.insertBefore(g.el, labels);
        g.top = true;
      }
    }
  });
}

function setupThaanaKeyboard(art, glyphs, spacing, activate) {
  // The ink scales up to sixfold. Keep keyboard focus on its original cell,
  // on a separate noninteractive layer rather than an outline on the ink.
  const ring = document.createElementNS(art.namespaceURI, 'rect');
  const side = 68 * spacing;
  ring.setAttribute('class', 'design-thaana-focus');
  ring.setAttribute('width', side);
  ring.setAttribute('height', side);
  ring.setAttribute('rx', 6 * spacing);
  ring.setAttribute('aria-hidden', 'true');
  art.append(ring);
  art.setAttribute('role', 'group');
  art.setAttribute('aria-label', 'Interactive Thaana letters');
  art.setAttribute('aria-describedby', 'thaana-preview-instructions');
  glyphs.forEach((g, i) => {
    const el = g.el;
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', i === 0 ? '0' : '-1');
    el.setAttribute('aria-label', `Pin letter ${g.letter}`);
    el.setAttribute('aria-pressed', 'false');
    el.addEventListener('focus', () => {
      ring.setAttribute('x', g.c[0] - side / 2);
      ring.setAttribute('y', g.c[1] - side / 2);
      if (el.matches(':focus-visible')) activate(g);
    });
    el.addEventListener('blur', () => activate(null));
    el.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        g.pinned = !g.pinned;
        el.setAttribute('aria-pressed', String(g.pinned));
        activate(g);
      }
      const direction = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }[event.key];
      if (!direction) return;
      event.preventDefault();
      let best = null,
        score = Infinity;
      for (const other of glyphs) {
        const dx = other.c[0] - g.c[0],
          dy = other.c[1] - g.c[1];
        const along = dx * direction[0] + dy * direction[1];
        const across = Math.abs(dx * direction[1] - dy * direction[0]);
        const distance = Math.hypot(dx, dy) + across * 2;
        if (along > 1 && distance < score) {
          best = other;
          score = distance;
        }
      }
      if (best) {
        el.setAttribute('tabindex', '-1');
        best.el.setAttribute('tabindex', '0');
        best.el.focus();
      }
    });
  });
}
