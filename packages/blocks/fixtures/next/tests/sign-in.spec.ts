import { expect, test } from '@playwright/test';

const title = 'Sign in to continue';
const dhivehiTitle = 'ސައިން އިން ކުރައްވާ';
const dhivehiClose = 'ބަންދު ކުރައްވާ';
const dhivehiAction = 'ކުރިއަށް ދައްވާ';
const surface = '[data-veli-sign-in-surface]';
const background = '[data-veli-sign-in-background]';

test('renders the page heading and omits empty slots without dropping numeric content', async ({
  page,
}) => {
  const main = page.getByRole('main');
  for (const slots of ['empty', 'array', 'fragment']) {
    const response = await page.goto(`/sign-in?slots=${slots}`);
    expect(await response?.text()).toContain(title);
    await expect(main.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await expect(main.locator(background)).toHaveCount(0);
    // With no Back the content is a direct child; with no footer the action has no sibling.
    await expect(main.locator(`${surface} > div`)).toHaveCount(1);
    await expect(main.locator(`${surface} > div > div > div > h1`)).toHaveText(title);
    await expect(
      main
        .getByRole('button', { name: 'Continue with your account' })
        .locator('xpath=../..')
        .locator(':scope > div'),
    ).toHaveCount(1);
    await expect(main.getByRole('link', { name: 'Return to example' })).toHaveCount(0);
  }

  await page.goto('/sign-in?slots=zero');
  await expect(main.getByText('0', { exact: true })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Return to example' })).toHaveAttribute(
    'href',
    '/about',
  );
});

test('gives the dialog a name and restores focus after Escape and Close', async ({ page }) => {
  await page.goto('/sign-in?view=dialog');
  const trigger = page.getByRole('button', { name: 'Open sign-in' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: title });
  const close = dialog.getByRole('button', { name: 'Close sign-in' });
  await expect(dialog.getByRole('heading', { level: 2, name: title })).toBeVisible();
  await expect(close).toBeFocused();
  const bounds = await dialog.locator(surface).boundingBox();
  const button = await close.boundingBox();
  expect(button!.x).toBeGreaterThan(bounds!.x + bounds!.width / 2);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await expect(close).toBeFocused();
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('places Close at logical end and keeps long Dhivehi copy scrollable in a mobile sheet', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 520 });
  await page.goto('/sign-in?view=dialog&lang=dv&long=1&slots=empty');
  const trigger = page.getByRole('button', { name: 'Open sign-in' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: dhivehiTitle });
  const close = dialog.getByRole('button', { name: dhivehiClose });
  const heading = dialog.getByRole('heading', { level: 2, name: dhivehiTitle });
  await expect(dialog).toHaveCSS('direction', 'rtl');
  await expect(close).toBeFocused();
  await expect(heading).toBeInViewport();
  const bounds = await dialog.locator(surface).boundingBox();
  const button = await close.boundingBox();
  expect(button!.x - bounds!.x).toBeGreaterThanOrEqual(0);
  expect(button!.x - bounds!.x).toBeLessThan(32);
  expect(button!.y).toBeGreaterThanOrEqual(0);
  const action = dialog.getByRole('button', { name: dhivehiAction });
  await expect(action).not.toBeInViewport();
  await action.scrollIntoViewIfNeeded();
  await expect(action).toBeInViewport();
  await action.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.getByTestId('sign-in-presses')).toHaveText('1');
});

test('keeps host artwork out of accessibility, focus and pointer interaction', async ({ page }) => {
  await page.goto('/sign-in');
  const artwork = page.locator(background);
  await expect(artwork).toHaveAttribute('aria-hidden', 'true');
  await expect(artwork).toHaveAttribute('inert', '');
  await expect(artwork).toHaveCSS('pointer-events', 'none');
  expect(
    await artwork.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const target = document.elementFromPoint(rect.left + 50, rect.top + 50);
      return target !== null && !element.contains(target);
    }),
  ).toBe(true);
  const action = page.getByRole('button', { name: 'Continue with your account' });
  await page.keyboard.press('Tab');
  await expect(action).toBeFocused();
  await action.click();
  await expect(page.getByTestId('sign-in-presses')).toHaveText('1');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(artwork).toBeHidden();
});
