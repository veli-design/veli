import { test, expect, type Page } from '@playwright/test';

const phoneAgent =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

test.use({ userAgent: phoneAgent });

async function delayHydration(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  let release!: () => void;
  const scripts = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() === 'script') await scripts;
    await route.continue();
  });
  await page.goto('/filters', { waitUntil: 'commit' });
  await expect(page.locator('[data-filter-search]')).toHaveAttribute('data-expanded', 'true');
  await expect(page.getByRole('searchbox')).toBeVisible();
  await expect(page.getByText('Showing 5 of 5')).toBeVisible();
  return { release, errors };
}

for (const width of [390, 1280]) {
  test(`${width}px preserves search typed before hydration and filters real results`, async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const { release, errors } = await delayHydration(page);
    const search = page.getByRole('searchbox');
    await search.pressSequentially('report');
    await expect(search).toHaveValue('report');
    await expect(page.getByText('Showing 5 of 5')).toBeVisible();
    release();
    await expect(page.getByText('Showing 2 of 5')).toBeVisible();
    await expect(search).toHaveValue('report');
    await expect(search).toBeFocused();
    await page.screenshot({ path: `/tmp/veli-pr-403-${browserName}-hydrated-search-${width}.png` });
    await search.fill('Annual');
    await expect(page.getByText('Showing 1 of 5')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

for (const withSearch of [false, true]) {
  test(`desktop hydration retains keyboard focus on Filters${withSearch ? ' and unfocused search text' : ''}`, async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const { release, errors } = await delayHydration(page);
    const search = page.getByRole('searchbox');
    if (withSearch) await search.pressSequentially('report');
    else await search.focus();
    await page.keyboard.press('Tab');
    const filters = page.getByRole('button', { name: 'Filters', exact: true });
    await expect(filters).toBeFocused();
    release();
    // The mobile label disappears only once the desktop Popover has replaced the Sheet.
    await expect(filters).toHaveText('');
    await expect(filters).toBeFocused();
    if (withSearch) {
      await expect(search).toHaveValue('report');
      await expect(page.getByText('Showing 2 of 5')).toBeVisible();
    }
    await page.screenshot({
      path: `/tmp/veli-pr-403-${browserName}-hydrated-filters-${withSearch}.png`,
    });
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Filters', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(filters).toBeFocused();
    await page.setViewportSize({ width: 390, height: 900 });
    await expect(filters).toHaveText('Filters');
    await expect(filters).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Filters', exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
}
