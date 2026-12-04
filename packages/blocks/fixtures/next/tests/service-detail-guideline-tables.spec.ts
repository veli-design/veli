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
