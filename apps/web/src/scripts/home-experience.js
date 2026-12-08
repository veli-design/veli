import { homeMotionSettings } from './home-motion-settings.js';
// Motion adapted from Basim's veli-home-v2.html (PD-1326 / PD-1391).
// Hero/scroll reveal easing and timings stay aligned with the design references.
// Settings are source constants; the prototype's tuning UI and storage are omitted.
import { initHomeStipple } from './home-stipple.js';

export function initHomeExperience() {
  const home = document.querySelector('.marketing-home');
  if (!home || home.dataset.motionInitialized) return;
  home.dataset.motionInitialized = 'true';
  const html = document.documentElement;
  const S = {};
  function defineDefaults(values) {
    Object.assign(S, values);
  }
  const ONBOOT = [];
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
    hero?.wake();
  }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const clamp01 = (v) => clamp(v, 0, 1);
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
      const source = c.querySelector('.cta-light-src');
      if (source)
        anim(
          source,
          [
            { opacity: 0, transform: 'translateY(26%) scale(0.86)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 2600, easing: EASE_OUT },
        );
      items.forEach((el) => {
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
          if (!e.isIntersecting || e.target.classList.contains('played')) return;
          const threshold = Math.min(0.55, (innerHeight / e.boundingClientRect.height) * 0.7);
          if (e.intersectionRatio < threshold) return;
          playCta(e.target);
          io.unobserve(e.target);
        }),
      { threshold: Array.from({ length: 56 }, (_, index) => index / 100) },
    );
    document.querySelectorAll('[data-cta]').forEach((c) => {
      io.observe(c);
      c.addEventListener('focusin', () => {
        c.classList.add('played');
        io.unobserve(c);
        for (const animation of c.getAnimations({ subtree: true })) animation.finish();
      });
    });
  }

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
  let raf = 0;
  function active() {
    return !LOW && (!intro.done || REVEAL.active);
  }
  function tick(time) {
    raf = 0;
    if (document.hidden) return;
    updateReveal(time);
    if (active()) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (!raf && !document.hidden) {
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
