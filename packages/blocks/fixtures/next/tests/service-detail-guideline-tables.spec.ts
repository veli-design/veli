import { test, expect } from '@playwright/test';

test('guideline fee tables keep their design and text tables keep whole words', async ({
  page,
}) => {
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 956 });
    await page.goto('/services');
    await page.locator('.veli-service-detail-root .veli-service-detail-guideline-trigger').click();
    const sheet = page.locator('.veli-service-detail-guideline-sheet');
    await expect(sheet).toBeVisible();
    // Host CMS markup arrives as raw HTML inside the guideline prose.
    await sheet
      .locator('.veli-service-detail-rich-text')
      .first()
      .evaluate((node) => {
        node.insertAdjacentHTML(
          'beforeend',
          `<table class="veli-service-detail-fee-table" data-testid="fees"><tbody>
          <tr><th scope="row">Register a New Company</th><td>MVR 2,000</td></tr>
          <tr><th scope="row">Change Directors</th><td>MVR 100</td></tr>
        </tbody></table>
        <table data-testid="text"><tbody>
          <tr><td>Premises</td><td>Provide the tenancy agreement or proof of ownership for the business premises, signed by every party.</td><td>Required</td></tr>
          <tr><td>Shareholders</td><td>Provide identification for each shareholder and the authorised signatory.</td><td>Required</td></tr>
        </tbody></table>`,
        );
      });

    const fees = sheet.getByTestId('fees');
    await expect(fees).toHaveCSS('display', 'table');
    await expect(fees).not.toHaveAttribute('tabindex');
    expect(
      await fees.evaluate((table) =>
        Math.abs(
          table.getBoundingClientRect().width -
            table.querySelector('tr')!.getBoundingClientRect().width,
        ),
      ),
    ).toBeLessThanOrEqual(1);
    await expect(fees).toHaveCSS('border-radius', '16px');
    await expect(fees).toHaveCSS('border-collapse', 'separate');
    await expect(fees.locator('th').first()).toHaveCSS('text-align', 'start');
    await expect(fees.locator('th').first()).toHaveCSS('border-top-width', '0px');
    await expect(fees.locator('td').first()).toHaveCSS('text-align', 'end');
    await expect(fees.locator('td').last()).toHaveCSS('border-bottom-width', '0px');

    const cells = sheet.getByTestId('text').locator('td');
    await expect(cells.first()).toHaveCSS('overflow-wrap', 'break-word');
    const broken = await cells.evaluateAll((nodes) =>
      nodes.flatMap((node) => {
        const text = node.firstChild!;
        return Array.from(text.textContent!.matchAll(/\S+/g)).flatMap((match) => {
          const range = document.createRange();
          range.setStart(text, match.index);
          range.setEnd(text, match.index + match[0].length);
          const lines = new Set(Array.from(range.getClientRects(), (rect) => rect.top));
          return lines.size > 1 ? [match[0]] : [];
        });
      }),
    );
    expect(broken).toEqual([]);
  }
});

test('a guideline table that scrolls sideways can be scrolled with the keyboard', async ({
  page,
}) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 956 });
    await page.goto('/services');
    await page.locator('.veli-service-detail-root .veli-service-detail-guideline-trigger').click();
    const sheet = page.locator('.veli-service-detail-guideline-sheet');
    await expect(sheet).toBeVisible();
    await sheet
      .locator('.veli-service-detail-rich-text')
      .first()
      .evaluate((node) => {
        node.insertAdjacentHTML(
          'beforeend',
          `<button type="button" data-testid="before-wide">Previous control</button>
        <table data-testid="wide"><tbody>
          <tr><td style="white-space: nowrap">Certificate of incorporation issued by the registrar</td><td style="white-space: nowrap">Memorandum and articles of association</td></tr>
        </tbody></table>
        <table data-testid="owned" tabindex="-1"><tbody>
          <tr><td style="white-space: nowrap">Certificate of incorporation issued by the registrar</td><td style="white-space: nowrap">Memorandum and articles of association</td></tr>
        </tbody></table>`,
        );
      });

    const wide = sheet.getByTestId('wide');
    await expect(sheet.getByTestId('owned')).toHaveAttribute('tabindex', '-1');
    await expect(wide).toHaveAttribute('tabindex', '0');
    await sheet.getByTestId('before-wide').focus();
    await page.keyboard.press('Tab');
    await expect(wide).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => wide.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => wide.evaluate((node) => node.scrollLeft)).toBe(0);
    await wide.locator('td').evaluateAll((cells) => {
      cells.forEach((cell) => (cell.textContent = 'Fits'));
    });
    await expect(wide).not.toHaveAttribute('tabindex');
  }
});

for (const language of ['en', 'dv']) {
  for (const width of [375, 768, 1024, 1280]) {
    test(`wide guideline tables scroll locally with keyboard: ${language} at ${width}px`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width, height: 956 });
      await page.goto('/services');
      if (language === 'dv') await page.getByRole('button', { name: 'Fixture language' }).click();
      await page
        .locator('.veli-service-detail-root .veli-service-detail-guideline-trigger')
        .click();
      const sheet = page.locator('.veli-service-detail-guideline-sheet');
      await expect(sheet).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const label = language === 'dv' ? 'ލިޔެކިޔުން' : 'Documents';
      await sheet
        .locator('.veli-service-detail-rich-text')
        .first()
        .evaluate((node, label) => {
          // Raw CMS HTML, including a long unbroken identifier, reproduces the review.
          const columns = Array.from(
            { length: 7 },
            (_, index) => `<td>${label}${index}certificate</td>`,
          ).join('');
          node.innerHTML = `<button type="button" data-testid="before-tables">Previous control</button>
          <table data-testid="cms"><caption>${label} CMS</caption><tbody><tr>${columns}</tr></tbody></table>
          <table class="veli-service-detail-fee-table" data-testid="fees"><caption>${label} fees</caption><tbody>
            <tr><th scope="row">${label}</th><td>MVR 2,000,000 to MVR 100,000,000 per application plus MVR 50,000,000 annual renewal</td></tr>
          </tbody></table>
          <table class="veli-service-detail-table" data-testid="composed"><caption>${label} composed</caption><tbody>
            <tr><th scope="row">${label}${'certificateofincorporation'.repeat(3)}</th><td>MVR 100,000,000</td></tr>
          </tbody></table>`;
        }, label);
      const viewport = sheet.locator('.veli-service-detail-guideline-scroll');
      const content = sheet.locator('.veli-service-detail-guideline-content');
      for (const kind of ['cms', 'fees', 'composed']) {
        const table = sheet.getByTestId(kind);
        await expect(table).toHaveRole('table');
        await expect(table).toHaveAccessibleName(`${label} ${kind === 'cms' ? 'CMS' : kind}`);
        await expect(table).toHaveAttribute('tabindex', '0');
        expect(await table.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeGreaterThan(
          1,
        );
        const bounds = await table.boundingBox();
        const article = await content.boundingBox();
        expect(bounds!.x).toBeGreaterThanOrEqual(article!.x - 1);
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(article!.x + article!.width + 1);
        if (kind === 'cms') {
          await sheet.getByTestId('before-tables').focus();
          await page.keyboard.press('Tab');
        } else {
          await table.focus();
        }
        await expect(table).toBeFocused();
        // Reach the far edge using only keys, in the physical direction for the locale.
        const forward = language === 'dv' ? 'ArrowLeft' : 'ArrowRight';
        const backward = language === 'dv' ? 'ArrowRight' : 'ArrowLeft';
        const steps = await table.evaluate((node) =>
          Math.ceil((node.scrollWidth - node.clientWidth) / 40),
        );
        for (let index = 0; index < steps; index++) await table.press(forward);
        await expect
          .poll(
            async () => {
              // Native scroll timing and step sizes differ. Keep using keys until the edge.
              await table.press(forward);
              return table.evaluate(
                (node) => Math.abs(node.scrollLeft) - (node.scrollWidth - node.clientWidth),
              );
            },
            { timeout: 10_000 },
          )
          .toBeGreaterThanOrEqual(-1);
        for (let index = 0; index < steps; index++) await table.press(backward);
        await expect
          .poll(
            async () => {
              await table.press(backward);
              return table.evaluate((node) => Math.abs(node.scrollLeft));
            },
            { timeout: 10_000 },
          )
          .toBeLessThanOrEqual(1);
        expect(
          await viewport.evaluate((node) => node.scrollWidth - node.clientWidth),
        ).toBeLessThanOrEqual(1);
      }
    });
  }
}
