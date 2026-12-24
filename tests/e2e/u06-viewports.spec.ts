import { expect, test, type Page } from '@playwright/test';
import {
  activeZoom,
  openApp,
  openTab,
  saveShot,
  sceneToClient,
  selectLayerByName,
  trackPage,
} from './helpers';

async function touchDrag(page: Page, from: { x: number; y: number }, dx: number, dy: number): Promise<void> {
  const client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: from.x, y: from.y, id: 1 }],
  });
  for (let i = 1; i <= 6; i += 1) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: from.x + (dx * i) / 6, y: from.y + (dy * i) / 6, id: 1 }],
    });
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await client.detach().catch(() => undefined);
  await page.waitForTimeout(400);
}

async function propNumber(page: Page, testId: string): Promise<number> {
  return Number(await page.getByTestId(testId).inputValue());
}

test.describe('U06 — PC 가로 · mobile 세로/가로 실제 화면 검증', () => {
  test('desktop 1440×900 — three-pane layout, theme toggle, console clean, no overflow', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop viewport project only');
    const tracker = trackPage(page);
    await openApp(page);
    await page.waitForTimeout(400);
    await saveShot(page, 'u06-desktop-1440x900.png');

    const metrics = await page.evaluate(() => {
      const header = document.querySelector('.app-header') as HTMLElement;
      const left = document.querySelector('.left-panel') as HTMLElement;
      const right = document.querySelector('.right-panel') as HTMLElement;
      const visibleButtons = [...header.querySelectorAll('button')].filter((el) => (el as HTMLElement).offsetParent !== null);
      const rows = new Set(visibleButtons.map((el) => Math.round(el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2)));
      return {
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        headerH: header.getBoundingClientRect().height,
        headerScroll: header.scrollWidth - header.clientWidth,
        headerRows: rows.size,
        leftVisible: left.getBoundingClientRect().right > 100,
        rightVisible: right.getBoundingClientRect().left < window.innerWidth - 100,
        iconLabels: visibleButtons.map((b) => b.getAttribute('aria-label') || b.getAttribute('title') || ''),
      };
    });
    expect(metrics.overflowX).toBeLessThanOrEqual(0);
    expect(metrics.headerH).toBeLessThanOrEqual(60);
    expect(metrics.headerScroll).toBeLessThanOrEqual(1);
    expect(metrics.headerRows).toBe(1);
    expect(metrics.leftVisible).toBe(true);
    expect(metrics.rightVisible).toBe(true);
    // every header action has an accessible name (icon-only buttons)
    expect(metrics.iconLabels.filter((l) => !l).length).toBe(0);
    expect(metrics.iconLabels.length).toBeGreaterThanOrEqual(6);

    // selection view
    await selectLayerByName(page, '제목');
    await openTab(page, 'props');
    await page.waitForTimeout(350);
    await saveShot(page, 'u06-desktop-selection-1440x900.png');

    // HD2Lab shared light/dark slide toggle
    const toggle = page.getByRole('switch', { name: '다크 모드' });
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toContain('dark');
    expect(await page.locator('meta[name="theme-color"]').getAttribute('content')).toBe('#0B1020');
    expect(await page.evaluate(() => localStorage.getItem('hd2-theme'))).toBe('dark');
    await page.waitForTimeout(300);
    await saveShot(page, 'u06-desktop-dark-1440x900.png');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await openTab(page, 'ai');
    await page.waitForTimeout(250);
    await saveShot(page, 'u06-desktop-ai-panel-1440x900.png');

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('mobile portrait 390×844 + landscape 844×390 — drawers, touch drag/resize, one-line header, no overflow', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'mobile viewport project only');
    test.setTimeout(240000);
    const tracker = trackPage(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page);
    await page.waitForTimeout(400);
    await saveShot(page, 'u06-mobile-portrait-390x844.png');

    const layout = async () =>
      page.evaluate(() => {
        const header = document.querySelector('.app-header') as HTMLElement;
        const visible = [...header.querySelectorAll('button, input')].filter((el) => (el as HTMLElement).offsetParent !== null);
        const rows = new Set(visible.map((el) => Math.round(el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2)));
        return {
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          headerH: header.getBoundingClientRect().height,
          headerScroll: header.scrollWidth - header.clientWidth,
          headerRows: rows.size,
        };
      });

    let m = await layout();
    expect(m.overflowX).toBeLessThanOrEqual(0);
    expect(m.headerH).toBeLessThanOrEqual(56);
    expect(m.headerScroll).toBeLessThanOrEqual(1);
    expect(m.headerRows).toBe(1);

    const layerCount = async () => Number(await page.locator('[data-testid="tab-layers"] em').innerText());

    // left drawer: add text, drawer closes by itself
    expect(await layerCount()).toBe(5);
    await page.getByTestId('toggle-left').tap();
    await expect(page.locator('.left-panel')).toHaveClass(/is-open/);
    await page.waitForTimeout(320);
    await saveShot(page, 'u06-mobile-portrait-drawer-390x844.png');
    await page.getByTestId('add-text').tap();
    await expect.poll(layerCount).toBe(6);
    await expect(page.locator('.left-panel')).not.toHaveClass(/is-open/);

    // right bottom sheet opens automatically after adding a layer
    await expect(page.locator('.right-panel')).toHaveClass(/is-open/);
    await page.getByTestId('text-content').fill('모바일에서 편집');
    await expect(page.getByTestId('text-content')).toHaveValue('모바일에서 편집');
    await page.waitForTimeout(300);
    await saveShot(page, 'u06-mobile-portrait-sheet-390x844.png');

    // touch drag the selected text on the canvas
    const tx = await propNumber(page, 'prop-x');
    const ty = await propNumber(page, 'prop-y');
    const tw = await propNumber(page, 'prop-w');
    const th = await propNumber(page, 'prop-h');
    await page.locator('.right-close').tap();
    await expect(page.locator('.right-panel')).not.toHaveClass(/is-open/);
    await page.waitForTimeout(300);
    const zoom = await activeZoom(page);
    const textCenter = await sceneToClient(page, tx + tw / 2, ty + th / 2);
    await touchDrag(page, textCenter, 34, 22);
    await page.getByTestId('toggle-right').tap();
    await openTab(page, 'props');
    await expect(page.getByTestId('props-layer')).toBeVisible();
    const tx2 = await propNumber(page, 'prop-x');
    const ty2 = await propNumber(page, 'prop-y');
    expect(Math.abs(tx2 - (tx + 34 / zoom))).toBeLessThan(14);
    expect(Math.abs(ty2 - (ty + 22 / zoom))).toBeLessThan(14);
    await page.locator('.right-close').tap();

    // add a rectangle from the left drawer and touch-resize it with the corner handle
    await page.getByTestId('toggle-left').tap();
    await page.getByTestId('add-rect').tap();
    await expect(page.getByTestId('props-layer')).toBeVisible();
    const rx = await propNumber(page, 'prop-x');
    const ry = await propNumber(page, 'prop-y');
    const rw = await propNumber(page, 'prop-w');
    const rh = await propNumber(page, 'prop-h');
    await page.locator('.right-close').tap();
    await page.waitForTimeout(300);
    const corner = await sceneToClient(page, rx + rw, ry + rh);
    await touchDrag(page, corner, 26, 20);
    await page.getByTestId('toggle-right').tap();
    await openTab(page, 'props');
    const rw2 = await propNumber(page, 'prop-w');
    const rh2 = await propNumber(page, 'prop-h');
    // the corner handle drag resizes the selected shape on touch
    expect(rw2).toBeGreaterThan(rw + 20);
    expect(rh2).toBeGreaterThan(rh + 10);
    await page.locator('.right-close').tap();
    await page.waitForTimeout(300);
    await saveShot(page, 'u06-mobile-portrait-edited-390x844.png');

    // landscape 844×390
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(700);
    m = await layout();
    expect(m.overflowX).toBeLessThanOrEqual(0);
    expect(m.headerScroll).toBeLessThanOrEqual(1);
    expect(m.headerRows).toBe(1);
    await saveShot(page, 'u06-mobile-landscape-844x390.png');

    // drawer still reachable in landscape
    await page.getByTestId('toggle-left').tap();
    await expect(page.locator('.left-panel')).toHaveClass(/is-open/);
    await page.waitForTimeout(300);
    await saveShot(page, 'u06-mobile-landscape-drawer-844x390.png');
    await page.locator('.panel-backdrop').tap({ position: { x: 700, y: 150 } });
    await expect(page.locator('.left-panel')).not.toHaveClass(/is-open/);

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
