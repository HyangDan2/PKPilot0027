import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  EXPORT_DIR,
  FIXTURE_DIR,
  downloadTo,
  importPackageViaSettings,
  openEditTab,
  openExample,
  openHome,
  readIdbProjects,
  readPngSize,
  saveShot,
  trackPage,
  waitSaved,
  openHeaderDialog,
  openPageAddMenu,
  openPageMenu,
  openSettingsDialog,
} from './helpers';

async function storedDocs(page: Page): Promise<Array<{ id: string; name: string; doc: any }>> {
  return readIdbProjects(page);
}

async function currentDoc(page: Page): Promise<any> {
  const name = await page.locator('.doc-name').inputValue();
  const rows = await storedDocs(page);
  const hit = rows.find((r) => r.name === name);
  if (!hit) throw new Error(`project not found: ${name}`);
  return hit.doc;
}

/** Local campaign set → a 3-page project (1:1 · 4:5 · 16:9) in the studio. */
async function createCampaign(page: Page): Promise<string> {
  await openHeaderDialog(page, 'open-campaign');
  await expect(page.getByTestId('campaign-dialog')).toBeVisible();
  await page.getByTestId('campaign-brand').fill('STRIDE');
  await page.getByTestId('campaign-headline').fill('새 시즌을 위한 한 걸음');
  await page.getByTestId('campaign-sub').fill('스트라이드 러닝화 03');
  await page.getByTestId('campaign-cta').fill('지금 만나보기');
  await page.getByTestId('campaign-create-local').click();
  await expect(page.locator('[data-testid="page-chip-2"]')).toBeVisible({ timeout: 20000 });
  await waitSaved(page);
  return page.locator('.doc-name').inputValue();
}

function pngColorType(buffer: Buffer): number {
  return buffer[25];
}

function countPdfPages(text: string): number {
  return (text.match(/\/Type\s*\/Page[^s]/g) ?? []).length;
}

test.describe('U12 — R3.0 multi-page engine, commercial exports, project manager, asset library', () => {
  test('multi-page document: add blank / from template, rename, duplicate, reorder, delete, switch — all undoable', async ({ page }) => {
    test.setTimeout(180_000);
    const tracker = trackPage(page);
    await openExample(page, 'morning-brew-sns');
    const campaignName = await createCampaign(page);
    await expect(page.locator('.page-chip')).toHaveCount(3);
    const doc0 = await currentDoc(page);
    expect(doc0.pages).toHaveLength(3);
    expect(doc0.activePageIndex).toBe(0);

    // 1) add a blank 1:1 page (REV04: ratio is chosen inside the ＋ menu)
    await openPageAddMenu(page);
    await page.getByTestId('page-new-ratio').selectOption('square');
    await page.getByTestId('page-add-blank').click();
    await expect(page.locator('.page-chip')).toHaveCount(4);
    await expect(page.getByTestId('page-chip-3')).toHaveClass(/is-active/);
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1080');
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', '1080');
    await waitSaved(page);
    let doc = await currentDoc(page);
    expect(doc.pages).toHaveLength(4);
    expect(doc.pages[3].layers).toHaveLength(0);

    // 2) rename the active page
    await openPageMenu(page);
    await page.getByTestId('page-rename').click();
    await page.getByTestId('page-rename-input').fill('부록 표지');
    await page.getByTestId('page-rename-input').press('Enter');
    await expect(page.getByTestId('page-chip-3')).toContainText('부록 표지');
    await waitSaved(page);
    doc = await currentDoc(page);
    expect(doc.pages[3].name).toBe('부록 표지');

    // 3) duplicate → a copy right after, with fresh layer-less page and fresh id
    await openPageMenu(page);
    await page.getByTestId('page-duplicate').click();
    await expect(page.locator('.page-chip')).toHaveCount(5);
    await expect(page.getByTestId('page-chip-4')).toContainText('부록 표지 복사');
    await waitSaved(page);
    doc = await currentDoc(page);
    const ids = doc.pages.map((p: any) => p.id);
    expect(new Set(ids).size).toBe(5);

    // 4) move the active page left (order changes, active page follows)
    await openPageMenu(page);
    await page.getByTestId('page-move-left').click();
    await expect(page.getByTestId('page-chip-3')).toContainText('부록 표지 복사');
    await waitSaved(page);
    doc = await currentDoc(page);
    expect(doc.pages[3].name).toBe('부록 표지 복사');
    expect(doc.pages[4].name).toBe('부록 표지');
    expect(doc.activePageIndex).toBe(3);

    // 5) add a page from the template picker (new 16:9 template)
    await openPageAddMenu(page);
    await page.getByTestId('page-add-template').click();
    await expect(page.getByTestId('page-template-picker')).toBeVisible();
    await page.getByTestId('page-template-search').fill('연간 리포트');
    await page.getByTestId('page-template-annual-report-2027-cover').click();
    await expect(page.getByTestId('page-template-picker')).toHaveCount(0);
    await expect(page.locator('.page-chip')).toHaveCount(6);
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1600');
    await waitSaved(page);
    doc = await currentDoc(page);
    expect(doc.pages[5].artboard).toMatchObject({ width: 1600, height: 900 });
    expect(doc.pages[5].layers.length).toBeGreaterThanOrEqual(5);
    expect(doc.pages[5].name).toContain('2027 연간 리포트 표지');
    const allIds = doc.pages.flatMap((p: any) => p.layers.map((l: any) => l.id));
    expect(new Set(allIds).size).toBe(allIds.length);

    // 6) switch pages via the strip → the canvas shows that page's artboard
    await page.getByTestId('page-select-1').click();
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', '1350');
    await expect(page.getByTestId('page-chip-1')).toHaveClass(/is-active/);
    await page.getByTestId('page-select-5').click();
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1600');
    await page.waitForTimeout(500);
    await saveShot(page, 'u12-multipage-strip-1440x900.png');

    // 7) delete the active page (still 5 left) and undo → restored
    await openPageMenu(page);
    await page.getByTestId('page-delete').click();
    await expect(page.locator('.page-chip')).toHaveCount(5);
    await waitSaved(page);
    expect((await currentDoc(page)).pages).toHaveLength(5);
    await page.getByTestId('undo').click();
    await waitSaved(page);
    expect((await currentDoc(page)).pages).toHaveLength(6);

    // multi-page project persisted under its own name
    const rows = await storedDocs(page);
    expect(rows.some((r) => r.name === campaignName && r.doc.pages.length === 6)).toBe(true);

    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('commercial exports: multi-page PDF (bleed + crop marks), transparent PNG, 3× scale, batch ZIP', async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    await openExample(page, 'morning-brew-sns');
    await createCampaign(page); // 3 pages: 1080×1080 · 1080×1350 · 1600×900
    await page.getByTestId('page-select-0').click();
    await page.waitForTimeout(400);

    // ---------- 1) multi-page PDF with 3mm bleed + crop marks ----------
    await page.getByTestId('open-export').click();
    await expect(page.getByTestId('export-menu')).toBeVisible();
    await page.getByTestId('export-format-pdf').click();
    await expect(page.getByTestId('export-all-pages')).toBeChecked();
    await page.getByTestId('export-bleed').selectOption('3');
    await page.getByTestId('export-crop-marks').check();
    await page.waitForTimeout(300);
    await saveShot(page, 'u12-export-dialog-options-1440x900.png');
    const pdf = await downloadTo(page, () => page.getByTestId('export-pdf').click(), 'u12-campaign-3p-bleed3mm.pdf');
    expect(pdf.suggested).toContain('1080x1080-3p-bleed3mm.pdf');
    const pdfBuf = fs.readFileSync(pdf.path);
    const pdfText = pdfBuf.toString('latin1');
    expect(pdfText.startsWith('%PDF-')).toBe(true);
    expect(countPdfPages(pdfText)).toBe(3);
    const boxes = [...pdfText.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map((m) => [Number(m[1]), Number(m[2])]);
    expect(boxes.length).toBeGreaterThanOrEqual(3);
    // page 1 is 1080×1080 + 3mm bleed each side → (1080 + 2×3mm in px) → pt = (1080+22.68)*0.75 ≈ 827 pt
    const bleedPx = (3 / 25.4) * 96;
    expect(boxes[0][0]).toBeCloseTo((1080 + 2 * bleedPx) * 0.75, 0);
    expect(boxes[0][1]).toBeCloseTo((1080 + 2 * bleedPx) * 0.75, 0);
    // different page sizes inside the same PDF (1:1, 4:5, 16:9)
    expect(boxes[1][1]).toBeGreaterThan(boxes[1][0]);
    expect(boxes[2][0]).toBeGreaterThan(boxes[2][1]);
    expect(pdfBuf.length).toBeGreaterThan(50_000);

    // ---------- 2) transparent PNG at 1× ----------
    await page.getByTestId('open-export').click();
    await expect(page.getByTestId('export-format-png')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('export-scale-1').click();
    await page.getByTestId('export-transparent').check();
    const transparent = await downloadTo(page, () => page.getByTestId('export-png').click(), 'u12-transparent-1080.png');
    expect(transparent.suggested).toContain('1080x1080-transparent.png');
    const tp = fs.readFileSync(transparent.path);
    expect(readPngSize(tp)).toEqual({ width: 1080, height: 1080 });
    expect(pngColorType(tp)).toBe(6); // RGBA — alpha channel present

    // ---------- 3) 3× scale PNG ----------
    await page.getByTestId('open-export').click();
    await page.getByTestId('export-scale-3').click();
    const big = await downloadTo(page, () => page.getByTestId('export-png').click(), 'u12-poster-3x.png');
    expect(big.suggested).toContain('3240x3240.png');
    expect(readPngSize(fs.readFileSync(big.path))).toEqual({ width: 3240, height: 3240 });
    expect(fs.statSync(big.path).size).toBeGreaterThan(40_000);

    // ---------- 4) batch campaign ZIP: every page + manifest.json ----------
    await page.getByTestId('open-export').click();
    await page.getByTestId('export-scale-1').click();
    const zip = await downloadTo(page, () => page.getByTestId('export-zip').click(), 'u12-campaign-batch.zip');
    expect(zip.suggested).toContain('campaign-3p-1x.zip');
    const zb = fs.readFileSync(zip.path);
    expect(zb.subarray(0, 2).toString('latin1')).toBe('PK');
    // EOCD: total entries at offset +10
    const eocd = zb.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    expect(eocd).toBeGreaterThan(0);
    expect(zb.readUInt16LE(eocd + 10)).toBe(4); // 3 page PNGs + manifest.json
    const zipText = zb.toString('latin1');
    expect(zipText).toContain('manifest.json');
    expect(zipText).toContain('01-');
    expect(zipText).toContain('03-');
    await expect(page.getByTestId('toast')).toContainText('ZIP 저장 완료');

    // exported files land in the evidence folder (relative path logged for the report)
    expect(fs.existsSync(path.join(EXPORT_DIR, 'u12-campaign-3p-bleed3mm.pdf'))).toBe(true);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('project manager (search/sort/rename/duplicate/delete), local asset library and multi-page package roundtrip', async ({ page }) => {
    test.setTimeout(150_000);
    const tracker = trackPage(page);
    await openExample(page, 'morning-brew-sns');
    const campaignName = await createCampaign(page); // 3-page project, studio now shows it

    // ---------- local asset library ----------
    await openEditTab(page, 'assets');
    const baseline = await page.locator('[data-testid="asset-card"]').count(); // template photos already fetched live in the same local library
    await page.getByTestId('assets-upload-input').setInputFiles([
      path.join(FIXTURE_DIR, 'photo-240x120.png'),
      path.join(FIXTURE_DIR, 'logo-120x60.png'),
    ]);
    await expect(page.locator('[data-testid="asset-card"]')).toHaveCount(baseline + 2);
    const beforeLayers = (await currentDoc(page)).layers.length;

    // add the uploaded photo to the page as a new editable image layer
    const photoCard = page.locator('[data-testid="asset-card"]').filter({ hasText: 'photo-240x120' }).first();
    await photoCard.getByTestId('asset-add-canvas').click();
    await expect(page.getByTestId('toast')).toContainText('페이지에 추가');
    await waitSaved(page);
    const docAfterAdd = await currentDoc(page);
    expect(docAfterAdd.layers).toHaveLength(beforeLayers + 1);
    expect(docAfterAdd.layers[docAfterAdd.layers.length - 1].type).toBe('image');
    await page.getByTestId('tab-props').click();
    await page.waitForTimeout(300);
    await saveShot(page, 'u12-asset-library-1440x900.png');

    // adding switches the panel to props (the new image layer is selected) — return to the asset library
    await page.getByTestId('tab-assets').click();
    await expect(page.locator('[data-testid="asset-card"]')).toHaveCount(baseline + 2);
    const usedIds = new Set(docAfterAdd.layers.filter((l: any) => l.type === 'image').map((l: any) => l.assetId));
    const cards = await page.locator('[data-testid="asset-card"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-asset-id')!));
    const unusedId = cards.find((id) => !usedIds.has(id))!;
    const usedId = cards.find((id) => usedIds.has(id))!;
    // an asset in use cannot be deleted; an unused one can
    await page.locator(`[data-testid="asset-card"][data-asset-id="${usedId}"]`).getByTestId('asset-delete').click();
    await expect(page.getByTestId('toast')).toContainText('쓰고 있어요');
    await page.locator(`[data-testid="asset-card"][data-asset-id="${unusedId}"]`).getByTestId('asset-delete').click();
    await expect(page.locator('[data-testid="asset-card"]')).toHaveCount(baseline + 1);
    expect(usedIds.has(usedId)).toBe(true);

    // upload a replacement asset and apply it to the selected image layer
    await page.getByTestId('assets-upload-input').setInputFiles(path.join(FIXTURE_DIR, 'photo-96x48.jpg'));
    await expect(page.locator('[data-testid="asset-card"]')).toHaveCount(baseline + 2);
    // select the image layer we just added (it is the active selection after add; re-select via layers tab if needed)
    await openEditTab(page, 'layers');
    const imageRow = page.locator('[data-testid="layer-row"][data-layer-name="photo-240x120"]').first();
    await imageRow.locator('.layer-main').click();
    await page.getByTestId('tab-assets').click();
    const newCards = await page.locator('[data-testid="asset-card"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-asset-id')!));
    const replacementId = newCards.find((id) => id !== usedId)!;
    await page.locator(`[data-testid="asset-card"][data-asset-id="${replacementId}"]`).getByTestId('asset-apply-selected').click();
    await waitSaved(page);
    const docAfterSwap = await currentDoc(page);
    expect(docAfterSwap.layers.some((l: any) => l.type === 'image' && l.assetId === replacementId)).toBe(true);

    // ---------- multi-page package export → import as a new project ----------
    await openSettingsDialog(page);
    const settings = page.getByTestId('settings-dialog');
    const pkg = await downloadTo(page, () => settings.getByTestId('settings-export-package').click(), 'u12-multipage.hd2design.json');
    const parsed = JSON.parse(fs.readFileSync(pkg.path, 'utf8'));
    expect(parsed.version).toBe(2);
    expect(parsed.project.pages).toHaveLength(3);
    expect(parsed.project.schemaVersion).toBe(2);
    await settings.getByTestId('settings-close').click();

    await page.getByTestId('home-button').click();
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await importPackageViaSettings(page, pkg.path);
    await expect(page.getByTestId('studio')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('[data-testid="page-chip-2"]')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('.page-chip')).toHaveCount(3);
    await expect(page.locator('.doc-name')).toHaveValue(/캠페인 세트/);
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1080');
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', '1080');

    // ---------- project manager: search, sort, rename, duplicate, delete, open ----------
    await page.getByTestId('home-button').click();
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await page.getByTestId('open-projects').click();
    const manager = page.getByTestId('projects-dialog');
    await expect(manager).toBeVisible();
    const rows = page.locator('[data-testid="project-row"]');
    const total = await rows.count();
    expect(total).toBeGreaterThanOrEqual(3); // morning brew + campaign + imported copy
    await saveShot(page, 'u12-project-manager-1440x900.png');

    // search narrows the list
    await page.getByTestId('projects-search').fill('캠페인');
    await expect.poll(async () => rows.count()).toBeGreaterThanOrEqual(2);
    const filtered = await rows.count();
    expect(filtered).toBeLessThan(total);
    await page.getByTestId('projects-search').fill('');
    await expect.poll(async () => rows.count()).toBe(total);

    // sort by name (ascending)
    await page.getByTestId('projects-sort').selectOption('name');
    const sortedNames = await page.locator('.project-name-input').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
    expect(sortedNames).toEqual([...sortedNames].sort((a, b) => a.localeCompare(b, 'ko')));

    // rename inline
    await page.getByTestId('projects-sort').selectOption('updated-desc');
    const rowNames = await page
      .locator('[data-testid="project-row"] [data-testid="project-name-input"]')
      .evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
    const campaignIdx = rowNames.findIndex((n) => n.startsWith('STRIDE 캠페인 세트'));
    expect(campaignIdx, 'campaign project row').toBeGreaterThanOrEqual(0);
    const renameRow = rows.nth(campaignIdx);
    const nameInput = renameRow.getByTestId('project-name-input');
    const oldName = await nameInput.inputValue();
    await nameInput.fill(`${oldName} v2`);
    await nameInput.press('Enter');
    await expect(page.getByTestId('toast')).toHaveCount(0); // rename is silent
    await page.waitForTimeout(400);
    expect((await storedDocs(page)).some((r) => r.name === `${oldName} v2`)).toBe(true);

    // duplicate → one more row + stored copy
    await rows.first().getByTestId('project-duplicate').click();
    await expect.poll(async () => (await storedDocs(page)).length).toBeGreaterThanOrEqual(total + 1);
    await expect.poll(async () => rows.count()).toBe(total + 1);

    // delete the duplicate (accept confirm) → back to total rows
    page.once('dialog', (dialog) => void dialog.accept());
    await rows.first().getByTestId('project-delete').click();
    await expect.poll(async () => rows.count()).toBe(total);

    // open a project from the manager → studio loads it
    const namesAfter = await page
      .locator('[data-testid="project-row"] [data-testid="project-name-input"]')
      .evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
    const renamedIdx = namesAfter.indexOf(`${oldName} v2`);
    expect(renamedIdx, 'renamed project row').toBeGreaterThanOrEqual(0);
    await rows.nth(renamedIdx).getByTestId('project-open').click();
    await expect(page.getByTestId('projects-dialog')).toHaveCount(0);
    await expect(page.getByTestId('studio')).toBeVisible();
    await expect(page.locator('.doc-name')).toHaveValue(`${oldName} v2`);

    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
