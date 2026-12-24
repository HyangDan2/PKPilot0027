import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {
  EXPORT_DIR,
  FIXTURE_DIR,
  downloadTo,
  ensureDirs,
  layerNames,
  openApp,
  openTab,
  readPngSize,
  selectLayerByName,
  trackPage,
  waitSaved,
} from './helpers';

/** Dismiss the toast so the next assertion can wait for a fresh one. */
async function dismissToast(page: Page): Promise<void> {
  const toast = page.getByTestId('toast');
  if (await toast.isVisible().catch(() => false)) {
    await toast.getByRole('button', { name: '알림 닫기' }).click();
    await expect(toast).toBeHidden();
  }
}

async function projectCount(page: Page): Promise<number> {
  await page.getByTestId('open-projects').click();
  const dialog = page.getByTestId('projects-dialog');
  await expect(dialog).toBeVisible();
  const count = await dialog.locator('[data-testid="project-row"]').count();
  await dialog.locator('.modal-foot').getByRole('button', { name: '닫기' }).click();
  await expect(dialog).toBeHidden();
  return count;
}

test.describe('REV01 — P1 자산 무결성/SVG 안전 + P2 출력 상한', () => {
  test('P1: bad packages are rejected before any change; png/jpeg/webp/gif round-trip, crop + Korean SVG, reopen', async ({
    page,
  }) => {
    test.setTimeout(300000);
    const tracker = trackPage(page);
    ensureDirs();
    await openApp(page);

    // ---------- build a real base package from the app ----------
    await selectLayerByName(page, '이미지 슬롯');
    await openTab(page, 'props');
    await page.getByTestId('replace-image-input').setInputFiles(path.join(FIXTURE_DIR, 'photo-240x120.png'));
    await expect(page.getByTestId('image-asset-name')).toHaveText('photo-240x120.png', { timeout: 15000 });
    await waitSaved(page);

    const basePkgFile = await downloadTo(page, () => page.getByTestId('export-package').click(), 'rev01-base.hd2design.json');
    const basePkg = JSON.parse(fs.readFileSync(basePkgFile.path, 'utf8'));
    expect(basePkg.assets).toHaveLength(1);

    // ---------- build a valid package additionally carrying JPEG / WebP / GIF assets ----------
    const extras = [
      { id: 'as_rv_jpg', file: 'photo-96x48.jpg', mime: 'image/jpeg', label: 'JPEG' },
      { id: 'as_rv_webp', file: 'photo-96x48.webp', mime: 'image/webp', label: 'WebP' },
      { id: 'as_rv_gif', file: 'photo-96x48.gif', mime: 'image/gif', label: 'GIF' },
    ] as const;
    const validPkg = JSON.parse(JSON.stringify(basePkg));
    const template = validPkg.project.layers.find((l: { type: string }) => l.type === 'image');
    expect(template).toBeTruthy();
    extras.forEach((extra, i) => {
      const b64 = fs.readFileSync(path.join(FIXTURE_DIR, extra.file)).toString('base64');
      const dataUrl = `data:${extra.mime};base64,${b64}`;
      validPkg.assets.push({
        id: extra.id,
        name: extra.file,
        mime: extra.mime,
        dataUrl,
        width: 96,
        height: 48,
        size: dataUrl.length,
        createdAt: new Date().toISOString(),
      });
      validPkg.project.layers.push({
        ...template,
        id: `l_rv_${i}`,
        name: `${extra.label} 사진`,
        x: 40 + i * 130,
        y: 320,
        width: 160,
        height: 80,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        groupId: null,
        assetId: extra.id,
        crop: { x: 0.05, y: 0.05, w: 0.9, h: 0.9 },
      });
    });
    const validPath = path.join(EXPORT_DIR, 'rev01-valid-4raster.hd2design.json');
    fs.writeFileSync(validPath, JSON.stringify(validPkg));

    await page.getByTestId('package-file-input').setInputFiles(validPath);
    await expect(page.getByTestId('toast')).toContainText('가져왔습니다', { timeout: 20000 });
    await dismissToast(page);
    const namesAfterImport = await layerNames(page);
    expect(namesAfterImport).toEqual(expect.arrayContaining(['JPEG 사진', 'WebP 사진', 'GIF 사진', '이미지 슬롯']));

    // SVG export preserves all four raster MIME types, crop windows and Korean vector text
    await page.getByTestId('open-export').click();
    const exportDialog = page.getByTestId('export-dialog');
    await expect(exportDialog).toBeVisible();
    await exportDialog.getByRole('button', { name: 'SVG 벡터' }).click();
    const svgFile = await downloadTo(page, () => exportDialog.getByTestId('export-run').click(), 'rev01-4raster.svg');
    const svg = fs.readFileSync(svgFile.path, 'utf8');
    expect(svg).toContain('<image href="data:image/png;base64,');
    expect(svg).toContain('<image href="data:image/jpeg;base64,');
    expect(svg).toContain('<image href="data:image/webp;base64,');
    expect(svg).toContain('<image href="data:image/gif;base64,');
    expect(svg).toContain('여기에 제목을');
    expect(svg).toContain('preserveAspectRatio="none"');
    expect(svg.match(/<clipPath id="clip-/g)?.length).toBe(4);
    expect(svg).not.toContain('<script');
    expect(svg).not.toContain('foreignObject');
    expect(svg).not.toContain('IMAGE SLOT');
    await exportDialog.locator('.modal-foot').getByRole('button', { name: '닫기' }).click();
    await expect(exportDialog).toBeHidden();

    // Reopen after reload: raster assets come back from IndexedDB
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-testid="canvas-host"] .canvas-container', { timeout: 20000 });
    await page.waitForTimeout(900);
    await selectLayerByName(page, 'JPEG 사진');
    await openTab(page, 'props');
    await expect(page.getByTestId('image-asset-name')).toHaveText('photo-96x48.jpg');
    await selectLayerByName(page, 'WebP 사진');
    await openTab(page, 'props');
    await expect(page.getByTestId('image-asset-name')).toHaveText('photo-96x48.webp');
    await selectLayerByName(page, 'GIF 사진');
    await openTab(page, 'props');
    await expect(page.getByTestId('image-asset-name')).toHaveText('photo-96x48.gif');

    const namesBeforeNegatives = await layerNames(page);
    const projectsBefore = await projectCount(page);

    // ---------- negative packages: schema / decode / duplicates ----------
    const pngBase = validPkg.assets[0] as { dataUrl: string; mime: string; width: number; height: number; size: number };
    const pngBytes = Buffer.from(pngBase.dataUrl.split(',')[1], 'base64');
    expect(pngBytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');

    interface NegativeCase {
      name: string;
      mutate: (pkg: any) => void;
      expectText: RegExp;
    }
    const cases: NegativeCase[] = [
      {
        name: 'corrupt-body',
        mutate: (pkg) => {
          // PNG magic kept, body truncated: schema passes, real raster decode must reject.
          const broken = Buffer.concat([pngBytes.subarray(0, 24)]).toString('base64');
          const dataUrl = `data:image/png;base64,${broken}`;
          pkg.assets[0].dataUrl = dataUrl;
          pkg.assets[0].size = dataUrl.length;
        },
        expectText: /디코딩하지 못했습니다/,
      },
      {
        name: 'attribute-breakout-class',
        mutate: (pkg) => {
          // Benign marker only: payload leaves base64 alphabet after 4096 chars.
          const dataUrl = `data:image/png;base64,${'A'.repeat(4096)}" data-injected="PK27_NEG_MARKER`;
          pkg.assets[0].dataUrl = dataUrl;
          pkg.assets[0].size = dataUrl.length;
        },
        expectText: /dataUrl/,
      },
      {
        name: 'mime-mismatch',
        mutate: (pkg) => {
          pkg.assets[0].mime = 'image/jpeg'; // data URL is still PNG
        },
        expectText: /mime/,
      },
      {
        name: 'non-raster-svg',
        mutate: (pkg) => {
          const dataUrl = `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>').toString('base64')}`;
          pkg.assets[0].dataUrl = dataUrl;
          pkg.assets[0].mime = 'image/png';
          pkg.assets[0].size = dataUrl.length;
        },
        expectText: /dataUrl/,
      },
      {
        name: 'dimension-mismatch',
        mutate: (pkg) => {
          pkg.assets[0].width = 999; // declared size disagrees with the decoded bitmap
        },
        expectText: /크기 정보/,
      },
      {
        name: 'duplicate-asset-id',
        mutate: (pkg) => {
          pkg.assets.push(JSON.parse(JSON.stringify(pkg.assets[0])));
        },
        expectText: /duplicate asset id/,
      },
    ];

    for (const item of cases) {
      const bad = JSON.parse(JSON.stringify(validPkg));
      item.mutate(bad);
      const badPath = path.join(EXPORT_DIR, `rev01-bad-${item.name}.hd2design.json`);
      fs.writeFileSync(badPath, JSON.stringify(bad));
      await page.getByTestId('package-file-input').setInputFiles(badPath);
      const toast = page.getByTestId('toast');
      await expect(toast).toContainText('가져오지 못했습니다', { timeout: 15000 });
      await expect(toast).toContainText(item.expectText);
      await expect(toast).toContainText('기존 데이터는 그대로 유지');
      await dismissToast(page);
      expect(await layerNames(page), `${item.name}: layers unchanged`).toEqual(namesBeforeNegatives);
      expect(await projectCount(page), `${item.name}: projects unchanged`).toBe(projectsBefore);
    }

    // Existing valid asset still intact after all rejected imports
    await selectLayerByName(page, 'JPEG 사진');
    await openTab(page, 'props');
    await expect(page.getByTestId('image-asset-name')).toHaveText('photo-96x48.jpg');

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('P2: export limit warning blocks oversized PNG/PDF, applies recommended scale, preserves original', async ({
    page,
  }) => {
    test.setTimeout(300000);
    const tracker = trackPage(page);
    ensureDirs();
    await openApp(page);

    // Custom 2500×2500 artboard: 2x = 5000×5000 = 25M px > 24M ceiling; 1x is allowed.
    await page.getByTestId('new-project').click();
    const dialog = page.getByTestId('new-project-dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByTestId('new-project-name').fill('한도 테스트 2500×2500');
    await dialog.getByRole('button', { name: /사용자 지정/ }).click();
    await dialog.getByTestId('new-project-width').fill('2500');
    await dialog.getByTestId('new-project-height').fill('2500');
    await dialog.getByTestId('new-project-height').blur();
    await dialog.locator('input[type="checkbox"]').uncheck();
    await dialog.getByTestId('new-project-create').click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('toast')).toContainText('새 프로젝트', { timeout: 15000 });
    await dismissToast(page);
    await expect(page.getByTestId('canvas-host')).toHaveAttribute('data-artboard-width', '2500');
    await expect(page.getByTestId('canvas-host')).toHaveAttribute('data-artboard-height', '2500');
    await expect(page.getByTestId('doc-name')).toHaveValue(/한도 테스트 2500×2500/);
    await waitSaved(page);
    const namesBefore = await layerNames(page);

    await page.getByTestId('open-export').click();
    const exportDialog = page.getByTestId('export-dialog');
    await expect(exportDialog).toBeVisible();
    await exportDialog.getByRole('button', { name: 'PNG 고해상도' }).click();
    await exportDialog.getByRole('button', { name: '2x', exact: true }).click();
    await expect(exportDialog.getByTestId('export-px')).toHaveText('5000×5000');
    const warning = exportDialog.getByTestId('export-limit-warning');
    await expect(warning).toBeVisible();
    await expect(warning).toContainText('내보내기 상한 초과');
    await expect(warning).toContainText('25,000,000');
    await expect(exportDialog.getByTestId('export-run')).toBeDisabled();

    const recommend = exportDialog.getByTestId('export-apply-recommended');
    await expect(recommend).toContainText('권장 배율 1x 적용');
    await recommend.click();
    await expect(exportDialog.getByTestId('export-px')).toHaveText('2500×2500');
    await expect(warning).toBeHidden();
    await expect(exportDialog.getByTestId('export-run')).toBeEnabled();

    const png = await downloadTo(page, () => exportDialog.getByTestId('export-run').click(), 'rev01-2500-1x.png');
    expect(png.suggested).toContain('2500x2500.png');
    expect(readPngSize(fs.readFileSync(png.path))).toEqual({ width: 2500, height: 2500 });
    await expect(exportDialog.getByTestId('export-result')).toContainText('2500×2500 px');

    // PDF uses the same raster budget: 2x blocked, 1x allowed with exact page size 1875×1875 pt.
    await exportDialog.getByRole('button', { name: 'PDF' }).click();
    await exportDialog.getByRole('button', { name: '2x', exact: true }).click();
    await expect(warning).toBeVisible();
    await expect(exportDialog.getByTestId('export-run')).toBeDisabled();
    await exportDialog.getByTestId('export-apply-recommended').click();
    await expect(exportDialog.getByTestId('export-summary')).toContainText('1875 × 1875 pt (landscape)');
    await expect(warning).toBeHidden();
    const pdf = await downloadTo(page, () => exportDialog.getByTestId('export-run').click(), 'rev01-2500-1x.pdf');
    expect(pdf.suggested).toContain('2500x2500.pdf');
    const pdfText = fs.readFileSync(pdf.path).toString('latin1');
    expect(pdfText.startsWith('%PDF-')).toBe(true);
    const mediaBox = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/.exec(pdfText);
    expect(mediaBox).not.toBeNull();
    expect(Number(mediaBox![1])).toBeCloseTo(1875, 1);
    expect(Number(mediaBox![2])).toBeCloseTo(1875, 1);

    await exportDialog.locator('.modal-foot').getByRole('button', { name: '닫기' }).click();
    await expect(exportDialog).toBeHidden();

    // Original document untouched by blocked attempts / successful export
    await expect(page.getByTestId('canvas-host')).toHaveAttribute('data-artboard-width', '2500');
    await expect(page.getByTestId('doc-name')).toHaveValue(/한도 테스트 2500×2500/);
    expect(await layerNames(page)).toEqual(namesBefore);
    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
