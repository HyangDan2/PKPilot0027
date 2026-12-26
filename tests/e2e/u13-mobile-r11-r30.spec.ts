import { expect, test } from '@playwright/test';
import { closeGalleryFilters, openEditTab, openGalleryFilters, openHeaderDialog, openHome, openPageAddMenu, saveShot, trackPage } from './helpers';

/**
 * U13 — mobile (390×844) R1.1–R3.0 flows: gallery discovery, preview sheet,
 * multi-page strip, tokens panel, export sheet (transparent + ZIP), agent local mode.
 */
test.describe('U13 — mobile R1.1–R3.0 (390×844)', () => {
  test('mobile gallery discovery → preview sheet → studio page strip → tokens → export sheet → agent local mode', async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    await openHome(page);
    await page.waitForSelector('.featured-hero .template-media img', { timeout: 20000 });
    await page.waitForTimeout(800);
    await saveShot(page, 'u13-home-light-mobile-390x844.png');

    const overflowX = async () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(await overflowX()).toBeLessThanOrEqual(0);

    // dark theme on mobile home
    await page.locator('.home-header .hd2-theme-toggle').tap();
    await page.waitForTimeout(500);
    await saveShot(page, 'u13-home-dark-mobile-390x844.png');
    await page.locator('.home-header .hd2-theme-toggle').tap();
    await page.waitForTimeout(300);

    // ratio chip + favorites live in the compact filter sheet (REV04)
    await openGalleryFilters(page);
    await page.getByTestId('ratio-16x9').tap();
    await expect(page.getByTestId('gallery-count')).toHaveText('34종');
    await page.getByTestId('ratio-all').tap();
    await closeGalleryFilters(page);
    await page.getByTestId('template-favorite-design-tip-thumb').tap();
    await expect(page.getByTestId('template-favorite-design-tip-thumb')).toHaveAttribute('aria-pressed', 'true');
    await openGalleryFilters(page);
    await page.getByTestId('favorites-only').tap();
    await closeGalleryFilters(page);
    await expect(page.locator('.template-grid .template-card')).toHaveCount(1);
    expect(await overflowX()).toBeLessThanOrEqual(0);
    await saveShot(page, 'u13-gallery-favorites-mobile-390x844.png');
    await openGalleryFilters(page);
    await page.getByTestId('favorites-only').tap();
    await closeGalleryFilters(page);

    // quick preview as a bottom sheet
    await page.getByTestId('template-preview-brew-drink-menu').scrollIntoViewIfNeeded();
    await page.getByTestId('template-preview-brew-drink-menu').tap();
    const preview = page.getByTestId('template-preview-dialog');
    await expect(preview).toBeVisible();
    await page.waitForTimeout(400);
    await saveShot(page, 'u13-preview-sheet-mobile-390x844.png');
    await preview.getByTestId('preview-open').tap();

    await expect(page.getByTestId('studio')).toBeVisible({ timeout: 25000 });
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await expect(page.getByTestId('page-strip')).toBeVisible();
    // REV04: a 1-page document keeps only an index + ＋ (no page chips, no ratio dropdown)
    await expect(page.getByTestId('page-count')).toHaveText('1 / 1');
    await expect(page.locator('.page-chip')).toHaveCount(0);
    await expect(page.getByTestId('page-new-ratio')).toHaveCount(0);
    expect(await overflowX()).toBeLessThanOrEqual(0);
    await page.waitForTimeout(600);
    await saveShot(page, 'u13-studio-page-strip-mobile-390x844.png');

    // add a blank page from the ＋ menu (tap)
    await openPageAddMenu(page);
    await page.getByTestId('page-add-blank').tap();
    await expect(page.locator('.page-chip')).toHaveCount(2);
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1080');
    await page.getByTestId('page-select-0').tap();
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', '1350');
    await page.waitForTimeout(500);
    await saveShot(page, 'u13-multipage-mobile-390x844.png');
    expect(await overflowX()).toBeLessThanOrEqual(0);

    // design tokens tab inside the mobile bottom sheet
    await openEditTab(page, 'tokens');
    await expect(page.getByTestId('tokens-panel')).toBeVisible();
    await page.getByTestId('palette-forest-ivory').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await saveShot(page, 'u13-tokens-sheet-mobile-390x844.png');
    await page.getByTestId('close-edit').tap();

    // export sheet: options + transparent + zip; single PNG at 1× via sheet
    await page.getByTestId('open-export').tap();
    const sheet = page.getByTestId('export-menu');
    await expect(sheet).toBeVisible();
    const box = await sheet.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(380);
    await page.getByTestId('export-scale-1').tap();
    await page.getByTestId('export-transparent').tap();
    await expect(page.getByTestId('export-transparent')).toBeChecked();
    await expect(page.getByTestId('export-zip')).toBeVisible();
    await page.waitForTimeout(300);
    await saveShot(page, 'u13-export-sheet-mobile-390x844.png');
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);

    // AI agent in local mode (no key) — 3 catalog directions as a bottom sheet
    await openHeaderDialog(page, 'open-agent');
    const agent = page.getByTestId('agent-dialog');
    await expect(agent).toBeVisible();
    await expect(page.getByTestId('agent-mode-banner')).toContainText('Gemini 키 없음');
    await page.getByTestId('agent-brief').fill('카페 신메뉴 음료 메뉴판');
    await page.getByTestId('agent-suggest-local').tap();
    await expect(page.getByTestId('agent-directions')).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(600);
    await saveShot(page, 'u13-agent-sheet-mobile-390x844.png');
    await page.keyboard.press('Escape');

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
