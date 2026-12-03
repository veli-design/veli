import { test, expect } from '@playwright/test';
import { waitForMotion } from './wait-for-motion';

for (const story of ['with-page-content', 'switching-sites', 'default']) {
  test(`Storybook site header ${story}: skip link focuses the main landmark`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/storybook/iframe.html?id=blocks-site-header--${story}&viewMode=story`);

    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();

    await page.keyboard.press('Enter');
    await expect(page.locator('main#main-content')).toBeFocused();
  });
}

test('Storybook site header signed-in: mobile menu hands off to account and notification sheets', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/storybook/iframe.html?id=blocks-site-header--signed-in&viewMode=story');

  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Site menu' });
  await expect(menu).toBeVisible();

  const account = menu.getByRole('button', { name: 'Open account panel, Aishath Nuha' });
  const notifications = menu.getByRole('button', { name: 'Notifications, 2 Unread' });
  await expect(account).toHaveText(/Aishath Nuha/);
  await expect(notifications).toHaveText(/Notifications/);
  await expect(account).toHaveClass(/\bw-full\b/);
  await expect(notifications).toHaveClass(/\bw-full\b/);
  await account.click();
  await expect(page.getByRole('dialog', { name: 'Your account' })).toBeVisible();
  await waitForMotion(page);
  await expect(page.locator('#mobile-nav-menu')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Your account' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  await notifications.click();
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toBeVisible();
  await waitForMotion(page);
  await expect(page.locator('#mobile-nav-menu')).toHaveCount(0);
  await page.getByRole('button', { name: 'Close notifications' }).click();
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});

test('Storybook site header signed-in: disabled account row preserves an English name in Dhivehi', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(
    '/storybook/iframe.html?id=blocks-site-header--signed-in-disabled-account&viewMode=story&veli-language=dv',
  );

  await page.locator('button[aria-controls="mobile-nav-menu"]').click();
  const menu = page.locator('#mobile-nav-menu');
  await expect(menu).toHaveCSS('direction', 'rtl');

  const account = menu.getByRole('button', { name: /Nuha \(Admin\)/ });
  const accountName = account.getByText('Nuha (Admin)', { exact: true });
  await expect(account).toBeDisabled();
  await expect(accountName).toHaveAttribute('dir', 'auto');
  await expect(accountName).toHaveCSS('direction', 'ltr');
});
