import { expect, test, type Page } from '@playwright/test';
import { openEditTab, openHome, trackPage } from './helpers';

/**
 * REV05 — UI finishing guards.
 * Locks in the fixes observed on real Chrome captures:
 *  · mobile prompt placeholder is short + single-line, field auto-grows then scrolls
 *  · card favorite/preview actions live in the caption row (never over artwork/titles)
 *  · PC home is a balanced editorial grid with 4+ artworks cleanly above the fold
 *  · mobile edit sheet is a compact bottom sheet (~200–240px) keeping the canvas visible,
 *    with a real handle (expand / collapse / Escape) — no dimming backdrop
 *  · no always-on truncated welcome banner in the mobile studio
 */
async function openAurora(page: Page) {
  await openHome(page);
  const card = page.getByTestId('template-aurora-poster');
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await page.waitForSelector('[data-testid="studio"] [data-testid="canvas-host"] .canvas-container', { timeout: 25000 });
  await page.waitForTimeout(700);
}

test.describe('U16 — REV05 UI finishing', () => {
  test('mobile home: short single-line placeholder, natural auto-grow, unobstructed artwork', async ({ page }) => {
    trackPage(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openHome(page);
    await page.waitForSelector('.template-card .template-media img', { timeout: 20000 });

    // placeholder fits one line (measured against the field's inner width) and the empty field is one line tall
    const ph = await page.evaluate(() => {
      const ta = document.querySelector('[data-testid="home-input"]') as HTMLTextAreaElement;
      const cs = getComputedStyle(ta);
      const c = document.createElement('canvas').getContext('2d')!;
      c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const textW = c.measureText(ta.placeholder).width;
      const avail = ta.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      return {
        text: ta.placeholder,
        textW: Math.round(textW),
        avail: Math.round(avail),
        fitsOneLine: textW <= avail,
        h: Math.round(ta.getBoundingClientRect().height),
        scrollH: ta.scrollHeight,
        clientH: ta.clientHeight,
      };
    });
    expect(ph.text.length).toBeLessThanOrEqual(16);
    expect(ph.fitsOneLine, `placeholder "${ph.text}" (${ph.textW}px vs ${ph.avail}px) must not wrap`).toBe(true);
    expect(ph.scrollH, 'placeholder is not clipped inside the field').toBeLessThanOrEqual(ph.clientH + 1);
    expect(ph.h).toBeLessThanOrEqual(44);

    // long input grows to a natural max height, then scrolls internally (no hard clip)
    const grow = await page.evaluate(async () => {
      const ta = document.querySelector('[data-testid="home-input"]') as HTMLTextAreaElement;
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
      setter.call(ta, '겨울 향수 신제품 포스터를 만들어 주세요. 미드나잇 퍼플과 골드 포인트로 우아하게, 상단에는 큰 세리프 제목과 하단에는 가격과 구매 버튼을 넣어 주세요. 길게 이어지는 설명으로 최대 높이와 내부 스크롤을 확인합니다. 한 줄 더 이어지는 긴 입력입니다. 그리고 마지막 문장입니다.');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 250));
      const cs = getComputedStyle(ta);
      const grown = Math.round(ta.getBoundingClientRect().height);
      const maxH = parseFloat(cs.maxHeight);
      const overflowY = cs.overflowY;
      const scrollH = ta.scrollHeight;
      const clientH = ta.clientHeight;
      setter.call(ta, '');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 200));
      const reset = Math.round(ta.getBoundingClientRect().height);
      return { grown, maxH, overflowY, scrollH, clientH, reset };
    });
    expect(grow.grown).toBeGreaterThan(44);
    expect(grow.grown).toBeLessThanOrEqual(grow.maxH + 1);
    expect(grow.maxH).toBeGreaterThanOrEqual(100);
    expect(grow.overflowY).toBe('auto');
    expect(grow.reset).toBeLessThanOrEqual(44);

    // card tools sit in the caption row below the thumbnail — artwork and titles stay unobstructed
    const overlap = await page.evaluate(() => {
      const wraps = [...document.querySelectorAll('.template-card-wrap')].slice(0, 8);
      return wraps.map((wrap) => {
        const tools = wrap.querySelector('.template-card-tools') as HTMLElement;
        const media = wrap.querySelector('.template-media') as HTMLElement;
        const title = wrap.querySelector('.template-info strong') as HTMLElement;
        const t = tools.getBoundingClientRect();
        const m = media.getBoundingClientRect();
        const s = title.getBoundingClientRect();
        const inter = (a: DOMRect, b: DOMRect) =>
          Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        return {
          overMedia: inter(t, m),
          overTitle: inter(t, s),
          toolsTop: Math.round(t.top),
          mediaBottom: Math.round(m.bottom),
          opacity: getComputedStyle(tools).opacity,
          buttonsInFrame: wrap.querySelectorAll('.template-frame button, .template-media button').length,
        };
      });
    });
    expect(overlap).toHaveLength(8);
    for (const o of overlap) {
      expect(o.overMedia, 'tools must not overlap the artwork').toBe(0);
      expect(o.overTitle, 'tools must not overlap the title').toBe(0);
      expect(o.toolsTop, 'tools live below the thumbnail').toBeGreaterThanOrEqual(o.mediaBottom - 1);
      expect(o.buttonsInFrame, 'no floating buttons inside the artwork frame').toBe(0);
      expect(o.opacity).toBe('1');
    }

    // the AURORA caption is fully readable and the series label is shown
    const firstTitle = page.locator('.template-card-wrap', { has: page.getByTestId('template-aurora-poster') }).locator('.template-info strong');
    await expect(firstTitle).toHaveText('AURORA 퍼퓸 포스터');
    await expect(page.locator('.template-card-wrap', { has: page.getByTestId('template-aurora-poster') }).locator('.template-series')).toHaveText('AURORA 캠페인 01');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test('PC home: balanced editorial grid — 4 uniform featured artworks + next shelf row cleanly above the fold', async ({ page }) => {
    trackPage(page);
    await openHome(page);
    await page.waitForSelector('.featured-hero .template-media img', { timeout: 20000 });
    const m = await page.evaluate(() => {
      const vh = window.innerHeight;
      const cards = [...document.querySelectorAll('.gallery-featured .template-card, .gallery-section .template-card')].map((c) => c.getBoundingClientRect());
      const featured = [...document.querySelectorAll('.gallery-featured .template-media')].map((e) => e.getBoundingClientRect());
      return {
        fullyVisible: cards.filter((r) => r.top >= 0 && r.bottom <= vh).length,
        aboveFold: cards.filter((r) => r.top < vh && r.bottom > 0).length,
        featuredHeights: featured.map((r) => Math.round(r.height)),
        featuredWidths: featured.map((r) => Math.round(r.width)),
        firstSectionTop: Math.round(document.querySelector('.gallery-section .template-card')!.getBoundingClientRect().top),
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    expect(m.aboveFold, '6+ artworks visible in the first viewport').toBeGreaterThanOrEqual(6);
    expect(m.fullyVisible, 'at least 4 featured artworks fully visible').toBeGreaterThanOrEqual(4);
    expect(m.featuredHeights).toHaveLength(4);
    expect(Math.max(...m.featuredHeights) - Math.min(...m.featuredHeights), 'featured row uses uniform thumbnail heights').toBeLessThanOrEqual(2);
    expect(m.featuredHeights[0]).toBeLessThanOrEqual(280);
    expect(m.firstSectionTop, 'next shelf starts inside the first viewport').toBeLessThan(700);
    expect(m.overflowX).toBeLessThanOrEqual(0);
  });

  test('mobile studio: compact edit sheet keeps the canvas visible, real handle toggle + Escape, no truncated welcome banner', async ({ page }) => {
    trackPage(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openAurora(page);

    // no always-on clipped template welcome banner in the mobile studio
    await expect(page.getByTestId('mobile-reply')).toHaveCount(0);
    const bottomText = await page.locator('.mobile-bottom').innerText();
    expect(bottomText).not.toContain('템플릿을 열었어요');
    await expect(page.locator('.mobile-composer [data-testid="chat-input"]')).toBeVisible();

    // select an object directly on the canvas, then open the edit panel from the top bar
    const box = await page.locator('[data-testid="canvas-host"] .canvas-container').boundingBox();
    await page.mouse.click(box!.x + box!.width * 0.3, box!.y + box!.height * 0.27);
    await page.waitForTimeout(450);
    await expect(page.getByTestId('selection-bar')).toBeVisible();
    await page.getByTestId('edit-toggle').click();
    const drawer = page.getByTestId('edit-drawer');
    await expect(drawer).toBeVisible();
    await page.waitForTimeout(350);

    const compact = await page.evaluate(() => {
      const d = document.querySelector('[data-testid="edit-drawer"]')!.getBoundingClientRect();
      const c = document.querySelector('[data-testid="canvas-host"]')!.getBoundingClientRect();
      return {
        drawerH: Math.round(d.height),
        drawerTop: Math.round(d.top),
        canvasVisibleAboveDrawer: Math.round(Math.max(0, Math.min(c.bottom, d.top) - c.top)),
        canvasH: Math.round(c.height),
        backdrop: document.querySelectorAll('.sheet-backdrop').length,
        handle: Boolean(document.querySelector('button[data-testid="edit-drawer-handle"]')),
        aria: document.querySelector('button[data-testid="edit-drawer-handle"]')?.getAttribute('aria-expanded'),
      };
    });
    expect(compact.drawerH, 'compact sheet ~200–240px').toBeGreaterThanOrEqual(190);
    expect(compact.drawerH).toBeLessThanOrEqual(260);
    expect(compact.canvasVisibleAboveDrawer, 'most of the canvas stays visible above the sheet').toBeGreaterThanOrEqual(300);
    expect(compact.canvasVisibleAboveDrawer / compact.canvasH).toBeGreaterThan(0.6);
    expect(compact.backdrop, 'no dimming backdrop covering the canvas').toBe(0);
    expect(compact.handle).toBe(true);
    expect(compact.aria).toBe('false');

    // expand via the handle
    await page.getByTestId('edit-drawer-handle').click();
    await page.waitForTimeout(400);
    const expanded = await page.evaluate(() => ({
      h: Math.round(document.querySelector('[data-testid="edit-drawer"]')!.getBoundingClientRect().height),
      aria: document.querySelector('button[data-testid="edit-drawer-handle"]')?.getAttribute('aria-expanded'),
    }));
    expect(expanded.h).toBeGreaterThanOrEqual(400);
    expect(expanded.aria).toBe('true');

    // Escape collapses back to compact, then closes the panel
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    const collapsed = await page.evaluate(() => ({
      h: Math.round(document.querySelector('[data-testid="edit-drawer"]')!.getBoundingClientRect().height),
      aria: document.querySelector('button[data-testid="edit-drawer-handle"]')?.getAttribute('aria-expanded'),
      drawer: Boolean(document.querySelector('[data-testid="edit-drawer"]')),
    }));
    expect(collapsed.drawer).toBe(true);
    expect(collapsed.aria).toBe('false');
    expect(collapsed.h).toBeLessThanOrEqual(260);

    await page.keyboard.press('Escape');
    await page.waitForTimeout(350);
    await expect(page.getByTestId('edit-drawer')).toHaveCount(0);
  });

  test('REV05 art direction: AURORA campaign series labels and diversified templates open as editable projects', async ({ page }) => {
    trackPage(page);
    await openHome(page);

    // series chip in the preview modal (amber/print preview chip) for the campaign family
    // (card tools appear on hover/focus on desktop)
    const openPreview = async (id: string) => {
      const wrap = page.locator('.template-card-wrap', { has: page.getByTestId(`template-${id}`) }).first();
      await wrap.scrollIntoViewIfNeeded();
      await wrap.hover();
      await page.waitForTimeout(150);
      await wrap.getByTestId(`template-preview-${id}`).click();
      await expect(page.getByTestId('template-preview-dialog')).toBeVisible();
    };
    await openPreview('aurora-poster');
    await expect(page.getByTestId('template-preview-dialog')).toContainText('AURORA 캠페인 01');
    await page.keyboard.press('Escape');
    await openPreview('aurora-edp-perfume-ad');
    await expect(page.getByTestId('template-preview-dialog')).toContainText('AURORA 캠페인 02');
    await page.keyboard.press('Escape');
    await openPreview('aurora-note-detail');
    await expect(page.getByTestId('template-preview-dialog')).toContainText('AURORA 캠페인 03');
    await page.keyboard.press('Escape');

    // t087 cooking thumbnail now uses a pasta photo and opens with editable layers
    const card = page.getByTestId('template-cooking-episode-thumb');
    await card.scrollIntoViewIfNeeded();
    await card.click();
    await page.waitForSelector('[data-testid="studio"] [data-testid="canvas-host"] .canvas-container', { timeout: 25000 });
    await page.waitForTimeout(500);
    await page.getByTestId('edit-toggle').click();
    await openEditTab(page, 'layers');
    const names = await page.locator('[data-testid="layer-row"]').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-layer-name') || ''));
    expect(names).toContain('파스타 사진');
    expect(names).toContain('제목');
  });
});
