import { expect, test, type Page } from '@playwright/test';
import { installGeminiMock } from './geminiMock';
import {
  ensureChatPanel,
  layerNames,
  openAddMenu,
  openEditTab,
  openExample,
  openHome,
  openSettingsDialog,
  readIdbKv,
  readIdbProjects,
  setApiKey,
  trackPage,
  waitSaved,
} from './helpers';
import { downloadTo } from './helpers';

const FAKE_KEY = ['AIza', 'E2E', 'MOCK', 'TRANSPORT', 'KEY'].join('_');

async function assertNoSecretLeak(page: Page, secret: string): Promise<void> {
  const projects = await readIdbProjects(page);
  const kv = await readIdbKv(page);
  const localStorageDump = await page.evaluate(() => JSON.stringify(localStorage));
  const bodyText = await page.locator('body').innerText();
  expect(JSON.stringify(projects)).not.toContain(secret);
  expect(JSON.stringify(kv)).not.toContain(secret);
  expect(localStorageDump).not.toContain(secret);
  expect(bodyText).not.toContain(secret);
}

test.describe('U07 — privacy, key isolation and failure boundaries', () => {
  test('no external requests without AI; key only goes to the Gemini endpoint via header and never into storage/exports/logs', async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    const mock = await installGeminiMock(page);
    await openHome(page);
    expect(tracker.externalRequests).toEqual([]);

    // manual flow without a key: example → edit → export → zero external requests
    await page.getByTestId('template-morning-brew-sns').click();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await page.getByTestId('edit-toggle').click();
    await openAddMenu(page);
    await page.getByTestId('add-text').click();
    await page.getByTestId('text-content').fill('오프라인 편집');
    await page.getByTestId('text-content').blur();
    await page.waitForTimeout(600);
    await waitSaved(page);
    expect(await layerNames(page)).toContain('텍스트');
    await page.getByTestId('close-edit').click();

    await page.getByTestId('open-export').click();
    await page.getByTestId('export-format-svg').click();
    const svgFile = await downloadTo(page, () => page.getByTestId('export-svg').click(), 'u07-brew.svg');
    const svgText = (await import('node:fs')).readFileSync(svgFile.path, 'utf8');
    expect(svgText).toContain('오프라인 편집');
    expect(tracker.externalRequests).toEqual([]);

    // enter a key (session-only) — never persisted into projects, kv or localStorage
    await openSettingsDialog(page);
    const dialog = page.getByTestId('settings-dialog');
    await dialog.getByTestId('ai-key-input').fill(FAKE_KEY);
    await dialog.getByTestId('ai-session-only').check();
    const pkgDownload = await downloadTo(page, () => dialog.getByTestId('settings-export-package').click(), 'u07-brew.hd2design.json');
    const pkgText = (await import('node:fs')).readFileSync(pkgDownload.path, 'utf8');
    expect(pkgText).not.toContain(FAKE_KEY);
    await dialog.getByTestId('settings-close').click();
    await assertNoSecretLeak(page, FAKE_KEY);
    expect(await page.evaluate(() => sessionStorage.getItem('hd2-design-ai-session'))).toContain(FAKE_KEY);

    // an AI request goes ONLY to the official Gemini endpoint with the key in x-goog-api-key
    await ensureChatPanel(page);
    await page.getByTestId('chat-input').fill("제목을 '보안 테스트'로 바꿔줘");
    await page.getByTestId('chat-send').click();
    await expect(page.locator('[data-testid="chat-panel"] [data-kind="pending"]')).toHaveCount(0, { timeout: 45000 });
    await expect(page.locator('[data-testid="chat-panel"] [data-testid="chat-message"][data-role="assistant"]').last()).toContainText('바꿨어요');
    expect(mock.textRequests.length).toBeGreaterThanOrEqual(1);
    const lastReq = mock.textRequests[mock.textRequests.length - 1];
    expect(lastReq.url.startsWith('https://generativelanguage.googleapis.com/v1beta/models/')).toBe(true);
    expect(lastReq.url).not.toContain(FAKE_KEY);
    expect(lastReq.headers['x-goog-api-key']).toBe(FAKE_KEY);
    const nonGeminiExternal = tracker.externalRequests.filter((u) => !u.startsWith('https://generativelanguage.googleapis.com/'));
    expect(nonGeminiExternal).toEqual([]);
    // credentials are omitted (no cookies)
    await page.waitForTimeout(500);
    await assertNoSecretLeak(page, FAKE_KEY);
    // console text never printed the key
    expect(tracker.consoleErrors.join('\n')).not.toContain(FAKE_KEY);
    expect(tracker.pageErrors.join('\n')).not.toContain(FAKE_KEY);

    // clearing the key removes it from sessionStorage
    await openSettingsDialog(page);
    await page.getByTestId('ai-key-clear').click();
    await page.getByTestId('settings-close').click();
    expect(await page.evaluate(() => sessionStorage.getItem('hd2-design-ai-session'))).toBeNull();
  });

  test('missing key opens settings without sending anything; 401 is friendly, redacted and preserves the design', async ({ page }) => {
    test.setTimeout(180_000);
    const tracker = trackPage(page);
    await openHome(page);
    await page.getByTestId('home-input').fill('포스터 만들어줘');
    await page.getByTestId('home-send').click();
    // no key → settings dialog opens, an inline error explains it, and no network request is made
    await expect(page.getByTestId('settings-dialog')).toBeVisible();
    await expect(page.locator('[data-testid="chat-error"]')).toContainText('Gemini API 키');
    await expect(page.getByTestId('chat-open-settings').last()).toBeVisible();
    expect(tracker.externalRequests).toEqual([]);
    await page.getByTestId('settings-dialog').getByTestId('settings-close').click();

    // 401 from Gemini: friendly message, key redacted, existing design preserved
    let mode: '401' | 'abort' = '401';
    await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
      if (mode === 'abort') return route.abort('failed');
      return route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: { message: `API key not valid: ${FAKE_KEY}` } }),
      });
    });
    await page.getByTestId('home-reset-session').click();
    await page.getByTestId('template-morning-brew-sns').click();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await page.waitForTimeout(500);
    const before = (await readIdbProjects(page))[0].doc;
    await setApiKey(page, FAKE_KEY);

    await ensureChatPanel(page);
    await page.getByTestId('chat-input').fill("제목을 '바뀌면 안됨'으로 바꿔줘");
    await page.getByTestId('chat-send').click();
    await expect(page.locator('[data-testid="chat-panel"] [data-testid="chat-error"]')).toContainText('API 키가 올바르지 않아요', { timeout: 30000 });
    const errorText = await page.locator('[data-testid="chat-panel"] [data-testid="chat-error"]').last().innerText();
    expect(errorText).not.toContain(FAKE_KEY);
    expect(errorText).toContain('***');
    await expect(page.locator('[data-testid="chat-open-settings"]')).toBeVisible();
    await page.waitForTimeout(600);
    const after = (await readIdbProjects(page))[0].doc;
    expect(after.layers).toEqual(before.layers);
    expect(after.artboard).toEqual(before.artboard);

    // network failure: also friendly and the design is preserved
    mode = 'abort';
    await page.getByTestId('chat-input').fill('다시 시도');
    await page.getByTestId('chat-send').click();
    await expect(page.locator('[data-testid="chat-panel"] [data-testid="chat-error"]').last()).toContainText('인터넷 연결을 확인해 주세요', { timeout: 30000 });
    const afterNet = (await readIdbProjects(page))[0].doc;
    expect(afterNet.layers).toEqual(before.layers);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('malicious AI responses are rejected by the strict schema and create nothing', async ({ page }) => {
    test.setTimeout(120_000);
    const mock = await installGeminiMock(page);
    await openHome(page);
    await setApiKey(page, FAKE_KEY);
    mock.queuedGenerations.push({
      direction: 'evil',
      drafts: [
        {
          label: 'x',
          layers: [
            {
              type: 'text',
              text: 'hello',
              x: 0,
              y: 0,
              width: 100,
              height: 40,
              fontSize: 20,
              html: '<script>alert(1)</script>',
            },
          ],
        },
      ],
    });
    await page.getByTestId('home-input').fill('포스터 만들어줘');
    await page.getByTestId('home-send').click();
    await expect(page.locator('[data-testid="chat-error"]')).toContainText('AI 응답 형식이 맞지 않아요', { timeout: 30000 });
    // nothing was created, no image model call happened, no script executed
    await expect(page.locator('[data-testid="draft-card"]')).toHaveCount(0);
    expect(mock.imageRequests).toHaveLength(0);
    expect(await readIdbProjects(page)).toHaveLength(0);
    const bodyHtml = await page.content();
    expect(bodyHtml).not.toContain('<script>alert(1)</script>');
  });
});
