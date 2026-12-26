import { expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// Evidence output folder: PK27_OUT wins; otherwise the automation workspace when present
// (this sandbox), else a writable folder inside the project so CI / local runs work anywhere.
function resolveOutDir(): string {
  if (process.env.PK27_OUT && process.env.PK27_OUT.trim()) return process.env.PK27_OUT.trim();
  if (fs.existsSync('/workspace/work')) return '/workspace/work/pk27-r10-0002-rev02-evidence';
  return path.resolve(process.cwd(), '.qa-evidence');
}
export const OUT_DIR = resolveOutDir();
export const SCREEN_DIR = path.join(OUT_DIR, 'screenshots');
export const EXPORT_DIR = path.join(OUT_DIR, 'exports');
export const FIXTURE_DIR = path.resolve(process.cwd(), 'tests/fixtures');
export const ART_DIR = path.resolve(process.cwd(), 'src/examples/assets');

export function ensureDirs(): void {
  fs.mkdirSync(SCREEN_DIR, { recursive: true });
  fs.mkdirSync(EXPORT_DIR, { recursive: true });
}

export interface PageTracker {
  consoleErrors: string[];
  pageErrors: string[];
  requests: string[];
  externalRequests: string[];
}

export function trackPage(page: Page): PageTracker {
  const tracker: PageTracker = { consoleErrors: [], pageErrors: [], requests: [], externalRequests: [] };
  page.on('console', (message) => {
    if (message.type() === 'error') tracker.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => tracker.pageErrors.push(error.message));
  page.on('request', (request) => {
    const url = request.url();
    tracker.requests.push(url);
    if (!url.startsWith('http://127.0.0.1') && !url.startsWith('data:') && !url.startsWith('blob:')) {
      tracker.externalRequests.push(url);
    }
  });
  return tracker;
}

/** Open the app on the AI-first first screen. */
export async function openHome(page: Page): Promise<void> {
  await page.goto('/', { waitUntil: 'load' });
  await page.waitForSelector('[data-testid="home-screen"]', { timeout: 20000 });
  await page.waitForTimeout(500);
}

/** Open Settings from home (direct icon) or studio (inside the 더보기 menu). */
export async function openSettingsDialog(page: Page): Promise<void> {
  const home = await page.getByTestId('home-screen').isVisible().catch(() => false);
  if (home) {
    await page.getByTestId('open-settings').click();
  } else {
    await openHeaderDialog(page, 'open-settings');
  }
  const dialog = page.getByTestId('settings-dialog');
  await expect(dialog).toBeVisible();
}

/** Open the studio 더보기 (more) menu. */
export async function openMoreMenu(page: Page): Promise<void> {
  if (!(await page.getByTestId('more-menu').isVisible().catch(() => false))) {
    await page.getByTestId('open-more').click();
  }
  await expect(page.getByTestId('more-menu')).toBeVisible();
}

/** Studio dialogs (agent / campaign / resize / projects / settings) live in the 더보기 menu (REV04). */
export async function openHeaderDialog(
  page: Page,
  testId: 'open-agent' | 'open-campaign' | 'open-resize' | 'open-layout-review' | 'open-projects' | 'open-settings',
): Promise<void> {
  await openMoreMenu(page);
  await page.getByTestId(testId).click();
  await expect(page.getByTestId('more-menu')).toBeHidden();
}

/** REV04: the AI chat panel opens on demand from the top bar. */
export async function ensureChatPanel(page: Page): Promise<void> {
  if (!(await page.getByTestId('chat-panel').isVisible().catch(() => false))) {
    await page.getByTestId('toggle-chat').click();
  }
  await expect(page.getByTestId('chat-panel')).toBeVisible();
}

/** Open the gallery filter popover (ratio / favorites / count). */
export async function openGalleryFilters(page: Page): Promise<void> {
  if (!(await page.getByTestId('gallery-filter-panel').isVisible().catch(() => false))) {
    await page.getByTestId('open-filters').click();
  }
  await expect(page.getByTestId('gallery-filter-panel')).toBeVisible();
}

export async function closeGalleryFilters(page: Page): Promise<void> {
  if (await page.getByTestId('gallery-filter-panel').isVisible().catch(() => false)) {
    await page.getByTestId('close-filters').click();
  }
  await expect(page.getByTestId('gallery-filter-panel')).toHaveCount(0);
}

/** Open the ＋ element popover in the studio top bar. */
export async function openAddMenu(page: Page): Promise<void> {
  if (!(await page.getByTestId('add-popover').isVisible().catch(() => false))) {
    await page.getByTestId('open-add').click();
  }
  await expect(page.getByTestId('add-popover')).toBeVisible();
}

/** Open the page ＋ menu (new page ratio lives inside). */
export async function openPageAddMenu(page: Page): Promise<void> {
  if (!(await page.getByTestId('page-add-menu').isVisible().catch(() => false))) {
    await page.getByTestId('page-add').click();
  }
  await expect(page.getByTestId('page-add-menu')).toBeVisible();
}

/** Open the multi-page menu (rename / duplicate / order / delete). */
export async function openPageMenu(page: Page): Promise<void> {
  if (!(await page.getByTestId('page-menu-pop').isVisible().catch(() => false))) {
    await page.getByTestId('page-menu').click();
  }
  await expect(page.getByTestId('page-menu-pop')).toBeVisible();
}

/** REV04: card tools (favorite / preview) are revealed on hover/focus. */
export async function hoverCard(page: Page, templateId: string): Promise<void> {
  const card = page.getByTestId(`template-${templateId}`);
  await card.scrollIntoViewIfNeeded();
  await card.hover();
  await page.waitForTimeout(120);
}

/** Enter a Gemini BYOK key through the separate settings dialog. */
export async function setApiKey(page: Page, key: string): Promise<void> {
  await openSettingsDialog(page);
  const dialog = page.getByTestId('settings-dialog');
  await dialog.getByTestId('ai-key-input').fill(key);
  await dialog.getByTestId('settings-close').click();
  await expect(dialog).toBeHidden();
}

export async function readIdbAsset(page: Page, assetId: string): Promise<any | null> {
  return page.evaluate(async (id) => {
    const db: IDBDatabase = await new Promise((resolve, reject) => {
      const req = indexedDB.open('hd2-design-studio', 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const row: any = await new Promise((resolve, reject) => {
      const tx = db.transaction('assets', 'readonly');
      const req = tx.objectStore('assets').get(id);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return row ? { id: row.id, mime: row.mime, name: row.name, width: row.width, height: row.height, dataUrlPrefix: String(row.dataUrl).slice(0, 40), bytes: String(row.dataUrl).length } : null;
  }, assetId);
}

/** Open a template from the home gallery and wait for the studio canvas. */
export async function openExample(page: Page, templateId: string): Promise<void> {
  await openHome(page);
  await page.getByTestId(`template-${templateId}`).click();
  await page.waitForSelector('[data-testid="studio"] [data-testid="canvas-host"] .canvas-container', { timeout: 25000 });
  await page.waitForTimeout(700);
}

/** Scroll the home scroller from top to bottom so lazy-loading thumbnails decode. */
export async function scrollHomeThrough(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const el = document.querySelector('.home') as HTMLElement | null;
    if (!el) return;
    for (let y = 0; y <= el.scrollHeight; y += 500) {
      el.scrollTop = y;
      await new Promise((r) => setTimeout(r, 90));
    }
    el.scrollTop = 0;
    await new Promise((r) => setTimeout(r, 600));
  });
}

/** Click a point given in artboard scene coordinates on the live Fabric canvas. */
export async function clickScene(page: Page, sx: number, sy: number): Promise<void> {
  const box = await canvasBox(page);
  const zoom = await activeZoom(page);
  await page.mouse.click(box.x + sx * zoom, box.y + sy * zoom);
  await page.waitForTimeout(450);
}

export async function openEditTab(page: Page, tab: 'layers' | 'props' | 'brand' | 'tokens' | 'assets'): Promise<void> {
  if (!(await page.getByTestId('edit-drawer').isVisible().catch(() => false))) {
    await page.getByTestId('edit-toggle').click();
  }
  await page.getByTestId(`tab-${tab}`).click();
}

export async function layerNames(page: Page): Promise<string[]> {
  await openEditTab(page, 'layers');
  return page
    .locator('[data-testid="layer-row"]')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-layer-name') || ''));
}

export async function selectLayerByName(page: Page, name: string): Promise<void> {
  await openEditTab(page, 'layers');
  const row = page.locator(`[data-testid="layer-row"][data-layer-name="${name}"]`);
  await row.locator('.layer-main').click();
}

export async function activeZoom(page: Page): Promise<number> {
  const text = (await page.getByTestId('zoom-value').textContent()) || '100%';
  return parseInt(text, 10) / 100;
}

export async function canvasBox(page: Page) {
  const box = await page.locator('[data-testid="canvas-host"] .canvas-container').boundingBox();
  if (!box) throw new Error('canvas box not found');
  return box;
}

/** Convert artboard scene coordinates to viewport pixels using the current zoom. */
export async function sceneToClient(page: Page, sx: number, sy: number) {
  const box = await canvasBox(page);
  const zoom = await activeZoom(page);
  return { x: box.x + sx * zoom, y: box.y + sy * zoom };
}

export async function dragOnCanvas(page: Page, from: { x: number; y: number }, dx: number, dy: number): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + dx / 2, from.y + dy / 2, { steps: 4 });
  await page.mouse.move(from.x + dx, from.y + dy, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(400);
}

export async function downloadTo(
  page: Page,
  action: () => Promise<void>,
  filename: string,
): Promise<{ path: string; suggested: string }> {
  ensureDirs();
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), action()]);
  const target = path.join(EXPORT_DIR, filename);
  await download.saveAs(target);
  return { path: target, suggested: download.suggestedFilename() };
}

export async function saveShot(page: Page, filename: string): Promise<string> {
  ensureDirs();
  const target = path.join(SCREEN_DIR, filename);
  await page.screenshot({ path: target, fullPage: false });
  return target;
}

export async function waitSaved(page: Page): Promise<void> {
  await expect(page.getByTestId('save-state')).toHaveText('저장됨', { timeout: 15000 });
}

/** Import a .hd2design.json package through the settings dialog (REV01: import lives in Settings). */
export async function importPackageViaSettings(page: Page, filePath: string): Promise<void> {
  await openSettingsDialog(page);
  const dialog = page.getByTestId('settings-dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByTestId('settings-package-input').setInputFiles(filePath);
}

export function readPngSize(buffer: Buffer): { width: number; height: number } {
  if (buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('not a PNG signature');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

/** Read a document out of the browser's IndexedDB (projects store) for verification. */
export async function readIdbProjects(page: Page): Promise<Array<{ id: string; name: string; doc: any }>> {
  return page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((resolve, reject) => {
      const req = indexedDB.open('hd2-design-studio', 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const rows: Array<{ id: string; name: string; doc: any }> = await new Promise((resolve, reject) => {
      const tx = db.transaction('projects', 'readonly');
      const req = tx.objectStore('projects').getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows;
  });
}

/** Read every key/value pair from the app's IndexedDB kv store (chat persistence, secrets check). */
export async function readIdbKv(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((resolve, reject) => {
      const req = indexedDB.open('hd2-design-studio', 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const rows: Array<{ key: string; value: unknown }> = await new Promise((resolve, reject) => {
      const tx = db.transaction('kv', 'readonly');
      const req = tx.objectStore('kv').getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    const out: Record<string, unknown> = {};
    for (const row of rows) out[row.key] = row.value;
    return out;
  });
}
