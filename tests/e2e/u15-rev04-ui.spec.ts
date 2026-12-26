import { expect, test, type Page } from '@playwright/test';
import { openAddMenu, openEditTab, openGalleryFilters, openHome, openPageAddMenu, trackPage, waitSaved } from './helpers';

/**
 * REV04 — "SIMPLE, BUT STRONG" UI regression guards.
 * Locks in the measured outcomes of the redesign: artwork above the fold on
 * PC + mobile, a single row of category chips, slim single-page PageStrip,
 * on-demand AI chat, compact layer rows, + popovers and the fixed bleed label.
 */
async function homeMetrics(page: Page) {
  return page.evaluate(() => {
    const vh = window.innerHeight;
    const cards = Array.from(document.querySelectorAll('.template-card, .featured-hero, .featured-side, .featured-wide, .featured-pair')) as HTMLElement[];
    const tops = cards.map((c) => c.getBoundingClientRect().top);
    const firstCardTop = Math.min(...tops.filter((t) => Number.isFinite(t)));
    const aboveFold = cards.filter((c) => {
      const r = c.getBoundingClientRect();
      return r.top < vh - 80 && r.bottom > 0;
    }).length;
    const chips = Array.from(document.querySelectorAll('.gallery-filters .filter-chip')) as HTMLElement[];
    const chipRows = new Set(chips.map((c) => Math.round(c.getBoundingClientRect().top))).size;
    return {
      firstCardTop: Math.round(firstCardTop),
      aboveFold,
      chipRows,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      metaNodes: document.querySelectorAll('.template-meta').length,
    };
  });
}

test.describe('U15 — REV04 simple-but-strong UI', () => {
  test('home is artwork-first on PC 1440×900: compact prompt, single chip row, filter sheet, no meta clutter', async ({ page }) => {
    trackPage(page);
    await openHome(page);
    await page.waitForSelector('.featured-hero .template-media img', { timeout: 20000 });
    await page.waitForTimeout(500);

    const m = await homeMetrics(page);
    expect(m.firstCardTop, 'first artwork top on PC').toBeLessThan(330);
    expect(m.aboveFold, 'artworks visible above the fold on PC').toBeGreaterThanOrEqual(3);
    expect(m.chipRows, 'category chips stay on one row').toBe(1);
    expect(m.overflowX).toBeLessThanOrEqual(0);
    expect(m.metaNodes, 'card meta/tags live only in the preview modal').toBe(0);

    // the prompt composer is a single compact row (icons only, no text buttons)
    const composer = page.getByTestId('home-composer');
    const composerBox = await composer.boundingBox();
    expect(composerBox!.height).toBeLessThan(80);

    // ratio / favorites / count live inside the filter sheet
    await expect(page.getByTestId('ratio-all')).toHaveCount(0);
    await openGalleryFilters(page);
    await expect(page.locator('[data-testid="gallery-filter-panel"]')).toBeVisible();
    await expect(page.getByTestId('gallery-count')).toContainText('124');
    await expect(page.getByTestId('ratio-all')).toBeVisible();
    await expect(page.getByTestId('favorites-only')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="gallery-filter-panel"]')).toHaveCount(0);
  });

  test('home stays artwork-first on mobile 390×844: first artwork well above y=400, chips one row, filter bottom sheet', async ({ page }) => {
    trackPage(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openHome(page);
    await page.waitForSelector('.template-card .template-media img', { timeout: 20000 });
    await page.waitForTimeout(500);

    const m = await homeMetrics(page);
    expect(m.firstCardTop, 'first artwork top on mobile').toBeLessThan(380);
    expect(m.aboveFold, 'artworks visible above the fold on mobile').toBeGreaterThanOrEqual(4);
    expect(m.chipRows, 'mobile category chips scroll in a single row').toBe(1);
    expect(m.overflowX).toBeLessThanOrEqual(0);

    await openGalleryFilters(page);
    const panel = page.locator('[data-testid="gallery-filter-panel"]');
    await expect(panel).toBeVisible();
    const box = (await panel.boundingBox())!;
    // bottom sheet anchored at the bottom edge, not a full-screen or inline block
    expect(box.y + box.height).toBeGreaterThan(820);
    expect(box.y).toBeGreaterThan(400);
    await page.getByTestId('close-filters').click();
    await expect(panel).toHaveCount(0);
  });

  test('studio: on-demand AI chat, ultra-slim 1-page strip, + popovers, compact layer rows, fixed bleed label, mobile canvas height', async ({ page }) => {
    trackPage(page);
    await openHome(page);
    await page.getByTestId('template-aurora-poster').scrollIntoViewIfNeeded();
    await page.getByTestId('template-aurora-poster').click();
    await page.waitForSelector('[data-testid="studio"] [data-testid="canvas-host"] .canvas-container', { timeout: 25000 });
    await expect(page.locator('[data-testid="studio"]')).toBeVisible();
    await page.waitForTimeout(700);

    // AI chat panel does not occupy the canvas by default
    await expect(page.locator('.chat-panel')).toHaveCount(0);

    // single-page document → ultra-slim strip (index + ＋ only, no persistent ratio dropdown)
    const strip = page.locator('.page-strip');
    const stripBox = (await strip.boundingBox())!;
    expect(stripBox.height, '1-page strip height').toBeLessThan(48);
    await expect(page.getByTestId('page-count')).toHaveText('1 / 1');
    await expect(page.getByTestId('page-new-ratio')).toHaveCount(0);
    await expect(page.locator('.page-chip')).toHaveCount(0);

    // new-page ratio is chosen inside the ＋ menu
    await openPageAddMenu(page);
    await expect(page.getByTestId('page-new-ratio')).toBeVisible();
    await expect(page.getByTestId('page-add-blank')).toBeVisible();
    await page.keyboard.press('Escape');

    // add-element tools live in the ＋ popover
    await expect(page.getByTestId('add-text')).toHaveCount(0);
    await openAddMenu(page);
    await expect(page.getByTestId('add-text')).toBeVisible();
    await expect(page.getByTestId('add-rect')).toBeVisible();
    await expect(page.getByTestId('add-image-file')).toBeVisible();
    await page.keyboard.press('Escape');

    // compact layer rows: actions show only on the selected row (zero 6-icon repetition)
    await page.getByTestId('edit-toggle').click();
    await openEditTab(page, 'layers');
    const rows = page.locator('[data-testid="layer-row"]');
    expect(await rows.count()).toBeGreaterThan(3);
    await expect(page.locator('.layer-row .layer-row-actions:visible')).toHaveCount(0);
    await rows.first().locator('.layer-main').click();
    await expect(page.locator('.layer-row.is-selected .layer-row-actions')).toHaveCount(1);
    await expect(page.locator('.layer-row .layer-row-actions:visible')).toHaveCount(1);

    // export dialog: format-first + bleed label on a single line
    await page.getByTestId('open-export').click();
    await expect(page.locator('.export-format-card')).toHaveCount(3);
    await page.getByTestId('export-format-pdf').click();
    const bleedLabel = page.locator('.field-inline .field-label', { hasText: '인쇄 여백 (블리드)' });
    await expect(bleedLabel).toBeVisible();
    const bleed = await bleedLabel.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return { height: r.height, lineHeight: parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2, whiteSpace: cs.whiteSpace };
    });
    expect(bleed.height, 'bleed label must not wrap onto two lines').toBeLessThan(bleed.lineHeight * 1.6);
    expect(bleed.whiteSpace).toBe('nowrap');
    await expect(page.getByTestId('export-bleed')).toBeVisible();
    await expect(page.getByTestId('export-all-pages')).toHaveCount(0); // 1-page doc → no multi-page option
    await page.keyboard.press('Escape');

    // mobile viewport in the same studio: slim strip + canvas gets the height
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    const mMetrics = await page.evaluate(() => {
      const stripEl = document.querySelector('.page-strip') as HTMLElement | null;
      const canvas = document.querySelector('[data-testid="canvas-host"]') as HTMLElement | null;
      return {
        stripH: stripEl ? Math.round(stripEl.getBoundingClientRect().height) : null,
        canvasH: canvas ? Math.round(canvas.getBoundingClientRect().height) : null,
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    expect(mMetrics.stripH!).toBeLessThan(50);
    expect(mMetrics.canvasH!).toBeGreaterThan(320);
    expect(mMetrics.overflowX).toBeLessThanOrEqual(0);
  });

  test('shared brief: Agent brief seeds from the last brief and Campaign reuses it + last inputs (no retyping)', async ({ page }) => {
    trackPage(page);
    await openHome(page);
    await page.getByTestId('template-aurora-poster').scrollIntoViewIfNeeded();
    await page.getByTestId('template-aurora-poster').click();
    await page.waitForSelector('[data-testid="studio"] [data-testid="canvas-host"] .canvas-container', { timeout: 25000 });

    // type a brief once in the AI Agent
    await page.getByTestId('open-more').click();
    await page.getByTestId('open-agent').click();
    await page.getByTestId('agent-brief').fill('겨울 향수 신제품 캠페인 · 미드나잇 퍼플과 골드');
    await waitSaved(page);
    await page.keyboard.press('Escape');

    // Campaign dialog reuses the shared brief as headline suggestion (one click) and keeps inputs across reopen
    await page.getByTestId('open-more').click();
    await page.getByTestId('open-campaign').click();
    const headline = page.getByTestId('campaign-headline');
    await expect(headline).toHaveValue(/겨울 향수 신제품 캠페인/);
    await page.getByTestId('campaign-brand').fill('AURA');
    await page.getByTestId('campaign-sub').fill('오렌지 블로섬 · 앰버');
    await page.keyboard.press('Escape');

    await page.getByTestId('open-more').click();
    await page.getByTestId('open-campaign').click();
    await expect(page.getByTestId('campaign-brand')).toHaveValue('AURA');
    await expect(page.getByTestId('campaign-sub')).toHaveValue('오렌지 블로섬 · 앰버');
    await expect(page.getByTestId('campaign-headline')).toHaveValue(/겨울 향수 신제품 캠페인/);
    await expect(page.getByTestId('campaign-mode-note')).toContainText('AI 미사용');
    await page.keyboard.press('Escape');

    // reopening the Agent keeps the brief — no retyping
    await page.getByTestId('open-more').click();
    await page.getByTestId('open-agent').click();
    await expect(page.getByTestId('agent-brief')).toHaveValue('겨울 향수 신제품 캠페인 · 미드나잇 퍼플과 골드');
    await expect(page.getByTestId('agent-mode-banner')).toContainText('Live AI NOT RUN');
  });
});
