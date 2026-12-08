// A scroll-scrubbed sequence: characters brighten on a fixed baseline,
// while each layer icon transitions from a muted grey placeholder to colour.
const clamp = (value) => Math.min(1, Math.max(0, value));
const smoothstep = (value) => value * value * (3 - 2 * value);

export function statementRevealProgress(top, height, viewportHeight) {
  const start = viewportHeight * 0.9;
  const distance = viewportHeight * 0.35 + Math.min(height, viewportHeight * 0.7);
  return clamp((start - top) / Math.max(distance, 1));
}

export function statementCharacterFrame(phase) {
  const eased = smoothstep(clamp(phase));
  return { opacity: 0.28 + 0.72 * eased };
}

export function statementIconFrame(phase) {
  const t = clamp(phase);
  const colour = smoothstep(clamp(t * 2));
  // The grey placeholder holds the icon's footprint; colour blooms with a
  // small spring-like overshoot, returning to its original size.
  const pulse = Math.sin(Math.PI * t) ** 2 * (1 - t);
  return { opacity: 0.28 + 0.72 * colour, grayscale: 1 - colour, scale: 1 + 0.22 * pulse };
}

export function initHomeStatementReveal() {
  const statement = document.querySelector('#home-introduction-title');
  if (!statement) return;

  const units = [...statement.querySelectorAll('[data-intro-char], [data-intro-icon]')].map(
    (el) => ({
      el,
      icon: el.hasAttribute('data-intro-icon'),
    }),
  );
  if (!units.length) return;

  let cursor = 0;
  const sequence = units.map((unit) => {
    const start = cursor;
    cursor += unit.icon ? 3 : 1;
    return { ...unit, start, duration: unit.icon ? 17 : 9 };
  });
  const total = Math.max(...sequence.map(({ start, duration }) => start + duration));

  const root = document.documentElement;
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () =>
    root.dataset.reducedMotion === 'true' ||
    (root.dataset.reducedMotion === undefined && motionPreference.matches);
  let frame = 0;
  let lastProgress = -1;

  const update = () => {
    frame = 0;
    const { top, height } = statement.getBoundingClientRect();
    const progress =
      reduced() || statement.contains(document.activeElement)
        ? 1
        : statementRevealProgress(top, height, window.innerHeight);
    if (progress === lastProgress) return;
    lastProgress = progress;
    for (const { el, icon, start, duration } of sequence) {
      const phase = clamp((progress * total - start) / duration);
      if (icon) {
        const { opacity, grayscale, scale } = statementIconFrame(phase);
        el.style.opacity = String(opacity);
        el.style.filter = `grayscale(${grayscale})`;
        el.style.scale = String(scale);
      } else {
        const { opacity } = statementCharacterFrame(phase);
        el.style.opacity = String(opacity);
      }
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  update();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  statement.addEventListener('focusin', update);
  statement.addEventListener('focusout', schedule);
  window.addEventListener('veli:motion-change', update);
  motionPreference.addEventListener('change', update);
  document.fonts?.ready.then(schedule);
}
