import { expect, test, type Page } from '@playwright/test';
import {
  activeZoom,
  dragOnCanvas,
  layerNames,
  openAddMenu,
  openEditTab,
  openExample,
  readIdbProjects,
  saveShot,
  sceneToClient,
  selectLayerByName,
  trackPage,
  waitSaved,
} from './helpers';
import { installGeminiMock } from './geminiMock';

async function propNumber(page: Page, testId: string): Promise<number> {
  return Number(await page.getByTestId(testId).inputValue());
}

test.describe('U04 — optional direct editing (on-demand edit panel)', () => {
  test('panel opens only on request; add/edit/drag/align/group/lock/undo and brand/resize keep originals', async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    await installGeminiMock(page);
    await openExample(page, 'aurora-poster');

    // optional by design: the canvas is not crowded by editing panels
    await expect(page.getByTestId('edit-drawer')).toHaveCount(0);
    await page.getByTestId('edit-toggle').click();
    await expect(page.getByTestId('edit-drawer')).toBeVisible();
    await expect(page.getByTestId('tab-layers')).toHaveAttribute('aria-selected', 'true');
    expect((await layerNames(page)).length).toBe(10); // REV07: scrim box removed

    // ---------- add text + edit its properties ----------
    await openAddMenu(page);
    await page.getByTestId('add-text').click();
    await expect(page.getByTestId('props-layer')).toBeVisible();
    await page.getByTestId('text-content').fill('직접 편집한 문구');
    await page.getByTestId('font-size').fill('48');
    await page.getByTestId('font-size').blur();
    await page.getByTestId('text-color-hex').fill('#22D3EE');
    await page.getByTestId('text-color-hex').blur();
    await page.waitForTimeout(500);
    await waitSaved(page);
    expect(await layerNames(page)).toContain('텍스트');

    // ---------- add shape + drag on canvas ----------
    await openAddMenu(page);
    await page.getByTestId('add-rect').click();
    await expect(page.getByTestId('props-layer')).toBeVisible();
    const x0 = await propNumber(page, 'prop-x');
    const y0 = await propNumber(page, 'prop-y');
    const w0 = await propNumber(page, 'prop-w');
    const h0 = await propNumber(page, 'prop-h');
    const zoom = await activeZoom(page);
    const center = await sceneToClient(page, x0 + w0 / 2, y0 + h0 / 2);
    await dragOnCanvas(page, center, 96, 48);
    const x1 = await propNumber(page, 'prop-x');
    const y1 = await propNumber(page, 'prop-y');
    expect(Math.abs(x1 - (x0 + 96 / zoom))).toBeLessThan(10);
    expect(Math.abs(y1 - (y0 + 48 / zoom))).toBeLessThan(10);

    // ---------- duplicate (Ctrl+D), delete (Delete), undo/redo ----------
    const beforeDup = (await layerNames(page)).length;
    await page.keyboard.press('Control+d');
    await expect.poll(async () => (await layerNames(page)).length).toBe(beforeDup + 1);
    await page.keyboard.press('Delete');
    await expect.poll(async () => (await layerNames(page)).length).toBe(beforeDup);
    await page.getByTestId('undo').click();
    await expect.poll(async () => (await layerNames(page)).length).toBe(beforeDup + 1);
    await page.getByTestId('undo').click();
    await expect.poll(async () => (await layerNames(page)).length).toBe(beforeDup);
    await page.getByTestId('redo').click();
    await expect.poll(async () => (await layerNames(page)).length).toBe(beforeDup + 1);
    await page.getByTestId('undo').click();
    await expect.poll(async () => (await layerNames(page)).length).toBe(beforeDup);

    // ---------- align to artboard ----------
    await selectLayerByName(page, '사각형');
    await openEditTab(page, 'props');
    await page.getByRole('button', { name: '가로 가운데' }).click();
    const ax = await propNumber(page, 'prop-x');
    const aw = await propNumber(page, 'prop-w');
    expect(Math.abs(ax + aw / 2 - 540)).toBeLessThan(1.5);

    // ---------- reorder ----------
    await page.getByRole('button', { name: '맨 앞으로' }).click();
    await expect.poll(async () => (await layerNames(page))[0]).toBe('사각형');
    await openEditTab(page, 'props');
    await page.getByRole('button', { name: '맨 뒤로' }).click();
    await expect.poll(async () => {
      const names = await layerNames(page);
      return names[names.length - 1];
    }).toBe('사각형');

    // ---------- multi-select + group / ungroup ----------
    await selectLayerByName(page, '텍스트');
    await openEditTab(page, 'layers');
    await page
      .locator('[data-testid="layer-row"][data-layer-name="사각형"] .layer-main')
      .click({ modifiers: ['Control'] });
    await openEditTab(page, 'props');
    await expect(page.getByTestId('selection-count')).toHaveText('2개 레이어 선택됨');
    await page.getByRole('button', { name: '그룹으로 묶기' }).click();
    await openEditTab(page, 'layers');
    await expect(page.locator('[data-testid="layer-row"][data-layer-name="텍스트"] .layer-chip')).toHaveText('그룹');
    await page.locator('[data-testid="layer-row"][data-layer-name="텍스트"] .layer-main').click();
    await openEditTab(page, 'props');
    await expect(page.getByTestId('selection-count')).toHaveText('2개 레이어 선택됨');
    await page.getByRole('button', { name: '그룹 해제' }).click();
    await openEditTab(page, 'layers');
    await expect(page.locator('[data-testid="layer-row"][data-layer-name="텍스트"] .layer-chip')).toHaveCount(0);

    // ---------- lock blocks canvas movement ----------
    await selectLayerByName(page, '골드 라인');
    await openEditTab(page, 'props');
    const lx0 = await propNumber(page, 'prop-x');
    const ly0 = await propNumber(page, 'prop-y');
    const lw0 = await propNumber(page, 'prop-w');
    const lh0 = await propNumber(page, 'prop-h');
    await page.getByTestId('toggle-lock').click();
    await selectLayerByName(page, '골드 라인');
    await openEditTab(page, 'props');
    await expect(page.locator('.locked-note')).toBeVisible();
    const lockedCenter = await sceneToClient(page, lx0 + lw0 / 2, ly0 + lh0 / 2);
    await dragOnCanvas(page, lockedCenter, 80, 40);
    await selectLayerByName(page, '골드 라인');
    await openEditTab(page, 'props');
    await page.getByTestId('toggle-lock').click(); // unlock
    expect(await propNumber(page, 'prop-x')).toBeCloseTo(lx0, 0);
    expect(await propNumber(page, 'prop-y')).toBeCloseTo(ly0, 0);

    // ---------- artboard background ----------
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('props-artboard')).toBeVisible();
    await page.getByTestId('artboard-bg-hex').fill('#DDEEFF');
    await page.getByTestId('artboard-bg-hex').blur();
    await page.waitForTimeout(500);
    await waitSaved(page);

    // image asset replacement + crop on the real image layer
    await selectLayerByName(page, '배경 아트');
    await openEditTab(page, 'props');
    await expect(page.getByTestId('image-asset-name')).toHaveText('aurora-poster-art.jpg');
    const cropW = page.getByTestId('crop-w');
    await cropW.focus();
    for (let i = 0; i < 10; i += 1) await cropW.press('ArrowLeft');
    await expect(page.locator('.crop-box')).toContainText('90%');
    await page.waitForTimeout(500);
    await waitSaved(page);

    // ---------- brand kit (optional) ----------
    await openEditTab(page, 'brand');
    await page.getByLabel('새 브랜드 이름').fill('테스트 브랜드');
    await page.getByTestId('brand-panel').getByRole('button', { name: '추가' }).click();
    await expect(page.getByTestId('toast')).toContainText('브랜드 키트');
    await expect(page.getByTestId('brand-select')).not.toHaveValue('');

    const docAfterEdit = (await readIdbProjects(page)).find((p) => p.name === 'AURORA 퍼퓸 포스터')!.doc;
    expect(docAfterEdit.artboard.background).toBe('#DDEEFF');
    const textLayer = docAfterEdit.layers.find((l: any) => l.type === 'text' && l.text === '직접 편집한 문구');
    expect(textLayer).toMatchObject({ fontSize: 48, color: '#22D3EE' });
    const imageLayer = docAfterEdit.layers.find((l: any) => l.type === 'image');
    expect(imageLayer.crop.w).toBeCloseTo(0.9, 2);
    await saveShot(page, 'u04-edit-panel-1440x900.png');

    // ---------- resize copy preserves the original project ----------
    await page.keyboard.press('Escape');
    await openEditTab(page, 'props');
    await page.getByRole('button', { name: /크기 변경\(복제본 만들기\)/ }).click();
    const resizeDialog = page.getByTestId('resize-dialog');
    await expect(resizeDialog).toBeVisible();
    await resizeDialog.getByTestId('resize-preset-16x9').click();
    await resizeDialog.getByTestId('resize-apply').click();
    await expect(resizeDialog).toBeHidden();
    await expect(page.getByTestId('toast')).toContainText('원본은 그대로 있어요');
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1600');
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', '900');
    await page.waitForTimeout(600);

    // close the edit drawer on demand
    await page.getByTestId('close-edit').click();
    await expect(page.getByTestId('edit-drawer')).toHaveCount(0);

    // both projects exist: the original is untouched (still 1080×1350 with the manual edits)
    await page.getByTestId('home-button').click();
    const recents = page.locator('[data-testid="recent-card"]');
    await expect(recents).toHaveCount(2);
    const original = (await readIdbProjects(page)).find((p) => p.name === 'AURORA 퍼퓸 포스터')!;
    expect(original.doc.artboard.width).toBe(1080);
    expect(original.doc.artboard.height).toBe(1350);
    expect(original.doc.layers.some((l: any) => l.text === '직접 편집한 문구')).toBe(true);

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });
});
