import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { warnAccessibilityViolations } from './accessibility.mjs';
import { waitForMotion } from './wait-for-motion';

test.describe('header before hydration', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 720 } });

  test('server HTML shows desktop actions and CSS hides them on mobile', async ({ page }) => {
    await page.goto('/');
    const header = page.locator('[data-header-surface]');
    await expect(header.getByRole('button', { name: 'Sign In' })).toBeVisible();
    await expect(header.getByRole('button', { name: 'Notifications' })).toBeVisible();

    await page.goto('/header-handoff');
    const search = header.getByRole('button', { name: 'Search gov.mv' });
    const account = header.getByRole('button', { name: 'Account' });
    const notifications = header.getByRole('button', { name: 'Notifications' });
    await expect(search).toBeVisible();
    for (const trigger of [account, notifications]) {
      await expect(trigger).toBeVisible();
      await expect(trigger).toHaveCSS('width', '44px');
      await expect(trigger).toHaveCSS('height', '44px');
    }

    await page.setViewportSize({ width: 375, height: 720 });
    await expect(search).toHaveCount(0);
    await expect(account).toHaveCount(0);
    await expect(notifications).toHaveCount(0);
    await expect(header.getByRole('button', { name: 'Open menu' })).toBeVisible();
  });
});

for (const { path, searchName, lastAction } of [
  { path: '/', searchName: 'Search', lastAction: /^Sign In$/ },
  { path: '/header-handoff', searchName: 'Search gov.mv', lastAction: /^Account, Aisha Ahmed$/ },
]) {
  test(`short mobile menu keeps search, links and actions reachable on ${path}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 260 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);

    const menuButton = page.getByRole('button', { name: 'Open menu' });
    await menuButton.click();
    const menu = page.getByRole('dialog', { name: 'Site menu' });
    const search = menu.getByRole('button', { name: searchName });
    await search.scrollIntoViewIfNeeded();
    await expect(search).toBeInViewport();

    const action = menu.getByRole('button', { name: lastAction });
    await action.scrollIntoViewIfNeeded();
    await expect(action).toBeInViewport();

    const privacy = menu.getByRole('link', { name: 'Privacy' });
    await privacy.focus();
    await expect(privacy).toBeInViewport();
    await page.setViewportSize({ width: 1121, height: 720 });
    await expect(menu).toHaveCount(0);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
    await expect(page.getByRole('button', { name: 'Open app switcher' })).toBeFocused();

    await page.setViewportSize({ width: 375, height: 260 });
    await menuButton.click();
    await search.scrollIntoViewIfNeeded();
    await expect(search).toBeInViewport();
  });
}

test('app switcher opens, filters, closes with Escape, and returns focus', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  const trigger = page.getByRole('button', { name: 'Open app switcher' });
  await trigger.click();
  await expect(
    page.getByRole('heading', { name: 'Browse government apps and sites' }),
  ).toBeVisible();

  const search = page.getByRole('searchbox', { name: 'Search apps and sites' }).first();
  await search.fill('Locker');
  await expect(page.getByRole('option', { name: 'Locker' })).toBeVisible();
  await search.fill('Applications');
  await expect(page.getByRole('option', { name: 'My Applications' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Browse government apps and sites' })).toHaveCount(
    0,
  );
  await expect(trigger).toBeFocused();
  expect(errors).toEqual([]);
});

test('mobile menu moves search and sign in out of the header bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');

  const header = page.locator('[data-header-surface]');
  await expect(header.getByRole('button', { name: 'Search' })).toHaveCount(0);
  await expect(header.getByRole('button', { name: 'Sign In' })).toHaveCount(0);
  await expect(header.getByRole('button', { name: 'Notifications' })).toHaveCount(0);
  await expect(header.getByRole('button', { name: 'Account' })).toHaveCount(0);
  await expect(header.getByRole('button')).toHaveCount(2);
  await expect(header.getByRole('button', { name: 'Open app switcher' })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Open menu' })).toBeVisible();

  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Site menu' });
  await expect(menu).toBeVisible();
  const search = menu.getByRole('button', { name: 'Search' });
  const signIn = menu.getByRole('button', { name: 'Sign In' });
  await expect(search).toBeVisible();
  await expect(signIn).toBeVisible();
  await expect(signIn).toHaveClass(/\bw-full\b/);
  await expect(menu.getByRole('button', { name: 'Notifications' })).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Account' })).toBeVisible();

  await menu.getByRole('button', { name: 'Notifications' }).click();
  await expect(menu).toBeVisible();

  await search.click();
  await expect(page.getByRole('dialog', { name: 'Site menu' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Sign In' }).click();
  await expect(page.getByRole('dialog', { name: 'Site menu' })).toHaveCount(0);
});

test('long ministry title stays within three lines on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Long ministry' }).click();

  const title = page.getByText('Ministry of Education, Higher Education and Skills Development', {
    exact: true,
  });
  await expect(title).toBeVisible();
  const withinThreeLines = await title.evaluate((el) => {
    const lineHeight = Number.parseFloat(getComputedStyle(el).lineHeight);
    const height = el.getBoundingClientRect().height;
    return Number.isFinite(lineHeight) && height <= lineHeight * 3 + 1;
  });
  expect(withinThreeLines).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('tablet header keeps search and sign in in the bar without a menu duplicate', async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await page.goto('/');

  const header = page.locator('[data-header-surface]');
  await expect(header.getByRole('button', { name: 'Search' })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Sign In' })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Notifications' })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Account' })).toBeVisible();

  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Site menu' });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Search' })).toHaveCount(0);
  await expect(menu.getByRole('button', { name: 'Sign In' })).toHaveCount(0);
  await expect(menu.getByRole('button', { name: 'Notifications' })).toHaveCount(0);
  await expect(menu.getByRole('button', { name: 'Account' })).toHaveCount(0);
  await expect(header.getByRole('button', { name: 'Search' })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Sign In' })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Notifications' })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Account' })).toBeVisible();
});

test('mobile menu opens and closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('dialog', { name: 'Site menu' })).toBeVisible();
  await page.getByRole('button', { name: 'Close menu' }).click();
  await expect(page.getByRole('dialog', { name: 'Site menu' })).toHaveCount(0);
});

test('fallback actions close the mobile menu and restore page scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Fallback actions' }).click();

  const overflowAtRest = await page.evaluate(() => document.body.style.overflow);
  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Site menu' });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Search' })).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Sign In' })).toBeVisible();

  await menu.getByRole('button', { name: 'Sign In' }).click();
  await expect(page.getByRole('dialog', { name: 'Site menu' })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(overflowAtRest);
  expect(overflowAtRest).not.toBe('hidden');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  await page.getByRole('button', { name: 'Open menu' }).click();
  const reopened = page.getByRole('dialog', { name: 'Site menu' });
  await expect(reopened).toBeVisible();
  await reopened.getByRole('button', { name: 'Search' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Site menu' })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(overflowAtRest);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});

test('keyboard activation of a mobile action returns focus to the menu button', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Site menu' });
  await menu.getByRole('button', { name: 'Sign In' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Site menu' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Open menu' })).not.toBeFocused();
});

test('resizing to the bar breakpoint during menu exit never mounts a second action', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('dialog', { name: 'Site menu' })).toBeVisible();

  // Track the highest number of "Sign In" buttons in the DOM from here on.
  await page.evaluate(() => {
    const countSignIn = () =>
      Array.from(document.querySelectorAll('button')).filter(
        (button) => button.textContent?.trim() === 'Sign In',
      ).length;
    const state = { max: countSignIn() };
    (window as unknown as { __signInMax: typeof state }).__signInMax = state;
    new MutationObserver(() => {
      state.max = Math.max(state.max, countSignIn());
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });

  // Close, then widen before the 220ms exit animation finishes.
  await page.getByRole('button', { name: 'Close menu' }).click();
  await page.setViewportSize({ width: 640, height: 800 });

  await expect(page.getByRole('dialog', { name: 'Site menu' })).toHaveCount(0);
  await expect(
    page.locator('[data-header-surface]').getByRole('button', { name: 'Sign In' }),
  ).toHaveCount(1);
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __signInMax: { max: number } }).__signInMax.max),
    )
    .toBe(1);
});

test('each mobile header action mounts once across breakpoints', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Fallback actions' }).click();

  const signIn = page.getByRole('button', { name: 'Sign In', includeHidden: true });
  const notifications = page.getByRole('button', { name: 'Notifications', includeHidden: true });
  await expect(signIn).toHaveCount(0);
  // barActions keeps one mounted instance hidden in the bar while the mobile menu is closed.
  await expect(notifications).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Notifications' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(signIn).toHaveCount(1);
  await expect(notifications).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Notifications' })).toHaveCount(1);

  await page.setViewportSize({ width: 768, height: 800 });
  await expect(signIn).toHaveCount(1);
  await expect(notifications).toHaveCount(1);
  await expect(
    page.locator('[data-header-surface]').getByRole('button', { name: 'Sign In' }),
  ).toHaveCount(1);
  await expect(
    page.locator('[data-header-surface]').getByRole('button', { name: 'Notifications' }),
  ).toHaveCount(1);
});

test('opening the mobile menu at the top of the page does not move main', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, 0));
  const main = page.locator('main');
  const topAtRest = await main.evaluate((element) => element.getBoundingClientRect().top);

  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('dialog', { name: 'Site menu' })).toBeVisible();
  expect(await main.evaluate((element) => element.getBoundingClientRect().top)).toBe(topAtRest);

  await page.getByRole('button', { name: 'Close menu' }).click();
  await expect(page.getByRole('dialog', { name: 'Site menu' })).toHaveCount(0);
  expect(await main.evaluate((element) => element.getBoundingClientRect().top)).toBe(topAtRest);
});

test('floating header hides on scroll down and returns on scroll up', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const surface = page.locator('[data-header-surface]');
  await expect(surface).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForTimeout(200);
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(200);
  await expect(surface).toHaveAttribute('aria-hidden', 'true');

  await page.evaluate(() => window.scrollTo(0, 300));
  await page.waitForTimeout(200);
  await expect(surface).not.toHaveAttribute('aria-hidden', 'true');
});

for (const language of ['en', 'dv'] as const) {
  test(`standalone floating mobile header can switch from ${language} without opening the menu`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const shell = page.locator('.min-h-screen');
    const surface = page.locator('[data-header-surface]');
    const englishSwitchName = 'Change language';
    const dhivehiSwitchName = 'ބަސް ބަދަލުކުރޭ';
    if (language === 'dv') await page.getByRole('button', { name: englishSwitchName }).click();
    await expect(shell).toHaveAttribute('lang', language);
    const switchName = language === 'en' ? englishSwitchName : dhivehiSwitchName;
    const targetLanguage = language === 'en' ? 'dv' : 'en';

    await expect(page.getByRole('button', { name: switchName })).toHaveCount(1);
    await expect(surface.getByRole('button', { name: switchName })).toHaveCount(0);
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect(surface).toHaveAttribute('aria-hidden', 'true');
    await page.evaluate(() => window.scrollTo(0, 300));

    const floatingSwitch = surface.getByRole('button', { name: switchName });
    await expect(floatingSwitch).toBeInViewport();
    await expect(page.getByRole('button', { name: switchName })).toHaveCount(1);
    await expect(floatingSwitch.locator(`[lang="${targetLanguage}"]`)).toHaveText(
      language === 'en' ? 'ދިވެހި' : 'English',
    );
    await floatingSwitch.click();
    await expect(shell).toHaveAttribute('lang', targetLanguage);
    await expect(page.locator('#mobile-nav-menu')).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });
}

test('banner language switch toggles to the target language', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  const enSwitch = page.getByRole('button', { name: 'Change language' });
  await expect(enSwitch).toHaveText('ދިވެހި');
  await enSwitch.click();
  await expect(page.locator('.min-h-screen')).toHaveAttribute('dir', 'rtl');

  const dvSwitch = page.getByRole('button', { name: 'ބަސް ބަދަލުކުރޭ' });
  await expect(dvSwitch).toHaveText('English');
  await dvSwitch.click();
  await expect(page.locator('.min-h-screen')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('button', { name: 'Change language' })).toHaveText('ދިވެހި');
});

test('mobile banner separates the one-tap language switch from the official label', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');

  const enSwitch = page.getByRole('button', { name: 'Change language' });
  const divider = page.locator('aside [role="separator"][aria-orientation="vertical"]');
  await expect(divider).toBeVisible();
  await expect(divider).toHaveCSS('height', '12px');
  await expect(enSwitch.locator('[lang="dv"]')).toHaveText('ދިވެހި');
  await expect(enSwitch).toBeInViewport();
  await enSwitch.click();
  const dvSwitch = page.getByRole('button', { name: 'ބަސް ބަދަލުކުރޭ' });
  await expect(dvSwitch.locator('[lang="en"]')).toHaveText('English');
  await dvSwitch.click();

  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Site menu' });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Change language' })).toHaveCount(0);
});

test('RTL layout does not overflow and passes axe', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Fixture language' }).click();
  // Fixture shell + VeliProvider both set dir; assert the page shell is RTL.
  await expect(page.locator('.min-h-screen')).toHaveAttribute('dir', 'rtl');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  const results = await new AxeBuilder({ page }).analyze();
  await warnAccessibilityViolations(results);
});

test('app switcher filters to a site list and moves the highlight with arrows', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open app switcher' }).click();

  await expect(page.getByRole('listbox', { name: 'Apps' })).toBeVisible();
  const govmv = page.getByRole('option', { name: /Gov\.mv/ });
  const applications = page.getByRole('option', { name: 'My Applications' });
  await expect(govmv).toHaveAttribute('data-highlighted', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(applications).toHaveAttribute('data-highlighted', 'true');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/about$/);

  await page.goto('/');
  await page.getByRole('button', { name: 'Open app switcher' }).click();
  await page.getByRole('button', { name: 'Filter' }).click();
  await page.getByRole('menuitemradio', { name: 'Sites only' }).click();
  const summary = page.locator('p', { hasText: 'Showing all Sites:' });
  await expect(summary).toContainText('15 results');

  const defence = page.getByRole('option', { name: 'Minister of Defence and National Service' });
  const foreign = page.getByRole('option', { name: 'Minister of Foreign Affairs' });
  await expect(defence).toHaveAttribute('data-highlighted', 'true');
  // Selecting a filter returns focus to its trigger, whose arrows open the menu.
  await defence.focus();
  await page.keyboard.press('ArrowRight');
  await expect(foreign).toHaveAttribute('data-highlighted', 'true');
  await expect(defence).not.toHaveAttribute('data-highlighted', 'true');
});

test('app switcher leaves host textarea and header actions keys alone while open', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open app switcher' }).click();
  await expect(
    page.getByRole('heading', { name: 'Browse government apps and sites' }),
  ).toBeVisible();

  const govmv = page.getByRole('option', { name: /Gov\.mv/ });
  const search = page.getByRole('searchbox', { name: 'Search apps and sites' }).first();
  await expect(govmv).toHaveAttribute('data-highlighted', 'true');

  // Sibling editable outside the switcher panel (Faz's reproduction). Dispatch from the
  // host control so aria-modal focus traps cannot mask the regression.
  const notes = page.getByRole('textbox', { name: 'Host notes' });
  await notes.evaluate((el: HTMLTextAreaElement) => {
    el.focus();
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
    );
  });
  await expect(govmv).toHaveAttribute('data-highlighted', 'true');

  await notes.evaluate((el: HTMLTextAreaElement) => {
    el.focus();
    for (const key of 'hello') {
      el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    }
  });
  await expect(search).toHaveValue('');

  await notes.evaluate((el: HTMLTextAreaElement) => {
    el.focus();
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
  });
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole('heading', { name: 'Browse government apps and sites' }),
  ).toBeVisible();

  // Faded host actions stay inert; keys must not redirect into Search.
  await page
    .getByRole('button', { name: 'Sign In', includeHidden: true })
    .evaluate((el: HTMLButtonElement) => {
      el.focus();
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true, cancelable: true }));
    });
  await expect(search).toHaveValue('');
});

test('app switcher Filter arrow opens the menu and type-to-search reaches Search', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open app switcher' }).click();

  // Dialog surface holds focus on open — type-to-search must still reach Search.
  const search = page.getByRole('searchbox', { name: 'Search apps and sites' }).first();
  await page.keyboard.type('L');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('L');

  // From Search, arrows move the highlight (not the text caret).
  const applications = page.getByRole('option', { name: 'My Applications' });
  const locker = page.getByRole('option', { name: 'Locker' });
  await expect(applications).toHaveAttribute('data-highlighted', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(locker).toHaveAttribute('data-highlighted', 'true');
  await expect(locker).toBeFocused();

  // Typing / Backspace from an option returns focus to Search and edits the query.
  await page.keyboard.press('Backspace');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await page.keyboard.type('Loc');
  await expect(search).toHaveValue('Loc');
  await page.keyboard.press('ArrowRight');
  await expect(locker).toBeFocused();
  await page.keyboard.type('k');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('Lock');

  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Browse government apps and sites' })).toHaveCount(
    0,
  );

  await page.getByRole('button', { name: 'Open app switcher' }).click();
  const filter = page.getByRole('button', { name: 'Filter' });
  await expect(filter).toHaveAttribute('aria-haspopup', /^(true|menu)$/);
  await filter.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitemradio', { name: 'Show all' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menuitemradio', { name: 'Show all' })).toHaveCount(0);

  await filter.click();
  await page.getByRole('menuitemradio', { name: 'Sites only' }).click();
  const defence = page.getByRole('option', { name: 'Minister of Defence and National Service' });
  await expect(defence).toHaveAttribute('data-highlighted', 'true');
  await defence.focus();

  await page.keyboard.type('m');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('m');
});

test('app switcher tiles show a focus ring after Tab but not for arrows or hover', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open app switcher' }).click();

  const filter = page.getByRole('button', { name: 'Filter' });
  const focusedTile = page.locator('[role="option"]:focus');

  await filter.focus();
  await page.keyboard.press('Tab');
  await expect(focusedTile).toBeVisible();
  await expect(focusedTile).not.toHaveCSS('box-shadow', 'none');

  await page.keyboard.press('ArrowRight');
  await expect(focusedTile).toBeVisible();
  await expect(focusedTile).toHaveCSS('box-shadow', 'none');

  await filter.focus();
  await page.keyboard.press('Tab');
  await expect(focusedTile).not.toHaveCSS('box-shadow', 'none');

  // Moving the cursor over non-tile space must not hide the ring from keyboard focus.
  await page.getByRole('heading', { name: 'Browse government apps and sites' }).hover();
  await expect(focusedTile).not.toHaveCSS('box-shadow', 'none');

  await focusedTile.hover();
  await expect(focusedTile).toHaveCSS('box-shadow', 'none');
});

test('app switcher keeps You are here on the current grid tile', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open app switcher' }).click();
  await page.getByRole('button', { name: 'Filter' }).click();
  await page.getByRole('menuitemradio', { name: 'Apps only' }).click();

  const current = page.getByRole('option', { name: /Gov\.mv/ });
  await expect(current.getByText('You are here')).toBeVisible();
  const tile = await current.evaluate((option) => {
    const name = Array.from(option.querySelectorAll('p')).find((el) =>
      el.textContent?.includes('Gov.mv'),
    );
    const pill = Array.from(option.querySelectorAll('span')).find((el) =>
      el.textContent?.includes('You are here'),
    );
    const icon = option.querySelector('div');
    const tileBox = option.getBoundingClientRect();
    const pillBox = pill?.getBoundingClientRect();
    return {
      direction: getComputedStyle(option).flexDirection,
      clamp: name ? getComputedStyle(name).webkitLineClamp : '',
      labelMax: name ? getComputedStyle(name).maxWidth : '',
      pillWidth: pillBox ? Math.round(pillBox.width) : 0,
      tileWidth: Math.round(tileBox.width),
      iconWidth: icon ? Math.round(icon.getBoundingClientRect().width) : 0,
    };
  });
  expect(tile.direction).toBe('column');
  expect(tile.clamp === 'none' || tile.clamp === '').toBe(true);
  expect(tile.labelMax).toBe('141px');
  expect(tile.iconWidth).toBe(56);
  expect(tile.pillWidth).toBeGreaterThan(70);
  expect(tile.pillWidth).toBeLessThan(tile.tileWidth - 24);

  const infoPanel = page.getByRole('complementary');
  await expect(infoPanel).toBeVisible();
  const infoWidth = await infoPanel.evaluate((aside) => {
    const match = Array.from(aside.querySelectorAll('div')).find((el) => {
      const box = el.getBoundingClientRect();
      return box.width >= 80 && box.width <= 100 && Math.abs(box.width - box.height) < 2;
    });
    return match ? Math.round(match.getBoundingClientRect().width) : 0;
  });
  expect(infoWidth).toBe(88);
});

test('app switcher shows the search empty state when nothing matches', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open app switcher' }).click();

  const search = page.getByRole('searchbox', { name: 'Search apps and sites' }).first();
  await search.fill('aasandha');

  await expect(page.getByText('No apps or sites match “aasandha”', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Check the spelling, or clear the search to see all GOVMV apps and sites.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole('option')).toHaveCount(0);
});

test('app switcher shows a scroll hint and keeps filtered results in the grid', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open app switcher' }).click();

  await expect(page.getByRole('button', { name: 'View more', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'View less', exact: true })).toHaveCount(0);

  const hint = page.locator('button', { hasText: 'Scroll to view more' });
  await expect(hint).toBeVisible();
  await expect(hint).toHaveAttribute('tabindex', '0');

  const scroller = page.locator('[data-switcher-scroll]');
  await hint.click();
  await expect
    .poll(() => scroller.evaluate((el) => (el as HTMLElement).scrollTop))
    .toBeGreaterThan(4);

  await page.getByRole('button', { name: 'Filter' }).click();
  await page.getByRole('menuitemradio', { name: 'Sites only' }).click();
  const defence = page.getByRole('option', { name: 'Minister of Defence and National Service' });
  await expect(defence).toBeVisible();
  const box = await defence.evaluate((el) => {
    const grid = el.closest('[role="listbox"], [role="grid"]');
    return {
      direction: getComputedStyle(el).flexDirection,
      width: Math.round(el.getBoundingClientRect().width),
      columns: grid ? getComputedStyle(grid).gridTemplateColumns : '',
    };
  });
  expect(box.direction).toBe('column');
  expect(box.width).toBe(165);
  expect(box.columns).toContain('165px');

  await page.setViewportSize({ width: 1600, height: 966 });
  const gutter = await defence.evaluate((el) => {
    const next = el.nextElementSibling;
    if (!(next instanceof HTMLElement)) return null;
    const a = el.getBoundingClientRect();
    const b = next.getBoundingClientRect();
    return {
      gap: Math.round(b.left - a.right),
      sameRow: Math.abs(a.top - b.top) < 2,
    };
  });
  expect(gutter?.sameRow).toBe(true);
  expect(gutter?.gap).toBeGreaterThanOrEqual(18);
  expect(gutter?.gap).toBeLessThanOrEqual(24);

  const search = page.getByRole('searchbox', { name: 'Search apps and sites' }).first();
  await search.fill('Locker');
  await expect(hint).toHaveAttribute('aria-hidden', 'true');
  await expect(hint).toHaveAttribute('tabindex', '-1');
});

test('entity name wraps and the mobile menu starts at 1120px', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Long entity' }).click();

  const title = page.getByText(
    'Ministry of Fisheries, Agriculture and Ocean Resources, Longer Affairs, National Planning, Coastal Administration, and Maritime Safety',
  );
  await expect(title).toBeVisible();
  const metrics = await title.evaluate((el) => {
    const style = getComputedStyle(el);
    const header = el.closest('[data-header-surface]');
    return {
      width: Math.round(el.getBoundingClientRect().width),
      clamp: style.webkitLineClamp,
      headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
    };
  });
  expect(metrics.width).toBeLessThanOrEqual(320);
  expect(metrics.clamp === 'none' || metrics.clamp === '').toBe(true);
  expect(metrics.headerHeight).toBeGreaterThan(72);

  await page.setViewportSize({ width: 1120, height: 800 });
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();

  await page.setViewportSize({ width: 1121, height: 800 });
  await expect(page.getByRole('button', { name: 'Open menu' })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
});

test('reduced motion still opens the app switcher', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open app switcher' }).click();
  await expect(
    page.getByRole('heading', { name: 'Browse government apps and sites' }),
  ).toBeVisible();
});

async function pasteSearchQuery(
  page: import('@playwright/test').Page,
  search: import('@playwright/test').Locator,
  text: string,
) {
  await search.focus();
  await search.evaluate((el: HTMLInputElement) => {
    el.select();
  });
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(async (value) => {
    await navigator.clipboard.writeText(value);
  }, text);
  await page.keyboard.press('ControlOrMeta+v');
}

test('Dhivehi mode forces Thaana search and never falls back to English names', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Fixture language' }).click();
  await expect(page.locator('.min-h-screen')).toHaveAttribute('dir', 'rtl');

  await page.getByRole('button', { name: 'އެޕު މެނޫ ހުޅުވާ' }).click();
  await expect(
    page.getByRole('heading', { name: 'ސަރުކާރުގެ ޚިދުމަތްތަކާއި ސައިޓްތައް ބަލަން' }),
  ).toBeVisible();

  const search = page.getByRole('searchbox', { name: 'އެޕުތަކާއި ސައިޓްތައް ހޯދަން' }).first();

  await page.keyboard.type('lokar');
  await expect(search).toHaveValue('ލޮކަރ');
  await expect(page.getByRole('option', { name: 'ލޮކަރ' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'ހުށަހެޅުންތައް' })).toHaveCount(0);

  // Replacing a selected character with the identical mapped character keeps the value,
  // moves the caret after it, and leaves the next keystroke in native undo history. Select
  // the trailing standalone ރ: Thaana vowel marks join the preceding letter into one
  // grapheme, so selecting the first letter would natively replace "ލޮ" as a unit.
  await search.evaluate((el: HTMLInputElement) => el.setSelectionRange(4, 5));
  await page.keyboard.type('r');
  await expect(search).toHaveValue('ލޮކަރ');
  await page.keyboard.type('r');
  await expect(search).toHaveValue('ލޮކަރރ');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(search).toHaveValue('ލޮކަރ');
  // Dhivehi counts put digits before the noun: "1 ނަތީޖާ", not "ނަތީޖާ 1".
  await expect(page.getByText(/^1 ނަތީޖާ/).first()).toBeVisible();
  await expect(page.getByText(/1 އެޕު/).first()).toBeVisible();

  await search.fill('ލޮ');
  await expect(page.getByRole('option', { name: 'ލޮކަރ' })).toBeVisible();

  await pasteSearchQuery(page, search, 'Locker');
  await expect(search).toHaveValue('Locker');
  await expect(page.getByRole('option')).toHaveCount(0);
  await expect(
    page.getByText('“Locker” އާ ގުޅޭ އެޕެއް ނުވަތަ ސައިޓެއް ނުފެނުނު', { exact: true }),
  ).toBeVisible();

  await pasteSearchQuery(page, search, 'Wallet');
  await expect(search).toHaveValue('Wallet');
  await expect(page.getByRole('option')).toHaveCount(0);

  await pasteSearchQuery(page, search, 'Gov.mv');
  await expect(search).toHaveValue('Gov.mv');
  await expect(page.getByRole('option', { name: /Gov\.mv/ })).toBeVisible();

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/$/);
});

test('language switch while open changes matching and Thaana translation immediately', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open app switcher' }).click();

  const searchEn = page.getByRole('searchbox', { name: 'Search apps and sites' }).first();
  await searchEn.fill('Locker');
  await expect(page.getByRole('option', { name: 'Locker' })).toBeVisible();

  // Native click is intercepted by the modal overlay, so dispatch it from the page.
  await page.getByRole('button', { name: 'Fixture language' }).evaluate((el: HTMLButtonElement) => {
    el.click();
  });
  await expect(page.locator('.min-h-screen')).toHaveAttribute('dir', 'rtl');
  await expect(
    page.getByRole('heading', { name: 'ސަރުކާރުގެ ޚިދުމަތްތަކާއި ސައިޓްތައް ބަލަން' }),
  ).toBeVisible();

  await expect(page.getByRole('option', { name: 'Locker' })).toHaveCount(0);
  await expect(page.getByRole('option', { name: 'ލޮކަރ' })).toHaveCount(0);

  const searchDv = page.getByRole('searchbox', { name: 'އެޕުތަކާއި ސައިޓްތައް ހޯދަން' }).first();
  await searchDv.fill('');
  await searchDv.focus();
  await page.keyboard.type('lok');
  await expect(searchDv).toHaveValue('ލޮކ');
  await expect(page.getByRole('option', { name: 'ލޮކަރ' })).toBeVisible();

  await page.getByRole('button', { name: 'Fixture language' }).evaluate((el: HTMLButtonElement) => {
    el.click();
  });
  await expect(page.locator('.min-h-screen')).toHaveAttribute('dir', 'ltr');
  const searchBack = page.getByRole('searchbox', { name: 'Search apps and sites' }).first();
  await searchBack.fill('');
  await searchBack.focus();
  await page.keyboard.type('Lock');
  await expect(searchBack).toHaveValue('Lock');
  await expect(page.getByRole('option', { name: 'Locker' })).toBeVisible();
});

test('Dhivehi type-to-search from the dialog surface remaps to Thaana', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Fixture language' }).click();
  await page.getByRole('button', { name: 'އެޕު މެނޫ ހުޅުވާ' }).click();

  const search = page.getByRole('searchbox', { name: 'އެޕުތަކާއި ސައިޓްތައް ހޯދަން' }).first();
  await page.keyboard.type('lokar');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('ލޮކަރ');
  await expect(page.getByRole('option', { name: 'ލޮކަރ' })).toBeVisible();
});

test('skip link is the first tab stop and focuses the standalone main landmark', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#main-content')).toBeFocused();
});

test('real account and notification sheets hand off from the mobile menu and return focus', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/header-handoff');
  const overflowAtRest = await page.evaluate(() => document.body.style.overflow);

  // AccountPanel sheet handoff
  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Site menu' });
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Account' }).click();

  await expect(page.getByRole('dialog', { name: 'Your account' })).toBeVisible();
  await waitForMotion(page);
  await expect(page.locator('#mobile-nav-menu')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Your account' })).toHaveCount(0);
  await expect(page.locator('#mobile-nav-menu')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(overflowAtRest);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  // NotificationTray sheet handoff
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Notifications' }).click();

  await expect(page.getByRole('dialog', { name: 'Notifications' })).toBeVisible();
  await waitForMotion(page);
  await expect(page.locator('#mobile-nav-menu')).toHaveCount(0);

  await page.getByRole('button', { name: 'Close notifications' }).click();
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toHaveCount(0);
  await expect(page.locator('#mobile-nav-menu')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(overflowAtRest);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  expect(errors).toEqual([]);
});

test('immediate sheet dismissal during menu handoff keeps the menu closed and returns focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/header-handoff');
  const overflowAtRest = await page.evaluate(() => document.body.style.overflow);

  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Site menu' });
  await expect(menu).toBeVisible();

  await menu.getByRole('button', { name: 'Account' }).click();
  // Dismiss immediately via the backdrop while the menu yield transition (320ms) is still in flight.
  await page.locator('.veli-sheet-overlay').waitFor({ state: 'attached' });
  await expect(page.locator('#mobile-nav-menu')).toHaveCount(1);
  await page.mouse.click(20, 120);

  await expect(page.locator('.veli-sheet-overlay')).toHaveCount(0);
  // Wait past SHEET_MENU_YIELD_MS to verify the menu does not pop back open.
  await page.waitForTimeout(420);
  await expect(page.getByRole('dialog', { name: 'Site menu' })).toHaveCount(0);
  await expect(page.locator('#mobile-nav-menu')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(overflowAtRest);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});

test('reduced motion sheet handoff closes the menu cleanly and returns focus', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/header-handoff');
  const overflowAtRest = await page.evaluate(() => document.body.style.overflow);

  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Site menu' });
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Notifications' }).click();

  await expect(page.getByRole('dialog', { name: 'Notifications' })).toBeVisible();
  await expect(page.locator('#mobile-nav-menu')).toHaveCount(0);

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(overflowAtRest);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});

test('real NotificationTray and AccountPanel preserve state across 639/640px including while open', async ({
  page,
}) => {
  await page.setViewportSize({ width: 639, height: 844 });
  await page.goto('/header-handoff');
  const header = page.locator('[data-header-surface]');

  // 1. Open NotificationTray from the mobile menu at 639px and change its local filter state.
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page
    .getByRole('dialog', { name: 'Site menu' })
    .getByRole('button', { name: 'Notifications' })
    .click();
  const tray = page.getByRole('dialog', { name: 'Notifications' });
  await expect(tray).toBeVisible();
  await waitForMotion(page);
  await expect(tray.getByText('Your application is complete.')).toBeVisible();

  await tray.getByRole('button', { name: 'Notification options' }).click();
  await page.getByRole('menuitem', { name: 'Show unread' }).click();
  await expect(tray.getByText('Your application is complete.')).toHaveCount(0);
  await expect(tray.getByText('Your application is now in progress.')).toBeVisible();

  // Resize 639 -> 640 while NotificationTray sheet is open: sheet stays open and keeps filter state.
  await page.setViewportSize({ width: 640, height: 844 });
  await expect(tray).toBeVisible();
  await expect(tray.getByText('Your application is complete.')).toHaveCount(0);
  await expect(tray.getByText('Your application is now in progress.')).toBeVisible();

  // Resize back 640 -> 639 while still open: sheet stays open and keeps filter state.
  await page.setViewportSize({ width: 639, height: 844 });
  await expect(tray).toBeVisible();
  await expect(tray.getByText('Your application is complete.')).toHaveCount(0);

  await tray.getByRole('button', { name: 'Close notifications' }).click();
  await expect(tray).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  // 2. Open NotificationTray from the desktop bar at 640px and shrink to 639px while open.
  await page.setViewportSize({ width: 640, height: 844 });
  await header.getByRole('button', { name: /Notifications/ }).click();
  await expect(tray).toBeVisible();
  await waitForMotion(page);
  await expect(tray.getByText('Your application is complete.')).toHaveCount(0);

  await page.setViewportSize({ width: 639, height: 844 });
  await expect(tray).toBeVisible();
  await tray.getByRole('button', { name: 'Close notifications' }).click();
  await expect(tray).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  // 3. Switch account inside AccountPanel at 640px and verify state survives 640 <-> 639 transitions.
  await page.setViewportSize({ width: 640, height: 844 });
  await header.getByRole('button', { name: 'Account' }).click();
  const accountDialog = page.getByRole('dialog', { name: 'Your account' });
  await expect(accountDialog).toBeVisible();
  await waitForMotion(page);
  await accountDialog.getByRole('button', { name: /Ali Hassan/ }).click();
  await expect(accountDialog).toHaveCount(0);

  // Reopen AccountPanel popover at 640px and shrink to 639px while open.
  await header.getByRole('button', { name: 'Account' }).click();
  await expect(accountDialog).toBeVisible();
  await waitForMotion(page);
  await page.setViewportSize({ width: 639, height: 844 });
  await expect(accountDialog).toHaveCount(0);
  await expect(header.getByRole('button', { name: 'Account' })).toHaveCount(0);

  // Open mobile menu at 639px: switched account state ("Ali Hassan") is preserved.
  await page.getByRole('button', { name: 'Open menu' }).click();
  const accountMobileButton = page
    .getByRole('dialog', { name: 'Site menu' })
    .getByRole('button', { name: 'Account' });
  await expect(accountMobileButton).toContainText('Ali Hassan');

  // Open AccountPanel sheet at 639px and widen to 640px while open.
  await accountMobileButton.click();
  await expect(accountDialog).toBeVisible();
  await waitForMotion(page);
  await page.setViewportSize({ width: 640, height: 844 });
  await expect(accountDialog).toHaveCount(0);
  await expect(page.locator('#mobile-nav-menu')).toHaveCount(0);
  await expect(header.getByRole('button', { name: 'Account' })).toHaveCount(1);

  // Reopen at 640px: switched account ("Ali Hassan") is still active.
  await header.getByRole('button', { name: 'Account' }).click();
  await expect(accountDialog).toBeVisible();
  await expect(accountDialog.getByText('Ali Hassan')).toBeVisible();
});

test('ordinary actions in barActions and mobileMenuLeading auto-close while popup triggers keep the menu open', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/header-handoff');
  const menu = page.getByRole('dialog', { name: 'Site menu' });

  // Ordinary button in barActions closes menu via click and restores focus.
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Quick action' }).click();
  await expect(menu).toHaveCount(0);
  await expect(page.getByTestId('quick-action-count')).toHaveText('1');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  // Ordinary button in barActions closes menu via keyboard Enter.
  await page.getByRole('button', { name: 'Open menu' }).click();
  await menu.getByRole('button', { name: 'Quick action' }).focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveCount(0);
  await expect(page.getByTestId('quick-action-count')).toHaveText('2');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  // Ordinary button in mobileMenuLeading closes menu and restores focus.
  await page.getByRole('button', { name: 'Open menu' }).click();
  await menu.getByRole('button', { name: 'Leading action' }).click();
  await expect(menu).toHaveCount(0);
  await expect(page.getByTestId('leading-action-count')).toHaveText('1');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  // Ordinary link in mobileMenuLeading closes menu.
  await page.getByRole('button', { name: 'Open menu' }).click();
  await menu.getByRole('link', { name: 'Leading link' }).click();
  await expect(menu).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));

  // Non-sheet popup triggers keep the menu open, including buttons inside their portaled popover.
  await page.getByRole('button', { name: 'Open menu' }).click();
  await menu.getByRole('button', { name: 'Leading popup' }).click();
  await expect(menu).toBeVisible();

  await menu.getByRole('button', { name: 'Help popover' }).click();
  const helpDialog = page.getByRole('dialog', { name: 'Help dialog' });
  await expect(helpDialog).toBeVisible();
  await expect(menu).toBeVisible();
  await helpDialog.getByRole('button', { name: 'Popover inner button' }).click();
  await expect(page.getByTestId('popover-action-count')).toHaveText('1');
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(helpDialog).toHaveCount(0);
  await expect(menu).toBeVisible();

  // At 768px, barActions are in the header bar and clicking them does not close the mobile menu.
  await page.setViewportSize({ width: 768, height: 844 });
  await expect(menu).toBeVisible();
  await page.locator('[data-header-surface]').getByRole('button', { name: 'Quick action' }).click();
  await expect(page.getByTestId('quick-action-count')).toHaveText('3');
  await expect(menu).toBeVisible();
});

test('keyboard Enter and Space run consumer action callbacks before closing the menu on macOS', async ({
  page,
}) => {
  // React Aria skips preventDefault on Enter keydown on macOS, so the browser dispatches
  // a native click before keyup. Emulate macOS so Linux/Windows runs exercise this path too.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel', configurable: true });
    Object.defineProperty(navigator, 'userAgentData', {
      get: () => ({ platform: 'macOS' }),
      configurable: true,
    });
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/header-handoff');
  const menu = page.getByRole('dialog', { name: 'Site menu' });

  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  const quickAction = menu.getByRole('button', { name: 'Quick action' });
  await quickAction.focus();
  await expect(quickAction).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveCount(0);
  await expect(page.getByTestId('quick-action-count')).toHaveText('1');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  await quickAction.focus();
  await expect(quickAction).toBeFocused();
  await page.keyboard.press('Space');
  await expect(menu).toHaveCount(0);
  await expect(page.getByTestId('quick-action-count')).toHaveText('2');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  const leadingAction = menu.getByRole('button', { name: 'Leading action' });
  await leadingAction.focus();
  await expect(leadingAction).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveCount(0);
  await expect(page.getByTestId('leading-action-count')).toHaveText('1');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  // React Aria controls with slot={null} opt out of ButtonContext but must still
  // run their callback and close the menu on click, Enter, and Space.
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  const detachedAction = menu.getByRole('button', { name: 'Context-free action' });
  await detachedAction.click();
  await expect(menu).toHaveCount(0);
  await expect(page.getByTestId('detached-action-count')).toHaveText('1');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  await detachedAction.focus();
  await expect(detachedAction).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveCount(0);
  await expect(page.getByTestId('detached-action-count')).toHaveText('2');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  await detachedAction.focus();
  await expect(detachedAction).toBeFocused();
  await page.keyboard.press('Space');
  await expect(menu).toHaveCount(0);
  await expect(page.getByTestId('detached-action-count')).toHaveText('3');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});

test('an unrelated sheet outside SiteHeader does not dismiss the mobile menu or hijack focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/header-handoff');

  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Site menu' });
  await expect(menu).toBeVisible();
  const homeLink = menu.getByRole('link', { name: 'Home' });
  await homeLink.focus();
  await expect(homeLink).toBeFocused();

  // Open an unrelated Sheet rendered in <main>, outside SiteHeader.
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('fixture:external-sheet', { detail: true }));
  });

  const externalSheet = page.getByRole('dialog', { name: 'External sheet' });
  await expect(externalSheet).toBeVisible();
  await waitForMotion(page);
  // Wait past SHEET_MENU_YIELD_MS to verify SiteHeader never yields or unmounts its menu.
  await page.waitForTimeout(420);
  await expect(page.locator('#mobile-nav-menu')).toHaveCount(1);
  await expect(page.locator('#mobile-nav-menu')).toHaveAttribute('role', 'dialog');
  await expect(page.locator('#mobile-nav-menu')).not.toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('[aria-controls="mobile-nav-menu"]')).toHaveAttribute(
    'aria-expanded',
    'true',
  );

  // Closing the unrelated sheet keeps the mobile menu open and does not redirect focus to Open menu.
  await externalSheet.getByRole('button', { name: 'Close external sheet' }).click();
  await expect(externalSheet).toHaveCount(0);
  await expect(menu).toBeVisible();
  await expect(homeLink).toBeFocused();
  await expect(page.locator('[aria-controls="mobile-nav-menu"]')).not.toBeFocused();
});
