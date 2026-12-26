import { expect, test } from '@playwright/test';
import {
  activeZoom,
  canvasBox,
  clickScene,
  closeGalleryFilters,
  hoverCard,
  openEditTab,
  openExample,
  openGalleryFilters,
  openHome,
  readIdbProjects,
  saveShot,
  sceneToClient,
  trackPage,
  waitSaved,
} from './helpers';

async function storedDoc(page: import('@playwright/test').Page, name: string): Promise<any> {
  const rows = await readIdbProjects(page);
  const hit = rows.find((r) => r.name === name);
  if (!hit) throw new Error(`project not found: ${name}`);
  return hit.doc;
}

test.describe('U10 — R1.1 design library & effortless editor', () => {
  test('gallery discovery: ratio filter, favorites (persisted), preview sheet, one-click open of a new R1.1 template', async ({ page }) => {
    const tracker = trackPage(page);
    await openHome(page);
    await page.waitForSelector('.featured-hero .template-media img', { timeout: 20000 });

    // ratio filter chips narrow every shelf to templates of that aspect (16:9 = banner 12 + thumb 10 + cover 12 + presentation 8 = 42)
    await openGalleryFilters(page);
    await page.getByTestId('ratio-16x9').click();
    await expect(page.getByTestId('gallery-count')).toHaveText('42종');
    const shownRatios = await page.locator('.template-grid .template-card').evaluateAll((els) => els.map((e) => e.getAttribute('data-ratio')));
    expect(shownRatios).toHaveLength(42);
    expect(shownRatios.every((r) => r === '16:9')).toBe(true);
    await expect(page.locator('.gallery-section')).toHaveCount(4);
    await saveShot(page, 'u10-gallery-ratio-16x9-1440x900.png');
    await page.getByTestId('ratio-all').click();
    await expect(page.getByTestId('gallery-count')).toHaveText('145종');
    await closeGalleryFilters(page);

    // favorites from the gallery card (tools reveal on hover; persisted in localStorage across reload)
    await hoverCard(page, 'brew-drink-menu');
    await page.getByTestId('template-favorite-brew-drink-menu').click();
    await hoverCard(page, 'design-tip-thumb');
    await page.getByTestId('template-favorite-design-tip-thumb').click();
    await expect(page.getByTestId('template-favorite-brew-drink-menu')).toHaveAttribute('aria-pressed', 'true');
    await openGalleryFilters(page);
    await page.getByTestId('favorites-only').click();
    await closeGalleryFilters(page);
    await expect(page.locator('.template-grid .template-card')).toHaveCount(2);
    await expect(page.getByTestId('template-brew-drink-menu')).toBeVisible();
    await expect(page.getByTestId('template-design-tip-thumb')).toBeVisible();
    await saveShot(page, 'u10-gallery-favorites-1440x900.png');

    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.featured-hero .template-media img', { timeout: 20000 });
    await openGalleryFilters(page);
    await page.getByTestId('favorites-only').click();
    await closeGalleryFilters(page);
    await expect(page.locator('.template-grid .template-card')).toHaveCount(2);
    await openGalleryFilters(page);
    await expect(page.getByTestId('favorites-only')).toHaveText(/즐겨찾기\s*2/);
    await page.getByTestId('favorites-only').click();
    await closeGalleryFilters(page);
    await hoverCard(page, 'design-tip-thumb');
    await page.getByTestId('template-favorite-design-tip-thumb').click();
    await openGalleryFilters(page);
    await page.getByTestId('favorites-only').click();
    await closeGalleryFilters(page);
    await expect(page.locator('.template-grid .template-card')).toHaveCount(1);
    await openGalleryFilters(page);
    await page.getByTestId('favorites-only').click();
    await closeGalleryFilters(page);

    // preview sheet shows the real rendered thumbnail, metadata and a one-click start
    await hoverCard(page, 'brew-drink-menu');
    await page.getByTestId('template-preview-brew-drink-menu').click();
    const preview = page.getByTestId('template-preview-dialog');
    await expect(preview).toBeVisible();
    await expect(preview.locator('.template-preview-media img')).toHaveAttribute('src', /\/templates\/thumbs\/brew-drink-menu\.webp/);
    await expect(preview).toContainText('MORNING BREW 음료 메뉴');
    await expect(preview).toContainText('메뉴/가격표 · 4:5');
    await page.waitForTimeout(400);
    await saveShot(page, 'u10-gallery-preview-sheet-1440x900.png');
    await preview.getByTestId('preview-open').click();

    await expect(page.getByTestId('studio')).toBeVisible();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await expect(page.locator('.doc-name')).toHaveValue('MORNING BREW 음료 메뉴');
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1080');
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', '1350');
    // the R1.1 template's own layers (not a R1.0 template)
    await openEditTab(page, 'layers');
    await expect(page.locator('[data-testid="layer-row"]').first()).toBeVisible();
    expect(await page.locator('[data-testid="layer-row"]').count()).toBeGreaterThanOrEqual(20);
    await openEditTab(page, 'tokens');
    await expect(page.getByTestId('palette-ink-lime')).toBeVisible();
    await expect(page.getByTestId('tokens-panel')).toBeVisible();
    await saveShot(page, 'u10-r11-studio-tokens-1440x900.png');

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('editor: tokens swap, layer panel actions, quick align and snap guides on drag — all undoable', async ({ page }) => {
    const tracker = trackPage(page);
    await openExample(page, 'brew-drink-menu');
    const title = 'MORNING BREW 음료 메뉴';
    const doc0 = await storedDoc(page, title);

    // ---------- design tokens: palette swap ----------
    await openEditTab(page, 'tokens');
    await page.getByTestId('palette-ink-lime').click();
    await expect(page.getByTestId('toast')).toContainText('팔레트');
    await waitSaved(page);
    const afterPalette = await storedDoc(page, title);
    expect(afterPalette.artboard.background.toUpperCase()).toBe('#0F0F0F');
    expect(afterPalette.pages[0].artboard.background.toUpperCase()).toBe('#0F0F0F'); // active page mirror synced
    await page.getByTestId('undo').click();
    await waitSaved(page);
    const restored = await storedDoc(page, title);
    expect(restored.artboard.background).toBe(doc0.artboard.background);

    // ---------- font pairing swap ----------
    await page.getByTestId('pairing-bebas-poster').click();
    await waitSaved(page);
    const afterFont = await storedDoc(page, title);
    const heading = afterFont.layers.filter((l: any) => l.type === 'text').sort((a: any, b: any) => b.fontSize - a.fontSize)[0];
    expect(heading.fontFamily).toBe('Bebas Neue');
    const body = afterFont.layers.filter((l: any) => l.type === 'text').sort((a: any, b: any) => a.fontSize - b.fontSize)[0];
    expect(body.fontFamily).toBe('Pretendard');
    await page.getByTestId('undo').click();
    await waitSaved(page);

    // ---------- spacing preset ----------
    const beforeSpacing = (await storedDoc(page, title)).layers.find((l: any) => l.type === 'text' && l.fontSize >= 60);
    const beforeLh = beforeSpacing.lineHeight;
    await page.getByTestId('spacing-airy').click();
    await waitSaved(page);
    const afterSpacing = (await storedDoc(page, title)).layers.find((l: any) => l.id === beforeSpacing.id);
    expect(afterSpacing.lineHeight).toBeGreaterThan(beforeLh);
    await page.getByTestId('undo').click();
    await waitSaved(page);

    // ---------- layer panel: reorder, duplicate, visibility, delete ----------
    await openEditTab(page, 'layers');
    const rows = page.locator('[data-testid="layer-row"]');
    const count0 = await rows.count();
    const order0 = await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-layer-name')));
    // move the second layer to the front (row actions appear on the selected row)
    const secondRow = rows.nth(1);
    const movedName = (await secondRow.getAttribute('data-layer-name'))!;
    await secondRow.locator('.layer-main').click();
    await secondRow.getByTestId('layer-up').click();
    await expect.poll(async () => (await rows.first().getAttribute('data-layer-name')) ?? '').toBe(movedName);
    await page.getByTestId('undo').click();
    await expect.poll(async () => (await rows.first().getAttribute('data-layer-name')) ?? '').toBe(order0[0]);

    // duplicate a text layer (3rd row) then delete the copy
    const targetRow = rows.nth(2);
    const targetName = (await targetRow.getAttribute('data-layer-name'))!;
    await targetRow.locator('.layer-main').click();
    await rows.nth(2).getByTestId('layer-duplicate').click();
    await expect(rows).toHaveCount(count0 + 1);
    await waitSaved(page);
    const dupDoc = await storedDoc(page, title);
    expect(dupDoc.layers).toHaveLength(doc0.layers.length + 1);
    expect(dupDoc.layers.some((l: any) => l.name === targetName && l.id !== beforeSpacing.id)).toBe(true);
    // delete the newly selected duplicate
    const selectedRow = page.locator('[data-testid="layer-row"].is-selected');
    await selectedRow.getByTestId('layer-delete').click();
    await expect(rows).toHaveCount(count0);
    await waitSaved(page);

    // visibility toggle on the first row
    const visName = (await rows.first().getAttribute('data-layer-name'))!;
    await rows.first().locator('.layer-main').click();
    await rows.first().getByTestId('layer-visibility').click();
    await waitSaved(page);
    const visDoc = await storedDoc(page, title);
    expect(visDoc.layers.find((l: any) => l.name === visName).visible).toBe(false);
    await rows.first().getByTestId('layer-visibility').click();
    await waitSaved(page);

    // lock + unlock
    await rows.first().locator('.layer-main').click();
    await rows.first().getByTestId('layer-lock').click();
    await waitSaved(page);
    expect((await storedDoc(page, title)).layers.find((l: any) => l.name === visName).locked).toBe(true);
    // locking drops the layer from the canvas selection — select it again in the layer list to unlock
    await rows.first().locator('.layer-main').click();
    await rows.first().getByTestId('layer-lock').click();
    await waitSaved(page);
    await saveShot(page, 'u10-r11-layer-panel-1440x900.png');

    // ---------- quick align from the selection bar ----------
    await page.getByTestId('close-edit').click();
    const current = await storedDoc(page, title);
    const textLayer = current.layers.find((l: any) => l.type === 'text' && !l.locked && l.width > 200 && l.fontSize >= 28);
    await clickScene(page, textLayer.x + textLayer.width / 2, textLayer.y + Math.min(textLayer.height, 40) / 2);
    await expect(page.getByTestId('selection-bar')).toBeVisible();
    const alignBtn = page.getByTestId('quick-align-centerX');
    await expect(alignBtn).toBeVisible();
    // the align button aligns inside the selection bounds; with one layer selected we just verify coordinates stay inside the artboard and Undo restores
    const xBefore = textLayer.x;
    await alignBtn.click();
    await waitSaved(page);
    const aligned = (await storedDoc(page, title)).layers.find((l: any) => l.id === textLayer.id);
    expect(aligned.x).toBeGreaterThanOrEqual(0);
    expect(aligned.x + aligned.width).toBeLessThanOrEqual(current.artboard.width + 0.5);
    if (aligned.x !== xBefore) {
      await page.getByTestId('undo').click();
      await waitSaved(page);
      expect((await storedDoc(page, title)).layers.find((l: any) => l.id === textLayer.id).x).toBe(xBefore);
    }

    // ---------- image crop/replace still works from the layer panel ----------
    await openEditTab(page, 'layers');
    const imageRow = page.locator('[data-testid="layer-row"][data-layer-name="라떼 사진"]').first();
    await expect(imageRow).toBeVisible();
    await imageRow.locator('.layer-main').click();
    await page.getByTestId('tab-props').click();
    await expect(page.getByTestId('selection-replace-image')).toBeVisible();
    await expect(page.getByTestId('selection-text-input')).toHaveCount(0);

    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('snap guides appear while dragging a layer near the artboard centre and align it exactly', async ({ page }) => {
    const tracker = trackPage(page);
    await openExample(page, 'brew-drink-menu');
    const title = 'MORNING BREW 음료 메뉴';
    await page.waitForTimeout(600);
    const zoom = await activeZoom(page);
    const box = await canvasBox(page);
    const doc = await storedDoc(page, title);
    const W = doc.artboard.width;
    const H = doc.artboard.height;
    // the front-most layer is never covered at its centre, so mouse-down on it drags it directly
    const target = [...doc.layers].reverse().find(
      (l: any) => l.visible && !l.locked && l.type !== 'image' && l.width < W * 0.7 && l.x > 10 && l.y > 10 && l.x + l.width < W - 10 && l.y + l.height < H - 10,
    );
    expect(target).toBeTruthy();
    const cx = target.x + target.width / 2;
    const cy = target.y + target.height / 2;
    const from = await sceneToClient(page, cx, cy);
    const dx = (W / 2 - cx) * zoom + 0.5;
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + dx / 2, from.y + 0.5, { steps: 5 });
    await page.mouse.move(from.x + dx, from.y + 0.5, { steps: 8 });
    await expect(page.getByTestId('snap-guide').first()).toBeVisible();
    await page.waitForTimeout(200);
    await saveShot(page, 'u10-r11-snap-guide-1440x900.png');
    await page.mouse.up();
    await page.waitForTimeout(500);
    await expect(page.getByTestId('snap-guide')).toHaveCount(0);
    await waitSaved(page);
    const snapped = (await storedDoc(page, title)).layers.find((l: any) => l.id === target.id);
    expect(Math.abs(snapped.x + snapped.width / 2 - W / 2)).toBeLessThanOrEqual(1.5);
    expect(box.width).toBeGreaterThan(100);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
