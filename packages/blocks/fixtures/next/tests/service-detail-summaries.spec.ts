import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const language of ['en', 'dv']) {
  test(`independent summary disclosures and information controls: ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1512, height: 982 });
    await page.goto('/services');
    if (language === 'dv')
      await page.getByRole('button', { name: 'Fixture language', exact: true }).click();
    await expect(page.locator('.veli-service-detail-time-trigger')).toHaveCount(0);
    await expect(page.locator('.veli-service-detail-info-trigger')).toHaveCount(0);
    await page.getByRole('button', { name: 'Summary breakdowns', exact: true }).click();
    const time = page.locator('.veli-service-detail-time-trigger');
    await expect(time).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      await expect(time.nth(i)).toHaveAttribute('aria-expanded', 'false');
      await time.nth(i).focus();
      await page.keyboard.press(i === 0 ? 'Enter' : 'Space');
      await expect(time.nth(i)).toHaveAttribute('aria-expanded', 'true');
      const target = await time.nth(i).getAttribute('aria-controls');
      expect(target).toBeTruthy();
      await expect(page.locator(`[id="${target}"]`)).toBeVisible();
    }
    await page
      .locator('.veli-service-detail-meta-value-row button:not(.veli-service-detail-time-trigger)')
      .click();
    await expect(page.locator('.veli-service-detail-summary').getByRole('group')).toHaveCount(3);
    await expect(time.first()).toHaveAttribute('aria-expanded', 'true');
    const accessibility = await new AxeBuilder({ page })
      .include('.veli-service-detail-summary')
      .withRules(['definition-list', 'dlitem', 'button-name'])
      .analyze();
    expect(accessibility.violations).toEqual([]);
    await time.first().click();
    await expect(time.first()).toHaveAttribute('aria-expanded', 'false');
    const collapsedId = await time.first().getAttribute('aria-controls');
    const collapsed = page.locator(`[id="${collapsedId}"]`);
    await expect(collapsed).toHaveAttribute('aria-hidden', 'true');
    expect(await collapsed.evaluate((node) => node.getBoundingClientRect().height)).toBe(0);
    await expect(time.last()).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.veli-service-detail-summary').getByRole('group')).toHaveCount(2);
    await time.last().click();
    await page
      .locator('.veli-service-detail-meta-value-row button:not(.veli-service-detail-time-trigger)')
      .click();
    for (const index of [0, 1]) {
      const info = page.locator('.veli-service-detail-info-trigger').nth(index);
      await info.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      await info.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(info).toHaveAttribute('aria-describedby', /.+/);
      const tooltipId = await info.getAttribute('aria-describedby');
      await expect(page.locator(`[id="${tooltipId}"]`)).toHaveRole('tooltip');
      await expect(page.locator(`[id="${tooltipId}"]`)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('tooltip')).toHaveCount(0);
      await expect(info).toBeFocused();
      await page.keyboard.press(index === 0 ? 'Enter' : 'Space');
      const popover = page.getByRole('dialog', {
        name: (await info.getAttribute('aria-label')) ?? '',
      });
      await expect(popover).toBeVisible();
      await expect(popover).toBeFocused();
      await expect(info).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('tooltip')).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(popover).toHaveCount(0);
      await expect(info).toBeFocused();
    }
  });
}

test('partial metadata keeps existing callers usable', async ({ page }) => {
  await page.goto('/services');
  for (const variant of ['fees only', 'processing only', 'without fees']) {
    await page.getByRole('combobox', { name: 'Metadata', exact: true }).selectOption(variant);
    await expect(page.locator('.veli-service-detail-metadata')).toHaveCount(1);
    await expect(
      page.locator('.veli-service-detail-metadata > .veli-service-detail-meta-item'),
    ).toHaveCount(variant === 'without fees' ? 4 : 2);
    await expect(page.locator('.veli-service-detail-metadata:empty')).toHaveCount(0);
    if (variant === 'fees only') {
      await page.getByRole('button', { name: 'Show fees', exact: true }).click();
      await expect(page.locator('.veli-service-detail-breakdown')).toBeVisible();
    }
  }
});

test('Dhivehi mixed-script summary values read as one line', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto('/services');
  await page.getByRole('button', { name: 'Fixture language', exact: true }).click();
  await page.getByRole('button', { name: 'Summary breakdowns', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Metadata', exact: true })
    .selectOption('mixed-script fees');
  // Each value is a single flex item, so the row gap cannot open between its words.
  const feeRow = page.locator('.veli-service-detail-meta-value-row', { hasText: 'MVR 250' });
  expect(await feeRow.evaluate((node) => node.childNodes.length)).toBe(2);
  for (const trigger of await page.locator('.veli-service-detail-time-trigger').all())
    expect(
      await trigger.evaluate((node) => Array.from(node.children, (child) => child.localName)),
    ).toEqual(['span', 'svg']);
  const fee = feeRow.locator('> span');
  await expect(fee).toHaveText('MVR 250, ތަފާތުވާނެ');
  await expect(fee.locator('bdi')).toHaveText('MVR 250');
  // In RTL the separating comma sits between the amount and the following Dhivehi word.
  const position = await fee.evaluate((node) => {
    const text = Array.from(node.childNodes).find((child) => child.nodeType === Node.TEXT_NODE)!;
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 1);
    return {
      comma: range.getBoundingClientRect().right,
      amount: node.querySelector('bdi')!.getBoundingClientRect().left,
    };
  });
  expect(position.comma).toBeLessThanOrEqual(position.amount + 1);
});

test('Show fees starts at the value edge when there is no fee summary', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto('/services');
  await page.getByRole('combobox', { name: 'Metadata', exact: true }).selectOption('fees only');
  for (const language of ['en', 'dv']) {
    if (language === 'dv')
      await page.getByRole('button', { name: 'Fixture language', exact: true }).click();
    const row = page.locator('.veli-service-detail-meta-value-row');
    expect(await row.evaluate((node) => node.childNodes.length)).toBe(1);
    // The trigger's 4px inline padding is offset by an equal negative margin.
    const offset = await row.evaluate((node) => {
      const value = node.closest('dd')!.getBoundingClientRect();
      const button = node.querySelector('button')!.getBoundingClientRect();
      return getComputedStyle(node).direction === 'rtl'
        ? value.right - (button.right - 4)
        : button.left + 4 - value.left;
    });
    expect(Math.abs(offset)).toBeLessThan(1);
  }
});

test('summary values in the same row line up with clear focus rings', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto('/services');
  for (const language of ['en', 'dv']) {
    if (language === 'dv')
      await page.getByRole('button', { name: 'Fixture language', exact: true }).click();
    for (const breakdowns of [false, true]) {
      if (breakdowns)
        await page.getByRole('button', { name: 'Summary breakdowns', exact: true }).click();
      // Text boxes move once the Dhivehi font replaces its fallback.
      await page.evaluate(() => document.fonts.ready);
      const rows = await page.locator('.veli-service-detail-meta-item').evaluateAll((items) => {
        const firstLine = (node: Element) => {
          const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
          while (walker.nextNode())
            if (walker.currentNode.textContent!.trim()) {
              const range = document.createRange();
              range.selectNodeContents(walker.currentNode);
              return range.getClientRects()[0].top;
            }
          throw new Error('Missing summary value text');
        };
        const tops = new Map<number, number[]>();
        for (const item of items) {
          const top = Math.round(item.getBoundingClientRect().top);
          tops.set(top, [...(tops.get(top) ?? []), firstLine(item.querySelector('dd')!)]);
        }
        return Array.from(tops.values()).filter((values) => values.length > 1);
      });
      expect(rows.length).toBeGreaterThan(0);
      for (const values of rows) expect(Math.max(...values) - Math.min(...values)).toBeLessThan(1);
      const triggers = page.locator('.veli-service-detail-breakdown-trigger');
      for (let index = 0; index < (await triggers.count()); index++) {
        const trigger = triggers.nth(index);
        await trigger.focus();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        await expect(trigger).toBeFocused();
        // The ring is a 2px gap plus a 2px ring outside the button.
        const clearance = await trigger.evaluate((node) => {
          const label = node.closest('.veli-service-detail-meta-item')!.querySelector('dt')!;
          return node.getBoundingClientRect().top - 4 - label.getBoundingClientRect().bottom;
        });
        expect(clearance).toBeGreaterThanOrEqual(-0.5);
      }
      if (breakdowns)
        await page.getByRole('button', { name: 'Summary breakdowns', exact: true }).click();
    }
  }
});

test('wrapped Show fees keeps its focus ring clear of the value above', async ({ page }) => {
  await page.goto('/services');
  let wrapped = 0;
  for (const language of ['en', 'dv']) {
    if (language === 'dv')
      await page.getByRole('button', { name: 'Fixture language', exact: true }).click();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 360, 400, 440]) {
      await page.setViewportSize({ width, height: 982 });
      const trigger = page.locator('.veli-service-detail-meta-value-row button');
      await trigger.focus();
      const geometry = await trigger.evaluate((node) => {
        const value = node.parentElement!.querySelector('span')!.getBoundingClientRect();
        const label = node.closest('.veli-service-detail-meta-item')!.querySelector('dt')!;
        const button = node.getBoundingClientRect();
        const isWrapped = button.top >= value.bottom - 1;
        return {
          isWrapped,
          clearance: button.top - 4 - (isWrapped ? value : label.getBoundingClientRect()).bottom,
        };
      });
      if (geometry.isWrapped) wrapped++;
      expect(geometry.clearance).toBeGreaterThanOrEqual(-0.5);
    }
  }
  expect(wrapped).toBeGreaterThan(0);
  // Only the breakdown triggers drop their vertical padding.
  await expect(page.locator('.veli-service-detail-service-summary button')).toHaveCSS(
    'padding-top',
    '4px',
  );
});

test('mobile touch controls open details and dismiss information', async ({
  browser,
  browserName,
}) => {
  test.skip(browserName === 'firefox', 'Playwright Firefox does not emulate touch contexts.');
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  try {
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:3219/services');
    await page.getByRole('button', { name: 'Summary breakdowns', exact: true }).tap();
    await page.locator('.veli-service-detail-time-trigger').first().tap();
    await expect(page.locator('.veli-service-detail-time-trigger').first()).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await page.locator('.veli-service-detail-info-trigger').first().tap();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await page.touchscreen.tap(5, 5);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.veli-service-detail-info-trigger').first()).toBeFocused();
  } finally {
    await context.close();
  }
});

for (const language of ['en', 'dv']) {
  test(`fee row action opens the guideline at its section: ${language}`, async ({ page }) => {
    await page.setViewportSize({ width: 1512, height: 982 });
    await page.goto('/services');
    if (language === 'dv')
      await page.getByRole('button', { name: 'Fixture language', exact: true }).click();
    await page.getByRole('button', { name: 'Variable fee', exact: true }).click();
    await page
      .getByRole('button', { name: language === 'dv' ? 'ފީތައް ބައްލަވާ' : 'Show fees' })
      .click();
    const title = language === 'dv' ? 'ޑިރެކްޓަރުން ބަދަލުކުރުން' : 'Change directors';
    const details = page.locator('.veli-service-detail-fee-action');
    await expect(details).toHaveCount(1);
    await expect(details).toHaveAccessibleName(
      `${language === 'dv' ? 'ތަފްޞީލު' : 'Details'} ${title}`,
    );
    await details.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(details).toBeFocused();
    expect(await details.evaluate((node) => getComputedStyle(node).boxShadow)).not.toBe('none');
    await page.keyboard.press('Enter');
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await expect(
      sheet.getByRole('navigation').getByRole('link', { name: title, exact: true }),
    ).toHaveAttribute('aria-current', 'location');
    const region = sheet.getByRole('region', {
      name: language === 'dv' ? 'ޚިދުމަތުގެ ގައިޑްލައިން' : 'Service Guideline',
      exact: true,
    });
    const heading = region.getByRole('heading', { name: title, exact: true, level: 2 });
    await expect
      .poll(async () => {
        const [top, sectionTop] = await Promise.all([
          region.evaluate((node) => node.getBoundingClientRect().top),
          heading.evaluate((node) => node.getBoundingClientRect().top),
        ]);
        return Math.abs(sectionTop - top);
      })
      .toBeLessThan(120);
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await expect(details).toBeFocused();
    await page
      .getByRole('button', {
        name: language === 'dv' ? 'ގައިޑްލައިން ކިޔުއްވާ' : 'Read the guideline',
      })
      .click();
    await expect(region).toHaveJSProperty('scrollTop', 0);
  });
}
