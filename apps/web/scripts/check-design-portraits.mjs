/* global document, window, getComputedStyle, process, URL, console */
// Run against a local Astro server or a preview of the production build.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = process.argv[2];
if (!origin) throw new Error('Supply a local site URL');
const browser = await chromium.launch();
const errors = [];

async function checkLayout(page) {
  const problems = await page.evaluate(() => {
    const issues = [];
    const all = (selector) => Array.from(document.querySelectorAll(selector));
    const box = (selector) => document.querySelector(selector).getBoundingClientRect();
    const overlaps = (a, b) =>
      a.right > b.left && b.right > a.left && a.top < b.bottom && b.top < a.bottom;
    if (box('.design-hero').top + window.scrollY !== 0) issues.push('Space above the Design hero');
    if (document.documentElement.scrollWidth > window.innerWidth)
      issues.push('Horizontal overflow');
    for (const item of all(
      '.design-page h1, .design-page h2, .design-page p, .design-page button, .movement-vis, .layers-label, .th-word, .cr-stage',
    )) {
      const rect = item.getBoundingClientRect();
      if (rect.left < -1 || rect.right > window.innerWidth + 1)
        issues.push('Clipped ' + item.className);
    }
    for (const [text, art] of [
      ['.cr-text', '.cr-stage'],
      ['.cr-text', '.cr-tags'],
      ['.th-type', '.th-word'],
      ['.th-h', '.th-card'],
      ['.movement-quote', '.movement-respond .movement-vis'],
      ['.movement-h', '.movement-guide .movement-vis'],
      ['.closing-line', '.closing-panel'],
    ])
      if (overlaps(box(text), box(art))) issues.push(text + ' overlaps ' + art);
    const icons = all('.layers-icon'),
      labels = all('.layers-label');
    for (const label of labels) {
      if (
        icons.some((icon) => overlaps(icon.getBoundingClientRect(), label.getBoundingClientRect()))
      )
        issues.push('Diagram: ' + label.textContent);
    }
    if (document.documentElement.dataset.theme === 'dark') {
      for (const selector of [
        '.movement-backcard',
        '.movement-quote',
        '.movement-connect .movement-vis',
        '.th-card',
        '.forces-pill',
        '.closing-card',
      ]) {
        const color = getComputedStyle(document.querySelector(selector)).backgroundColor;
        if (color === 'rgb(255, 255, 255)' || color === 'rgb(247, 247, 247)')
          issues.push('Light surface: ' + selector);
      }
      for (const circle of all('.layers-stage symbol circle')) {
        if (getComputedStyle(circle).fill !== 'rgb(35, 36, 34)')
          issues.push('Light circle: ' + circle.id);
      }
      if (
        getComputedStyle(document.querySelector('.crystalline')).backgroundColor !==
        'rgb(18, 18, 17)'
      )
        issues.push('Crystalline background');
    }
    return issues;
  });
  assert.deepEqual(problems, [], JSON.stringify(page.viewportSize()) + ' ' + problems.join(', '));
}

async function marketingLinks(page) {
  return page.locator('.marketing-header a, .marketing-footer a').evaluateAll((links) =>
    links.map((link) => ({
      href: link.getAttribute('href'),
      label: link.getAttribute('aria-label') ?? link.textContent.trim(),
      icon: link.querySelector('img')?.getAttribute('src'),
    })),
  );
}

async function checkHeader(page, mobile) {
  const header = page.locator('.marketing-header');
  assert.equal((await header.boundingBox()).y, mobile ? 16 : 32);
  if (mobile) {
    const menu = header.locator('summary');
    await menu.focus();
    await page.keyboard.press('Enter');
    await header.locator('.marketing-mobile-menu[open] nav').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await header.locator('details[open]').count(), 0);
    assert(await menu.evaluate((el) => el === document.activeElement));
  } else {
    assert(await header.locator('.marketing-desktop-nav').isVisible());
  }
}

async function enterFromHome(page, mobile) {
  await page.goto(new URL('/', origin).href);
  await page.waitForSelector('html[data-home-ready]');
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.marketing-home-hero').evaluate((el) => el.offsetTop), 0);
  assert(
    await page
      .locator('.home-tagline')
      .evaluate(
        (el) =>
          el.getBoundingClientRect().height <= 2 * parseFloat(getComputedStyle(el).lineHeight) + 1,
      ),
  );
  const link = page.locator('.home-thaana-copy a[href="/design/"]');
  await link.scrollIntoViewIfNeeded();
  await page.waitForSelector('.marketing-header.is-shown');
  await checkHeader(page, mobile);
  const links = await marketingLinks(page);
  await link.click();
  await page.waitForURL('**/design/');
  await checkHeader(page, mobile);
  assert.deepEqual(await marketingLinks(page), links);
  assert.equal(
    await page.locator('.marketing-header [aria-current="page"]').first().getAttribute('href'),
    '/design/',
  );
}

try {
  for (const width of [320, 390, 430, 768, 1024, 1101, 1280, 1361, 1512, 1920]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      colorScheme: 'dark',
      reducedMotion: 'reduce',
    });
    page.on('pageerror', (error) => errors.push(error.message));
    if (width === 390 || width === 1512) await enterFromHome(page, width === 390);
    else await page.goto(new URL('/design/', origin).href);
    await page.waitForSelector('.design-page[data-ready]');
    await page.evaluate(() => document.fonts.ready);
    await checkLayout(page);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.waitForSelector('html[data-theme="light"]');
    await checkLayout(page);
    if (width === 390 || width === 1512) {
      for (const selector of ['.digital-sand-modes', '.forces-pill', '.cr-tags']) {
        const controls = page.locator(selector + ' button');
        for (const button of await controls.all()) {
          await button.focus();
          await page.keyboard.press('Enter');
          assert.equal(await button.getAttribute('aria-pressed'), 'true');
          assert.equal(await page.locator(selector + ' [aria-pressed="true"]').count(), 1);
        }
      }
      const reduce = page.getByRole('switch', { name: 'Reduce motion' });
      await reduce.click();
      await page.locator('.movement').scrollIntoViewIfNeeded();
      await page.waitForSelector('.movement.play');
      await reduce.click();
      assert.equal(await page.locator('.movement.play').count(), 0);
      assert.equal(
        await page
          .locator('.design-page')
          .evaluate(
            (el) =>
              el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
          ),
        0,
      );
    }
    await page.close();
    console.log('Verified /design/ at ' + width + 'px');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
