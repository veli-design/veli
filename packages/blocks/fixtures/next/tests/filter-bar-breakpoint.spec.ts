import { test, expect } from '@playwright/test';

for (const width of [599, 600, 601]) {
  test.describe(`${width}px toolbar boundary`, () => {
    test.use({
      javaScriptEnabled: false,
      viewport: { width, height: 900 },
      ...(width <= 600 ? { userAgent: 'Mozilla/5.0 iPhone Mobile/15E148 Safari/604.1' } : {}),
    });
    for (const path of ['/filters', '/filters/composition']) {
      test(`${path} has the correct first-paint layout`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator('[data-filter-search]')).toHaveAttribute(
          'data-expanded',
          String(width <= 600),
        );
        const search = page.getByRole('searchbox');
        if (width <= 600) {
          await expect(search).toBeVisible();
          expect((await search.boundingBox())!.width).toBeGreaterThanOrEqual(200);
        } else await expect(search).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width,
        );
      });
    }
  });
}
