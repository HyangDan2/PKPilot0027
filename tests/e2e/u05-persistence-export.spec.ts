import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { installGeminiMock } from './geminiMock';
import {
  downloadTo,
  ensureChatPanel,
  importPackageViaSettings,
  layerNames,
  openSettingsDialog,
  openExample,
  openHome,
  readIdbProjects,
  readPngSize,
  saveShot,
  setApiKey,
  trackPage,
  waitSaved,
} from './helpers';

const FAKE_KEY = ['AIza', 'E2E', 'MOCK', 'TRANSPORT', 'KEY'].join('_');

async function currentDoc(page: Page): Promise<any> {
  const name = await page.locator('.doc-name').inputValue();
  const projects = await readIdbProjects(page);
  return (projects.find((p) => p.name === name) ?? projects[0]).doc;
}

test.describe('U05 — auto-save, reopen, chat persistence and one-click PNG/PDF/SVG downloads', () => {
  test('save → reload → reopen keeps layers + chat; PNG/PDF/SVG download; originals preserved', async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    await installGeminiMock(page);
    await openHome(page);
    await setApiKey(page, FAKE_KEY);
    await page.getByTestId('home-input').fill('겨울 향수 신제품 포스터를 우아하게 만들어줘');
    await page.getByTestId('home-send').click();
    const cards = page.getByTestId('draft-card');
    await expect(cards.first()).toBeVisible({ timeout: 45000 });
    const draftLabel = await cards.first().getAttribute('data-draft-label');
    await cards.first().getByTestId('draft-apply').click();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await page.waitForTimeout(600);

    // one chat edit so the conversation has history to persist
    await ensureChatPanel(page);
    await page.getByTestId('chat-input').fill("제목을 '겨울 한정판'으로 바꿔줘");
    await page.getByTestId('chat-send').click();
    await expect(page.locator('[data-testid="chat-panel"] [data-testid="chat-message"][data-role="assistant"]')).toHaveCount(2, { timeout: 45000 });
    await expect(page.locator('[data-testid="chat-panel"] [data-kind="pending"]')).toHaveCount(0, { timeout: 45000 });
    await page.waitForTimeout(700);
    await waitSaved(page);

    const before = await currentDoc(page);
    expect(before.layers.find((l: any) => l.name === '제목').text).toBe('겨울 한정판');
    const idsBefore = before.layers.map((l: any) => l.id);

    // ---------- reload: lands on home with the recent project, reopen restores layers + chat ----------
    await page.reload({ waitUntil: 'load' });
    await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 20000 });
    const recent = page.locator('[data-testid="recent-card"]');
    await expect(recent).toHaveCount(1);
    await expect(recent.first()).toContainText(draftLabel!);
    await page.waitForTimeout(900);
    await saveShot(page, 'u05-home-after-reload-1440x900.png');
    await recent.first().click();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await page.waitForTimeout(700);
    await expect(page.locator('.doc-name')).toHaveValue(draftLabel!);
    expect(await layerNames(page)).toContain('제목');
    await page.getByTestId('close-edit').click();

    // pixel-rendered design is back on the canvas with the edited copy
    const docAfterReload = await currentDoc(page);
    expect(docAfterReload.layers.map((l: any) => l.id)).toEqual(idsBefore);
    expect(docAfterReload.layers.find((l: any) => l.name === '제목').text).toBe('겨울 한정판');
    // chat history (user prompt + assistant reply + draft card) was persisted
    await ensureChatPanel(page);
    const chatText = await page.getByTestId('chat-panel').innerText();
    expect(chatText).toContain('겨울 향수 신제품 포스터');
    expect(chatText).toContain('겨울 한정판');
    await expect(page.locator('[data-testid="chat-panel"] [data-testid="draft-card"]')).toHaveCount(2);
    await saveShot(page, 'u05-studio-reopened-1440x900.png');

    // ---------- one-click download menu: PNG / PDF / SVG ----------
    await page.getByTestId('open-export').click();
    await expect(page.getByTestId('export-menu')).toBeVisible();
    await saveShot(page, 'u05-export-menu-1440x900.png');

    // PNG (2x → 2160×2700)
    const png = await downloadTo(page, () => page.getByTestId('export-png').click(), 'u05-poster.png');
    expect(png.suggested).toContain('2160x2700.png');
    const pngSize = readPngSize(fs.readFileSync(png.path));
    expect(pngSize).toEqual({ width: 2160, height: 2700 });
    expect(fs.statSync(png.path).size).toBeGreaterThan(30000);
    await expect(page.getByTestId('toast')).toContainText('PNG 저장 완료');
    await expect(page.getByTestId('export-menu')).toHaveCount(0);

    // PDF (portrait, 810 × 1012.5 pt)
    await page.getByTestId('open-export').click();
    await page.getByTestId('export-format-pdf').click();
    const pdf = await downloadTo(page, () => page.getByTestId('export-pdf').click(), 'u05-poster.pdf');
    expect(pdf.suggested).toContain('1080x1350.pdf');
    const pdfText = fs.readFileSync(pdf.path).toString('latin1');
    expect(pdfText.startsWith('%PDF-')).toBe(true);
    const mediaBox = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/.exec(pdfText);
    expect(mediaBox).not.toBeNull();
    expect(Number(mediaBox![1])).toBeCloseTo(810, 1);
    expect(Number(mediaBox![2])).toBeCloseTo(1012.5, 1);
    expect(pdfText).toMatch(/\/Subtype\s*\/Image/);

    // SVG (vector text/shapes + embedded raster image; no scripts)
    await page.getByTestId('open-export').click();
    await page.getByTestId('export-format-svg').click();
    const svgFile = await downloadTo(page, () => page.getByTestId('export-svg').click(), 'u05-poster.svg');
    expect(svgFile.suggested).toContain('1080x1350.svg');
    const svg = fs.readFileSync(svgFile.path, 'utf8');
    expect(svg).toContain('viewBox="0 0 1080 1350"');
    expect(svg).toContain('<text');
    expect(svg).toContain('<tspan');
    // the edited Korean title is real vector text (wrapped to its text box)
    expect(svg).toContain('겨울');
    expect(svg).toContain('한정판');
    expect(svg).toContain('<rect');
    expect(svg).toContain('<image href="data:image/jpeg;base64,');
    expect(svg).not.toContain('<script');
    expect(svg).not.toContain('foreignObject');
    expect(svg).not.toContain(FAKE_KEY);

    // export never changes the document
    await page.waitForTimeout(400);
    const after = await currentDoc(page);
    expect(after.layers).toEqual(before.layers);
    expect(after.artboard).toEqual(before.artboard);

    expect(tracker.externalRequests.filter((u) => !u.startsWith('https://generativelanguage.googleapis.com'))).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('portable package export/import roundtrip and invalid package rejection preserve existing data', async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    await openExample(page, 'nova-buds-banner');
    await page.waitForTimeout(500);

    // export the project package from the settings menu (single JSON with embedded image, no API key)
    await openSettingsDialog(page);
    const dialog = page.getByTestId('settings-dialog');
    await expect(dialog).toBeVisible();
    const pkg = await downloadTo(page, () => dialog.getByTestId('settings-export-package').click(), 'u05-nova-buds.hd2design.json');
    await dialog.getByTestId('settings-close').click();
    const parsed = JSON.parse(fs.readFileSync(pkg.path, 'utf8'));
    expect(parsed.format).toBe('hd2lab.design-package');
    expect(parsed.version).toBe(2);
    expect(parsed.project.artboard).toMatchObject({ width: 1600, height: 900 });
    expect(parsed.assets.length).toBe(1);
    expect(parsed.assets[0].dataUrl).toMatch(/^data:image\/jpeg;base64,/);
    expect(JSON.stringify(parsed)).not.toContain(FAKE_KEY);

    // import the package from Settings → opens as a new project, original untouched
    await page.getByTestId('home-button').click();
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await importPackageViaSettings(page, pkg.path);
    await expect(page.getByTestId('studio')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1600');
    await page.waitForTimeout(500);
    let projects = await readIdbProjects(page);
    expect(projects).toHaveLength(2);
    expect(new Set(projects.map((p) => p.id)).size).toBe(2);
    expect(projects.filter((p) => p.name === 'NOVA BUDS 제품 배너')).toHaveLength(2);

    // an invalid package (non-raster asset) is rejected before touching stored data
    const bad = JSON.parse(JSON.stringify(parsed));
    bad.assets[0].dataUrl = 'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==';
    bad.assets[0].mime = 'image/png';
    const badPath = path.join(path.dirname(pkg.path), 'u05-invalid.hd2design.json');
    fs.writeFileSync(badPath, JSON.stringify(bad));
    await page.getByTestId('home-button').click();
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await importPackageViaSettings(page, badPath);
    await expect(page.getByTestId('toast')).toContainText('가져오지 못했어요');
    await page.getByTestId('settings-dialog').getByTestId('settings-close').click();
    await expect(page.getByTestId('home-screen')).toBeVisible();
    projects = await readIdbProjects(page);
    expect(projects).toHaveLength(2);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
