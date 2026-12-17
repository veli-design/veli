import { easeOutCubic, mulberry32, lerp, smooth } from './design-math.js';

export function initHeadline({ page, motion, cssVar, anim, onStill, EASE_OUT }) {
  const hero = document.querySelector('.design-hero');
  if (!hero) return;
  const words = [...hero.querySelectorAll('.design-h1 .design-word')];
  const word = hero.querySelector('[data-sand-word]'),
    text = word.querySelector('.sand-text');
  const canvas = hero.querySelector('.design-hero-sand'),
    ctx = canvas.getContext('2d');
  let particles = null,
    run = null,
    colour = '#5ed423';

  function sample() {
    const canvasBounds = canvas.getBoundingClientRect(),
      r = text.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(canvasBounds.width * dpr);
    canvas.height = Math.round(canvasBounds.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const style = getComputedStyle(text),
      mask = document.createElement('canvas');
    const w = Math.ceil(r.width) + 8,
      h = Math.ceil(r.height) + 8;
    mask.width = w;
    mask.height = h;
    const maskContext = mask.getContext('2d');
    maskContext.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if ('letterSpacing' in maskContext) maskContext.letterSpacing = style.letterSpacing;
    const m = maskContext.measureText(text.textContent);
    const base =
      (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 +
      m.fontBoundingBoxAscent;
    maskContext.fillText(text.textContent, 0, base);
    const img = maskContext.getImageData(0, 0, w, h).data;
    const step = parseFloat(style.fontSize) > 60 ? 3 : 2.4,
      ox = r.left - canvasBounds.left,
      oy = r.top - canvasBounds.top;
    const points = [];
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x += step)
        if (img[(Math.round(y) * w + Math.round(x)) * 4 + 3] > 140) points.push(ox + x, oy + y);
    const count = points.length / 2,
      random = mulberry32(5);
    particles = {
      count,
      toX: new Float32Array(count),
      toY: new Float32Array(count),
      fromX: new Float32Array(count),
      fromY: new Float32Array(count),
      delay: new Float32Array(count),
      speed: new Float32Array(count),
      lift: new Float32Array(count),
      size: step * 0.78,
    };
    for (let i = 0; i < count; i++) {
      particles.toX[i] = points[i * 2];
      particles.toY[i] = points[i * 2 + 1];
      particles.speed[i] = random();
      particles.lift[i] = random() - 0.5;
    }
  }
  function loosen() {
    if (motion.reduced) return;
    sample();
    const random = mulberry32(Date.now() & 0xffff);
    for (let i = 0; i < particles.count; i++) {
      const angle = random() * Math.PI * 2,
        radius = 6 + random() * 34;
      particles.fromX[i] = particles.toX[i] + Math.cos(angle) * radius;
      particles.fromY[i] = particles.toY[i] + Math.sin(angle) * radius - 8;
      particles.delay[i] = random() * 0.18;
    }
    run = { t0: performance.now(), shown: false };
    colour = cssVar('--sand-word');
    word.classList.add('is-dust');
    requestAnimationFrame(draw);
  }
  function draw(now) {
    if (!run) return;
    const t = (now - run.t0) / 1000,
      cw = canvas.width,
      ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);
    const end = 1;
    const fade = 1 - smooth(end - 0.25, end + 0.35, t);
    if (!run.shown && t > end - 0.3) {
      run.shown = true;
      word.classList.remove('is-dust');
      word.classList.add('formed');
    }
    ctx.fillStyle = colour;
    ctx.globalAlpha = fade;
    for (let i = 0; i < particles.count; i++) {
      const e = easeOutCubic((t - particles.delay[i]) / (0.8 * (0.75 + particles.speed[i] * 0.5)));

      const x = lerp(particles.fromX[i], particles.toX[i], e),
        y =
          lerp(particles.fromY[i], particles.toY[i], e) +
          Math.sin(e * Math.PI) * particles.lift[i] * 10;
      ctx.fillRect(x, y, particles.size, particles.size);
    }
    ctx.globalAlpha = 1;
    if (fade <= 0) {
      run = null;
      canvas.width = 0;
    } else requestAnimationFrame(draw);
  }

  const finish = () => {
    run = null;
    canvas.width = 0;
    word.classList.remove('is-dust');
    word.classList.add('formed');
    page.classList.remove('intro');
  };
  onStill.push(finish);
  if (!motion.reduced && window.scrollY < 40) {
    page.classList.add('intro');
    const delay = innerWidth <= 900 ? 90 : 150;
    anim(
      hero.querySelector('[data-intro]'),
      [
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 850, delay, easing: EASE_OUT },
    );
    words.forEach((word, index) =>
      anim(
        word,
        [
          { opacity: 0, transform: 'translateY(.32em)', filter: 'blur(10px)' },
          { opacity: 1, transform: 'none', filter: 'blur(0)' },
        ],
        { duration: 950, delay: delay + 100 + index * 75, easing: EASE_OUT },
      ),
    );
    document.fonts.ready.then(() =>
      setTimeout(
        () => {
          if (word.classList.contains('formed') || hero.getBoundingClientRect().bottom < 0)
            finish();
          else loosen();
        },
        delay + 100 + 75 * words.length,
      ),
    );
  } else finish();
  word.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse' && !run && word.classList.contains('formed')) loosen();
  });
  window.addEventListener('resize', () => {
    if (run) finish();
  });
}
