import { expect, test } from '@playwright/test';
import { layerNames, openHome, saveShot, scrollHomeThrough, trackPage } from './helpers';

test.describe('U01 — gallery-first home (PC)', () => {
  test('first screen is one prompt line + the real 145-template gallery (12 shelves + campaign series) with featured showcase, filters and search', async ({ page }) => {
    const tracker = trackPage(page);
    await openHome(page);
    await page.waitForSelector('.featured-hero .template-media img', { timeout: 20000 });

    // The first screen is the AI prompt — never an empty canvas, settings form or dev mock UI.
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await expect(page.locator('.home-title')).toHaveText('무엇을 만들까요?');
    await expect(page.getByTestId('home-input')).toBeVisible();
    await expect(page.getByTestId('home-attach')).toBeVisible();
    await expect(page.locator('.ratio-chip')).toHaveCount(0);
    await expect(page.getByTestId('home-key-hint')).toHaveCount(0);
    await expect(page.locator('[data-testid="canvas-host"], [data-testid="studio"], [data-testid="settings-dialog"]')).toHaveCount(0);

    // Gallery structure: 4 curated featured + 12 shelves + 2 grouped campaign series (AURORA, KŌRI)
    // = 145 unique designs (R1.0 24 + R1.1–R3.0 100 + REV06 21 incl. 8 multi-page decks)
    await expect(page.locator('.gallery-featured .template-card')).toHaveCount(4);
    await expect(page.locator('.gallery-section')).toHaveCount(12);
    await expect(page.locator('.template-grid .template-card')).toHaveCount(145);
    await expect(page.locator('.gallery-section .template-grid')).toHaveCount(12);
    // campaign series are grouped once (never repeated on their shelves): 139 shelf cards + 6 series cards
    await expect(page.getByTestId('gallery-series')).toBeVisible();
    await expect(page.locator('[data-testid="series-aurora"] .template-card')).toHaveCount(3);
    await expect(page.locator('[data-testid="series-kori"] .template-card')).toHaveCount(3);
    const shelfCounts: Record<string, number> = {
      sns: 13, story: 12, poster: 13, product: 12, banner: 12, menu: 10,
      detail: 12, thumb: 10, cover: 12, invite: 13, brand: 12, presentation: 8,
    };
    for (const [cat, count] of Object.entries(shelfCounts)) {
      await expect(page.locator(`[data-testid="gallery-section-${cat}"] .template-card`)).toHaveCount(count);
    }
    // every card on screen is a distinct template (145 unique test ids)
    const ids = await page.locator('.template-grid .template-card').evaluateAll((els) => els.map((e) => e.getAttribute('data-template-id')));
    expect(new Set(ids).size).toBe(145);

    // Featured showcase is above the fold on 1440×900 — the whole uniform row of 4 artworks is fully visible.
    const fold = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.gallery-featured .template-card')].map((c) => c.getBoundingClientRect());
      const hero = document.querySelector('.featured-hero .template-media') as HTMLElement;
      const r = hero.getBoundingClientRect();
      return {
        top: r.top,
        h: r.height,
        vh: window.innerHeight,
        fullyVisible: cards.filter((c) => c.top >= 0 && c.bottom <= window.innerHeight).length,
      };
    });
    expect(fold.top).toBeLessThan(fold.vh - 250);
    expect(fold.h).toBeGreaterThanOrEqual(200);
    expect(fold.fullyVisible, 'all 4 featured artworks fit in the first viewport').toBe(4);

    // no dev-tool jargon / metric counters in visible copy
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/Mock|BYOK|API key|프롬프트|레이어|토큰|Gemini/i);
    expect(bodyText).not.toMatch(/\d+\s*개\s*(템플릿|시안|디자인)/);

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

    // True aspect ratios are preserved in the gallery (no destructive crop): each card's media box
    // matches its template's declared artboard ratio.
    const ratios = await page.evaluate(() => {
      const out: Record<string, number[]> = {};
      for (const section of [...document.querySelectorAll('.gallery-section')]) {
        const cat = section.getAttribute('data-testid');
        const card = section.querySelector('.template-media') as HTMLElement;
        const r = card.getBoundingClientRect();
        out[cat!] = [Math.round((r.width / r.height) * 1000) / 1000];
      }
      return out;
    });
    expect(ratios['gallery-section-sns'][0]).toBeCloseTo(1, 2);
    expect(ratios['gallery-section-poster'][0]).toBeCloseTo(0.8, 2);
    expect(ratios['gallery-section-product'][0]).toBeCloseTo(0.8, 2);
    expect(ratios['gallery-section-banner'][0]).toBeCloseTo(16 / 9, 2);
    expect(ratios['gallery-section-cover'][0]).toBeCloseTo(16 / 9, 2);
    expect(ratios['gallery-section-presentation'][0]).toBeCloseTo(16 / 9, 2);
    expect(ratios['gallery-section-invite'][0]).toBeCloseTo(0.8, 2);

    // Thumbnails are lazy-loaded compressed bundles and decode to real images once scrolled into view.
    await scrollHomeThrough(page);
    const imgs = await page.locator('.template-media img').evaluateAll((els) =>
      els.map((i) => ({ ok: (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0, lazy: i.getAttribute('loading') })),
    );
    expect(imgs.length).toBe(149); // 4 featured + 145 grid cards
    expect(imgs.every((x) => x.ok)).toBe(true);
    expect(imgs.every((x) => x.lazy === 'lazy')).toBe(true);
    await saveShot(page, 'u01-home-1440x900.png');

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('category filters + search narrow the gallery and show a calm empty state', async ({ page }) => {
    const tracker = trackPage(page);
    await openHome(page);
    await page.waitForSelector('.featured-hero .template-media img', { timeout: 20000 });

    // shelf filter: only that category's 4 cards, featured strip hidden
    await page.getByTestId('filter-poster').click();
    await expect(page.locator('.gallery-section')).toHaveCount(1);
    await expect(page.locator('[data-testid="gallery-section-poster"] .template-card')).toHaveCount(15);
    await expect(page.locator('.gallery-featured')).toHaveCount(0);
    await page.waitForTimeout(500);
    await saveShot(page, 'u01-gallery-filter-poster-1440x900.png');

    await page.getByTestId('filter-all').click();
    await expect(page.locator('.template-grid .template-card')).toHaveCount(145);

    // Korean keyword search across shelves (R1.0 + R1.1–R3.0 templates)
    await page.getByTestId('template-search').fill('카페');
    await expect(page.getByTestId('template-morning-brew-sns')).toBeVisible();
    expect(await page.locator('.template-grid .template-card').count()).toBeGreaterThanOrEqual(3);
    await expect(page.getByTestId('template-brew-drink-menu')).toBeVisible();
    await page.waitForTimeout(400);
    await saveShot(page, 'u01-gallery-search-cafe-1440x900.png');

    await page.getByTestId('template-search').fill('럭셔리');
    await expect(page.locator('.template-grid .template-card')).toHaveCount(4);
    await expect(page.getByTestId('template-aurora-poster')).toBeVisible();
    await expect(page.getByTestId('template-serum-ad')).toBeVisible();
    await expect(page.getByTestId('template-aura-story-launch')).toBeVisible();

    // search + shelf filter combine
    await page.getByTestId('filter-banner').click();
    await expect(page.locator('.template-grid .template-card')).toHaveCount(0);
    await expect(page.getByTestId('gallery-empty')).toBeVisible();
    await page.waitForTimeout(300);
    await saveShot(page, 'u01-gallery-empty-1440x900.png');
    await page.getByRole('button', { name: '전체 템플릿 보기' }).click();
    await expect(page.getByTestId('template-search')).toHaveValue('');
    await expect(page.locator('.template-grid .template-card')).toHaveCount(145);

    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('technical settings live in a separate settings dialog — no Mock control, key kept local', async ({ page }) => {
    const tracker = trackPage(page);
    await openHome(page);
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

    await page.getByTestId('open-settings').click();
    await dialog.getByTestId('ai-key-clear').click();
    await expect(dialog.getByTestId('ai-key-input')).toHaveValue('');
    await expect(dialog.getByTestId('settings-key-callout')).toBeVisible();
    await dialog.getByTestId('settings-close').click();

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('clicking a template opens a fresh editable copy and appears in recent projects', async ({ page }) => {
    const tracker = trackPage(page);
    await openHome(page);
    await page.getByTestId('featured-aurora-poster').click();
    await expect(page.getByTestId('studio')).toBeVisible();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await expect(page.locator('.doc-name')).toHaveValue('AURORA 퍼퓸 포스터');
    await expect(page.locator('[data-testid="edit-drawer"]')).toHaveCount(0);
    // REV04: the AI chat panel no longer occupies the canvas by default
    await expect(page.locator('[data-testid="chat-panel"]')).toHaveCount(0);

    const names = await layerNames(page);
    expect(names).toContain('제목');
    expect(names).toContain('배경 아트');
    expect(names.length).toBe(10); // REV07: scrim box removed → 10 editable layers
    await page.getByTestId('close-edit').click();
    await saveShot(page, 'u01-template-studio-1440x900.png');

    await page.getByTestId('home-button').click();
    await expect(page.getByTestId('home-screen')).toBeVisible();
    const recent = page.locator('[data-testid="recent-card"]');
    await expect(recent).toHaveCount(1);
    await expect(recent.first()).toContainText('AURORA 퍼퓸 포스터');
    await page.waitForTimeout(1000);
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
