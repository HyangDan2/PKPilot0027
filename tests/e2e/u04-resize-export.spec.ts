import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {
  FIXTURE_DIR,
  downloadTo,
  layerNames,
  openApp,
  openTab,
  readPngSize,
  selectLayerByName,
  trackPage,
  waitSaved,
} from './helpers';

test.describe('U04 — 원본 보존 리사이즈 + PNG/SVG/PDF 실제 파일', () => {
  test('resize copy, crop, PNG 2x/3x, SVG vector, PDF page size', async ({ page }) => {
    test.setTimeout(240000);
    const tracker = trackPage(page);
    await openApp(page);

    const originalNames = await layerNames(page);
    const originalCount = originalNames.length;

    // ---------- resize → copy at 16:9, original preserved ----------
    await page.getByTestId('open-resize').click();
    const resizeDialog = page.getByTestId('resize-dialog');
    await expect(resizeDialog).toBeVisible();
    await resizeDialog.getByTestId('resize-preset-16x9').click();
    await expect(resizeDialog.getByTestId('resize-width')).toHaveValue('1600');
    await expect(resizeDialog.getByTestId('resize-height')).toHaveValue('900');
    await resizeDialog.getByTestId('resize-apply').click();
    await expect(resizeDialog).toBeHidden();
    await expect(page.getByTestId('toast')).toContainText('원본은 그대로 보존');
    await expect(page.getByTestId('doc-name')).toHaveValue(/1600×900/);
    await expect(page.getByTestId('canvas-host')).toHaveAttribute('data-artboard-width', '1600');
    await expect(page.getByTestId('canvas-host')).toHaveAttribute('data-artboard-height', '900');

    // original project still listed with 1080×1080 and same layer count
    await page.getByTestId('open-projects').click();
    const projectsDialog = page.getByTestId('projects-dialog');
    await expect(projectsDialog).toBeVisible();
    const originalRow = projectsDialog.locator('[data-testid="project-row"]', { hasText: '1080×1080px' });
    await expect(originalRow).toContainText('1080×1080');
    await expect(originalRow).toContainText(`레이어 ${originalCount}개`);
    await projectsDialog.locator('.modal-foot').getByRole('button', { name: '닫기' }).click();

    // ---------- replace the image slot with a local image + crop ----------
    await selectLayerByName(page, '이미지 슬롯');
    await openTab(page, 'props');
    await page.getByTestId('replace-image-input').setInputFiles(path.join(FIXTURE_DIR, 'photo-240x120.png'));
    await expect(page.getByTestId('image-asset-name')).toHaveText('photo-240x120.png', { timeout: 15000 });
    // crop from 100% down to 80% using the range keyboard
    const cropRange = page.getByTestId('crop-w');
    await cropRange.focus();
    for (let i = 0; i < 20; i += 1) await cropRange.press('ArrowLeft');
    await expect(page.locator('.crop-box')).toContainText('80%');

    // ---------- PNG 2x at exact pixel size ----------
    await page.getByTestId('open-export').click();
    const exportDialog = page.getByTestId('export-dialog');
    await expect(exportDialog).toBeVisible();
    await exportDialog.getByRole('button', { name: 'PNG 고해상도' }).click();
    await exportDialog.getByRole('button', { name: '2x', exact: true }).click();
    await expect(exportDialog.getByTestId('export-px')).toHaveText('3200×1800');
    const png2 = await downloadTo(page, () => exportDialog.getByTestId('export-run').click(), 'sample-16x9-2x.png');
    expect(png2.suggested).toContain('3200x1800.png');
    const png2Size = readPngSize(fs.readFileSync(png2.path));
    expect(png2Size).toEqual({ width: 3200, height: 1800 });
    expect(fs.statSync(png2.path).size).toBeGreaterThan(20000);
    await expect(exportDialog.getByTestId('export-result')).toContainText('3200×1800 px');

    // ---------- SVG (real vector text/shape + embedded raster image) ----------
    await exportDialog.getByRole('button', { name: 'SVG 벡터' }).click();
    await expect(exportDialog.getByTestId('export-summary')).toContainText('viewBox 0 0 1600 900');
    const svgFile = await downloadTo(page, () => exportDialog.getByTestId('export-run').click(), 'sample-16x9.svg');
    expect(svgFile.suggested).toContain('1600x900.svg');
    const svg = fs.readFileSync(svgFile.path, 'utf8');
    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900"');
    expect(svg).toContain('<text');
    expect(svg).toContain('<tspan');
    expect(svg).toContain('font-family=');
    expect(svg).toContain('<rect');
    expect(svg).toContain('<ellipse');
    expect(svg).toContain('<image href="data:image/png;base64,');
    expect(svg).toContain('<clipPath id="clip-');
    expect(svg).toContain('preserveAspectRatio="none"');
    expect(svg).toContain('여기에 제목을');
    expect(svg).not.toContain('<script');
    expect(svg).not.toContain('foreignObject');

    // ---------- PDF (exact page size + orientation, embedded image) ----------
    await exportDialog.getByRole('button', { name: 'PDF' }).click();
    await exportDialog.getByRole('button', { name: '2x', exact: true }).click();
    await expect(exportDialog.getByTestId('export-summary')).toContainText('1200 × 675 pt (landscape)');
    const pdfFile = await downloadTo(page, () => exportDialog.getByTestId('export-run').click(), 'sample-16x9.pdf');
    expect(pdfFile.suggested).toContain('1600x900.pdf');
    const pdfBytes = fs.readFileSync(pdfFile.path);
    const pdfText = pdfBytes.toString('latin1');
    expect(pdfText.startsWith('%PDF-')).toBe(true);
    const mediaBox = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/.exec(pdfText);
    expect(mediaBox, 'MediaBox present').not.toBeNull();
    expect(Number(mediaBox![1])).toBeCloseTo(1200, 1);
    expect(Number(mediaBox![2])).toBeCloseTo(675, 1);
    expect(pdfText).toMatch(/\/Subtype\s*\/Image/);
    expect(pdfText).toMatch(/\/Count\s+1\b/);
    expect(pdfBytes.length).toBeGreaterThan(10000);
    await exportDialog.locator('.modal-foot').getByRole('button', { name: '닫기' }).click();
    await expect(exportDialog).toBeHidden();

    // ---------- open the original: untouched, PNG 3x 1:1 ----------
    await page.getByTestId('open-projects').click();
    const originalRow2 = projectsDialog.locator('[data-testid="project-row"]', { hasText: '1080×1080px' });
    await originalRow2.getByTestId('project-open').click();
    await expect(projectsDialog).toBeHidden();
    await expect(page.getByTestId('canvas-host')).toHaveAttribute('data-artboard-width', '1080');
    await expect(page.getByTestId('canvas-host')).toHaveAttribute('data-artboard-height', '1080');
    expect(await layerNames(page)).toEqual(originalNames);

    await page.getByTestId('open-export').click();
    await exportDialog.getByRole('button', { name: 'PNG 고해상도' }).click();
    await exportDialog.getByRole('button', { name: '3x', exact: true }).click();
    await expect(exportDialog.getByTestId('export-px')).toHaveText('3240×3240');
    const png3 = await downloadTo(page, () => exportDialog.getByTestId('export-run').click(), 'sample-1x1-3x.png');
    const png3Size = readPngSize(fs.readFileSync(png3.path));
    expect(png3Size).toEqual({ width: 3240, height: 3240 });
    await exportDialog.locator('.modal-foot').getByRole('button', { name: '닫기' }).click();

    await waitSaved(page);
    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
