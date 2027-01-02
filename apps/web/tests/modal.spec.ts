import { expect, test, type Locator, type Page } from '@playwright/test';

// Start the docs app with corepack pnpm --filter @tradenetcorp/veli-web dev --host 127.0.0.1 --port 4386.
// Run corepack pnpm --filter @tradenetcorp/veli-web exec playwright test tests/modal.spec.ts --browser=all.
test.use({ baseURL: 'http://127.0.0.1:4386', contextOptions: { reducedMotion: 'reduce' } });

async function openForm(page: Page, name = 'Scroll content only') {
  await page.goto('/docs/components/modal/#scrolling');
  const trigger = page.getByRole('button', { name });
  await trigger.scrollIntoViewIfNeeded();
  await expect(trigger.locator('xpath=ancestor::astro-island')).not.toHaveAttribute('ssr');
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Edit contact details' });
  await expect(dialog).toBeVisible();
  return {
    trigger,
    dialog,
    panel: dialog.locator('..'),
    body: dialog.locator('form').locator('..'),
    heading: dialog.getByRole('heading'),
    submit: dialog.getByRole('button', { name: 'Save changes' }),
    last: dialog.getByRole('textbox').last(),
  };
}

test('the default scrolls the header and actions with the form', async ({ page }) => {
  const { panel, body, heading, submit } = await openForm(page, 'Scroll entire modal');
  await expect(heading).toBeInViewport();
  await expect(submit).not.toBeInViewport();
  await panel.evaluate((node) => {
    node.scrollTop = node.scrollHeight;
  });
  await expect(heading).not.toBeInViewport();
  await expect(submit).toBeInViewport();
  expect(await body.evaluate((node) => node.scrollTop)).toBe(0);
});

test('a form that fits keeps its natural height and adds no tab stop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1600 });
  const { body, panel, last, submit } = await openForm(page);
  await expect(body).not.toHaveAttribute('tabindex');
  expect(await panel.evaluate((node) => node.clientHeight)).toBeLessThan(1600 * 0.9);
  await expect(last).toBeInViewport();
  await expect(submit).toBeInViewport();
});

// A single assertion can pass between two ResizeObserver callbacks in a layout loop.
async function expectStableOverflow(body: Locator, expected: string) {
  await expect(body).toHaveCSS('overflow-y', expected);
  const modes = await body.evaluate(async (node) => {
    const values = new Set<string>();
    for (let frame = 0; frame < 10; frame++) {
      await new Promise(requestAnimationFrame);
      values.add(getComputedStyle(node).overflowY);
    }
    return [...values];
  });
  expect(modes).toEqual([expected]);
}

test('fractional section heights stay on one side of the 96px cutoff', async ({ page }) => {
  const { body, dialog } = await openForm(page);
  await page.addStyleTag({
    content: `
    [role="dialog"] { max-height: 352px; }
    [role="dialog"] > :first-child { height: 140.55px; }
    [role="dialog"] > :last-child { height: 76px; }
    [role="dialog"] form { height: 447.6px; overflow: hidden; }
  `,
  });
  // 352 - 40px padding - 140.55 - 76 leaves 95.45px for the body.
  await expectStableOverflow(body, 'visible');
  await dialog.evaluate((node) => {
    node.style.maxHeight = '353px';
  });
  await expectStableOverflow(body, 'auto');
});

test('overriding content padding keeps wrapping stable across scroll modes', async ({ page }) => {
  const { body, panel } = await openForm(page);
  await panel.evaluate((node) => {
    node.style.width = '440px';
  });
  // Simulate a consumer's px-0 override. Both columns fit at 440px but wrap at 392px.
  await page.addStyleTag({
    content: `
    [role="dialog"] { max-height: 390px; }
    [role="dialog"] > :has(> form) { padding-inline: 0; }
    [role="dialog"] form {
      grid-template-columns: repeat(auto-fit, minmax(205px, 1fr));
      grid-auto-rows: 120px;
      gap: 0;
    }
    [role="dialog"] form > :nth-child(n+3) { display: none; }
  `,
  });
  await expectStableOverflow(body, 'visible');
  expect(await body.evaluate((node) => node.clientWidth)).toBe(440);
});

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 320, height: 640 },
]) {
  test(`content scrolling keeps actions visible at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const { trigger, dialog, panel, body, heading, submit, last } = await openForm(page);
    await expect(body).toHaveRole('region');
    await expect(body).toHaveAccessibleName('Edit contact details');
    await expect(submit).toBeInViewport({ ratio: 1 });
    await expect(last).not.toBeInViewport();
    const top = await heading.boundingBox();
    const bottom = await submit.boundingBox();
    const fields = dialog.getByRole('textbox');
    await fields.first().focus();
    const count = await fields.count();
    for (let i = 1; i < count; i++) {
      await page.keyboard.press('Tab');
    }
    await expect(last).toBeFocused();
    await expect(last).toBeInViewport({ ratio: 1 });
    expect(await body.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
    for (const container of [panel, dialog]) {
      expect(await container.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0);
    }
    expect(await heading.boundingBox()).toEqual(top);
    expect(await submit.boundingBox()).toEqual(bottom);
    await submit.focus();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Close dialog' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}

test('a shrinking visual viewport switches to one reachable dialog and back', async ({ page }) => {
  const { dialog, panel, body, heading, submit, last } = await openForm(page);
  await last.focus();
  await expect(last).toBeInViewport();
  // Model React Aria's visual viewport update without resizing the layout viewport.
  const overlay = panel.locator('..');
  await overlay.evaluate((node) => node.style.setProperty('--visual-viewport-height', '200px'));
  await expect(body).toHaveCSS('overflow-y', 'visible');
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport();
  expect(await panel.evaluate((node) => node.getBoundingClientRect().bottom)).toBeLessThanOrEqual(
    200,
  );
  await submit.focus();
  await expect(submit).toBeInViewport({ ratio: 1 });
  await dialog.evaluate((node) => {
    node.scrollTop = 0;
  });
  await expect(heading).toBeInViewport();
  await overlay.evaluate((node) => node.style.removeProperty('--visual-viewport-height'));
  await expect(body).toHaveCSS('overflow-y', 'auto');
  await expect(submit).toBeInViewport();
  await submit.click();
  await expect(dialog).toBeHidden();
});

test('short landscape screens keep the close and submit buttons reachable', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 240 });
  const { dialog, body, heading, submit } = await openForm(page);
  await expect(body).toHaveCSS('overflow-y', 'visible');
  await expect(heading).toBeInViewport();
  await submit.focus();
  await expect(submit).toBeInViewport({ ratio: 1 });
  await expect(heading).not.toBeInViewport();
  await dialog.getByRole('button', { name: 'Close dialog' }).focus();
  await expect(heading).toBeInViewport();
  await page.setViewportSize({ width: 640, height: 720 });
  await expect(body).toHaveCSS('overflow-y', 'auto');
  await expect(submit).toBeInViewport();
});
