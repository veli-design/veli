import { expect, test } from '@playwright/test';

for (const path of ['/shell', '/errors']) {
  test(`footer language and keyboard shortcut work on ${path}`, async ({ page }) => {
    await page.goto(path);
    const footerSwitch = page.getByRole('button', { name: 'ދިވެހި', exact: true });
    const languageProvider = page.locator('[data-color-scheme][lang]').first();
    const tooltip = page.getByRole('tooltip');
    await expect(footerSwitch).toHaveAttribute('aria-keyshortcuts', 'Alt+T');
    await footerSwitch.click();

    const english = page.getByRole('button', { name: 'English', exact: true });
    await expect(english).toBeVisible();
    await expect(english).toBeFocused();
    await expect(languageProvider).toHaveAttribute('dir', 'rtl');

    await page.mouse.move(0, 0);
    await english.hover();
    await expect(tooltip).toHaveText('Alt/Option+T');
    await page.mouse.move(0, 0);
    await expect(tooltip).toHaveCount(0);

    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(english).toBeFocused();
    await expect(tooltip).toHaveText('Alt/Option+T');

    await page.keyboard.press('Alt+t');
    await expect(footerSwitch).toBeVisible();
    await expect(languageProvider).toHaveAttribute('dir', 'ltr');

    await footerSwitch.dispatchEvent('keydown', { code: 'KeyT', key: '†', altKey: true });
    await expect(english).toBeVisible();
    await english.dispatchEvent('keydown', { code: 'KeyT', key: 't', altKey: true, repeat: true });
    await expect(english).toBeVisible();
  });
}

test('the shortcut follows the logical key on alternate keyboard layouts', async ({ page }) => {
  await page.goto('/shell');
  const footerSwitch = page.getByRole('button', { name: 'ދިވެހި', exact: true });
  await footerSwitch.click();
  const english = page.getByRole('button', { name: 'English', exact: true });
  await expect(english).toBeFocused();

  const altYWasNotCanceled = await english.evaluate((button) =>
    button.dispatchEvent(
      new KeyboardEvent('keydown', {
        altKey: true,
        bubbles: true,
        cancelable: true,
        code: 'KeyT',
        key: 'y',
      }),
    ),
  );
  expect(altYWasNotCanceled).toBe(true);
  await expect(english).toBeVisible();

  await english.dispatchEvent('keydown', { altKey: true, code: 'KeyK', key: 't' });
  await expect(footerSwitch).toBeVisible();
});

test('Alt+T leaves the language alone while typing in a field', async ({ page }) => {
  await page.goto('/shell');
  await page.getByRole('main').evaluate((main) => main.append(document.createElement('textarea')));
  const textbox = page.getByRole('textbox');
  await textbox.focus();
  await page.keyboard.press('Alt+t');
  await expect(page.getByRole('button', { name: 'ދިވެހި', exact: true })).toBeVisible();
  await expect(textbox).toBeFocused();
});
