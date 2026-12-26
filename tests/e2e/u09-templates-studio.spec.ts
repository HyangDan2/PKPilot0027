import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {
  clickScene,
  downloadTo,
  FIXTURE_DIR,
  openHome,
  readIdbProjects,
  readPngSize,
  saveShot,
  scrollHomeThrough,
  trackPage,
  waitSaved,
} from './helpers';

/**
 * U09 — 24-template library end-to-end (REV02).
 * One representative template per shelf (6 total): open from the gallery →
 * select on canvas → contextual text edit → image replace → undo/redo → auto-save →
 * reload → reopen → download PNG / PDF / SVG, all with zero API key and zero credits.
 */

const REPS = [
  {
    id: 'bloom-class',
    title: 'BLOOM 플라워 클래스',
    w: 1080,
    h: 1080,
    click: [300, 230] as const, // 제목 (꽃을 / 다루는 법)
    original: '꽃을\n다루는 법',
    edited: '새벽의 꽃\n다루기',
    editedNeedle: '다루기',
    photoPoint: [860, 850] as const,
  },
  {
    id: 'jazz-week',
    title: 'SEOUL JAZZ WEEK 포스터',
    w: 1080,
    h: 1350,
    click: [250, 1140] as const, // 기간 (2027. 2. 19 — 25)
    original: '2027. 2. 19 — 25',
    edited: '2027. 3. 5 — 11',
    editedNeedle: '3. 5 — 11',
  },
  {
    id: 'sneaker-ad',
    title: 'VELOCITY 02 스니커즈 드롭',
    w: 1080,
    h: 1350,
    click: [300, 220] as const, // VELOCITY 02
    original: 'VELOCITY 02',
    edited: 'VELOCITY 03',
    editedNeedle: 'VELOCITY 03',
    photoPoint: [900, 420] as const,
  },
  {
    id: 'dining-banner',
    title: 'OSTERIA SERA 파스타 배너',
    w: 1600,
    h: 900,
    click: [200, 616] as const, // 가격 (런치 세트 ₩18,000)
    original: '런치 세트 ₩18,000',
    edited: '런치 세트 ₩16,000',
    editedNeedle: '₩16,000',
    photoPoint: [1300, 500] as const,
  },
  {
    id: 'strategy-cover',
    title: 'BRAND STRATEGY PLAYBOOK 표지',
    w: 1600,
    h: 900,
    click: [300, 250] as const, // 제목
    original: 'BRAND\nSTRATEGY\nPLAYBOOK',
    edited: 'BRAND\nSTRATEGY\n2027',
    editedNeedle: '2027',
  },
  {
    id: 'birthday-invite',
    title: '하루의 7번째 생일 초대장',
    w: 1080,
    h: 1350,
    click: [300, 984] as const, // 일시
    original: '2027. 01. 17 (일) 오후 2시',
    edited: '2027. 01. 24 (일) 오후 2시',
    editedNeedle: '01. 24',
  },
] as const;

async function currentDocByName(page: Page, name: string): Promise<any> {
  const projects = await readIdbProjects(page);
  const rec = projects.find((p) => p.name === name);
  if (!rec) throw new Error(`project record not found: ${name}`);
  return rec.doc;
}

test.describe('U09 — template → edit → save → reload → export (6 shelves, zero API key)', () => {
  test('six representative templates open, edit through the contextual bar, persist and export PNG/PDF/SVG', async ({ page }) => {
    test.setTimeout(600_000);
    const tracker = trackPage(page);
    await openHome(page);
    await page.waitForSelector('.featured-hero .template-media img', { timeout: 20000 });

    for (const rep of REPS) {
      await page.getByTestId(`template-${rep.id}`).click();
      await expect(page.locator('[data-testid="studio"]')).toBeVisible();
      await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
      await expect(page.locator('.doc-name')).toHaveValue(rep.title);
      await page.waitForTimeout(900);

      // 1) select the text layer directly on the canvas — the contextual bar is the only edit UI shown
      await clickScene(page, rep.click[0], rep.click[1]);
      const bar = page.getByTestId('selection-bar');
      await expect(bar).toBeVisible();
      const input = page.getByTestId('selection-text-input');
      await expect(input).toHaveValue(rep.original);
      await expect(page.locator('[data-testid="edit-drawer"]')).toHaveCount(0); // panels stay collapsed

      // 2) edit the copy in place → canvas + autosave follow (one coalesced undo step)
      await input.fill(rep.edited);
      await input.blur();
      await page.waitForTimeout(500);
      await waitSaved(page);
      let doc = await currentDocByName(page, rep.title);
      expect(doc.layers.some((l: any) => l.type === 'text' && l.text === rep.edited), `${rep.id} edited text saved`).toBe(true);

      // 3) undo / redo round-trip through the header buttons
      await page.getByTestId('undo').click();
      await page.waitForTimeout(450);
      await waitSaved(page);
      doc = await currentDocByName(page, rep.title);
      expect(doc.layers.some((l: any) => l.type === 'text' && l.text === rep.original), `${rep.id} undo restores`).toBe(true);
      await page.getByTestId('redo').click();
      await page.waitForTimeout(450);
      await waitSaved(page);
      doc = await currentDocByName(page, rep.title);
      expect(doc.layers.some((l: any) => l.type === 'text' && l.text === rep.edited), `${rep.id} redo re-applies`).toBe(true);

      await saveShot(page, `u09-${rep.id}-edited-1440x900.png`);

      // 4) photo-layer contextual tools: select the photo → replace it with a local fixture → undo restores
      if ('photoPoint' in rep) {
        await page.keyboard.press('Escape');
        await clickScene(page, rep.photoPoint[0], rep.photoPoint[1]);
        await expect(page.getByTestId('selection-replace-image')).toBeVisible();
        const before = await currentDocByName(page, rep.title);
        const beforeImage = before.layers.find((l: any) => l.type === 'image');
        await page.getByTestId('selection-replace-input').setInputFiles(path.join(FIXTURE_DIR, 'photo-240x120.png'));
        await expect(page.getByTestId('toast')).toContainText('바꿨어요', { timeout: 15000 });
        await page.waitForTimeout(500);
        const replaced = await currentDocByName(page, rep.title);
        const replacedImage = replaced.layers.find((l: any) => l.type === 'image');
        expect(replacedImage.assetId, `${rep.id} photo replaced`).not.toBe(beforeImage.assetId);
        await page.getByTestId('undo').click();
        await page.waitForTimeout(500);
        await waitSaved(page);
        const restored = await currentDocByName(page, rep.title);
        expect(restored.layers.find((l: any) => l.type === 'image').assetId, `${rep.id} photo undo`).toBe(beforeImage.assetId);
        await page.keyboard.press('Escape');
      }

      // 5) downloads: PNG (2x), PDF, SVG — from the edited document
      await page.getByTestId('open-export').click();
      await expect(page.getByTestId('export-menu')).toBeVisible();
      const png = await downloadTo(page, () => page.getByTestId('export-png').click(), `u09-${rep.id}-edited.png`);
      const pngSize = readPngSize(fs.readFileSync(png.path));
      expect(pngSize).toEqual({ width: rep.w * 2, height: rep.h * 2 });

      await page.getByTestId('open-export').click();
      await page.getByTestId('export-format-pdf').click();
      const pdf = await downloadTo(page, () => page.getByTestId('export-pdf').click(), `u09-${rep.id}-edited.pdf`);
      expect(fs.readFileSync(pdf.path).subarray(0, 5).toString('latin1')).toBe('%PDF-');
      expect(fs.statSync(pdf.path).size).toBeGreaterThan(20_000);

      await page.getByTestId('open-export').click();
      await page.getByTestId('export-format-svg').click();
      const svg = await downloadTo(page, () => page.getByTestId('export-svg').click(), `u09-${rep.id}-edited.svg`);
      const svgText = fs.readFileSync(svg.path, 'utf8');
      expect(svgText).toMatch(/^<\?xml[^>]*\?>\s*<svg /);
      expect(svgText).toContain(rep.editedNeedle);
      expect(svgText).not.toContain('foreignObject');

      // 6) reload → the edited project is still there (recent → reopen) with the edit persisted
      await page.waitForTimeout(600);
      await page.reload({ waitUntil: 'load' });
      await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 20000 });
      const recent = page.locator('[data-testid="recent-card"]').first();
      await expect(recent).toContainText(rep.title);
      await recent.click();
      await expect(page.locator('[data-testid="studio"]')).toBeVisible();
      await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
      await expect(page.locator('.doc-name')).toHaveValue(rep.title);
      await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', String(rep.w));
      doc = await currentDocByName(page, rep.title);
      expect(doc.layers.some((l: any) => l.type === 'text' && l.text === rep.edited), `${rep.id} edit survives reload`).toBe(true);

      await page.getByTestId('home-button').click();
      await expect(page.getByTestId('home-screen')).toBeVisible();
      await scrollHomeThrough(page);
    }

    // no key, no network, no console/page errors anywhere in the flow
    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
