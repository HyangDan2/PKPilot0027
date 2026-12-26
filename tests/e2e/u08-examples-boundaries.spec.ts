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

test.describe('U08 — 24-template library integrity and export/security boundaries', () => {
  test('all 24 templates open as complete editable projects (text + shape + photo layers inside the artboard)', async ({ page }) => {
    test.setTimeout(480_000);
    const tracker = trackPage(page);
    await openHome(page);
    await expect(page.locator('.template-grid .template-card')).toHaveCount(24);

    const cards = await page.locator('.template-grid .template-card').evaluateAll((els) =>
      els.map((e) => ({
        id: e.getAttribute('data-template-id') || '',
        title: (e.querySelector('.template-info strong')?.textContent || '').trim(),
      })),
    );
    expect(cards).toHaveLength(24);
    expect(new Set(cards.map((c) => c.id)).size).toBe(24);

    const seenTitles = new Set<string>();
    for (const card of cards) {
      await page.getByTestId(`template-${card.id}`).click();
      await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
      await expect(page.locator('.doc-name')).toHaveValue(card.title);
      const host = page.locator('[data-testid="canvas-host"]');
      const w = Number(await host.getAttribute('data-artboard-width'));
      const h = Number(await host.getAttribute('data-artboard-height'));
      await page.waitForTimeout(260);

      const projects = await readIdbProjects(page);
      const rec = projects.find((p) => p.name === card.title)!;
      expect(rec, `${card.id} project record`).toBeTruthy();
      expect(seenTitles.has(rec.id), `${card.id} fresh copy id`).toBe(false);
      seenTitles.add(rec.id);
      const doc = rec.doc;
      expect(doc.artboard, card.id).toMatchObject({ width: w, height: h });
      const types = new Set(doc.layers.map((l: any) => l.type));
      expect(types.has('text'), `${card.id} text`).toBe(true);
      expect(types.has('shape'), `${card.id} shape`).toBe(true);
      expect(doc.layers.length, card.id).toBeGreaterThanOrEqual(7);
      expect(doc.layers.length, card.id).toBeLessThanOrEqual(20);
      for (const layer of doc.layers) {
        expect(layer.x, `${card.id}/${layer.name} x`).toBeGreaterThanOrEqual(0);
        expect(layer.y, `${card.id}/${layer.name} y`).toBeGreaterThanOrEqual(0);
        expect(layer.x + layer.width, `${card.id}/${layer.name} right`).toBeLessThanOrEqual(w + 0.01);
        expect(layer.y + layer.height, `${card.id}/${layer.name} bottom`).toBeLessThanOrEqual(h + 0.01);
        expect(String(layer.id), `${card.id} fresh layer id`).not.toMatch(/^t\d\d_/);
      }
      const images = doc.layers.filter((l: any) => l.type === 'image');
      for (const image of images) {
        expect(image.assetId, `${card.id} photo asset`).toBeTruthy();
        const asset = await readIdbAsset(page, image.assetId);
        expect(asset, `${card.id} photo stored in IndexedDB`).toBeTruthy();
        expect(asset!.dataUrlPrefix).toMatch(/^data:image\/jpeg;base64,/);
        expect(asset!.width).toBeGreaterThan(1000);
      }

      if (['bloom-class', 'jazz-week', 'sneaker-ad', 'dining-banner', 'strategy-cover', 'birthday-invite'].includes(card.id)) {
        await saveShot(page, `u08-template-${card.id}-1440x900.png`);
      }

      await page.getByTestId('home-button').click();
      await expect(page.getByTestId('home-screen')).toBeVisible();
    }

    // opening the same template twice creates two independent project copies (library untouched)
    await page.getByTestId('template-aurora-poster').click();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    const projects = await readIdbProjects(page);
    const auroras = projects.filter((p) => p.name === 'AURORA 퍼퓸 포스터');
    expect(auroras).toHaveLength(2);
    expect(new Set(auroras.map((p) => p.id)).size).toBe(2);
    expect(auroras[0].doc.layers.map((l: any) => l.id).sort()).not.toEqual(auroras[1].doc.layers.map((l: any) => l.id).sort());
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
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });
});
