import { expect, test } from '@playwright/test';
import { hoverCard, openEditTab, openExample, openHome, saveShot, scrollHomeThrough, trackPage } from './helpers';

/**
 * U14 — visual evidence for R1.1–R3.0: light/dark home & studio, selection
 * alignment bar, brand kit, agent modal, multi-page strip, export dialog.
 * (Feature behaviour is covered by U10–U13; this spec only captures stable
 *  screenshots for human review.)
 */
test.describe('U14 — visual evidence (PC 1440×900 light & dark)', () => {
  test('light & dark home + gallery preview, dark studio, selection align bar, export dialog', async ({ page }) => {
    test.setTimeout(200_000);
    const tracker = trackPage(page);
    await openHome(page);
    await page.waitForSelector('.featured-hero .template-media img', { timeout: 20000 });
    await page.waitForTimeout(800);
    await saveShot(page, 'r11-home-light-1440x900.png');

    // dark home (Navy & Lavender) — same content, gallery untouched
    await page.locator('.home-header .hd2-theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.waitForTimeout(600);
    await saveShot(page, 'r11-home-dark-1440x900.png');

    // dark gallery scrolled to the new R1.1–R3.0 shelves
    await page.getByTestId('filter-brand').click();
    await page.waitForTimeout(700);
    await scrollHomeThrough(page);
    await page.waitForTimeout(400);
    await saveShot(page, 'r11-gallery-brand-dark-1440x900.png');
    await page.getByTestId('filter-all').click();
    await page.waitForTimeout(400);

    // preview sheet in dark mode
    await scrollHomeThrough(page);
    await hoverCard(page, 'brand-manifesto-card');
    await page.getByTestId('template-preview-brand-manifesto-card').click();
    await expect(page.getByTestId('template-preview-dialog')).toBeVisible();
    await page.waitForTimeout(500);
    await saveShot(page, 'r11-preview-dark-1440x900.png');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('template-preview-dialog')).toHaveCount(0);

    // back to light for studio evidence
    await page.locator('.home-header .hd2-theme-toggle').click();
    await page.waitForTimeout(300);
    await openExample(page, 'year-end-sale-poster');
    const zoom = parseInt((await page.getByTestId('zoom-value').textContent()) || '54', 10) / 100;
    // select a layer via the canvas (centre of the artboard usually holds a text layer) to show the align bar
    const box = await page.locator('[data-testid="canvas-host"] .canvas-container').boundingBox();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height * 0.3);
    await page.waitForTimeout(450);
    if (await page.getByTestId('edit-drawer').isVisible().catch(() => false)) {
      // keep the drawer open on the layers tab to show both the alignment bar and the layer panel
      await page.getByTestId('tab-layers').click();
    }
    await page.waitForTimeout(400);
    await saveShot(page, 'r11-studio-align-layers-1440x900.png');
    expect(zoom).toBeGreaterThan(0);

    // tokens tab + layer panel side by side (light)
    await openEditTab(page, 'tokens');
    await page.waitForTimeout(400);
    await saveShot(page, 'r11-studio-tokens-1440x900.png');

    // dark studio + export dialog in dark (REV04: theme toggle lives in the 더보기 menu)
    await page.getByTestId('open-more').click();
    await page.locator('[data-testid="more-menu"] .hd2-theme-toggle').click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    await saveShot(page, 'r11-studio-dark-1440x900.png');
    await page.getByTestId('open-export').click();
    await expect(page.getByTestId('export-menu')).toBeVisible();
    await page.getByTestId('export-format-pdf').click();
    await page.getByTestId('export-crop-marks').check();
    await page.waitForTimeout(300);
    await saveShot(page, 'r11-export-dialog-dark-1440x900.png');
    await page.keyboard.press('Escape');
    await page.getByTestId('open-more').click();
    await page.locator('[data-testid="more-menu"] .hd2-theme-toggle').click();
    await page.keyboard.press('Escape');

    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
