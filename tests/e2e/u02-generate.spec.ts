import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import { installGeminiMock } from './geminiMock';
import {
  FIXTURE_DIR,
  downloadTo,
  layerNames,
  openHome,
  readIdbAsset,
  readIdbProjects,
  readPngSize,
  saveShot,
  setApiKey,
  trackPage,
} from './helpers';
import path from 'node:path';

const FAKE_KEY = ['AIza', 'E2E', 'MOCK', 'TRANSPORT', 'KEY'].join('_');

const SCENARIOS = [
  {
    id: 'poster',
    prompt: '겨울 향수 신제품 포스터를 우아하게 만들어줘',
    ratio: 'portrait',
    ratioLabel: '4:5',
    w: 1080,
    h: 1350,
    aspect: '4:5',
    expectText: 'AURORA',
    expectLayers: ['제목', '부제', '배경 아트', 'CTA 문구'],
    withReference: true,
  },
  {
    id: 'sns-ad',
    prompt: '신제품 출시를 알리는 인스타그램 커피 광고를 만들어줘',
    ratio: 'square',
    ratioLabel: '1:1',
    w: 1080,
    h: 1080,
    aspect: '1:1',
    expectText: '오늘의 첫 커피',
    expectLayers: ['제목', '부제', '배경 아트', 'CTA 문구'],
    withReference: false,
  },
  {
    id: 'product-banner',
    prompt: '무선 이어폰 신제품 배너를 강렬하게 만들어줘',
    ratio: 'wide',
    ratioLabel: '16:9',
    w: 1600,
    h: 900,
    aspect: '16:9',
    expectText: 'NOVA BUDS',
    expectLayers: ['제목', '부제', '배경 아트', 'CTA 문구'],
    withReference: false,
  },
] as const;

for (const sc of SCENARIOS) {
  test(`U02 — ${sc.id}: prompt → drafts with real generated image layers → pick → studio (${sc.ratioLabel})`, async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    const mock = await installGeminiMock(page);
    await openHome(page);
    await setApiKey(page, FAKE_KEY);

    // ratio + optional reference attachment + prompt
    await page.getByTestId(`ratio-${sc.ratio}`).click();
    await expect(page.getByTestId(`ratio-${sc.ratio}`)).toHaveAttribute('aria-pressed', 'true');
    if (sc.withReference) {
      await page.getByTestId('home-attach-input').setInputFiles(path.join(FIXTURE_DIR, 'photo-240x120.png'));
      await expect(page.getByTestId('home-attachment')).toContainText('photo-240x120.png');
    }
    await page.getByTestId('home-input').fill(sc.prompt);
    await page.getByTestId('home-send').click();

    // session transcript shows the user message, a pending assistant reply, then draft cards
    await expect(page.getByTestId('home-session')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('[data-testid="chat-message"][data-role="user"]')).toContainText(sc.prompt);
    await expect(page.getByTestId('draft-card').first()).toBeVisible({ timeout: 45000 });
    const cards = page.getByTestId('draft-card');
    expect(await cards.count()).toBeGreaterThanOrEqual(2);

    // every draft has a real rendered preview image
    const previewOk = await page.locator('.draft-preview img').evaluateAll((imgs) =>
      imgs.map((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 100),
    );
    expect(previewOk.length).toBeGreaterThanOrEqual(2);
    expect(previewOk.every(Boolean)).toBe(true);
    await expect(page.getByTestId('chat-assistant-text').first()).not.toBeEmpty();
    await page.waitForTimeout(400);
    await saveShot(page, `u02-${sc.id}-drafts-1440x900.png`);

    // transport contract: key only in x-goog-api-key header (never URL), documented bodies
    expect(mock.textRequests.length).toBeGreaterThanOrEqual(1);
    const textReq = mock.textRequests[0];
    expect(textReq.url).toContain('/models/gemini-3.8-flash:generateContent');
    expect(textReq.url).not.toContain(FAKE_KEY);
    expect(textReq.headers['x-goog-api-key']).toBe(FAKE_KEY);
    expect(textReq.body.generationConfig.responseMimeType).toBe('application/json');
    expect(textReq.user).toContain(sc.prompt);
    expect(textReq.user).toContain(`${sc.w} × ${sc.h} px`);
    if (sc.withReference) {
      expect(textReq.body.contents[0].parts.some((p: any) => p.inlineData?.mimeType === 'image/png')).toBe(true);
      expect(textReq.user).toContain('참고 이미지: 첨부됨');
    } else {
      expect(textReq.body.contents[0].parts.every((p: any) => !p.inlineData)).toBe(true);
    }

    expect(mock.imageRequests.length).toBeGreaterThanOrEqual(1);
    const imgReq = mock.imageRequests[0];
    expect(imgReq.url).toContain('/models/gemini-3.1-flash-image:generateContent');
    expect(imgReq.headers['x-goog-api-key']).toBe(FAKE_KEY);
    expect(imgReq.body.generationConfig.responseModalities).toEqual(['TEXT', 'IMAGE']);
    expect(imgReq.body.generationConfig.imageConfig.aspectRatio).toBe(sc.aspect);
    expect(imgReq.prompt).toContain('Do NOT render any text');

    // pick the first draft → studio opens with that design
    const firstLabel = await cards.first().getAttribute('data-draft-label');
    await cards.first().getByTestId('draft-apply').click();
    await expect(page.getByTestId('studio')).toBeVisible();
    await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', String(sc.w));
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', String(sc.h));
    await expect(page.locator('.doc-name')).toHaveValue(firstLabel!);
    await page.waitForTimeout(900);
    await saveShot(page, `u02-${sc.id}-studio-1440x900.png`);

    // edit drawer stays closed until requested; layers are editable text/shape/image
    await expect(page.locator('[data-testid="edit-drawer"]')).toHaveCount(0);
    const names = await layerNames(page);
    for (const expected of sc.expectLayers) {
      expect(names).toContain(expected);
    }
    expect(names.length).toBeGreaterThanOrEqual(8);

    // persisted document: text + shape + REAL image layer (assetId set, asset stored as raster)
    const projects = await readIdbProjects(page);
    const current = projects.find((p) => p.name)!.doc;
    expect(current.artboard.width).toBe(sc.w);
    expect(current.artboard.height).toBe(sc.h);
    const types = new Set(current.layers.map((l: any) => l.type));
    expect(types.has('text')).toBe(true);
    expect(types.has('shape')).toBe(true);
    expect(types.has('image')).toBe(true);
    expect(current.layers.some((l: any) => l.type === 'text' && l.text.includes(sc.expectText))).toBe(true);
    const imageLayers = current.layers.filter((l: any) => l.type === 'image');
    expect(imageLayers.length).toBeGreaterThanOrEqual(1);
    for (const img of imageLayers) {
      expect(img.assetId).toBeTruthy();
      const asset = await readIdbAsset(page, img.assetId);
      expect(asset).not.toBeNull();
      expect(asset!.mime).toMatch(/^image\/(jpeg|png)$/);
      expect(asset!.dataUrlPrefix).toMatch(/^data:image\/(jpeg|png);base64,/);
      expect(asset!.width).toBeGreaterThan(100);
    }

    // zoom / fit controls are present; the design is rendered on canvas
    await expect(page.getByTestId('zoom-value')).toBeVisible();

    // representative artifact: one-click PNG download (2x) of the complete design
    await page.getByTestId('open-export').click();
    const png = await downloadTo(page, () => page.getByTestId('export-png').click(), `u02-${sc.id}.png`);
    const pngSize = readPngSize(fs.readFileSync(png.path));
    expect(pngSize).toEqual({ width: sc.w * 2, height: sc.h * 2 });
    expect(fs.statSync(png.path).size).toBeGreaterThan(30000);

    expect(tracker.externalRequests.filter((u) => !u.startsWith('https://generativelanguage.googleapis.com'))).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });
}
