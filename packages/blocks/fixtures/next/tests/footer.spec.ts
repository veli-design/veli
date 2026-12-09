import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { warnAccessibilityViolations } from './accessibility.mjs';
import { waitForMotion } from './wait-for-motion';

test('copied footer renders, hydrates, preserves keyboard focus and Next navigation', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  await expect(footer).toHaveCount(1);
  // Scope to the footer — site-header also exposes an About nav link.
  const about = footer.getByRole('link', { name: 'About', exact: true });
  await page.getByRole('button', { name: 'Long entity' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Long ministry' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Fallback actions' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('textbox', { name: 'Host notes' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(about).toBeFocused();
  await expect(about).toHaveAttribute('data-focus-visible', 'true');
  await page.evaluate(() => {
    (window as Window & { navigationMarker?: string }).navigationMarker = 'retained';
  });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'About this service' })).toBeVisible();
  expect(
    await page.evaluate(() => (window as Window & { navigationMarker?: string }).navigationMarker),
  ).toBe('retained');
  expect(errors).toEqual([]);
});

test('mobile footer links share centered rows and the slot follows underneath', async ({
  page,
}) => {
  await page.setViewportSize({ width: 440, height: 800 });
  await page.goto('/');
  for (const width of [440, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const footer = page.getByRole('contentinfo');
    const bounds = await footer.evaluate((node) => {
      const root = node.getBoundingClientRect();
      const links = Array.from(node.querySelectorAll('a'), (a) => a.getBoundingClientRect());
      const toggle = node.querySelector('button')!.getBoundingClientRect();
      return {
        center: root.x + root.width / 2,
        linkCenter:
          (Math.min(...links.map((box) => box.left)) + Math.max(...links.map((box) => box.right))) /
          2,
        linkTops: links.map((box) => box.top),
        linkBottom: Math.max(...links.map((box) => box.bottom)),
        toggleTop: toggle.top,
        toggleCenter: toggle.x + toggle.width / 2,
      };
    });
    expect(Math.abs(bounds.linkCenter - bounds.center)).toBeLessThan(1);
    expect(Math.max(...bounds.linkTops) - Math.min(...bounds.linkTops)).toBeLessThan(1);
    expect(bounds.toggleTop).toBeGreaterThan(bounds.linkBottom);
    expect(Math.abs(bounds.toggleCenter - bounds.center)).toBeLessThan(1);
  }
});

test('RTL footer theme toggle follows the end links and cycles the scheme', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Fixture language' }).click();
  const footer = page.getByRole('contentinfo');
  const privacy = footer.getByRole('link', { name: 'ޕްރައިވަސީ' });
  const toggle = footer.getByRole('button', { name: 'ތީމު ބަދަލުކުރަން: އޮޓޯ' });
  await expect(toggle).toBeVisible();
  const [linkBox, toggleBox] = [await privacy.boundingBox(), await toggle.boundingBox()];
  // RTL: the slot follows the end links, so it sits to their left.
  expect(toggleBox!.x + toggleBox!.width).toBeLessThanOrEqual(linkBox!.x);
  await privacy.focus();
  await page.keyboard.press('Tab');
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(footer.getByRole('button', { name: 'ތީމު ބަދަލުކުރަން: އަލި' })).toBeFocused();
  await expect(footer.locator('output')).toHaveText('ތީމު: އަލި');
  await page.keyboard.press('Enter');
  await expect(footer.getByRole('button', { name: 'ތީމު ބަދަލުކުރަން: އަނދިރި' })).toBeFocused();
  // dark → system runs the wrap morph.
  await page.keyboard.press('Enter');
  await expect(footer.getByRole('button', { name: 'ތީމު ބަދަލުކުރަން: އޮޓޯ' })).toBeFocused();
  await expect(footer.locator('output')).toHaveText('ތީމު: އޮޓޯ');
});

test('closed theme label keeps its server style after hydration under reduced motion', async ({
  page,
}) => {
  // Production builds do not report attribute mismatches, so compare the styles directly.
  const closedTransform = 'translateY(3px) scale(0.96)';
  const html = await (await page.request.get('/')).text();
  expect(html).toContain(closedTransform);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  const pill = footer.locator('span[aria-hidden="true"]', { hasText: 'Automatic' });
  await expect(footer.getByRole('button', { name: 'Change theme: Automatic' })).toBeVisible();
  await waitForMotion(page);
  expect(await pill.evaluate((element) => element.style.transform)).toBe(closedTransform);
});

for (const width of [320, 1280])
  for (const language of ['en', 'dv'])
    for (const theme of ['light', 'dark']) {
      test(`${width}px ${language} ${theme}: reflow and accessibility`, async ({
        page,
      }, testInfo) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/');
        // Root fixture uses Fixture* labels so they do not collide with site-header controls.
        if (language === 'dv') await page.getByRole('button', { name: 'Fixture language' }).click();
        if (theme === 'dark') await page.getByRole('button', { name: 'Fixture theme' }).click();
        await waitForMotion(page);
        const results = await new AxeBuilder({ page }).analyze();
        await warnAccessibilityViolations(results);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true);
        await page.screenshot({ path: testInfo.outputPath('footer.png'), fullPage: true });
        // Open the label pill for every scheme (system → light → dark → system) and check reflow
        // while it is fully shown. The dark step also renders the pill in dark mode.
        const footer = page.getByRole('contentinfo');
        const toggle = footer.getByRole('button', { name: /:/ });
        const labels =
          language === 'dv' ? ['އަލި', 'އަނދިރި', 'އޮޓޯ'] : ['Light', 'Dark', 'Automatic'];
        for (const label of labels) {
          await toggle.click();
          const pill = footer
            .locator('span[aria-hidden="true"]')
            .filter({ hasText: new RegExp(`^${label}$`) });
          await expect(pill).toHaveCSS('opacity', '1');
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
          ).toBe(true);
          if (label === labels[1])
            await page.screenshot({
              path: testInfo.outputPath('theme-pill-dark.png'),
              fullPage: true,
            });
        }
        if (theme === 'dark') await page.getByRole('button', { name: 'Fixture theme' }).click();
        await page.getByRole('button', { name: 'Long labels' }).click();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true);
        await page.evaluate(() => {
          document.documentElement.style.fontSize = '32px';
        });
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true);
        await page.screenshot({
          path: testInfo.outputPath('long-labels-large-text.png'),
          fullPage: true,
        });
      });
    }
