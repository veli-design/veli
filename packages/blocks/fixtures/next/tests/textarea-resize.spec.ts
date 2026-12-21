import { expect, test } from '@playwright/test';

for (const language of ['en', 'dv']) {
  test(`TextArea respects maxHeight before and during resize in a tall layout (${language})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(
      `/storybook/iframe.html?id=components-textarea--default&viewMode=story&veli-language=${language}&args=maxHeight:200`,
    );
    const grip = page.locator('[data-textarea-resize-handle]');
    const shell = grip.locator('..');
    await shell.locator('..').evaluate((root) => {
      root.style.height = '320px';
    });
    await expect(shell).toHaveCSS('direction', language === 'dv' ? 'rtl' : 'ltr');
    await expect(shell).toHaveCSS('height', '200px');

    const box = await grip.boundingBox();
    if (!box) throw new Error('Missing resize grip');
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 3);
    await expect(shell).toHaveCSS('height', '200px');
    await page.mouse.move(x, y - 20);
    await expect(shell).toHaveCSS('height', '180px');
    await page.mouse.move(x, y + 30);
    await page.mouse.up();
    await expect(shell).toHaveCSS('height', '200px');
  });
}
