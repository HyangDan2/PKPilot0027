import { expect, test } from '@playwright/test';
import path from 'node:path';
import {
  FIXTURE_DIR,
  layerNames,
  openApp,
  openTab,
  selectLayerByName,
  trackPage,
  waitSaved,
} from './helpers';

const FAKE_KEY = ['FAKE_KEY', 'FOR', 'AUTOMATED', 'TEST'].join('_');

test.describe('U03 — 브랜드 키트 재사용 · AI 재디자인 미리보기 · 오류 시 원본 보존', () => {
  test('brand kit, logo, color reuse, selection redesign preview/cancel/undo, error preservation', async ({ page }) => {
    const tracker = trackPage(page);
    await openApp(page);
    const baseline = await layerNames(page);

    // ---------- brand kit: create, add colour, upload logo, insert logo ----------
    await openTab(page, 'brand');
    await page.getByLabel('새 브랜드 이름').fill('테스트 브랜드');
    await page.getByRole('button', { name: '추가' }).click();
    await expect(page.getByTestId('toast')).toContainText('브랜드 키트');
    await page.getByTestId('brand-add-color-hex').fill('#123456');
    await expect(page.getByRole('button', { name: '브랜드 색상 #123456 적용' })).toBeVisible();

    await page.getByTestId('brand-logo-input').setInputFiles(path.join(FIXTURE_DIR, 'logo-120x60.png'));
    await expect(page.locator('.logo-thumb')).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: '로고 삽입' }).click();
    await expect(page.getByTestId('toast')).toContainText('브랜드 로고');
    await expect.poll(async () => (await layerNames(page)).some((n) => n.includes('테스트 브랜드 로고'))).toBe(true);

    // logo layer references the uploaded asset
    await selectLayerByName(page, '테스트 브랜드 로고');
    await openTab(page, 'props');
    await expect(page.getByTestId('image-asset-name')).toHaveText('logo-120x60.png');

    // apply brand colour to a selected text layer
    await selectLayerByName(page, '제목');
    await openTab(page, 'brand');
    await page.getByRole('button', { name: '브랜드 색상 #123456 적용' }).click();
    await openTab(page, 'props');
    await expect(page.getByTestId('text-color-hex')).toHaveValue('#123456');

    // apply the kit to the artboard
    await openTab(page, 'brand');
    await page.getByRole('button', { name: '아트보드에 적용' }).click();
    await expect(page.getByTestId('toast')).toContainText('적용했습니다');
    await expect(page.getByTestId('brand-select')).not.toHaveValue('');

    // ---------- AI (Mock): selection redesign preview, cancel keeps doc ----------
    await waitSaved(page);
    const beforeRedesign = await layerNames(page);
    await selectLayerByName(page, '강조 원');
    await openTab(page, 'ai');
    await expect(page.getByTestId('ai-provider')).toHaveValue('mock');
    await page.getByRole('button', { name: '선택 레이어' }).click();
    await page.getByTestId('ai-prompt').fill('강조 원을 브랜드 컬러 배지로 재디자인');
    await page.getByTestId('ai-generate').click();

    let dialog = page.getByTestId('ai-preview-dialog');
    await expect(dialog).toBeVisible({ timeout: 20000 });
    await expect(dialog.locator('.preview-scope')).toContainText('선택 레이어 1개 재디자인');
    await expect(dialog.getByTestId('preview-mode-badge')).toContainText('Mock');
    // cancel without applying: the document stays exactly as it was
    await dialog.getByTestId('preview-cancel').click();
    await expect(dialog).toBeHidden();
    expect(await layerNames(page)).toEqual(beforeRedesign);

    // ---------- apply → changes doc; Undo restores original ----------
    await openTab(page, 'ai');
    await page.getByTestId('ai-generate').click();
    dialog = page.getByTestId('ai-preview-dialog');
    await expect(dialog).toBeVisible({ timeout: 20000 });
    await dialog.getByTestId('preview-apply').click();
    await expect(dialog).toBeHidden();
    await expect.poll(async () => (await layerNames(page)).length).not.toBe(beforeRedesign.length);
    const afterRedesign = await layerNames(page);
    expect(afterRedesign).not.toEqual(beforeRedesign);
    expect(afterRedesign.some((n) => n.includes('강조 원'))).toBe(false);

    await page.getByTestId('undo').click();
    await expect.poll(async () => layerNames(page)).toEqual(beforeRedesign);

    // ---------- Live provider errors keep the existing document ----------
    await openTab(page, 'ai');
    await page.getByTestId('ai-provider').selectOption('openai');
    await expect(page.getByTestId('ai-mode-badge')).toContainText('Live · OpenAI');
    await page.getByTestId('ai-api-key').fill(FAKE_KEY);
    await page.getByRole('button', { name: '아트보드 전체' }).click();
    await page.getByTestId('ai-prompt').fill('봄 세일 배너');
    const stable = await layerNames(page);

    const scenario = async (
      name: string,
      handler: (route: import('@playwright/test').Route) => Promise<void>,
      expectedError: RegExp,
    ) => {
      await page.route('https://api.openai.com/**', handler);
      await openTab(page, 'ai');
      await page.getByTestId('ai-generate').click();
      const error = page.getByTestId('ai-error');
      await expect(error, `${name}: error panel`).toBeVisible({ timeout: 20000 });
      await expect(error, `${name}: message`).toContainText(expectedError);
      expect(await layerNames(page), `${name}: document preserved`).toEqual(stable);
      const bodyText = await page.locator('body').innerText();
      expect(bodyText, `${name}: key never shown`).not.toContain(FAKE_KEY);
      await page.unroute('https://api.openai.com/**');
    };

    await scenario(
      '401 auth',
      async (route) => {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ error: { message: `Incorrect API key provided: ${FAKE_KEY}` } }),
        });
      },
      /401/,
    );

    await scenario(
      '403 forbidden',
      async (route) => {
        await route.fulfill({ status: 403, contentType: 'application/json', body: '{"error":{"message":"forbidden"}}' });
      },
      /403/,
    );

    await scenario(
      '429 rate limit',
      async (route) => {
        await route.fulfill({ status: 429, contentType: 'application/json', body: '{"error":{"message":"rate limited"}}' });
      },
      /429/,
    );

    await scenario(
      'non-json reply',
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ choices: [{ message: { content: 'Sure! Here is a lovely design for you.' } }] }),
        });
      },
      /JSON|스키마/,
    );

    await scenario(
      'schema-invalid reply',
      async (route) => {
        const content = JSON.stringify({
          layers: [{ type: 'text', text: 'x', x: 0, y: 0, width: 100, height: 40, fontSize: 20, script: 'alert(1)' }],
        });
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ choices: [{ message: { content } }] }),
        });
      },
      /스키마/,
    );

    await scenario(
      'network failure',
      async (route) => {
        await route.abort('failed');
      },
      /네트워크/,
    );

    // ---------- cancel in-flight generation keeps document ----------
    await page.route('https://api.openai.com/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      try {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      } catch {
        /* request was aborted by the cancel button */
      }
    });
    await openTab(page, 'ai');
    await page.getByTestId('ai-generate').click();
    await expect(page.getByTestId('ai-cancel')).toBeVisible({ timeout: 10000 });
    await page.getByTestId('ai-cancel').click();
    await expect(page.getByTestId('toast')).toContainText('취소');
    await expect(page.getByTestId('ai-error')).toHaveCount(0);
    expect(await layerNames(page)).toEqual(stable);
    await page.unroute('https://api.openai.com/**');

    // only the explicit generation requests reached the provider
    const providerRequests = tracker.externalRequests.filter((u) => !u.startsWith('https://api.openai.com/'));
    expect(providerRequests).toEqual([]);
    expect(tracker.externalRequests.length).toBeGreaterThanOrEqual(5);

    await waitSaved(page);
    // Chromium itself logs failed HTTP responses (the deliberately injected 401/403/429/abort);
    // only app-level console errors count here.
    const appConsoleErrors = tracker.consoleErrors.filter(
      (line) => !/Failed to load resource|net::ERR_FAILED|net::ERR_ABORTED/.test(line),
    );
    expect(appConsoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
