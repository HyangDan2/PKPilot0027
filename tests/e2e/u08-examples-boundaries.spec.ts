import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {
  downloadTo,
  importPackageViaSettings,
  openEditTab,
  openExample,
  openHome,
  readIdbAsset,
  readIdbProjects,
  saveShot,
  selectLayerByName,
  trackPage,
  waitSaved,
} from './helpers';

const EXAMPLES = [
  { id: 'aurora-poster', title: 'AURORA 퍼퓸 포스터', w: 1080, h: 1350, assetId: 'as_ex_aurora' },
  { id: 'morning-brew-sns', title: 'MORNING BREW 카페 광고', w: 1080, h: 1080, assetId: 'as_ex_brew' },
  { id: 'nova-buds-banner', title: 'NOVA BUDS 제품 배너', w: 1600, h: 900, assetId: 'as_ex_buds' },
] as const;

test.describe('U08 — real example designs and export/security boundaries', () => {
  test('all three examples open as complete editable projects (text/shape/image layers inside the artboard)', async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    await openHome(page);
    for (const ex of EXAMPLES) {
      await page.getByTestId(`example-${ex.id}`).click();
      await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
      await expect(page.locator('.doc-name')).toHaveValue(ex.title);
      await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', String(ex.w));
      await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', String(ex.h));
      await page.waitForTimeout(500);

      const projects = await readIdbProjects(page);
      const rec = projects.find((p) => p.name === ex.title)!;
      const doc = rec.doc;
      expect(doc.artboard).toMatchObject({ width: ex.w, height: ex.h });
      const types = new Set(doc.layers.map((l: any) => l.type));
      expect(types.has('text')).toBe(true);
      expect(types.has('shape')).toBe(true);
      expect(types.has('image')).toBe(true);
      expect(doc.layers.length).toBeGreaterThanOrEqual(8);
      for (const layer of doc.layers) {
        expect(layer.x).toBeGreaterThanOrEqual(0);
        expect(layer.y).toBeGreaterThanOrEqual(0);
        expect(layer.x + layer.width).toBeLessThanOrEqual(ex.w + 0.5);
        expect(layer.y + layer.height).toBeLessThanOrEqual(ex.h + 0.5);
        expect(layer.id).not.toContain('ex_'); // a fresh editable copy, not the template
      }
      const image = doc.layers.find((l: any) => l.type === 'image');
      expect(image.assetId).toBeTruthy();
      const asset = await readIdbAsset(page, image.assetId);
      expect(asset!.dataUrlPrefix).toMatch(/^data:image\/jpeg;base64,/);
      expect(asset!.width).toBeGreaterThan(500);

      await saveShot(page, `u08-example-${ex.id}-1440x900.png`);
      await page.getByTestId('home-button').click();
      await expect(page.getByTestId('home-screen')).toBeVisible();
    }

    // opening the same example twice creates two independent project copies
    await page.getByTestId('example-aurora-poster').click();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    const projects = await readIdbProjects(page);
    const auroras = projects.filter((p) => p.name === 'AURORA 퍼퓸 포스터');
    expect(auroras).toHaveLength(2);
    expect(new Set(auroras.map((p) => p.id)).size).toBe(2);
    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('SVG output escapes hostile text and an over-limit artboard is blocked before canvas allocation', async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    await openExample(page, 'morning-brew-sns');
    await page.getByTestId('edit-toggle').click();
    await selectLayerByName(page, '제목');
    await openEditTab(page, 'props');
    await page.getByTestId('text-content').fill('<script>alert(1)</script> & "따옴표"');
    await page.getByTestId('text-content').blur();
    await page.waitForTimeout(500);
    await waitSaved(page);
    await page.getByTestId('close-edit').click();

    await page.getByTestId('open-export').click();
    const svgFile = await downloadTo(page, () => page.getByTestId('export-svg').click(), 'u08-escaped.svg');
    const svg = fs.readFileSync(svgFile.path, 'utf8');
    expect(svg).not.toContain('<script>alert(1)</script>');
    expect(svg).toContain('&lt;script&gt;');
    expect(svg).toContain('&amp;');
    expect(svg).toContain('&quot;따옴표&quot;');
    expect(svg).not.toContain('foreignObject');

    // over-limit artboard (5000×5000 → even 1x is 25M px > 24M budget): blocked, original preserved
    const now = new Date().toISOString();
    const bigPkg = {
      format: 'hd2lab.design-package',
      version: 1,
      exportedAt: now,
      app: 'HD2Lab AI Design Studio',
      project: {
        schemaVersion: 1,
        id: 'proj_big',
        name: '큰 캔버스',
        createdAt: now,
        updatedAt: now,
        artboard: { width: 5000, height: 5000, background: '#FFFFFF' },
        layers: [],
        brandKitId: null,
      },
      brandKits: [],
      assets: [],
    };
    const bigPath = path.join(path.dirname(svgFile.path), 'u08-big.hd2design.json');
    fs.writeFileSync(bigPath, JSON.stringify(bigPkg));
    await page.getByTestId('home-button').click();
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await importPackageViaSettings(page, bigPath);
    await expect(page.getByTestId('studio')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '5000');
    await page.waitForTimeout(500);
    await expect(page.getByTestId('save-state')).toHaveText('저장됨', { timeout: 10000 });

    await page.getByTestId('open-export').click();
    await page.getByTestId('export-png').click();
    await expect(page.getByTestId('toast')).toContainText('내보내지 못했어요', { timeout: 20000 });
    await expect(page.getByTestId('toast')).toContainText('상한');
    const doc = (await readIdbProjects(page)).find((p) => p.name === '큰 캔버스')!.doc;
    expect(doc.artboard).toMatchObject({ width: 5000, height: 5000 });
    // no crash / no download side effect beyond the error toast
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });
});
