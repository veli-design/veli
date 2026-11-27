import { homeMotionSettings } from './home-motion-settings.js';
// Motion adapted from Basim's veli-home-v2.html (PD-1326 / PD-1391).
// SVG layers, easing, and timings stay aligned with that reference.
// Settings are source constants; the prototype's tuning UI and storage are omitted.
import { initHomeStipple } from './home-stipple.js';
import { FD_TYPE_DV, FD_TYPE_EN } from './home-type-paths.js';

export function initHomeExperience() {
  const home = document.querySelector('.marketing-home');
  if (!home || home.dataset.motionInitialized) return;
  home.dataset.motionInitialized = 'true';
  const html = document.documentElement;
  const S = {};
  function defineDefaults(values) {
    Object.assign(S, values);
  }
  const FRAME = [],
    ONBOOT = [],
    ONINTRO = [],
    ONLOW = [];
  let LOW =
    html.dataset.reducedMotion === 'true' ||
    (html.dataset.reducedMotion === undefined &&
      matchMedia('(prefers-reduced-motion: reduce)').matches);
  const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
  const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const REVEAL = { active: !LOW, r: 0, cx: 0, cy: 0, feather: 260 };
  const hero = initHomeStipple(REVEAL);
  function finishAllMotion() {
    for (const animation of liveAnims.splice(0)) {
      try {
        animation.finish();
      } catch {
        /* Animation may already be cancelled. */
      }
    }
    REVEAL.active = false;
    intro.fieldStart = -1;
    intro.done = true;
    html.classList.remove('home-intro');
    document.querySelectorAll('[data-reveal]').forEach((group) => group.classList.add('revealed'));
    document.querySelectorAll('[data-cta]').forEach((cta) => cta.classList.add('played'));
    ONLOW.forEach((finish) => finish());
    hero?.wake();
  }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const clamp01 = (v) => clamp(v, 0, 1);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const liveAnims = [];
  function anim(el, frames, opts) {
    const a = el.animate(frames, Object.assign({ fill: 'both' }, opts));
    liveAnims.push(a);
    a.finished
      .then(() => {
        const k = liveAnims.indexOf(a);
        if (k >= 0) liveAnims.splice(k, 1);
      })
      .catch(() => {});
    return a;
  }
  const intro = { fieldStart: -1, fieldDur: 2, done: false };
  function introTimes() {
    const k = (1 / Math.max(0.25, S.introSpeed)) * (innerWidth <= 900 ? 0.6 : 1);
    if (document.querySelector('.hero-logo'))
      return {
        draw: 0.3 * k,
        drawDur: 1.3 * k,
        drawStagger: 0.045 * k,
        fill: 1.45 * k,
        fillDur: 0.8 * k,
        field: 1.5 * k,
        fieldDur: 2.2 * k,
        content: 2.0 * k,
        stagger: 0.08 * k,
        itemDur: 0.8 * k,
      };
    return {
      field: 0.1 * k,
      fieldDur: 1.8 * k,
      content: 0.15 * k,
      stagger: 0.09 * k,
      itemDur: 0.85 * k,
    };
  }
  function playIntro() {
    for (const a of liveAnims.splice(0)) {
      try {
        a.cancel();
      } catch {
        /* An animation can be cancelled by page navigation. */
      }
    }
    const T = introTimes();
    ONINTRO.forEach((f) => f(T));
    if (LOW) {
      finishAllMotion();
      return;
    }
    if (window.scrollY > 40) {
      // Restoring a scrolled page skips the opening sequence, while later
      // sections still reveal and play when they enter the viewport.
      REVEAL.active = false;
      intro.done = true;
      html.classList.remove('home-intro');
      document.querySelectorAll('[data-reveal]').forEach((group) => {
        if (inView(group)) revealGroup(group);
      });
      return;
    }
    html.classList.add('home-intro');
    intro.done = false;
    document.querySelectorAll('.hero-logo path').forEach((p, i) => {
      anim(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: T.drawDur * 1000,
        delay: (T.draw + i * T.drawStagger) * 1000,
        easing: EASE_IN_OUT,
      });
      anim(
        p,
        [
          { fillOpacity: 0, strokeOpacity: 1 },
          { fillOpacity: 1, strokeOpacity: 0 },
        ],
        {
          duration: T.fillDur * 1000,
          delay: (T.fill + i * T.drawStagger * 0.6) * 1000,
          easing: 'cubic-bezier(0.33, 1, 0.68, 1)',
        },
      );
    });
    if (typeof REVEAL !== 'undefined') {
      REVEAL.active = true;
      REVEAL.r = 0;
    }
    intro.fieldStart = performance.now() + T.field * 1000;
    intro.fieldDur = T.fieldDur;
    const items = [...document.querySelectorAll('[data-intro]')];
    items.forEach((el, i) =>
      anim(
        el,
        [
          { opacity: 0, transform: 'translateY(14px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: T.itemDur * 1000, delay: (T.content + i * T.stagger) * 1000, easing: EASE_OUT },
      ),
    );
    setTimeout(
      () => {
        intro.done = true;
        html.classList.remove('home-intro');
        document.querySelectorAll('[data-reveal]').forEach((g) => {
          if (inView(g)) revealGroup(g);
        });
      },
      (T.content + items.length * T.stagger) * 1000,
    );
  }
  function updateReveal(now) {
    if (typeof REVEAL === 'undefined' || !REVEAL.active) return;
    const logo = document.querySelector('.hero-logo, [data-reveal-origin]');
    if (logo) {
      const r = logo.getBoundingClientRect();
      REVEAL.cx = r.left + r.width * (logo.classList.contains('hero-logo') ? 0.22 : 0.5);
      REVEAL.cy = r.top + r.height / 2;
    }
    if (intro.fieldStart < 0 || now < intro.fieldStart) {
      REVEAL.r = 0;
      return;
    }
    const t = clamp01((now - intro.fieldStart) / (intro.fieldDur * 1000));
    REVEAL.r = easeOutCubic(t) * (Math.hypot(innerWidth, innerHeight) + REVEAL.feather * 2);
    if (t >= 1) {
      REVEAL.active = false;
      intro.fieldStart = -1;
    }
  }
  function inView(el) {
    const r = el.getBoundingClientRect();
    return r.top < innerHeight * 0.92 && r.bottom > 0;
  }
  function revealGroup(g) {
    if (g.classList.contains('revealed')) return;
    g.classList.add('revealed');
    g.dispatchEvent(new CustomEvent('reveal'));
    if (LOW) return;
    const items = [
      ...(g.hasAttribute('data-reveal-item') ? [g] : []),
      ...g.querySelectorAll('[data-reveal-item]'),
    ];
    const step = +(g.dataset.revealStagger || 90);
    items.forEach((el, i) =>
      anim(
        el,
        [
          { opacity: 0, transform: 'translateY(24px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 800, delay: i * step, easing: EASE_OUT },
      ),
    );
  }
  function initReveals() {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting && intro.done) revealGroup(e.target);
        }),
      { threshold: 0.12 },
    );
    document.querySelectorAll('[data-reveal]').forEach((g) => io.observe(g));
  }
  const CTA_PLAY = {
    line(c, items) {
      c.querySelectorAll('.cta-lines path').forEach((p) =>
        anim(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
          duration: 2600,
          easing: 'cubic-bezier(0.45, 0, 0.2, 1)',
        }),
      );
      items.forEach((el, i) =>
        anim(
          el,
          [
            { opacity: 0, transform: 'translateY(18px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 900, delay: 1100 + i * 120, easing: EASE_OUT },
        ),
      );
    },
    light(c, items) {
      anim(
        c.querySelector('.cta-light-src'),
        [
          { opacity: 0, transform: 'translateY(26%) scale(0.86)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 2600, easing: EASE_OUT },
      );
      items.forEach((el) => {
        if (el.classList.contains('btn-accent'))
          anim(
            el,
            [
              { opacity: 0, transform: 'translateY(12px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 800, delay: 1500, easing: EASE_OUT },
          );
      });
    },
  };
  function playCta(c) {
    c.classList.add('played');
    if (LOW) return;
    const items = [...c.querySelectorAll('[data-cta-item]')];
    (
      CTA_PLAY[c.dataset.cta] ||
      ((_cta, it) =>
        it.forEach((el, i) =>
          anim(
            el,
            [
              { opacity: 0, transform: 'translateY(18px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 900, delay: i * 120, easing: EASE_OUT },
          ),
        ))
    )(c, items);
  }
  function initCtas() {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting && !e.target.classList.contains('played')) playCta(e.target);
        }),
      { threshold: 0.55 },
    );
    document.querySelectorAll('[data-cta]').forEach((c) => io.observe(c));
  }

  const FD_STEPS = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200];
  const FD_PAL = {
    slate: [
      '#fcfcfc',
      '#f5f5f7',
      '#ecedf0',
      '#e0e1e5',
      '#b9bac1',
      '#9a9ba4',
      '#8a8c95',
      '#686a73',
      '#4e5159',
      '#34353c',
      '#202227',
      '#101015',
    ],
    ash: [
      '#fafafa',
      '#f5f5f5',
      '#ededed',
      '#e2e2e2',
      '#bbbbbb',
      '#9c9c9c',
      '#8c8c8c',
      '#6a6a6a',
      '#515151',
      '#353535',
      '#222222',
      '#101010',
    ],
    stone: [
      '#fcfcfb',
      '#f5f5f4',
      '#ededeb',
      '#e2e1df',
      '#bcbbb9',
      '#9d9c99',
      '#8e8c8a',
      '#6c6b68',
      '#52514e',
      '#373633',
      '#23211f',
      '#11110d',
    ],
    lime: [
      '#f8ffe8',
      '#ebfac7',
      '#e3f4ba',
      '#d4eaa3',
      '#a2c851',
      '#7eaa0d',
      '#739808',
      '#597402',
      '#455801',
      '#2e3b01',
      '#1d2501',
      '#0d1200',
    ],
    magenta: [
      '#fffaff',
      '#fff0ff',
      '#ffe6ff',
      '#ffd3ff',
      '#fc96fd',
      '#f657f8',
      '#e83ceb',
      '#b71ebb',
      '#8f0a95',
      '#620466',
      '#410244',
      '#240126',
    ],
    sage: [
      '#fbfcfb',
      '#f4f6f3',
      '#eceee9',
      '#e0e2dd',
      '#b9bcb6',
      '#9a9d96',
      '#8b8d87',
      '#696b66',
      '#50514d',
      '#353633',
      '#212320',
      '#10100f',
    ],
    blue: [
      '#f8fdff',
      '#e6f7ff',
      '#d4f2ff',
      '#b7e9fe',
      '#5ac6fd',
      '#13a4f4',
      '#0091ed',
      '#0065de',
      '#003fd1',
      '#002a8f',
      '#001d58',
      '#010f2d',
    ],
    emerald: [
      '#eefff5',
      '#d0ffe5',
      '#bcfad8',
      '#a1f2c5',
      '#23d57e',
      '#0eb269',
      '#09a15f',
      '#037a49',
      '#025d38',
      '#023e25',
      '#012816',
      '#001509',
    ],
    green: [
      '#f0ffef',
      '#d5ffd3',
      '#bdfdb4',
      '#9af366',
      '#5ed423',
      '#2fb31e',
      '#0fa320',
      '#227b0d',
      '#225d04',
      '#1a3d02',
      '#0e2801',
      '#051500',
    ],
    yellow: [
      '#fffced',
      '#fff6c7',
      '#fcecae',
      '#fae091',
      '#eeb014',
      '#c5940d',
      '#b0860b',
      '#836707',
      '#674e04',
      '#473302',
      '#2e1f01',
      '#180f00',
    ],
    orange: [
      '#fffbf8',
      '#fff2e9',
      '#ffead9',
      '#fedac4',
      '#f5aa7b',
      '#ea8036',
      '#eb610b',
      '#b04d00',
      '#853c00',
      '#572a00',
      '#371a01',
      '#1e0c00',
    ],
    red: [
      '#fffbfb',
      '#fff1f0',
      '#ffe8e8',
      '#ffd9d8',
      '#fba4a2',
      '#f27676',
      '#eb5d5b',
      '#d5110e',
      '#a50a07',
      '#710303',
      '#4d0101',
      '#2c0000',
    ],
    teal: [
      '#f9fdfc',
      '#eaf7f5',
      '#d6f3f0',
      '#b0ecea',
      '#5bccca',
      '#3babae',
      '#309a9f',
      '#19767e',
      '#055964',
      '#0c3a47',
      '#0f2528',
      '#051214',
    ],
    indigo: [
      '#fcfbff',
      '#f6f4ff',
      '#eeeaff',
      '#e4ddff',
      '#c1b0ff',
      '#a28afe',
      '#9177fd',
      '#6d4bf0',
      '#5237be',
      '#342287',
      '#21125f',
      '#10053b',
    ],
  };
  const FD_EASE = [
    ['ease-in-out', 0.65, 0, 0.35, 1],
    ['ease-out', 0.16, 1, 0.3, 1],
    ['ease-in', 0.7, 0, 0.84, 0],
    ['ease-standard', 0.32, 0.72, 0, 1],
  ];
  const FD_W = 648,
    FD_H = 264;
  const SVGNS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, parent) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1,
      bx = 3 * (x2 - x1) - cx,
      ax = 1 - cx - bx;
    const cy = 3 * y1,
      by = 3 * (y2 - y1) - cy,
      ay = 1 - cy - by;
    const X = (t) => ((ax * t + bx) * t + cx) * t,
      Y = (t) => ((ay * t + by) * t + cy) * t,
      dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const e = X(t) - x,
          d = dX(t);
        if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      return Y(clamp01(t));
    };
  }
  const E_OUT = bezier(0.16, 1, 0.3, 1),
    E_INOUT = bezier(0.65, 0, 0.35, 1);
  const span = (t, a, d) => clamp01((t - a) / d);
  class FoundationCard {
    build() {
      throw new Error('A foundation scene must supply its artwork.');
    }
    paint() {
      throw new Error('A foundation scene must supply its drawing steps.');
    }
    constructor(el, kind) {
      this.el = el;
      this.kind = kind;
      this.svg = sv('svg', {
        viewBox: `0 0 ${FD_W} ${FD_H}`,
        'aria-hidden': 'true',
        class: 'fd-svg',
      });
      el.appendChild(this.svg);
      this.tip = document.createElement('div');
      this.tip.className = 'fd-tip';
      this.tip.hidden = true;
      el.appendChild(this.tip);
      this.drawn = 0; // outline draw progress 0→1
      this.drawing = false; // outline is drawing
      this.t = -1; // seconds since play (-1: not played)
      this.state = 'blank'; // blank → outline → play → done
      this.ratio = 0;
      this.build();
      this.paint();
      el.addEventListener('click', () => {
        if (this.state === 'done') {
          this.replay();
          wake();
        }
      });
      el.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          this.replay();
          wake();
        }
      });
      el.addEventListener('pointermove', (e) => this.hover(e));
      el.addEventListener('pointerleave', () => {
        this.tip.hidden = true;
      });
    }
    rebuild() {
      this.svg.textContent = '';
      this.build();
      this.paint();
    }
    get dur() {
      return 3;
    }
    get drawTime() {
      return 1.1;
    } // the outline draw-in (s)
    get catchUp() {
      return 0.5;
    } // …and how fast it finishes if the card is already fully in view
    get loops() {
      return false;
    } // keeps animating gently once done (only while on screen)
    outline() {
      if (this.state !== 'blank') return;
      this.state = 'outline';
      if (LOW) {
        this.drawn = 1;
        this.paint();
      } else this.drawing = true;
    }
    play() {
      if (this.state === 'play' || this.state === 'done') return;
      this.outline();
      this.state = 'play';
      this.t = 0;
      if (LOW) this.finish();
    }
    replay() {
      this.t = 0;
      this.state = 'play';
      this.el.classList.remove('fd-done');
      if (LOW) this.finish();
    }
    reset() {
      this.state = 'blank';
      this.drawn = 0;
      this.drawing = false;
      this.t = -1;
      this.el.classList.remove('fd-done');
      this.paint();
      this.check();
    }
    finish() {
      this.drawn = 1;
      this.drawing = false;
      this.t = this.dur;
      this.state = 'done';
      this.el.classList.add('fd-done');
      this.paint();
    }
    check() {
      if (this.ratio > 0.01) this.outline();
      if (this.ratio > 0.965) this.play();
    }
    tick(dt) {
      let dirty = false;
      if (this.drawing) {
        this.drawn = Math.min(1, this.drawn + dt / this.drawTime);
        if (this.drawn >= 1) this.drawing = false;
        dirty = true;
      }
      if (this.state === 'play') {
        if (this.drawn < 1) {
          this.drawn = Math.min(1, this.drawn + dt / this.catchUp);
        } // catch up before colour lands
        else this.t += dt;
        if (this.t >= this.dur) {
          this.finish();
          return;
        }
        dirty = true;
      } else if (this.state === 'done' && this.loops && this.ratio > 0 && !LOW) {
        this.t += dt;
        dirty = true;
      }
      if (dirty) this.paint();
    }
    drawEl(e, k) {
      e.style.strokeDashoffset = 1 - k;
    }
    hover(e) {
      const tok = e.target.closest && e.target.closest('[data-tok]');
      if (!tok || this.state !== 'done') {
        this.tip.hidden = true;
        return;
      }
      const r = this.el.getBoundingClientRect();
      this.tip.textContent = tok.getAttribute('data-tok');
      this.tip.hidden = false;
      this.tip.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 16}px)`;
    }
  }
  const FL = {
    every: 5.5,
    pals: [
      'green',
      'teal',
      'blue',
      'indigo',
      'magenta',
      'red',
      'orange',
      'yellow',
      'lime',
      'emerald',
      'sage',
      'stone',
    ],
  }; // 3 sets of 4
  class ColourCard extends FoundationCard {
    get dur() {
      return 1.4;
    }
    get loops() {
      return true;
    }
    build() {
      this.n = 0;
      this.k = -1;
      this.pi = -1;
      const box = (this.box = document.createElement('div'));
      box.className = 'fd-swatches';
      this.sq = [];
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 12; c++) {
          const q = document.createElement('div');
          q.className = 'fd-sq';
          q.innerHTML = '<i class="f"></i><i class="b"></i>';
          q.style.setProperty('--d', `${(c * 0.04 + r * 0.06).toFixed(3)}s`); // a soft diagonal wave
          box.appendChild(q);
          this.sq.push({ q, f: q.firstChild, b: q.lastChild, r, c });
        }
      this.el.appendChild(box);
    }
    rebuild() {
      this.box.remove();
      this.build();
      this.paint();
    }
    replay() {
      super.replay();
      this.k = -1;
      this.pi = -1;
    }
    flipTo(p) {
      this.n++;
      this.box.classList.toggle('fd-instant', LOW);
      for (const s of this.sq) {
        const pal = FL.pals[(p * 4 + s.r) % FL.pals.length];
        const show = this.n % 2 ? s.b : s.f,
          hide = this.n % 2 ? s.f : s.b;
        show.style.background = FD_PAL[pal][s.c];
        show.classList.add('on');
        show.style.opacity = 1;
        hide.style.opacity = 0;
        s.q.setAttribute('data-tok', `${pal}/${FD_STEPS[s.c]}  ${FD_PAL[pal][s.c]}`);
      }
    }
    paint() {
      const live = this.state === 'play' || this.state === 'done',
        D = this.drawn;
      if (!live)
        this.sq.forEach((s) => {
          s.f.style.opacity = clamp01(D * 1.8 - ((s.c + s.r * 1.5) / 16.5) * 0.8);
          s.b.style.opacity = 0;
        });
      const k = live ? Math.floor(this.t / FL.every) : -1;
      while (this.k < k) {
        this.k++;
        this.flipTo(++this.pi);
      }
    }
  }
  const TY = { s: 0.44453, x: 73.98, y: -17.9 };
  const TY_GUIDES = [
    [73.7, -1, 0, ''],
    [106.1, -1, 0.1, 'baseline'],
    [149.2, 1, 0.45, 'cap height'],
    [163.5, 1, 0.55, 'x-height'],
    [206.1, 1, 0.65, 'baseline'],
  ];
  class TypeCard extends FoundationCard {
    get dur() {
      return 1.9;
    }
    get drawTime() {
      return 2.1;
    }
    get catchUp() {
      return 2.1;
    } // always let the letters trace at full length
    build() {
      const s = this.svg;
      this.lines = TY_GUIDES.map(([y, dir, a, name]) => {
        const e = sv(
          'path',
          { d: dir < 0 ? `M624 ${y}H24` : `M24 ${y}H624`, pathLength: 1, class: 'fd-baseline' },
          s,
        );
        let l = null;
        if (name) {
          l = sv('text', { x: 624, y: y - 4, class: 'fd-gname', 'text-anchor': 'end' }, s);
          l.textContent = name;
        }
        return { e, a, l };
      });
      const g = sv(
        'g',
        { transform: `translate(${TY.x} ${TY.y}) scale(${TY.s})`, class: 'fd-words' },
        s,
      );
      const glyph = (d, hex) => {
        const e = sv('path', { d, pathLength: 1, class: 'fd-o fd-ink' }, g);
        e.style.fill = hex;
        return e;
      };
      this.dv = FD_TYPE_DV.map((d) => glyph(d, FD_PAL.green[3])); // [0] is the rightmost letter
      this.en = FD_TYPE_EN.map((d) => glyph(d, FD_PAL.teal[4]));
      this.notes = [
        ['MV AAAMU FK  ·  DHIVEHI  ·  ←', 624, 44, 'end', -1],
        ['INTER SEMIBOLD  ·  ENGLISH  ·  →', 24, 240, 'start', 1],
      ].map(([txt, x, y, anchor, dir]) => {
        const e = sv('text', { x, y, class: 'fd-tag', 'text-anchor': anchor }, s);
        e.textContent = txt;
        return { e, dir };
      });
    }
    paint() {
      const t = this.t,
        live = this.state === 'play' || this.state === 'done',
        D = this.drawn * this.drawTime;
      const E = bezier(0.65, 0, 0.35, 1),
        F = bezier(0.33, 0, 0.2, 1);
      const glyph = (e, a, fa) => {
        this.drawEl(e, E(span(D, a, 1)));
        const f = live ? F(span(t, fa, 0.47)) : 0,
          o = live ? F(span(t, fa + 0.3, 0.5)) : 0;
        e.style.fillOpacity = f;
        e.style.strokeOpacity = 1 - o;
      };
      this.dv.forEach((e, j) => glyph(e, j * 0.18, j * 0.08));
      this.en.forEach((e, j) => glyph(e, 0.15 + j * 0.13, 0.35 + j * 0.05));
      this.lines.forEach(({ e, a, l }) => {
        e.style.strokeDashoffset = 1 - (live ? E(span(t, a, 0.9)) : 0);
        if (l) l.style.opacity = live ? F(span(t, a + 0.6, 0.4)) : 0;
      });
      this.notes.forEach(({ e, dir }, i) => {
        const k = live ? F(span(t, 1.1 + i * 0.2, 0.5)) : 0;
        e.style.opacity = k;
        e.style.transform = `translateX(${((1 - k) * -16 * dir).toFixed(1)}px)`;
      });
    }
  }
  const MO = { gx: 116, gy: 67, gw: 160, gh: 130, tx0: 372, tx1: 560, ty: 132, P: 4.6, intro: 0.8 };
  class MotionCard extends FoundationCard {
    get dur() {
      return MO.intro + MO.P;
    }
    get loops() {
      return true;
    }
    build() {
      const s = this.svg;
      this.track = sv(
        'path',
        { d: `M${MO.tx0 - 16} ${MO.ty}H${MO.tx1 + 16}`, pathLength: 1, class: 'fd-o fd-track' },
        s,
      );
      this.marks = [];
      for (let j = 0; j <= 10; j++)
        this.marks.push(sv('circle', { cy: MO.ty, r: 4, class: 'fd-mmark' }, s));
      this.curveO = sv('path', { pathLength: 1, class: 'fd-o' }, s);
      this.curve = sv('path', { pathLength: 1, class: 'fd-curve2' }, s);
      this.h = [0, 1].map(() => sv('path', { pathLength: 1, class: 'fd-o fd-handle' }, s)); // handles over the curve
      this.dots = [0, 1].map(() => sv('circle', { r: 8, pathLength: 1, class: 'fd-o fd-hdot' }, s));
      this.ball = sv('circle', { cy: MO.ty, r: 13, pathLength: 1, class: 'fd-o fd-ball' }, s);
    }
    pts(e) {
      // easing [x1, y1, x2, y2] → graph points P0..P3
      const X = (u) => MO.gx + u * MO.gw,
        Y = (v) => MO.gy + MO.gh - v * MO.gh;
      return [
        [X(0), Y(0)],
        [X(e[0]), Y(e[1])],
        [X(e[2]), Y(e[3])],
        [X(1), Y(1)],
      ];
    }
    paint() {
      const t = this.t,
        live = this.state === 'play' || this.state === 'done',
        D = this.drawn,
        n = FD_EASE.length;
      const lt = live ? Math.max(0, t - MO.intro) : 0,
        i = Math.floor(lt / MO.P),
        tau = lt - i * MO.P;
      const A = FD_EASE[(i - 1 + n) % n].slice(1),
        B = FD_EASE[i % n].slice(1);
      const m = i === 0 ? 1 : E_INOUT(span(tau, 0, 0.6));
      const e = A.map((v, k) => lerp(v, B[k], m));
      const [p0, p1, p2, p3] = this.pts(e),
        f = (v) => v.map((q) => q.toFixed(1)).join(' ');
      const d = `M${f(p0)}C${f(p1)} ${f(p2)} ${f(p3)}`;
      this.curveO.setAttribute('d', d);
      this.curve.setAttribute('d', d);
      this.curve.setAttribute('data-tok', `${FD_EASE[i % n][0]}  (${B.join(', ')})`);
      this.h[0].setAttribute('d', `M${f(p0)}L${f(p1)}`);
      this.h[1].setAttribute('d', `M${f(p3)}L${f(p2)}`);
      [p1, p2].forEach((p, k) => {
        this.dots[k].setAttribute('cx', p[0].toFixed(1));
        this.dots[k].setAttribute('cy', p[1].toFixed(1));
      });
      [this.curveO, ...this.h, this.track].forEach((el, k) =>
        this.drawEl(el, clamp01(D * 1.5 - k * 0.12)),
      );
      this.dots.forEach((el) => this.drawEl(el, clamp01(D * 1.5 - 0.4)));
      this.drawEl(this.ball, clamp01(D * 1.5 - 0.5));
      const k = live ? E_OUT(span(t, 0, 0.7)) : 0;
      this.curve.style.strokeDashoffset = 1 - k;
      this.curveO.style.opacity = 1 - k;
      this.dots.forEach((el) => {
        el.style.fillOpacity = k;
        el.style.strokeOpacity = 1 - k;
      });
      this.h.forEach((el) => el.classList.toggle('on', k > 0.5));
      this.ball.style.fillOpacity = k;
      this.ball.style.strokeOpacity = 1 - k;
      const fn = bezier(...B),
        u = live && t > MO.intro ? span(tau, 0.7, 1.3) : 0,
        dir = 1;
      const xs = (v) => (dir > 0 ? lerp(MO.tx0, MO.tx1, v) : lerp(MO.tx1, MO.tx0, v));
      this.ball.setAttribute('cx', xs(fn(u)).toFixed(1));
      this.ball.style.opacity =
        LOW || !live || t <= MO.intro
          ? 1
          : (i > 0 ? span(tau, 0, 0.3) : 1) * (1 - span(tau, MO.P - 0.5, 0.4));
      const fade = 1 - span(tau, MO.P - 0.45, 0.4); // this run's marks fade before the next curve
      this.marks.forEach((mk, j) => {
        const uj = j / 10;
        mk.setAttribute('cx', xs(fn(uj)).toFixed(1));
        mk.style.opacity = u > 0 && u >= uj ? 0.9 * fade : 0;
      });
    }
  }
  const GR = { x0: 24, cw: 54, g: 24, y0: 28.5, h: 207, every: 2.4, intro: 1.8 };
  const GR_LAYOUTS = [
    // [first column, span, top, height] per block
    [
      [0, 8, 0, 40],
      [0, 5, 64, 63],
      [5, 3, 64, 63],
      [0, 2, 151, 56],
      [2, 2, 151, 56],
      [4, 4, 151, 56],
    ],
    [
      [0, 3, 0, 207],
      [3, 5, 0, 40],
      [3, 5, 64, 63],
      [3, 2, 151, 56],
      [5, 3, 151, 56],
      [5, 3, 151, 56],
    ],
    [
      [0, 4, 0, 91.5],
      [4, 4, 0, 91.5],
      [0, 3, 115.5, 91.5],
      [3, 3, 115.5, 91.5],
      [6, 2, 115.5, 91.5],
      [6, 2, 115.5, 91.5],
    ],
  ];
  class GridCard extends FoundationCard {
    get dur() {
      return GR.intro + GR.every + 1.2;
    } // one change of layout, then it rests; click to replay
    build() {
      const s = this.svg,
        id = 'fdg' + Math.random().toString(36).slice(2, 7),
        defs = sv('defs', {}, s);
      [
        ['p', 'fd-hatch-pink'],
        ['b', 'fd-hatch-blue'],
      ].forEach(([k, cls]) => {
        const p = sv(
          'pattern',
          {
            id: id + k,
            width: 6,
            height: 6,
            patternUnits: 'userSpaceOnUse',
            patternTransform: 'rotate(45)',
          },
          defs,
        );
        sv('rect', { width: 6, height: 6, class: cls + '-bg' }, p);
        sv('line', { x1: 0, y1: 0, x2: 0, y2: 6, class: cls }, p);
      });
      const X = (c) => GR.x0 + c * (GR.cw + GR.g);
      this.margins = [
        [0, 0, FD_W, GR.y0],
        [0, GR.y0 + GR.h, FD_W, FD_H - GR.y0 - GR.h],
        [0, GR.y0, GR.x0, GR.h],
        [FD_W - GR.x0, GR.y0, GR.x0, GR.h],
      ].map(([x, y, w, h]) =>
        sv('rect', { x, y, width: w, height: h, fill: `url(#${id}p)`, class: 'fd-gfx' }, s),
      );
      this.gutters = [];
      for (let c = 0; c < 7; c++)
        this.gutters.push(
          sv(
            'rect',
            {
              x: X(c) + GR.cw,
              y: GR.y0,
              width: GR.g,
              height: GR.h,
              fill: `url(#${id}b)`,
              class: 'fd-gfx',
            },
            s,
          ),
        );
      this.cols = [];
      for (let c = 0; c < 8; c++)
        this.cols.push(
          sv(
            'rect',
            {
              x: X(c),
              y: GR.y0,
              width: GR.cw,
              height: GR.h,
              pathLength: 1,
              class: 'fd-o fd-gcol',
              'data-tok': `column ${c + 1} of 8  ·  54 wide`,
            },
            s,
          ),
        );
      this.labels = [
        [X(0) + GR.cw + GR.g / 2, GR.y0 - 8, 'gutter 24'],
        [GR.x0 / 2, GR.y0 + GR.h / 2 + 3, '24'],
      ].map(([x, y, txt]) => {
        const e = sv('text', { x, y, class: 'fd-gnum', 'text-anchor': 'middle' }, s);
        e.textContent = txt;
        return e;
      });
      this.blocks = GR_LAYOUTS[0].map(() => {
        const g = sv('g', { class: 'fd-gblock' }, s);
        return {
          g,
          r: sv('rect', { rx: 10, class: 'fd-gbox' }, g),
          l: sv('rect', { rx: 3, height: 6, class: 'fd-gline' }, g),
        };
      });
      this.X = X;
    }
    rectOf(L, b) {
      const [c, n, y, h] = GR_LAYOUTS[L][b];
      return [this.X(c), GR.y0 + y, n * GR.cw + (n - 1) * GR.g, h];
    }
    paint() {
      const t = this.t,
        live = this.state === 'play' || this.state === 'done',
        D = this.drawn;
      this.cols.forEach((c, i) => {
        this.drawEl(c, clamp01(D * 1.6 - i * 0.08));
        const f = live ? E_OUT(span(t, i * 0.06, 0.5)) : 0;
        c.style.fillOpacity = f;
        c.style.strokeOpacity = 1 - f;
        c.style.transform = f > 0 && f < 1 ? `scaleY(${(0.3 + 0.7 * f).toFixed(3)})` : '';
      });
      this.gutters.forEach((g, i) => {
        g.style.opacity = live ? E_OUT(span(t, 0.5 + i * 0.04, 0.4)) : 0;
      });
      this.margins.forEach((m) => {
        m.style.opacity = live ? E_OUT(span(t, 0.7, 0.5)) * 0.8 : 0;
      });
      this.labels.forEach((l) => {
        l.style.opacity = live ? E_OUT(span(t, 0.9, 0.4)) : 0;
      });
      const lt = live ? Math.max(0, t - GR.intro) : 0,
        step = Math.floor(lt / GR.every),
        tau = lt - step * GR.every,
        nL = GR_LAYOUTS.length;
      this.blocks.forEach((b, i) => {
        const from = this.rectOf((step - 1 + nL) % nL, i),
          to = this.rectOf(step % nL, i);
        const m = step === 0 ? 1 : E_INOUT(span(tau, i * 0.06, 0.8));
        const [x, y, w, h] = from.map((v, k) => lerp(v, to[k], m));
        b.r.setAttribute('x', x.toFixed(1));
        b.r.setAttribute('y', y.toFixed(1));
        b.r.setAttribute('width', w.toFixed(1));
        b.r.setAttribute('height', h.toFixed(1));
        b.l.setAttribute('x', (x + 10).toFixed(1));
        b.l.setAttribute('y', (y + 10).toFixed(1));
        b.l.setAttribute('width', Math.max(0, Math.min(w - 20, w * 0.55)).toFixed(1));
        const hide = (L) => i === 5 && L !== 0; // the sixth block only exists in the first layout
        const vis = (1 - m) * (hide((step - 1 + nL) % nL) ? 0 : 1) + m * (hide(step % nL) ? 0 : 1);
        const k = live ? E_OUT(span(t, 1.0 + i * 0.08, 0.5)) : 0;
        b.g.style.opacity = k * vis;
        b.g.style.transform = `translateY(${((1 - k) * -10).toFixed(1)}px)`;
      });
    }
  }
  const FD_CARDS = [];
  function initFoundation() {
    const KIND = { colour: ColourCard, type: TypeCard, motion: MotionCard, grid: GridCard };
    document
      .querySelectorAll('.foundation [data-fd]')
      .forEach((el) => FD_CARDS.push(new KIND[el.dataset.fd](el, el.dataset.fd)));
    if (!FD_CARDS.length) return;
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          const c = FD_CARDS.find((k) => k.el === e.target);
          if (!c) return;
          c.ratio = e.isIntersecting ? e.intersectionRatio : 0;
          c.check();
          wake();
        }),
      { threshold: [0, 0.02, 0.25, 0.5, 0.75, 0.9, 0.95, 0.965, 0.98, 1] },
    );
    FD_CARDS.forEach((c) => {
      io.observe(c.el);
      c.svg.style.setProperty('--fd-sw', (FD_W / Math.max(1, c.el.offsetWidth)).toFixed(3));
    });
    addEventListener('resize', () =>
      FD_CARDS.forEach((c) =>
        c.svg.style.setProperty('--fd-sw', (FD_W / Math.max(1, c.el.offsetWidth)).toFixed(3)),
      ),
    );
  }
  ONBOOT.push(initFoundation);
  FRAME.push((dt) => FD_CARDS.forEach((c) => c.ratio > 0 && c.tick(Math.min(dt, 0.05))));
  ONLOW.push(() =>
    FD_CARDS.forEach((c) => {
      if (c.state !== 'blank') c.finish();
    }),
  );

  defineDefaults(homeMotionSettings);

  ONBOOT.push(() => {
    const row = document.querySelector('.explore');
    new IntersectionObserver(([entry]) => {
      row.toggleAttribute('data-x-visible', entry.isIntersecting);
      row.toggleAttribute('data-x-run', entry.isIntersecting && !LOW);
    }).observe(row);
    const track = document.querySelector('.lg-track');
    [...track.children].forEach((item) => {
      const clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });
    const logos = document.querySelector('.lg-window');
    new IntersectionObserver(([entry]) =>
      logos.toggleAttribute('data-running', entry.isIntersecting && !document.hidden),
    ).observe(logos);
  });
  let raf = 0,
    last = 0;
  function active() {
    return (
      !LOW &&
      (!intro.done ||
        REVEAL.active ||
        FD_CARDS.some(
          (card) => card.ratio > 0 && (card.loops || card.drawing || card.state === 'play'),
        ))
    );
  }
  function tick(time) {
    raf = 0;
    if (document.hidden) return;
    const dt = last ? clamp((time - last) / 1000, 1 / 240, 1 / 30) : 1 / 60;
    last = time;
    updateReveal(time);
    FRAME.forEach((frame) => frame(dt, time));
    if (active()) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (!raf && !document.hidden) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  }
  html.classList.add('home-motion');
  for (const boot of ONBOOT) boot();
  initReveals();
  initCtas();
  wake();
  playIntro();
  html.dataset.homeReady = 'true';
  window.addEventListener('veli:color-scheme-change', wake);
  window.addEventListener('veli:motion-change', (event) => {
    LOW = event.detail.reduced;
    if (LOW) finishAllMotion();
    else
      document.querySelectorAll('[data-reveal]').forEach((group) => {
        if (inView(group)) revealGroup(group);
      });
    document
      .querySelectorAll('.explore')
      .forEach((row) =>
        row.toggleAttribute('data-x-run', row.hasAttribute('data-x-visible') && !LOW),
      );
    wake();
  });
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', wake);
  document.fonts?.ready.then(wake);
  document.addEventListener('visibilitychange', () => {
    document.querySelector('.lg-window')?.toggleAttribute('data-page-visible', !document.hidden);
    const explore = document.querySelector('.explore');
    explore?.toggleAttribute(
      'data-x-run',
      !document.hidden && explore.hasAttribute('data-x-visible') && !LOW,
    );
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else wake();
  });
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(raf);
    raf = 0;
  });
  window.addEventListener('pageshow', wake);
  wake();
}
