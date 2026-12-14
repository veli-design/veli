import { initHeadline } from './design-hero.js';

type Frame = (seconds: number) => void;
type Visibility = (visible: boolean) => void;

export function initDesignMotion() {
  const page = document.querySelector<HTMLElement>('.design-page');
  if (!page) return;

  const root = document.documentElement;
  const motion = {
    reduced:
      root.dataset.reducedMotion === 'true' ||
      (!root.hasAttribute('data-reduced-motion') &&
        matchMedia('(prefers-reduced-motion: reduce)').matches),
  };
  const onStill: Array<() => void> = [];
  const onTheme: Array<() => void> = [];
  const active = new Set<Frame>();
  const visible = new Set<Element>();
  const listeners = new Map<Element, Visibility[]>();
  const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';
  let frame = 0;
  let previous = 0;

  function tick(now: number) {
    frame = 0;
    const seconds = previous ? Math.min((now - previous) / 1000, 1 / 30) : 1 / 60;
    previous = now;
    active.forEach((draw) => draw(seconds));
    schedule();
  }

  function schedule() {
    if (document.hidden || motion.reduced || !active.size) {
      cancelAnimationFrame(frame);
      previous = frame = 0;
    } else if (!frame) frame = requestAnimationFrame(tick);
  }

  function update(element: Element) {
    const shown = !document.hidden && visible.has(element);
    listeners.get(element)?.forEach((listener) => listener(shown));
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
      update(entry.target);
    }
    schedule();
  });

  function observe(element: Element, listener: Visibility) {
    const group = listeners.get(element);
    if (group) group.push(listener);
    else {
      listeners.set(element, [listener]);
      observer.observe(element);
    }
  }
  function onFrame(element: Element, draw: Frame) {
    observe(element, (shown) => {
      if (shown) active.add(draw);
      else active.delete(draw);
    });
  }

  function refresh() {
    visible.forEach(update);
    schedule();
  }
  const finish = () => {
    page.getAnimations({ subtree: true }).forEach((animation) => {
      if (animation instanceof CSSAnimation || animation instanceof CSSTransition) return;
      animation.finish();
    });
    onStill.forEach((show) => show());
  };
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('veli:motion-change', () => {
    motion.reduced = root.dataset.reducedMotion === 'true';
    if (motion.reduced) finish();
    refresh();
  });
  window.addEventListener('veli:color-scheme-change', () => onTheme.forEach((draw) => draw()));

  const runtime = {
    page,
    motion,
    onStill,
    onTheme,
    observe,
    onFrame,
    isDark: () => root.dataset.theme === 'dark',
    cssVar: (name: string) => getComputedStyle(page).getPropertyValue(name).trim(),
    EASE_OUT: ease,
    EASE_IN_OUT: 'cubic-bezier(0.65, 0, 0.35, 1)',
    anim: (element: Element, frames: Keyframe[], options: KeyframeAnimationOptions) =>
      element.animate(frames, { fill: 'backwards', ...options }),
  };
  initHeadline(runtime);

  // The only fixed-size compositions are the desktop movement and letter plates.
  const fit = () =>
    page.style.setProperty('--design-scale', String(Math.min(1, root.clientWidth / 1512)));
  fit();
  window.addEventListener('resize', fit);

  const load = async () => {
    const { initDesignPreviews } = await import('./design-previews.js');
    initDesignPreviews(runtime);
    if (motion.reduced) finish();
    const reveals = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const section = entry.target;
        reveals.unobserve(section);
        section.dispatchEvent(new Event('reveal'));
        if (motion.reduced) continue;
        section.querySelectorAll('[data-reveal-item]').forEach((item, index) => {
          runtime.anim(
            item,
            [
              { opacity: 0, transform: 'translateY(24px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 800, delay: index * 90, easing: ease },
          );
        });
      }
    });
    page.querySelectorAll('[data-reveal]').forEach((section) => reveals.observe(section));
    page.dataset.ready = 'true';
  };
  const preload = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      preload.disconnect();
      void load();
    },
    { rootMargin: '600px 0px' },
  );
  page.querySelectorAll('[data-reveal]').forEach((section) => preload.observe(section));
}
