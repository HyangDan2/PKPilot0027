import { expect, test } from '@playwright/test';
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
  selectLayerByName,
  trackPage,
  waitSaved,
} from './helpers';

test.describe('U05 — IndexedDB 자동 저장·복구 + 프로젝트 패키지 왕복', () => {
  test('autosave survives reload, package export/import round-trips with assets, bad package is rejected safely', async ({ page }) => {
    test.setTimeout(240000);
    const tracker = trackPage(page);
    await openApp(page);

    // ---------- edit: add text, add shape, replace image slot with a local image ----------
    await page.getByTestId('add-text').click();
    await page.getByTestId('text-content').fill('자동 저장 테스트');
    await page.getByTestId('font-size').fill('120');
    await page.getByTestId('font-size').blur();
    await page.keyboard.press('Escape');

    await selectLayerByName(page, '이미지 슬롯');
    await openTab(page, 'props');
    await page.getByTestId('replace-image-input').setInputFiles(path.join(FIXTURE_DIR, 'photo-240x120.png'));
    await expect(page.getByTestId('image-asset-name')).toHaveText('photo-240x120.png', { timeout: 15000 });

    await waitSaved(page);
    const namesBeforeReload = await layerNames(page);
    expect(namesBeforeReload).toContain('텍스트');
    expect(namesBeforeReload).toContain('이미지 슬롯');

    // ---------- reload: project, layers and asset come back from IndexedDB ----------
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-testid="canvas-host"] .canvas-container', { timeout: 20000 });
    await page.waitForTimeout(900);
    expect(await layerNames(page)).toEqual(namesBeforeReload);
    await selectLayerByName(page, '텍스트');
    await openTab(page, 'props');
    await expect(page.getByTestId('text-content')).toHaveValue('자동 저장 테스트');
    await expect(page.getByTestId('font-size')).toHaveValue('120');
    await selectLayerByName(page, '이미지 슬롯');
    await openTab(page, 'props');
    await expect(page.getByTestId('image-asset-name')).toHaveText('photo-240x120.png');

    // ---------- export portable package (.hd2design.json) ----------
    const pkgFile = await downloadTo(page, () => page.getByTestId('export-package').click(), 'roundtrip.hd2design.json');
    expect(pkgFile.suggested).toMatch(/\.hd2design\.json$/);
    const pkg = JSON.parse(fs.readFileSync(pkgFile.path, 'utf8'));
    expect(pkg.format).toBe('hd2lab.design-package');
    expect(pkg.version).toBe(1);
    expect(pkg.app).toContain('HD2Lab');
    expect(pkg.project.schemaVersion).toBe(1);
    // layer list is shown top-most first; the package keeps the document z-order (bottom → top)
    expect([...pkg.project.layers.map((l: { name: string }) => l.name)].reverse()).toEqual(namesBeforeReload);
    expect(pkg.assets).toHaveLength(1);
    expect(pkg.assets[0].name).toBe('photo-240x120.png');
    expect(pkg.assets[0].dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    expect(pkg.brandKits.length).toBeGreaterThanOrEqual(1);

    // ---------- create another project, then import the package ----------
    await page.getByTestId('preset-wide').click();
    await expect(page.getByTestId('doc-name')).toHaveValue('배너 16:9', { timeout: 15000 });
    await waitSaved(page);

    await page.getByTestId('package-file-input').setInputFiles(pkgFile.path);
    await expect(page.getByTestId('toast')).toContainText('가져왔습니다', { timeout: 15000 });
    await page.waitForTimeout(500);
    expect(await layerNames(page)).toEqual(namesBeforeReload);
    await selectLayerByName(page, '텍스트');
    await openTab(page, 'props');
    await expect(page.getByTestId('text-content')).toHaveValue('자동 저장 테스트');
    await selectLayerByName(page, '이미지 슬롯');
    await openTab(page, 'props');
    await expect(page.getByTestId('image-asset-name')).toHaveText('photo-240x120.png');

    // existing projects are kept: original + 배너 + imported copy
    await page.getByTestId('open-projects').click();
    const projectsDialog = page.getByTestId('projects-dialog');
    await expect(projectsDialog).toBeVisible();
    const projectCount = await projectsDialog.locator('[data-testid="project-row"]').count();
    expect(projectCount).toBeGreaterThanOrEqual(3);
    await projectsDialog.locator('.modal-foot').getByRole('button', { name: '닫기' }).click();

    // ---------- invalid package: clear error, existing data untouched ----------
    ensureDirs();
    const badFile = path.join(EXPORT_DIR, 'invalid-package.hd2design.json');
    fs.writeFileSync(badFile, JSON.stringify({ format: 'not-a-package', version: 1, project: { layers: [] } }));
    const currentNames = await layerNames(page);
    await page.getByTestId('package-file-input').setInputFiles(badFile);
    await expect(page.getByTestId('toast')).toContainText('가져오지 못했습니다', { timeout: 15000 });
    await expect(page.getByTestId('toast')).toContainText('기존 데이터는 그대로 유지');
    expect(await layerNames(page)).toEqual(currentNames);

    await page.getByTestId('open-projects').click();
    await expect(projectsDialog).toBeVisible();
    expect(await projectsDialog.locator('[data-testid="project-row"]').count()).toBe(projectCount);
    await projectsDialog.locator('.modal-foot').getByRole('button', { name: '닫기' }).click();

    await waitSaved(page);
    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
