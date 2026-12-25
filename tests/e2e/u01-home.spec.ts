import { expect, test } from '@playwright/test';
import { layerNames, openHome, saveShot, trackPage } from './helpers';

test.describe('U01 — AI-first first screen (PC)', () => {
  test('first screen shows only prompt, attachment, examples and recent projects', async ({ page }) => {
    const tracker = trackPage(page);
    await openHome(page);
    await page.waitForSelector('.example-thumb img', { timeout: 20000 });
    await saveShot(page, 'u01-home-1440x900.png');

    // The first screen is the AI prompt — never an empty canvas, settings form or dev mock UI.
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await expect(page.locator('.home-title')).toHaveText('무엇을 만들까요?');
    await expect(page.getByTestId('home-input')).toBeVisible();
    await expect(page.getByTestId('home-attach')).toBeVisible();
    // REV01: ratio chips, key banners and layer explanations are hidden on the default home screen
    await expect(page.locator('.ratio-chip')).toHaveCount(0);
    await expect(page.getByTestId('home-key-hint')).toHaveCount(0);
    await expect(page.locator('.example-card')).toHaveCount(3);
    await expect(page.locator('[data-testid="canvas-host"], [data-testid="studio"], [data-testid="settings-dialog"]')).toHaveCount(0);

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/Mock|BYOK|API key|프롬프트|레이어|토큰|Gemini/i);

    // Typography gate: the bundled Korean webfont is the one actually applied to DOM text.
    const type = await page.evaluate(async () => {
      const title = document.querySelector('.home-title') as HTMLElement;
      await document.fonts.ready;
      const family = getComputedStyle(title).fontFamily;
      return {
        family,
        loaded: document.fonts.check('700 32px "Pretendard Variable"', '무엇을 만들까요?'),
        faces: [...document.fonts].filter((f) => f.family.replace(/"/g, '') === 'Pretendard Variable' && f.status === 'loaded').length,
      };
    });
    expect(type.family.startsWith('"Pretendard Variable"')).toBe(true);
    expect(type.loaded).toBe(true);
    expect(type.faces).toBeGreaterThan(0);

    // No horizontal overflow, single-row header, every icon button has an accessible name.
    const metrics = await page.evaluate(() => {
      const header = document.querySelector('.home-header') as HTMLElement;
      const buttons = [...header.querySelectorAll('button')].filter((el) => (el as HTMLElement).offsetParent !== null);
      const rows = new Set(buttons.map((el) => Math.round(el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2)));
      return {
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        headerH: header.getBoundingClientRect().height,
        headerRows: rows.size,
        labels: buttons.map((b) => b.getAttribute('aria-label') || b.getAttribute('title') || b.textContent?.trim() || ''),
      };
    });
    expect(metrics.overflowX).toBeLessThanOrEqual(0);
    expect(metrics.headerH).toBeLessThanOrEqual(60);
    expect(metrics.headerRows).toBe(1);
    expect(metrics.labels.filter((l) => !l)).toHaveLength(0);

    // Examples load as real rendered thumbnails (not broken images).
    const loaded = await page.locator('.example-thumb img').evaluateAll((imgs) =>
      imgs.map((i) => ({ ok: (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0 })),
    );
    expect(loaded.every((x) => x.ok)).toBe(true);

    // No external requests on first load.
    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('technical settings live in a separate settings dialog — no Mock control, key kept local', async ({ page }) => {
    const tracker = trackPage(page);
    await openHome(page);
    // no key banner on the home screen; the single unmistakable key prompt appears only when needed
    await expect(page.getByTestId('home-key-hint')).toHaveCount(0);
    await page.getByTestId('open-settings').click();
    const dialog = page.getByTestId('settings-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('settings-key-callout')).toBeVisible();
    await expect(dialog.getByTestId('ai-key-input')).toBeVisible();
    await expect(dialog.getByTestId('ai-text-model')).toHaveValue('gemini-3.8-flash');
    await expect(dialog.getByTestId('ai-image-model')).toHaveValue('gemini-3.1-flash-image');
    const settingsText = await dialog.innerText();
    expect(settingsText).not.toMatch(/Mock/i);
    expect(await dialog.locator('select').count()).toBe(0);

    const fakeKey = ['AIza', 'FAKE', 'TEST', 'KEY', '123'].join('_');
    await dialog.getByTestId('ai-key-input').fill(fakeKey);
    await dialog.getByTestId('ai-session-only').check();
    await expect(dialog.getByTestId('ai-key-status')).toContainText('이 탭 세션에만 보관');
    await expect(dialog.getByTestId('settings-key-callout')).toHaveCount(0);
    // The key never lands in localStorage / DOM text / a saved project.
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(fakeKey);
    expect(await page.locator('body').innerText()).not.toContain(fakeKey);
    expect(await page.evaluate(() => sessionStorage.getItem('hd2-design-ai-session'))).toContain(fakeKey);
    await dialog.getByTestId('settings-close').click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('home-key-hint')).toHaveCount(0);

    // Clear key works.
    await page.getByTestId('open-settings').click();
    await dialog.getByTestId('ai-key-clear').click();
    await expect(dialog.getByTestId('ai-key-input')).toHaveValue('');
    await expect(dialog.getByTestId('settings-key-callout')).toBeVisible();
    await dialog.getByTestId('settings-close').click();

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('example opens as an editable project and appears in recent projects', async ({ page }) => {
    const tracker = trackPage(page);
    await openHome(page);
    await page.getByTestId('example-aurora-poster').click();
    await expect(page.getByTestId('studio')).toBeVisible();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await expect(page.locator('.doc-name')).toHaveValue('AURORA 퍼퓸 포스터');
    await expect(page.locator('[data-testid="edit-drawer"]')).toHaveCount(0);

    const names = await layerNames(page);
    expect(names).toContain('제목');
    expect(names).toContain('배경 아트');
    expect(names.length).toBe(8);
    await saveShot(page, 'u01-example-studio-1440x900.png');

    await page.getByTestId('home-button').click();
    await expect(page.getByTestId('home-screen')).toBeVisible();
    const recent = page.locator('[data-testid="recent-card"]');
    await expect(recent).toHaveCount(1);
    await expect(recent.first()).toContainText('AURORA 퍼퓸 포스터');
    await page.waitForTimeout(1200);
    await saveShot(page, 'u01-home-recent-1440x900.png');

    // Reopen from recent projects.
    await recent.first().click();
    await expect(page.getByTestId('studio')).toBeVisible();
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1080');
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', '1350');

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
