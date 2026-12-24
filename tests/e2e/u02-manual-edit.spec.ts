import { expect, test } from '@playwright/test';
import {
  activeZoom,
  dragOnCanvas,
  layerNames,
  openApp,
  openTab,
  sceneToClient,
  selectLayerByName,
  trackPage,
  waitSaved,
} from './helpers';

async function propNumber(page: import('@playwright/test').Page, testId: string): Promise<number> {
  return Number(await page.getByTestId(testId).inputValue());
}

test.describe('U02 — 수동 편집 · Undo/Redo (API 키 없음)', () => {
  test('add, edit, drag, delete, group, reorder, duplicate, lock, align, undo/redo', async ({ page }) => {
    const tracker = trackPage(page);
    await openApp(page);

    // --- add + edit text ---
    const before = (await layerNames(page)).length;
    await page.getByTestId('add-text').click();
    await expect(page.getByTestId('props-layer')).toBeVisible();
    await page.getByTestId('text-content').fill('수동 편집 테스트');
    await page.getByTestId('font-size').fill('96');
    await page.getByTestId('font-size').blur();
    await page.getByTestId('font-weight').selectOption('800');
    await page.getByTestId('text-color-hex').fill('#FF3366');
    await expect(page.getByTestId('text-content')).toHaveValue('수동 편집 테스트');
    await expect(page.getByTestId('font-size')).toHaveValue('96');
    await expect(page.getByTestId('text-color-hex')).toHaveValue('#FF3366');
    expect((await layerNames(page)).length).toBe(before + 1);

    await selectLayerByName(page, '텍스트');
    await openTab(page, 'props');
    // title layer text updated on canvas (state round-trip through doc)
    await expect(page.getByTestId('text-content')).toHaveValue('수동 편집 테스트');

    // --- add shape + drag on canvas ---
    await page.getByTestId('add-rect').click();
    await expect(page.getByTestId('props-layer')).toBeVisible();
    const x0 = await propNumber(page, 'prop-x');
    const y0 = await propNumber(page, 'prop-y');
    const w0 = await propNumber(page, 'prop-w');
    const h0 = await propNumber(page, 'prop-h');
    const zoom = await activeZoom(page);
    const center = await sceneToClient(page, x0 + w0 / 2, y0 + h0 / 2);
    await dragOnCanvas(page, center, 90, 45);
    const x1 = await propNumber(page, 'prop-x');
    const y1 = await propNumber(page, 'prop-y');
    expect(Math.abs(x1 - (x0 + 90 / zoom))).toBeLessThan(8);
    expect(Math.abs(y1 - (y0 + 45 / zoom))).toBeLessThan(8);

    // --- delete via keyboard, undo / redo ---
    const countBeforeDelete = (await layerNames(page)).length;
    await page.keyboard.press('Delete');
    await expect.poll(async () => (await layerNames(page)).length).toBe(countBeforeDelete - 1);
    await page.keyboard.press('Control+z');
    await expect.poll(async () => (await layerNames(page)).length).toBe(countBeforeDelete);
    await page.keyboard.press('Control+Shift+z');
    await expect.poll(async () => (await layerNames(page)).length).toBe(countBeforeDelete - 1);
    await page.getByTestId('undo').click();
    await expect.poll(async () => (await layerNames(page)).length).toBe(countBeforeDelete);

    // --- multi select (ctrl+click) + group / ungroup ---
    await selectLayerByName(page, '텍스트');
    await openTab(page, 'layers');
    await page
      .locator('[data-testid="layer-row"][data-layer-name="사각형"] .layer-main')
      .click({ modifiers: ['Control'] });
    await openTab(page, 'props');
    await expect(page.getByTestId('selection-count')).toHaveText('2개 레이어 선택됨');
    await page.getByRole('button', { name: '그룹으로 묶기' }).click();
    await openTab(page, 'layers');
    await expect(page.locator('[data-testid="layer-row"][data-layer-name="텍스트"] .layer-chip')).toHaveText('그룹');
    // clicking one member of the group selects the whole group
    await page.locator('[data-testid="layer-row"][data-layer-name="텍스트"] .layer-main').click();
    await openTab(page, 'props');
    await expect(page.getByTestId('selection-count')).toHaveText('2개 레이어 선택됨');
    await page.getByRole('button', { name: '그룹 해제' }).click();
    await openTab(page, 'layers');
    await expect(page.locator('[data-testid="layer-row"][data-layer-name="텍스트"] .layer-chip')).toHaveCount(0);

    // --- align to artboard (single selection) ---
    await selectLayerByName(page, '사각형');
    await openTab(page, 'props');
    await page.getByRole('button', { name: '가로 가운데' }).click();
    const ax = await propNumber(page, 'prop-x');
    const aw = await propNumber(page, 'prop-w');
    expect(Math.abs(ax + aw / 2 - 540)).toBeLessThan(1.5);

    // --- reorder ---
    await selectLayerByName(page, '강조 원');
    await openTab(page, 'props');
    await page.getByRole('button', { name: '맨 앞으로' }).click();
    await expect.poll(async () => (await layerNames(page))[0]).toBe('강조 원');
    await openTab(page, 'props');
    await page.getByRole('button', { name: '맨 뒤로' }).click();
    await expect.poll(async () => {
      const names = await layerNames(page);
      return names[names.length - 1];
    }).toBe('강조 원');

    // --- duplicate ---
    await selectLayerByName(page, '제목');
    const beforeDup = (await layerNames(page)).length;
    await openTab(page, 'props');
    await expect(page.getByTestId('props-layer')).toBeVisible();
    await page.getByRole('button', { name: '선택 레이어 복제' }).click();
    await expect.poll(async () => (await layerNames(page)).length).toBe(beforeDup + 1);
    expect(await layerNames(page)).toContain('제목 복사');

    // --- lock blocks canvas movement ---
    await selectLayerByName(page, '제목 복사');
    await openTab(page, 'props');
    const lx0 = await propNumber(page, 'prop-x');
    const ly0 = await propNumber(page, 'prop-y');
    const lw0 = await propNumber(page, 'prop-w');
    const lh0 = await propNumber(page, 'prop-h');
    await page.getByTestId('toggle-lock').click();
    // locking deselects the layer on the canvas; re-select it from the layer list
    await selectLayerByName(page, '제목 복사');
    await openTab(page, 'props');
    await expect(page.locator('.locked-note')).toBeVisible();
    const lockedCenter = await sceneToClient(page, lx0 + lw0 / 2, ly0 + lh0 / 2);
    await dragOnCanvas(page, lockedCenter, 70, 30);
    // re-select from layer list to read the stored geometry, then unlock
    await selectLayerByName(page, '제목 복사');
    await openTab(page, 'props');
    await page.getByTestId('toggle-lock').click(); // unlock
    await expect(page.locator('.locked-note')).toHaveCount(0);
    expect(await propNumber(page, 'prop-x')).toBeCloseTo(lx0, 0);
    expect(await propNumber(page, 'prop-y')).toBeCloseTo(ly0, 0);

    // --- artboard background + visibility toggle ---
    await page.keyboard.press('Escape');
    await page.getByTestId('artboard-bg').fill('#DDEEFF');
    await expect(page.getByTestId('artboard-bg-hex')).toHaveValue('#DDEEFF');

    await waitSaved(page);
    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
