import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { before, test } from 'node:test';
import { parse } from '@terrazzo/parser';
import { normalize, entries } from '../lib/normalize.mjs';
import { root, readJSON, serializeCanonical, normalizedInput, generate } from '../lib/pipeline.mjs';

const canonicalBytes = readFileSync(new URL('src/design.tokens.json', root), 'utf8');
const raw = JSON.parse(readFileSync(new URL('src/figma.tokens.json', root)));
const motion = JSON.parse(readFileSync(new URL('src/motion.tokens.json', root)));
let canonical, files;
before(async () => {
  canonical = await readJSON('src/design.tokens.json');
  files = Object.fromEntries(
    (await generate(canonical)).outputFiles.map(({ filename, contents }) => [filename, contents]),
  );
});

test('canonical source is fresh and building cannot rewrite it', async () => {
  assert.equal(await serializeCanonical(await normalizedInput()), canonicalBytes);
  assert.equal(readFileSync(new URL('src/design.tokens.json', root), 'utf8'), canonicalBytes);
  const next = Object.fromEntries(
    (await generate(canonical)).outputFiles.map(({ filename, contents }) => [filename, contents]),
  );
  assert.deepEqual(next, files);
});
test('every source token is represented or explicitly excluded, including hybrid children', () => {
  const sources = new Set(
    entries(canonical).map(([, token]) => token.$extensions['org.veli']?.source),
  );
  for (const [id] of entries(raw)) assert.ok(id.startsWith('_docs.') || sources.has(id), id);
  assert.equal(canonical.color.border.base.default.$type, 'color');
  assert.equal(canonical.color.border.base.subtle.$value, '{color.neutral.alpha.300}');
  assert.equal(canonical.shadow['focus-ring'].$type, 'shadow');
  assert.equal(canonical.radius.field.$value.value, 4);
  assert.equal(canonical.radius['field-outline'].$value.value, 12);
  assert.equal(canonical['font-weight']['dhivehi-regular'].$value, '{font-weight.regular}');
  assert.equal(
    canonical['font-weight']['dhivehi-regular'].$extensions['org.veli'].figmaStyleName,
    'Regular',
  );
  assert.equal(Object.keys(canonical.grid).length, 6);
  assert.equal(entries(canonical.typography).length, entries(raw['Typography-styles']).length);
});
test('button subtle fills alias alpha brand steps', () => {
  const scales = { primary: 'primary', secondary: 'neutral', danger: 'danger' };
  const steps = { default: '300', hover: '400', pressed: '500' };
  for (const [intent, scale] of Object.entries(scales)) {
    for (const [state, step] of Object.entries(steps)) {
      const alias = `{color.${scale}.alpha.${step}}`;
      const token = canonical.color.button[intent].subtle[state];
      assert.equal(token.$value, alias, `color.button.${intent}.subtle.${state}`);
      assert.equal(
        token.$extensions.mode.Dark,
        alias,
        `color.button.${intent}.subtle.${state} dark`,
      );
    }
  }
});
test('field fills and outline strokes keep their neutral alpha aliases in both modes', () => {
  const field = canonical.color['text-input'];
  const steps = [
    [field, 'bg-default', 200, 300, ''],
    [field, 'bg-hover', 300, 400, ''],
    [field.outline, 'bg-default', 100, 100, 'outline-'],
    [field.outline, 'stroke-default', 400, 400, 'outline-'],
    [field.outline, 'bg-hover', 200, 200, 'outline-'],
    [field.outline, 'stroke-hover', 500, 500, 'outline-'],
  ];
  for (const [tokens, name, light, dark, prefix] of steps) {
    const token = tokens[name];
    const color = `text-input-${prefix}${name}`;
    assert.equal(token.$value, `{color.neutral.alpha.${light}}`, color);
    assert.equal(token.$extensions.mode.Dark, `{color.neutral.alpha.${dark}}`, color);
    assert.ok(
      files['tailwind-theme.css'].includes(`--color-${color}: var(--veli-color-${color});`),
    );
  }
});
test('DTCG exports contain standard types, typed motion, canonical paths and both modes', async () => {
  const exported = JSON.parse(files['tokens.json']);
  assert.deepEqual(exported, canonical);
  assert.deepEqual(JSON.parse(files['motion.tokens.json']).duration.fast.$value, {
    value: 80,
    unit: 'ms',
  });
  assert.deepEqual(exported.ease.linear.$value, [0, 0, 1, 1]);
  for (const [id, token] of entries(exported)) {
    assert.match(id, /^[a-z0-9_.-]+$/);
    assert.ok(!id.includes('DEFAULT'));
    assert.ok(!['string', 'grid'].includes(token.$type));
  }
  const parsed = await parse({
    src: files['tokens.json'],
    filename: new URL('src/design.tokens.json', root),
  });
  assert.equal(Object.keys(parsed.tokens).length, entries(canonical).length);
  assert.deepEqual(
    parsed.resolver.apply({ tzMode: 'Dark' })['color.alert.high-contrast.info.bg'].$value,
    parsed.resolver.apply({ tzMode: 'Dark' })['color.blue.1000'].$value,
  );
  for (const token of [
    canonical.typography.dv.body.lg.regular,
    canonical.typography.dv.body.md.regular,
    canonical.typography.dv.body.sm.regular,
    canonical.typography.dv.caption.regular,
  ]) {
    assert.equal(token.$value.fontWeight, '{font-weight.dhivehi-regular}');
    assert.equal(token.$extensions['org.veli'].style.fontStyle, 'Regular');
  }
});
test('authored OKLCH survives exactly in canonical CSS, with Light/Dark parity', () => {
  const css = files['tokens.css'];
  assert.ok(css.includes('--veli-color-blue-800: oklch(53.39% 0.2012 258.4);'));
  assert.ok(css.includes('--veli-color-blue-800: oklch(61.58% 0.1773 250.63);'));
  assert.ok(css.includes('.dark {'));
  assert.ok(css.includes(':root:not(.dark)'));
  assert.ok(!css.includes('color(display-p3'));
  assert.ok(!css.includes('--color-'));
  assert.ok(css.includes('--veli-tracking-tight: -0.025em;'));
});
test('launch palette primitives use the exported Figma hex and OKLCH values', () => {
  const { sage, teal, yellow } = raw.color.primitives;
  assert.deepEqual(sage['100'].$extensions.mode, { Light: '#f9faf9', Dark: '#0e0e0e' });
  assert.deepEqual(sage.alpha['100'].$extensions.mode, { Light: '#6982690a', Dark: '#8e8f8e05' });
  assert.deepEqual(teal['800'].$extensions.mode, { Light: '#0b767f', Dark: '#2b9297' });
  assert.equal(yellow.alpha['100'].$value, '#e6c00514');
  assert.ok(files['tokens.css'].includes('--veli-color-sage-100: oklch(98.41% 0.0017 145.56);'));
  assert.ok(files['tokens.css'].includes('--veli-color-sage-100: oklch(16.38% 0 0);'));
  assert.ok(
    files['tokens.css'].includes(
      '--veli-color-yellow-alpha-100: oklch(81.68% 0.1669 94.43 / 0.08);',
    ),
  );
  const darkCss = files['tokens.css'].split('\n.dark {')[1];
  assert.ok(darkCss.includes('--veli-color-teal-800: oklch(60.52% 0.091 199.81);'));
  assert.ok(darkCss.includes('--veli-color-teal-100: oklch(16.68% 0.0188 208.39);'));
  assert.ok(darkCss.includes('--veli-color-yellow-100: oklch(16.7% 0.0344 82.46);'));
});
test('normalization rejects missing, malformed and inconsistent chromatic descriptions', () => {
  const input = (description) => ({
    color: {
      primitives: {
        blue: { 800: { $type: 'color', $value: '#0066cc', $description: description } },
      },
    },
  });
  assert.throws(() => normalize(input(''), {}), /missing OKLCH/);
  assert.throws(() => normalize(input('OKLCH light: broken'), {}), /missing OKLCH/);
  assert.throws(() => normalize(input('OKLCH light: oklch(90% 0.1 20)'), {}), /disagrees/);
  assert.throws(
    () => normalize({ alien: { x: { $type: 'number', $value: 1 } } }, {}),
    /Unclassified/,
  );
});
test('normalization allows one byte of alpha rounding in exported hex', () => {
  const input = (alpha) => ({
    color: {
      primitives: {
        black: {
          $type: 'color',
          $value: `#000000${alpha}`,
          $description: 'OKLCH light: oklch(0% 0 0 / 0.898)',
        },
      },
    },
  });
  assert.equal(normalize(input('e6'), {}).color.black.$value.alpha, 0.898);
  assert.throws(() => normalize(input('e7'), {}), /disagrees/);
});
test('normalization rejects aliases, collisions and source mutation', () => {
  const bytes = JSON.stringify(raw);
  normalize(raw, motion);
  assert.equal(JSON.stringify(raw), bytes);
  assert.throws(
    () => normalize({ color: { x: { $type: 'color', $value: '{missing}' } } }, {}),
    /Unresolved/,
  );
  assert.throws(
    () =>
      normalize(
        {
          radius: {
            DEFAULT: { $type: 'dimension', $value: { value: 1, unit: 'px' } },
            default: { $type: 'dimension', $value: { value: 2, unit: 'px' } },
          },
        },
        {},
      ),
    /collision/,
  );
});
test('typography follows Figma composites and produces language counterparts and grids', () => {
  const theme = files['tailwind-theme.css'];
  assert.ok(theme.includes('@utility type-display-1-regular'));
  assert.ok(theme.includes('&:lang(dv)'));
  assert.equal(canonical.typography.en.display.lg.regular.$value.lineHeight, 84 / 64);
  assert.equal(
    canonical.typography.en.display.lg.regular.$value.letterSpacing,
    '{type-metrics.en.display.lg.letter-spacing}',
  );
  assert.deepEqual(
    {
      fontFamily: canonical.typography.dv.body.md.regular.$value.fontFamily,
      lineHeight: canonical.typography.dv.body.md.regular.$value.lineHeight,
      letterSpacing: canonical.typography.dv.body.md.regular.$value.letterSpacing,
    },
    {
      fontFamily: '{font.dhivehi-regular}',
      lineHeight: 32 / 17,
      letterSpacing: '{type-metrics.dv.body.md.regular.letter-spacing}',
    },
  );
  assert.ok(
    files['tokens.css'].includes(
      '--veli-typography-en-display-lg-regular-letter-spacing: var(--veli-type-metrics-en-display-lg-letter-spacing);',
    ),
  );
  assert.ok(theme.includes('@utility grid-style-xs'));
  assert.ok(theme.includes('padding-inline: var(--veli-grid-xs-columnmargin)'));
});
test('English typography and font-sans share an overridable font token', async () => {
  const styles = entries(canonical.typography.en);
  assert.equal(styles.length, 52);
  for (const [id, token] of styles) assert.equal(token.$value.fontFamily, '{font.sans}', id);

  const css = files['tokens.css'];
  assert.match(
    css,
    /:where\(:root, :host\) \{\s*--veli-font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;/,
  );
  assert.equal([...css.matchAll(/--veli-font-sans:/g)].length, 1);
  assert.match(css, /--veli-typography-en-body-md-regular-font-family: var\(--veli-font-sans\);/);
  assert.match(
    css,
    /--veli-typography-dv-body-md-regular-font-family: var\(--veli-font-dhivehi-regular\);/,
  );
  assert.match(css, /--veli-font-dhivehi-faseyha: var\(--veli-font-dhivehi-regular\);/);

  const require = createRequire(new URL('../../../apps/storybook/package.json', import.meta.url));
  const { compile } = require('tailwindcss');
  const compiler = await compile(
    files['tailwind-theme.css'].replace("@import './tokens.css';", '') + '\n@tailwind utilities;',
  );
  const result = compiler.build(['font-sans', 'type-body-md-regular']);
  assert.match(result, /\.font-sans \{\s*font-family: var\(--veli-font-sans\);/);
  assert.match(result, /\.type-body-md-regular \{\s*font-family: var\(--veli-font-sans\);/);
  assert.match(
    result,
    /&:lang\(dv\) \{\s*font-family: var\(--veli-typography-dv-body-md-regular-font-family\);/,
  );
});
test('Tailwind compilation resolves aliases and uses literal query thresholds', async () => {
  const require = createRequire(new URL('../../../apps/storybook/package.json', import.meta.url));
  const { compile } = require('tailwindcss');
  const css = files['tailwind-theme.css'].replace("@import './tokens.css';", '');
  const compiler = await compile(`${css}\n@tailwind utilities;`);
  const result = compiler.build([
    'bg-surface-base',
    'text-base-default',
    'border-base-subtle',
    'type-body-sm-regular',
    'dv:type-body-sm-regular',
    'md:grid-style-md',
    'duration-fast',
    'ease-linear',
    'rounded',
    'rounded-md',
    'rounded-field',
    'rounded-field-outline',
    'p-0.5',
    'md:flex',
    '@sm:flex',
    'max-w-sm',
  ]);
  for (const selector of [
    '.bg-surface-base',
    '.text-base-default',
    '.border-base-subtle',
    '.type-body-sm-regular',
    '.duration-fast',
    '.ease-linear',
    '.rounded-md',
    '.rounded-field',
    '.rounded-field-outline',
    '.max-w-sm',
    '.p-0\\.5',
  ])
    assert.ok(result.includes(selector), selector);
  assert.ok(result.includes('width >= 768px'));
  assert.ok(result.includes('width >= 384px'));
  assert.ok(!result.includes('width >= var('));
  assert.ok(result.includes('var(--veli-color-bg-surface-base)'));
  assert.ok(result.includes('var(--veli-radius-default)'));
  assert.match(result, /\.rounded-field\s*{\s*border-radius: var\(--veli-radius-field\);/);
  assert.match(
    result,
    /\.rounded-field-outline\s*{\s*border-radius: var\(--veli-radius-field-outline\);/,
  );
});
test('cycles and invalid dimensions fail validated builds', async () => {
  await assert.rejects(
    generate({ a: { $type: 'number', $value: '{b}' }, b: { $type: 'number', $value: '{a}' } }),
  );
  await assert.rejects(
    generate({ spacing: { bad: { $type: 'dimension', $value: { value: 1, unit: 'em' } } } }),
  );
});

test('every canonical variable reference resolves, including fractional spacing', async () => {
  const files = Object.fromEntries(
    (await generate(await normalizedInput())).outputFiles.map((file) => [
      file.filename,
      file.contents,
    ]),
  );
  const css = files['tokens.css'];
  const declared = new Set([...css.matchAll(/(--veli-[\w-]+):/g)].map((match) => match[1]));
  for (const file of ['tokens.css', 'tailwind-theme.css'])
    for (const [, reference] of files[file].matchAll(/var\((--veli-[\w-]+)/g))
      assert.ok(declared.has(reference), `Dangling reference: ${reference}`);
  assert.match(css, /--veli-spacing-0-5: 2px;/);
  assert.match(css, /--veli-radius-field: 4px;/);
  assert.match(css, /--veli-radius-field-outline: 12px;/);
  assert.match(files['tailwind-theme.css'], /--radius-field: var\(--veli-radius-field\);/);
  assert.match(
    files['tailwind-theme.css'],
    /--radius-field-outline: var\(--veli-radius-field-outline\);/,
  );
  assert.match(files['tailwind-theme.css'], /--spacing-0_5: var\(--veli-spacing-0-5\);/);
});

test('Color styles normalize into the shared graph and ambiguous CSS names fail', async () => {
  const raw = await readJSON('src/figma.tokens.json');
  raw['Color-styles'] = { Demo: { $type: 'color', $value: '#ff0000' } };
  const graph = normalize(raw, await readJSON('src/motion.tokens.json'));
  assert.equal(graph.color.styles.demo.$value.colorSpace, 'oklch');
  const result = await generate(graph);
  assert.ok(
    result.outputFiles
      .find((file) => file.filename === 'tailwind-theme.css')
      .contents.includes('--color-styles-demo: var(--veli-color-styles-demo);'),
  );
  await assert.rejects(
    generate({
      spacing: {
        '0_5': { $type: 'dimension', $value: { value: 2, unit: 'px' } },
        '0-5': { $type: 'dimension', $value: { value: 4, unit: 'px' } },
      },
    }),
    /CSS naming collision/,
  );
});

test('generic Tailwind text sizes follow Figma text aliases', async () => {
  const sizes = Object.keys(raw.text);
  const require = createRequire(new URL('../../../apps/storybook/package.json', import.meta.url));
  const { compile } = require('tailwindcss');
  const compiler = await compile(
    files['tailwind-theme.css'].replace("@import './tokens.css';", '') + '\n@tailwind utilities;',
  );
  const result = compiler.build([
    ...sizes.map((size) => `text-${size}`),
    'text-sm/6',
    'tracking-wide',
    'font-medium',
    'type-body-sm-regular',
  ]);
  for (const size of sizes) {
    const rule = [...result.matchAll(new RegExp(`\\.text-${size} \\{([^}]+)\\}`, 'g'))]
      .map((match) => match[1])
      .find((body) => body.includes('font-size:'));
    assert.ok(rule, `Missing size utility: ${size}`);
    for (const field of ['font-size', 'line-height', 'letter-spacing']) {
      assert.ok(rule.includes(`--veli-text-${size}-${field}`), `${size}: ${field}`);
      assert.match(canonical.text[size][field].$value, /^\{type-metrics\.en\./);
    }
    assert.ok(!rule.includes('font-family:') && !rule.includes('font-weight:'));
    assert.ok(!rule.includes('typography-dv-'));
  }
  assert.ok(result.includes('--tw-leading'));
  assert.ok(result.includes('--tw-tracking'));
  assert.ok(result.includes('.font-medium'));
  assert.ok(result.includes('&:lang(dv)'));
  assert.ok(
    files['tokens.css'].includes(
      '--veli-typography-en-caption-regular-letter-spacing: var(--veli-type-metrics-en-caption-letter-spacing);',
    ),
  );
  assert.ok(
    files['tokens.css'].includes(
      '--veli-text-sm-line-height: var(--veli-type-metrics-en-body-sm-line-height);',
    ),
  );
});

test('fractional gap utilities reference valid canonical CSS variables', async () => {
  const require = createRequire(new URL('../../../apps/storybook/package.json', import.meta.url));
  const { compile } = require('tailwindcss');
  const compiler = await compile(
    files['tailwind-theme.css'].replace("@import './tokens.css';", '') + '\n@tailwind utilities;',
  );
  const result = compiler.build(['gap-0.5', 'gap-1.5', 'gap-2.5', 'p-1.5']);
  for (const [fraction, pixels] of [
    ['0.5', 2],
    ['1.5', 6],
    ['2.5', 10],
  ]) {
    const name = `--veli-spacing-${fraction.replace('.', '-')}`;
    assert.ok(result.includes(`.gap-${fraction.replace('.', '\\.')}`));
    assert.ok(result.includes(`gap: var(${name});`));
    assert.ok(files['tokens.css'].includes(`${name}: ${pixels}px;`));
  }
  assert.ok(result.includes('padding: var(--veli-spacing-1-5);'));
  for (const [, name] of result.matchAll(/var\((--veli-spacing-[^),\s]+)/g))
    assert.match(name, /^--veli-spacing-[\w-]+$/, `Invalid CSS identifier: ${name}`);
});

test('authored web spacing references resolve against canonical CSS', () => {
  const source = new URL('../../apps/web/src/', root);
  const declared = new Set(
    [...files['tokens.css'].matchAll(/(--veli-spacing-[\w-]+):/g)].map((match) => match[1]),
  );
  let references = 0;
  for (const file of readdirSync(source, { recursive: true })) {
    if (!/\.(?:css|astro|tsx?)$/.test(file)) continue;
    const contents = readFileSync(new URL(file, source), 'utf8');
    for (const [, name] of contents.matchAll(/var\((--veli-spacing-[^),\s]+)\s*[,)]/g)) {
      references++;
      assert.ok(declared.has(name), `${file}: Dangling spacing reference ${name}`);
    }
  }
  assert.ok(references > 0);
});

test('high-contrast Button aliases retain the approved Light/Dark color modes', async () => {
  const parsed = await parse({
    src: files['tokens.json'],
    filename: new URL('src/design.tokens.json', root),
  });
  for (const mode of ['Light', 'Dark']) {
    const tokens = parsed.resolver.apply(mode === 'Dark' ? { tzMode: mode } : {});
    const value = (id) => tokens[`color.${id}`].$value;
    for (const [state, step] of [
      ['default', 100],
      ['hover', 200],
      ['pressed', 300],
      ['foreground', 1200],
    ]) {
      assert.deepEqual(
        value(`button.onhighcontrast.secondary.fill.${state}`),
        value(`neutral.${step}`),
      );
    }
    assert.deepEqual(value('button.onhighcontrast.focus'), value('neutral.100'));
    assert.deepEqual(
      value('button.onhighcontrast.secondary.transparent.foreground'),
      value('neutral.100'),
    );
    for (const [state, alpha] of [
      ['default', 0.12],
      ['hover', 0.2],
      ['pressed', 0.28],
    ]) {
      const color = value(`button.onhighcontrast.secondary.transparent.${state}`);
      assert.equal(color.alpha, alpha);
      assert.equal(color.components[0], mode === 'Light' ? 0 : 1);
    }
  }
});
