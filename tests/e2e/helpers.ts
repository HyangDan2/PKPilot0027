import { expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// Evidence output folder: PK27_OUT wins; otherwise the automation workspace when present
// (this sandbox), else a writable folder inside the project so CI / local runs work anywhere.
function resolveOutDir(): string {
  if (process.env.PK27_OUT && process.env.PK27_OUT.trim()) return process.env.PK27_OUT.trim();
  if (fs.existsSync('/workspace/work')) return '/workspace/work/pkpilot0027';
  return path.resolve(process.cwd(), '.qa-evidence');
}
export const OUT_DIR = resolveOutDir();
export const SCREEN_DIR = path.join(OUT_DIR, 'screenshots');
export const EXPORT_DIR = path.join(OUT_DIR, 'exports');
export const FIXTURE_DIR = path.resolve(process.cwd(), 'tests/fixtures');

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

export async function openApp(page: Page): Promise<void> {
  await page.goto('/', { waitUntil: 'load' });
  await page.waitForSelector('[data-testid="canvas-host"] .canvas-container', { timeout: 20000 });
  await expect(page.locator('[data-testid="layer-row"]').first()).toBeAttached({ timeout: 20000 }).catch(() => undefined);
  await page.waitForTimeout(700);
}

export async function openTab(page: Page, tab: 'props' | 'layers' | 'brand' | 'ai'): Promise<void> {
  await page.getByTestId(`tab-${tab}`).click();
}

export async function layerNames(page: Page): Promise<string[]> {
  await openTab(page, 'layers');
  return page
    .locator('[data-testid="layer-row"]')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-layer-name') || ''));
}

export async function selectLayerByName(page: Page, name: string): Promise<void> {
  await openTab(page, 'layers');
  const row = page.locator(`[data-testid="layer-row"][data-layer-name="${name}"]`);
  await row.locator('.layer-main').click();
}

export async function selectLayerByIndex(page: Page, indexFromTop: number): Promise<void> {
  await openTab(page, 'layers');
  await page.locator('[data-testid="layer-row"] .layer-main').nth(indexFromTop).click();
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
  await page.waitForTimeout(350);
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

export function readPngSize(buffer: Buffer): { width: number; height: number } {
  if (buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('not a PNG signature');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}
