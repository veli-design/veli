import { expect, test } from '@playwright/test';

// Check the native editing element. Only Safari on iOS can verify the actual zoom.
for (const hasTouch of [true, false]) {
  test.describe(hasTouch ? 'touch' : 'desktop', () => {
    test.use({ hasTouch });
    for (const story of [
      'input--default',
      'search--playground',
      'textarea--default',
      'passwordinput--default',
      'combobox--default',
    ]) {
      test(`${story} keeps the expected compact field size`, async ({ page }) => {
        await page.goto(
          `/storybook/iframe.html?id=components-${story}&viewMode=story&veli-language=en`,
        );
        const field = page.locator('input:visible, textarea:visible').first();
        const size = hasTouch ? '16px' : '14px';
        await expect(field).toHaveCSS('font-size', size);
        await field.focus();
        await expect(field).toBeFocused();
        await expect(field).toHaveCSS('font-size', size);
      });
    }
  });
}
