import { test, expect } from '@playwright/test';

for (const language of ['en', 'dv']) {
  for (const theme of ['light', 'dark']) {
    test(`${language} ${theme}: custom slot keeps its size and hidden slot collapses`, async ({
      page,
    }, testInfo) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await page.goto('/footer-slots');
      await expect(page).toHaveTitle('Veli Blocks consumer fixture');
      await expect(
        page.getByRole('heading', { name: 'Footer slot regression fixture' }),
      ).toBeVisible();
      if (language === 'dv') await page.getByRole('button', { name: 'Fixture language' }).click();
      if (theme === 'dark') await page.getByRole('button', { name: 'Fixture theme' }).click();
      for (const width of [320, 390, 440, 640, 1024, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await page.evaluate(() => document.fonts.ready);
        for (const name of ['Direct icon', 'Wrapped icon']) {
          const footer = page.getByRole('region', { name, exact: true }).locator('footer');
          const button = footer.getByRole('button', { name: 'Custom footer action' });
          const buttonBox = (await button.boundingBox())!;
          expect(buttonBox.width).toBe(36);
          expect(buttonBox.height).toBe(36);
          if (width < 640) {
            const footerBox = (await footer.boundingBox())!;
            expect(
              Math.abs(buttonBox.x + buttonBox.width / 2 - footerBox.x - footerBox.width / 2),
            ).toBeLessThan(1);
            for (const link of await footer.getByRole('link').all()) {
              const box = (await link.boundingBox())!;
              expect(buttonBox.y - box.y - box.height).toBeCloseTo(12, 0);
            }
          } else {
            const lastLink = (await footer.getByRole('link').last().boundingBox())!;
            expect(Math.abs(buttonBox.y + 18 - lastLink.y - lastLink.height / 2)).toBeLessThan(1);
            if (language === 'en') expect(buttonBox.x).toBeGreaterThan(lastLink.x + lastLink.width);
            else expect(buttonBox.x + 36).toBeLessThan(lastLink.x);
          }
        }
        if (width < 1024) {
          const hidden = page.getByRole('region', { name: 'Hidden toggle' }).locator('footer');
          const absent = page.getByRole('region', { name: 'No slot' }).locator('footer');
          await expect(hidden.getByRole('button')).toHaveCount(0);
          expect((await hidden.boundingBox())!.height).toBe((await absent.boundingBox())!.height);
        } else {
          await expect(
            page.getByRole('region', { name: 'Hidden toggle' }).getByRole('button'),
          ).toBeVisible();
        }
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true);
        if (width === 390 || width === 1280)
          await page.screenshot({ path: testInfo.outputPath(`${width}.png`), fullPage: true });
      }
      const action = page
        .getByRole('region', { name: 'Direct icon', exact: true })
        .getByRole('button');
      await action.focus();
      await page.keyboard.press('Enter');
      await expect(action).toBeFocused();
      await expect(page.getByRole('status', { name: 'Custom action count' })).toHaveText('1');
      expect(errors).toEqual([]);
    });
  }
}
