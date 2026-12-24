import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import {
  downloadTo,
  openApp,
  openTab,
  selectLayerByName,
  trackPage,
  waitSaved,
} from './helpers';

// Built from parts so no real-looking API key literal lives in the repository.
const KEY = ['FAKE', 'KEY', 'U07', '987654321'].join('_');

async function readIndexedDbDump(page: import('@playwright/test').Page): Promise<string> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('hd2-design-studio');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const stores = ['projects', 'assets', 'brandKits', 'kv'];
    const dump: Record<string, unknown> = {};
    for (const name of stores) {
      if (!db.objectStoreNames.contains(name)) continue;
      dump[name] = await new Promise((resolve, reject) => {
        const tx = db.transaction(name, 'readonly');
        const req = tx.objectStore(name).getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    db.close();
    return JSON.stringify(dump);
  });
}

test.describe('U07 — 네트워크 관찰 · BYOK 키 격리', () => {
  test('manual edit/save/export make 0 model calls; key never leaks; only explicit generation calls the provider', async ({ page }) => {
    test.setTimeout(240000);
    const tracker = trackPage(page);
    const consoleLines: string[] = [];
    const providerRequests: Array<{ url: string; headers: Record<string, string>; postData: string }> = [];
    page.on('console', (m) => consoleLines.push(m.text()));
    page.on('request', (request) => {
      if (request.url().startsWith('https://api.openai.com/')) {
        providerRequests.push({
          url: request.url(),
          headers: request.headers(),
          postData: request.postData() || '',
        });
      }
    });

    await openApp(page);
    expect(tracker.externalRequests).toEqual([]);
    expect(providerRequests).toEqual([]);

    // ---------- manual editing / save / export with no key ----------
    await page.getByTestId('add-text').click();
    await page.getByTestId('text-content').fill('무키 편집 테스트');
    await page.keyboard.press('Escape');
    await selectLayerByName(page, '제목');
    await openTab(page, 'props');
    await page.getByTestId('font-size').fill('110');
    await page.getByTestId('font-size').blur();
    await waitSaved(page);

    await page.getByTestId('open-export').click();
    const exportDialog = page.getByTestId('export-dialog');
    await exportDialog.getByRole('button', { name: '2x', exact: true }).click();
    const png = await downloadTo(page, () => exportDialog.getByTestId('export-run').click(), 'u07-no-key.png');
    await exportDialog.getByRole('button', { name: 'SVG 벡터' }).click();
    const svg = await downloadTo(page, () => exportDialog.getByTestId('export-run').click(), 'u07-no-key.svg');
    await exportDialog.getByRole('button', { name: 'PDF' }).click();
    const pdf = await downloadTo(page, () => exportDialog.getByTestId('export-run').click(), 'u07-no-key.pdf');
    await exportDialog.locator('.modal-foot').getByRole('button', { name: '닫기' }).click();
    const pkgNoKey = await downloadTo(page, () => page.getByTestId('export-package').click(), 'u07-no-key.hd2design.json');

    expect(tracker.externalRequests).toEqual([]);
    expect(providerRequests).toEqual([]);
    expect(fs.statSync(png.path).size).toBeGreaterThan(1000);
    expect(fs.statSync(svg.path).size).toBeGreaterThan(1000);
    expect(fs.statSync(pdf.path).size).toBeGreaterThan(1000);

    // ---------- enter a BYOK key: still no network until "generate" ----------
    await openTab(page, 'ai');
    await page.getByTestId('ai-provider').selectOption('openai');
    await page.getByTestId('ai-api-key').fill(KEY);
    await expect(page.getByTestId('ai-key-status')).toContainText('메모리에만 보관');
    await page.waitForTimeout(300);
    expect(tracker.externalRequests).toEqual([]);
    expect(providerRequests).toEqual([]);

    const storageBefore = await page.evaluate(() => ({
      local: JSON.stringify(Object.entries(localStorage)),
      session: JSON.stringify(Object.entries(sessionStorage)),
    }));
    expect(storageBefore.local).not.toContain(KEY);
    expect(storageBefore.session).not.toContain(KEY);
    expect(await readIndexedDbDump(page)).not.toContain(KEY);

    // opt-in tab session storage
    await page.getByTestId('ai-session-only').check();
    await expect(page.getByTestId('ai-key-status')).toContainText('세션에 보관');
    const storageAfter = await page.evaluate(() => ({
      local: JSON.stringify(Object.entries(localStorage)),
      session: JSON.stringify(Object.entries(sessionStorage)),
    }));
    expect(storageAfter.local).not.toContain(KEY);
    expect(storageAfter.session).toContain(KEY);
    expect(await readIndexedDbDump(page)).not.toContain(KEY);

    // exports after the key is entered never contain it
    await page.getByTestId('open-export').click();
    const svgAfterKey = await downloadTo(page, async () => {
      await exportDialog.getByRole('button', { name: 'SVG 벡터' }).click();
      await exportDialog.getByTestId('export-run').click();
    }, 'u07-with-key.svg');
    await exportDialog.locator('.modal-foot').getByRole('button', { name: '닫기' }).click();
    const pkgAfterKey = await downloadTo(page, () => page.getByTestId('export-package').click(), 'u07-with-key.hd2design.json');
    for (const file of [png.path, svg.path, pdf.path, pkgNoKey.path, svgAfterKey.path, pkgAfterKey.path]) {
      const content = fs.readFileSync(file);
      expect(content.includes(Buffer.from(KEY, 'utf8')), `${file} must not contain the key`).toBe(false);
    }
    // visible page text, console and every exported artefact are free of the key
    // (the masked password field itself keeps the typed value as an input property — that is the user's own field)
    const domText = await page.evaluate(() => document.body.innerText);
    expect(domText).not.toContain(KEY);
    expect(consoleLines.join('\n')).not.toContain(KEY);
    expect(tracker.externalRequests).toEqual([]);

    // ---------- explicit generation is the only provider call ----------
    const draft = {
      title: 'Live 경로 초안 (모의 응답)',
      background: '#FAFAFD',
      layers: [
        { type: 'shape', shape: 'rect', name: '배경 띠', x: 60, y: 620, width: 960, height: 180, fill: '#6B4CD6', cornerRadius: 28 },
        {
          type: 'text',
          name: '제목',
          text: '라이브 경로 초안 제목',
          x: 80,
          y: 200,
          width: 900,
          height: 200,
          fontSize: 96,
          fontWeight: 800,
          color: '#1D192B',
          fontFamily: 'Noto Sans KR',
          textAlign: 'left',
        },
        { type: 'image', name: '사진 슬롯', x: 80, y: 440, width: 420, height: 160 },
      ],
    };
    await page.route('https://api.openai.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ choices: [{ message: { content: JSON.stringify(draft) } }] }),
      });
    });
    await openTab(page, 'ai');
    await page.getByTestId('ai-purpose').fill('SNS 게시물');
    await page.getByTestId('ai-prompt').fill('라이브 경로 초안을 만들어줘');
    await page.getByTestId('ai-generate').click();
    const dialog = page.getByTestId('ai-preview-dialog');
    await expect(dialog).toBeVisible({ timeout: 20000 });
    await expect(dialog.getByTestId('preview-mode-badge')).toContainText('Live · OpenAI');
    await dialog.getByTestId('preview-apply').click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('ai-last-run')).toContainText('Live · OpenAI');
    await selectLayerByName(page, '제목');
    await openTab(page, 'props');
    await expect(page.getByTestId('text-content')).toHaveValue('라이브 경로 초안 제목');

    expect(providerRequests).toHaveLength(1);
    expect(tracker.externalRequests).toEqual(['https://api.openai.com/v1/chat/completions']);
    const call = providerRequests[0];
    expect(call.url).not.toContain(KEY);
    expect(call.headers.authorization).toBe(`Bearer ${KEY}`);
    expect(call.postData).toContain('라이브 경로 초안을 만들어줘');
    expect(call.postData).toContain('SNS 게시물');
    expect(call.postData).not.toContain(KEY);
    // only prompt + purpose + artboard + brand info are sent — no project name or local assets
    expect(call.postData).not.toContain('첫 디자인');
    expect(call.postData).not.toContain('data:image');
    expect(call.postData).not.toContain('무키 편집 테스트');
    await page.unroute('https://api.openai.com/**');

    // ---------- reload: session-only key returns; no automatic network ----------
    await waitSaved(page);
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-testid="canvas-host"] .canvas-container', { timeout: 20000 });
    await page.waitForTimeout(800);
    await openTab(page, 'ai');
    await expect(page.getByTestId('ai-api-key')).toHaveValue(KEY);
    expect(tracker.externalRequests).toHaveLength(1);

    // untick session-only → key leaves sessionStorage; next reload key is gone
    await page.getByTestId('ai-session-only').uncheck();
    const sessionAfterUntick = await page.evaluate(() => JSON.stringify(Object.entries(sessionStorage)));
    expect(sessionAfterUntick).not.toContain(KEY);
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-testid="canvas-host"] .canvas-container', { timeout: 20000 });
    await page.waitForTimeout(800);
    await openTab(page, 'ai');
    // without session storage the provider resets to Mock and no key field exists at all
    await expect(page.getByTestId('ai-provider')).toHaveValue('mock');
    await expect(page.getByTestId('ai-api-key')).toHaveCount(0);
    expect(tracker.externalRequests).toHaveLength(1);
    expect(await readIndexedDbDump(page)).not.toContain(KEY);

    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
