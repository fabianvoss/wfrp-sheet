// @ts-check
const { test, expect } = require('@playwright/test');

for (const [width, gutter] of [[320, 8], [390, 8], [1025, 0], [1180, 0]]) {
  test(`keeps both German sheet pages inside the viewport at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./wfrp-sheet/de/');
    await page.evaluate(() => document.fonts.ready);

    const layout = await page.locator('.app').evaluate(app => {
      const { left } = app.getBoundingClientRect();
      const right = left + app.clientWidth;
      const sheetPages = [...app.querySelectorAll('.page')];
      return {
        horizontalOverflow: app.scrollWidth - app.clientWidth,
        pageMargins: sheetPages.flatMap(sheetPage => {
          const bounds = sheetPage.getBoundingClientRect();
          return [bounds.left - left, right - bounds.right];
        }),
        pageHeights: sheetPages.map(sheetPage => sheetPage.clientHeight),
        settingsRightMargin: right - app.querySelector('.open-modal').getBoundingClientRect().right,
      };
    });

    expect(layout.horizontalOverflow).toBe(0);
    expect(layout.pageMargins).toEqual([gutter, gutter, gutter, gutter]);
    expect(layout.settingsRightMargin).toBe(gutter);
    if (gutter === 0) {
      expect(layout.pageHeights).toEqual([800, 800]);
      await page.locator('.app').evaluate(app => app.scrollTo(0, app.clientHeight));
      await expect(page.getByRole('button', { name: 'Einstellungen öffnen' })).toBeInViewport();
    }
  });
}

test.describe('narrow viewport', () => {
  test.use({ viewport: { width: 400, height: 900 }});

  test('displays sheet in english', async ({ page }) => {
    await page.goto('./wfrp-sheet/en/');

    await expect(page).toHaveScreenshot('narrow-sheet-en.png');
  });

  test('displays sheet in french', async ({ page }) => {
    await page.goto('./wfrp-sheet/fr/');

    await expect(page).toHaveScreenshot('narrow-sheet-fr.png');
  });
});

test.describe('medium viewport', () => {
  test.use({ viewport: { width: 768, height: 1180 }});

  test('displays sheet in english', async ({ page }) => {
    await page.goto('./wfrp-sheet/en/');

    await expect(page).toHaveScreenshot('medium-sheet-en.png');
  });

  test('displays sheet in french', async ({ page }) => {
    await page.goto('./wfrp-sheet/fr/');

    await expect(page).toHaveScreenshot('medium-sheet-fr.png');
  });
});

test.describe('large viewport', () => {
  test.use({ viewport: { width: 1180, height: 740 }});

  test('displays sheet in english', async ({ page }) => {
    await page.goto('./wfrp-sheet/en/');

    await expect(page.locator('.first')).toHaveScreenshot('large-sheet-1-en.png');
    await expect(page.locator('.second')).toHaveScreenshot('large-sheet-2-en.png');
  });

  test('displays sheet in french', async ({ page }) => {
    await page.goto('./wfrp-sheet/fr/');

    await expect(page.locator('.first')).toHaveScreenshot('large-sheet-1-fr.png');
    await expect(page.locator('.second')).toHaveScreenshot('large-sheet-2-fr.png');
  });
});
