import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { warnAccessibilityViolations } from './accessibility.mjs';

for (const language of ['en', 'dv'])
  test(`${language}: standalone footer retains content at every size and has one contentinfo`, async ({
    page,
  }, info) => {
    await page.goto(`/errors?view=footer&lang=${language}`);
    const footer = page.locator('.veli-page-navigation-footer');
    const content = await footer.innerText();
    for (const width of [320, 440, 768, 1512]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await footer.innerText()).toBe(content);
      await expect(footer.getByRole('navigation')).toHaveCount(2);
      const headings =
        language === 'dv'
          ? ['ބައިތަކަށް ދިއުން', 'ބޭނުންތެރި ލިންކުތައް']
          : ['Jump to', 'Useful links'];
      for (const name of headings)
        await expect(footer.getByRole('navigation', { name, exact: true })).toBeVisible();
      if (width >= 768) {
        const columns = await footer
          .locator('nav')
          .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().top));
        expect(Math.abs(columns[0] - columns[1])).toBeLessThan(1);
      }
      if (width === 440 && language === 'dv') {
        expect(
          await footer
            .locator('nav > p')
            .first()
            .evaluate((node) => getComputedStyle(node).fontSize),
        ).toBe('15px');
      }

      await expect(page.getByRole('contentinfo')).toHaveCount(1);
      await expect(footer.locator('img')).toHaveAttribute(
        'src',
        '/blocks/example-organization-emblem.svg',
      );
      expect(
        await footer
          .locator('img')
          .evaluate(
            (image: HTMLImageElement) =>
              image.naturalWidth > 0 &&
              image.width / image.height > 0.8 &&
              image.width / image.height < 0.9,
          ),
      ).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.screenshot({ path: info.outputPath(`footer-${width}.png`), fullPage: true });
    }
    await warnAccessibilityViolations(new AxeBuilder({ page }).analyze());
  });

test('footer router links forward keyboard focus and preserve Next navigation', async ({
  page,
}) => {
  await page.goto('/errors?view=footer');
  const footer = page.locator('.veli-page-navigation-footer');
  const about = footer.getByRole('link', { name: 'About', exact: true });
  await footer.getByRole('link', { name: 'Website', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(about).toBeFocused();
  await expect(about).toHaveAttribute('data-focus-visible', 'true');
  await page.evaluate(() => {
    (window as Window & { footerMarker?: boolean }).footerMarker = true;
  });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'About this service' })).toBeVisible();
  expect(
    await page.evaluate(() => (window as Window & { footerMarker?: boolean }).footerMarker),
  ).toBe(true);
});

test('no default logo, optional empty footer, external markers and named social links', async ({
  page,
}) => {
  await page.goto('/errors?view=footer&variant=no-logo');
  const footer = page.locator('.veli-page-navigation-footer');
  await expect(footer.locator('img')).toHaveCount(0);
  const external = footer.getByRole('link', { name: 'National Tender Board', exact: true });
  await expect(external).toHaveAttribute('href', 'https://www.finance.gov.mv/');
  await expect(external).not.toHaveAttribute('target', '_blank');
  await expect(external.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await expect(footer.getByRole('link', { name: 'Email', exact: true })).toHaveAttribute(
    'href',
    'mailto:hello@example.test',
  );
  await expect(footer.getByRole('list', { name: 'Social and contact links' })).toBeVisible();
  await page.goto('/errors?view=footer&variant=empty-footer');
  await expect(page.locator('.veli-page-navigation-footer')).toHaveCount(0);
  await expect(page.getByRole('contentinfo')).toHaveCount(1);
});

for (const language of ['en', 'dv'])
  for (const group of ['internal', 'external'])
    test(`${language} ${group}: single navigation group fills its available width`, async ({
      page,
    }) => {
      await page.goto(`/errors?view=footer&lang=${language}&variant=${group}-only`);
      const footer = page.locator('.veli-page-navigation-footer');
      const nav = footer.getByRole('navigation');
      await expect(nav).toHaveCount(1);
      for (const width of [320, 440, 768, 1280, 1512]) {
        await page.setViewportSize({ width, height: 900 });
        const dimensions = await nav.evaluate((node) => ({
          width: node.getBoundingClientRect().width,
          available: node.parentElement!.getBoundingClientRect().width,
        }));
        expect(Math.abs(dimensions.width - dimensions.available)).toBeLessThan(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
      }
    });

for (const language of ['en', 'dv']) {
  test(`Storybook footer ${language}: localized defaults and explicit controls`, async ({
    page,
  }) => {
    const url = `/storybook/iframe.html?id=blocks-page-navigation-footer--default&viewMode=story&veli-language=${language}`;
    await page.goto(url);
    const footer = page.locator('.veli-page-navigation-footer');
    await expect(footer).toHaveAttribute(
      'aria-label',
      language === 'dv' ? 'ސަފުޙާގެ ލިންކުތައް' : 'Page navigation',
    );
    await expect(footer.getByRole('navigation')).toHaveCount(2);
    await expect(
      footer.getByRole('link', {
        name: language === 'dv' ? 'ފޭވަރިޓްސްއަށް އިތުރުކުރޭ' : 'Add to favorites',
        exact: true,
      }),
    ).not.toHaveAttribute('href');
    await expect(footer.locator('img')).toHaveCount(1);
    // Controls update args through this channel; URL args cannot represent every complex prop.
    await page.evaluate(() => {
      const channel = (
        window as Window & {
          __STORYBOOK_ADDONS_CHANNEL__?: { emit: (event: string, payload: unknown) => void };
        }
      ).__STORYBOOK_ADDONS_CHANNEL__;
      if (!channel) throw new Error('Storybook preview channel was not available');
      channel.emit('updateStoryArgs', {
        storyId: 'blocks-page-navigation-footer--default',
        updatedArgs: {
          label: 'Custom footer',
          identity: { name: 'Custom organization', description: 'Custom description' },
          internalLinks: [{ id: 'custom', label: 'Custom link', href: '/custom' }],
          externalLinks: [
            { id: 'resource', label: 'Custom resource', href: 'https://example.test/' },
          ],
          socialLinks: [],
          socialEndSlot: null,
        },
      });
    });
    await expect(footer).toHaveAttribute('aria-label', 'Custom footer');
    await expect(footer.getByText('Custom organization', { exact: true })).toBeVisible();
    await expect(footer.getByText('Custom description', { exact: true })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Custom link', exact: true })).toHaveAttribute(
      'href',
      '/custom',
    );
    await expect(
      footer.getByRole('link', { name: 'Custom resource', exact: true }),
    ).toHaveAttribute('href', 'https://example.test/');
    await expect(footer.locator('img')).toHaveCount(0);
    await expect(footer.getByRole('navigation')).toHaveCount(2);
    await expect(footer.getByRole('link')).toHaveCount(2);
  });
}

for (const language of ['en', 'dv']) {
  test(`Storybook ministry ${language}: footer tracks content width and shell corners`, async ({
    page,
  }, info) => {
    const storyId = 'blocks-page-navigation-footer--ministry-surface';
    const url = `/storybook/iframe.html?id=${storyId}&viewMode=story&veli-language=${language}`;
    await page.setViewportSize({ width: 1512, height: 900 });
    await page.goto(url);
    const footer = page.locator('.veli-page-navigation-footer');
    const inner = footer.locator(':scope > div');
    await expect(inner).toBeVisible();
    const updateWidth = async (width: number | string) => {
      await page.evaluate(
        ({ storyId, width }) => {
          const channel = (
            window as Window & {
              __STORYBOOK_ADDONS_CHANNEL__?: { emit: (event: string, payload: unknown) => void };
            }
          ).__STORYBOOK_ADDONS_CHANNEL__;
          if (!channel) throw new Error('Storybook preview channel was not available');
          channel.emit('updateStoryArgs', { storyId, updatedArgs: { contentMaxWidth: width } });
        },
        { storyId, width },
      );
      await expect(inner).toHaveCSS(
        '--veli-footer-width-cap',
        typeof width === 'number' ? `${width}px` : width === 'none' ? '100%' : width,
      );
    };
    for (const width of [1200, 936, 800, 640, '40rem', '80%', 'none']) {
      await updateWidth(width);
      const geometry = await footer.evaluate((node) => {
        const content = node.firstElementChild!;
        const article = node.parentElement!.firstElementChild!.firstElementChild!;
        const main = node.closest('main')!;
        const navs = [...node.querySelectorAll('nav')];
        return {
          width: content.getBoundingClientRect().width,
          articleWidth: article.getBoundingClientRect().width,
          x: content.getBoundingClientRect().x,
          articleX: article.getBoundingClientRect().x,
          columns: getComputedStyle(content.children[1]).gridTemplateColumns.split(' ').length,
          navRows: navs.map((nav) => nav.getBoundingClientRect().top),
          radius: getComputedStyle(node).borderBottomLeftRadius,
          mainRadius: getComputedStyle(main).borderBottomLeftRadius,
        };
      });
      expect(Math.abs(geometry.width - geometry.articleWidth)).toBeLessThan(1);
      expect(Math.abs(geometry.x - geometry.articleX)).toBeLessThan(1);
      const isStacked = geometry.width < 700;
      expect(geometry.columns).toBe(isStacked ? 1 : 2);
      expect(Math.abs(geometry.navRows[0] - geometry.navRows[1]) < 1).toBe(!isStacked);
      expect(geometry.radius).not.toBe('0px');
      expect(geometry.radius).toBe(geometry.mainRadius);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.screenshot({ path: info.outputPath(`ministry-${width}.png`), fullPage: true });
    }
    await updateWidth(1200);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await inner.evaluate((node) => node.getBoundingClientRect().width)).toBeLessThan(390);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: info.outputPath('ministry-mobile.png'), fullPage: true });
  });
}

test('Storybook footer keeps its default width and rejects intrinsic caps without collapsing', async ({
  page,
}) => {
  const storyId = 'blocks-page-navigation-footer--default';
  await page.setViewportSize({ width: 1512, height: 900 });
  await page.goto(`/storybook/iframe.html?id=${storyId}&viewMode=story`);
  const footer = page.locator('.veli-page-navigation-footer');
  const inner = footer.locator(':scope > div');
  await expect(inner).toHaveCSS('width', '936px');

  for (const cap of ['fit-content', 'var(--test-intrinsic-cap)']) {
    await page.evaluate(
      ({ storyId, cap }) => {
        document.documentElement.style.setProperty('--test-intrinsic-cap', 'fit-content');
        const channel = (
          window as Window & {
            __STORYBOOK_ADDONS_CHANNEL__?: { emit: (event: string, payload: unknown) => void };
          }
        ).__STORYBOOK_ADDONS_CHANNEL__;
        if (!channel) throw new Error('Storybook preview channel was not available');
        channel.emit('updateStoryArgs', { storyId, updatedArgs: { contentMaxWidth: cap } });
      },
      { storyId, cap },
    );
    await expect
      .poll(() => inner.evaluate((node) => node.style.getPropertyValue('--veli-footer-width-cap')))
      .toBe(cap);
    await expect(inner).toHaveCSS('max-width', 'none');
    const availableWidth = await footer.evaluate((node) => {
      const { paddingLeft, paddingRight } = getComputedStyle(node);
      return node.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
    });
    await expect(inner).toHaveCSS('width', `${availableWidth}px`);
    await expect(footer.getByRole('navigation')).toHaveCount(2);
  }
});

for (const language of ['en', 'dv']) {
  test(`Storybook social end slot ${language}: separate action beneath social links`, async ({
    page,
  }, info) => {
    const url = (story: string) =>
      `/storybook/iframe.html?id=blocks-page-navigation-footer--${story}&viewMode=story&veli-language=${language}`;
    await page.goto(url('without-social-end-slot'));
    const footer = page.locator('.veli-page-navigation-footer');
    const slot = footer.locator('[data-slot="social-end-slot"]');
    await expect(footer).toBeVisible();
    await expect(slot).toHaveCount(0);
    await page.goto(url('empty'));
    await expect(footer).toHaveCount(0);
    await page.goto(url('social-end-slot-only'));
    await expect(footer).toBeVisible();
    await expect(slot).toBeVisible();
    await expect(footer.getByRole('list')).toHaveCount(0);
    await expect(footer.getByRole('navigation')).toHaveCount(0);
    await page.goto(url('with-social-end-slot'));
    const favoritesLabel = language === 'dv' ? 'ފޭވަރިޓްސްއަށް އިތުރުކުރޭ' : 'Add to favorites';
    const action = slot.getByRole('link', {
      name: favoritesLabel,
      exact: true,
    });
    const social = footer.getByRole('list', {
      name: language === 'dv' ? 'ގުޅުއްވާ' : 'Social and contact links',
      exact: true,
    });
    await expect(action).not.toHaveAttribute('href');
    await expect(action).toHaveClass(/\btext-base-default\b/);
    await expect(action).toHaveText(favoritesLabel);
    await expect(action).toHaveCSS('direction', language === 'dv' ? 'rtl' : 'ltr');
    await action.hover();
    await expect(action).toHaveCSS('cursor', 'pointer');
    await expect(action.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(footer.getByRole('navigation')).toHaveCount(2);
    await expect(social.getByRole('link')).toHaveCount(4);
    for (const width of [320, 390, 768, 1512]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(action).toBeVisible();
      const socialBox = (await social.boundingBox())!;
      const actionBox = (await action.boundingBox())!;
      expect(actionBox.y).toBeGreaterThanOrEqual(socialBox.y + socialBox.height);
      expect(
        Math.abs(
          language === 'dv'
            ? actionBox.x + actionBox.width - socialBox.x - socialBox.width
            : actionBox.x - socialBox.x,
        ),
      ).toBeLessThan(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.screenshot({
        path: info.outputPath(`social-action-${width}.png`),
        fullPage: true,
      });
    }
    await social.getByRole('link').last().focus();
    await page.keyboard.press('Tab');
    await expect(action).toBeFocused();
    await expect(action).toHaveAttribute('data-focus-visible', 'true');
    if (language === 'en') {
      await page.keyboard.press('Tab');
      await expect(footer.getByRole('link', { name: 'About', exact: true })).toBeFocused();
      await page.keyboard.press('Shift+Tab');
    }
    await expect(action).toBeFocused();
    // Preview is presentation-only; consumers supply the link destination.
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(url('with-social-end-slot'));
  });
}
