import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import { installGeminiMock } from './geminiMock';
import {
  downloadTo,
  openHome,
  readIdbProjects,
  readPngSize,
  saveShot,
  setApiKey,
  trackPage,
} from './helpers';

const FAKE_KEY = ['AIza', 'E2E', 'MOCK', 'TRANSPORT', 'KEY'].join('_');

async function currentDoc(page: Page): Promise<any> {
  const name = await page.locator('.doc-name').inputValue();
  const projects = await readIdbProjects(page);
  return (projects.find((p) => p.name === name) ?? projects[0]).doc;
}

async function overflowX(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

test.describe('U06 — mobile (390×844) first load → generate → edit → download', () => {
  test('mobile layout is result + bottom input focused with bottom-sheet controls, not a shrunk PC layout', async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    const mock = await installGeminiMock(page);
    await openHome(page);
    await page.waitForSelector('.template-media img', { timeout: 20000 });
    await page.waitForTimeout(900);
    await saveShot(page, 'u06-home-mobile-390x844.png');

    // ---------- first screen (mobile) ----------
    expect(await overflowX(page)).toBeLessThanOrEqual(0);
    await expect(page.locator('.home-title')).toHaveText('무엇을 만들까요?');
    await expect(page.getByTestId('home-input')).toBeVisible();
    await expect(page.getByTestId('home-attach')).toBeVisible();
    await expect(page.locator('.ratio-chip')).toHaveCount(0);
    const mobileHomeMetrics = await page.evaluate(() => {
      const header = document.querySelector('.home-header') as HTMLElement;
      const buttons = [...header.querySelectorAll('button')].filter((el) => (el as HTMLElement).offsetParent !== null);
      const rows = new Set(buttons.map((el) => Math.round(el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2)));
      const composer = document.querySelector('[data-testid="home-composer"]') as HTMLElement;
      return {
        headerH: header.getBoundingClientRect().height,
        headerRows: rows.size,
        composerW: composer.getBoundingClientRect().width,
        innerW: window.innerWidth,
        examples: document.querySelectorAll('.template-grid .template-card').length,
        examplesHScroll: document.documentElement.scrollWidth > window.innerWidth,
        examplesClipped: [...document.querySelectorAll('.template-card')].some((el) => el.getBoundingClientRect().right > window.innerWidth + 1),
      };
    });
    expect(mobileHomeMetrics.headerH).toBeLessThanOrEqual(56);
    expect(mobileHomeMetrics.headerRows).toBe(1);
    expect(mobileHomeMetrics.composerW).toBeLessThanOrEqual(mobileHomeMetrics.innerW);
    expect(mobileHomeMetrics.examples).toBe(145);
    // REV02: 2-column gallery grid — no horizontal scroll, no card cut off at the viewport edge
    expect(mobileHomeMetrics.examplesHScroll).toBe(false);
    expect(mobileHomeMetrics.examplesClipped).toBe(false);

    // settings dialog works on mobile too
    await setApiKey(page, FAKE_KEY);

    // ---------- generate from the mobile first screen (prompt wording → 4:5 portrait) ----------
    await page.getByTestId('home-input').fill('겨울 향수 신제품 포스터를 우아하게 만들어줘');
    await page.getByTestId('home-send').tap();
    const cards = page.getByTestId('draft-card');
    await expect(cards.first()).toBeVisible({ timeout: 45000 });
    expect(await cards.count()).toBeGreaterThanOrEqual(2);
    await expect(page.locator('.draft-preview img').first()).toBeVisible();
    expect(await overflowX(page)).toBeLessThanOrEqual(0);
    await page.waitForTimeout(400);
    await saveShot(page, 'u06-drafts-mobile-390x844.png');
    const label = await cards.first().getAttribute('data-draft-label');
    await cards.first().getByTestId('draft-apply').tap();

    // ---------- mobile studio: canvas + bottom input, no desktop side panels ----------
    await expect(page.getByTestId('studio')).toBeVisible();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1080');
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', '1350');
    await expect(page.locator('.chat-panel')).toHaveCount(0);
    await expect(page.locator('[data-testid="edit-drawer"]')).toHaveCount(0);
    await expect(page.locator('.mobile-composer [data-testid="chat-input"]')).toBeVisible();
    await expect(page.locator('.mobile-composer [data-testid="chat-send"]')).toBeVisible();
    await expect(page.getByTestId('mobile-reply')).toBeVisible();
    await expect(page.getByTestId('mobile-reply')).toContainText('향수 포스터');
    await expect(page.getByTestId('mobile-drafts')).toBeVisible(); // the unapplied 2nd draft stays one tap away
    expect(await overflowX(page)).toBeLessThanOrEqual(0);
    const mobileStudioMetrics = await page.evaluate(() => {
      const composer = document.querySelector('.mobile-composer') as HTMLElement;
      const header = document.querySelector('.studio-header') as HTMLElement;
      const cr = composer.getBoundingClientRect();
      const buttons = [...header.querySelectorAll('button')].filter((el) => (el as HTMLElement).offsetParent !== null);
      const rows = new Set(buttons.map((el) => Math.round(el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2)));
      return { composerBottom: window.innerHeight - cr.bottom, composerVisible: cr.top < window.innerHeight && cr.height > 40, headerRows: rows.size, headerH: header.getBoundingClientRect().height };
    });
    expect(mobileStudioMetrics.composerVisible).toBe(true);
    expect(Math.abs(mobileStudioMetrics.composerBottom)).toBeLessThanOrEqual(24);
    expect(mobileStudioMetrics.headerRows).toBe(1);
    expect(mobileStudioMetrics.headerH).toBeLessThanOrEqual(56);
    await page.waitForTimeout(500);
    await saveShot(page, 'u06-studio-mobile-390x844.png');

    // ---------- bottom chat sheet with history + composer ----------
    await page.getByTestId('mobile-reply').tap();
    const sheet = page.getByTestId('mobile-chat-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('[data-testid="chat-message"]').first()).toBeAttached();
    await expect(sheet.getByTestId('sheet-input')).toBeVisible();
    await page.waitForTimeout(300);
    await saveShot(page, 'u06-chat-sheet-mobile-390x844.png');
    await page.getByTestId('close-mobile-chat').tap();
    await expect(sheet).toHaveCount(0);

    // ---------- conversational edit from the bottom input ----------
    await page.locator('.mobile-composer [data-testid="chat-input"]').fill('배경을 밝게 바꿔줘');
    await page.locator('.mobile-composer [data-testid="chat-send"]').tap();
    await expect(page.locator('[data-kind="pending"]')).toHaveCount(0, { timeout: 45000 });
    await expect(page.getByTestId('mobile-reply')).toContainText('바꿨어요', { timeout: 45000 });
    await page.waitForTimeout(800);
    const doc1 = await currentDoc(page);
    expect(doc1.artboard.background).toBe('#FFFFFF');
    expect(doc1.artboard.width).toBe(1080);
    expect(doc1.layers.some((l: any) => l.type === 'text' && l.text === 'AURORA')).toBe(true);

    // ---------- edit bottom sheet: add + edit a text layer ----------
    await page.getByTestId('edit-toggle').tap();
    const drawer = page.getByTestId('edit-drawer');
    await expect(drawer).toBeVisible();
    const drawerBox = await drawer.boundingBox();
    expect(drawerBox).not.toBeNull();
    expect(drawerBox!.width).toBeGreaterThanOrEqual(380);
    expect(drawerBox!.y).toBeGreaterThan(120); // bottom sheet, not full-screen
    expect(drawerBox!.y + drawerBox!.height).toBeGreaterThan(800);
    // REV04: add tools live in the ＋ popover
    await page.getByTestId('open-add-drawer').tap();
    await page.getByTestId('add-text').tap();
    await page.getByTestId('text-content').fill('모바일에서 직접 수정');
    await page.getByTestId('font-size').fill('40');
    await page.getByTestId('font-size').blur();
    await page.waitForTimeout(500);
    await saveShot(page, 'u06-edit-sheet-mobile-390x844.png');
    await page.getByTestId('close-edit').tap();
    await expect(drawer).toHaveCount(0);

    // ---------- one-tap download from the bottom sheet ----------
    await page.getByTestId('open-export').tap();
    const exportMenu = page.getByTestId('export-menu');
    await expect(exportMenu).toBeVisible();
    const exportBox = await exportMenu.boundingBox();
    expect(exportBox!.width).toBeGreaterThanOrEqual(380);
    expect(exportBox!.y).toBeGreaterThan(300);
    await saveShot(page, 'u06-download-sheet-mobile-390x844.png');
    const png = await downloadTo(page, () => page.getByTestId('export-png').tap(), 'u06-poster-mobile.png');
    const size = readPngSize(fs.readFileSync(png.path));
    expect(size).toEqual({ width: 2160, height: 2700 });

    // ---------- reload → recent project → reopen preserves the mobile edits ----------
    await page.waitForTimeout(700);
    expect(await overflowX(page)).toBeLessThanOrEqual(0);
    await page.reload({ waitUntil: 'load' });
    await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 20000 });
    const recent = page.locator('[data-testid="recent-card"]');
    await expect(recent).toHaveCount(1);
    expect(await overflowX(page)).toBeLessThanOrEqual(0);
    await recent.first().tap();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await expect(page.locator('.doc-name')).toHaveValue(label!);
    await page.getByTestId('edit-toggle').tap();
    await page.getByTestId('tab-layers').tap();
    await expect(page.locator('[data-testid="layer-row"]')).toHaveCount(9);
    const doc2 = await currentDoc(page);
    expect(doc2.artboard.background).toBe('#FFFFFF');
    expect(doc2.layers.some((l: any) => l.type === 'text' && l.text === '모바일에서 직접 수정')).toBe(true);
    await page.getByTestId('close-edit').tap();

    // no desktop-only chrome leaked into the mobile flow
    expect(tracker.externalRequests.filter((u) => !u.startsWith('https://generativelanguage.googleapis.com'))).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(mock.textRequests.length).toBeGreaterThanOrEqual(2);
  });

  test('mobile landscape (844×390): home and studio stay usable without horizontal overflow', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 844, height: 390 });
    await openHome(page);
    await page.waitForSelector('.template-media img', { timeout: 20000 });
    expect(await overflowX(page)).toBeLessThanOrEqual(0);
    await page.waitForTimeout(500);
    await saveShot(page, 'u06-home-mobile-landscape-844x390.png');
    await page.getByTestId('template-aurora-poster').tap();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await expect(page.locator('.mobile-composer [data-testid="chat-input"]')).toBeVisible();
    expect(await overflowX(page)).toBeLessThanOrEqual(0);
    await page.waitForTimeout(500);
    await saveShot(page, 'u06-studio-mobile-landscape-844x390.png');
  });
});
