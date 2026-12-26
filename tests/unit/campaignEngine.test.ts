import { describe, expect, it, vi } from 'vitest';
import { generateCampaignSet, generateDesigns } from '../../src/ai/engine';
import { dataUrlFor } from './assetFixtures';

const pngB64 = (seed = 'x') => dataUrlFor('image/png', seed).split(',')[1];

interface CampaignPageSpec {
  ratio: string;
  w: number;
  h: number;
  assetKeys?: string[];
}

function pageSpec({ ratio, w, h, assetKeys = ['backdrop', 'product'] }: CampaignPageSpec) {
  const layers: Record<string, unknown>[] = [];
  const [key1, key2] = assetKeys;
  layers.push({ type: 'image', name: '배경', assetKey: key1, x: 0, y: 0, width: w, height: h, focus: { x: 0.5, y: 0.5 }, zoom: 1 });
  layers.push({ type: 'shape', shape: 'rect', name: '스크림', x: 0, y: 0, width: w, height: Math.round(h * 0.5), fill: '#140D24', opacity: 0.9 });
  if (key2) {
    const prod = ratio === '16:9' ? [w - 520, 200, 420, 520] : [w - 460, h - 620, 380, 520];
    layers.push({ type: 'image', name: '제품', assetKey: key2, x: prod[0], y: prod[1], width: prod[2], height: prod[3], focus: { x: 0.62, y: 0.55 }, zoom: ratio === '16:9' ? 1.2 : 1 });
  }
  layers.push({ type: 'shape', shape: 'rect', name: '구분선', x: 80, y: 180, width: 80, height: 4, fill: '#E2B04A' });
  layers.push({ type: 'text', name: '제목', text: '겨울의 잔향을 피우다', x: 76, y: 220, width: w - 200, height: 120, fontSize: 68, fontWeight: 800, color: '#FFFFFF', fontFamily: 'Noto Serif KR', textAlign: 'left', lineHeight: 1.15 });
  layers.push({ type: 'text', name: '부제', text: '오렌지 블로섬 · 시더우드 · 앰버', x: 84, y: 360, width: w - 240, height: 44, fontSize: 26, fontWeight: 500, color: '#EADBC8', textAlign: 'left' });
  layers.push({ type: 'shape', shape: 'rect', name: 'CTA 배경', x: 84, y: 470, width: 300, height: 74, fill: '#E2B04A', cornerRadius: 37 });
  layers.push({ type: 'text', name: 'CTA', text: '지금 만나보기', x: 84, y: 490, width: 300, height: 38, fontSize: 26, fontWeight: 700, color: '#1A1230', textAlign: 'center' });
  return { ratio, name: `${ratio} 페이지`, background: '#140D24', layers };
}

function campaignPlan(pages: ReturnType<typeof pageSpec>[], assetKeys = ['backdrop', 'product']) {
  const assets = [
    { key: 'backdrop', name: '배경', prompt: 'deep plum silk backdrop, no text', style: 'background' },
    { key: 'product', name: '제품', prompt: 'amber glass perfume bottle on stone, no text', style: 'photo' },
  ].filter((a) => assetKeys.includes(a.key));
  return { direction: '플럼과 골드로 하나의 캠페인을 묶었어요.', brandNote: '공용 비주얼 재사용', assets, pages };
}

function makeDeps(responder: (kind: 'text' | 'image', prompt: string) => { status: number; json: unknown }) {
  const calls: Array<{ kind: 'text' | 'image' }> = [];
  const fetchImpl = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, any>;
    const isImage = Array.isArray(body?.generationConfig?.responseModalities) && body.generationConfig.responseModalities.includes('IMAGE');
    const prompt = String(body?.contents?.[0]?.parts?.[0]?.text ?? '');
    const kind = isImage ? 'image' : 'text';
    calls.push({ kind });
    const reply = responder(kind, prompt);
    const payload = JSON.stringify(reply.json);
    return {
      ok: reply.status >= 200 && reply.status < 300,
      status: reply.status,
      json: async () => reply.json,
      text: async () => payload,
      headers: new Headers({ 'content-type': 'application/json' }),
    } as unknown as Response;
  });
  const deps = {
    config: { apiKey: 'test-key', textModel: 'gemini-2.5-flash', imageModel: 'gemini-2.5-flash-image' },
    fetchImpl: fetchImpl as unknown as typeof fetch,
    decodeImage: async () => ({ width: 1024, height: 1024 }),
  };
  return { deps, calls };
}

const textOk = (plan: unknown) => ({ status: 200, json: { candidates: [{ content: { parts: [{ text: JSON.stringify(plan) }] } }] } });
const imageOk = (seed: string) => ({ status: 200, json: { candidates: [{ content: { parts: [{ text: 'ok' }, { inlineData: { mimeType: 'image/png', data: pngB64(seed) } }] } }] } });

describe('REV06 Phase 2 — generateCampaignSet (shared assets, adaptation, resilience)', () => {
  it('one text call + one image call per referenced shared asset; pages share identical asset ids and re-frame crops per ratio', async () => {
    const plan = campaignPlan([
      pageSpec({ ratio: '1:1', w: 1080, h: 1080 }),
      pageSpec({ ratio: '4:5', w: 1080, h: 1350 }),
      pageSpec({ ratio: '16:9', w: 1600, h: 900 }),
    ]);
    const mock = makeDeps((kind, prompt) => (kind === 'text' ? textOk(plan) : imageOk(prompt.includes('bottle') ? 'product' : 'backdrop')));
    const result = await generateCampaignSet(
      { brandName: 'AURA', headline: '겨울의 잔향을 피우다', sub: '오렌지 블로섬 · 시더우드 · 앰버', cta: '지금 만나보기', ratios: ['square', 'portrait', 'wide'] },
      mock.deps,
    );
    expect(mock.calls.filter((c) => c.kind === 'text')).toHaveLength(1);
    expect(mock.calls.filter((c) => c.kind === 'image')).toHaveLength(2);
    expect(result.pages.map((p) => p.ratioId)).toEqual(['square', 'portrait', 'wide']);
    expect(result.assets).toHaveLength(2);
    expect(result.failedAssets).toEqual([]);
    expect(result.warnings).toEqual([]);
    const assetIds = new Set(result.assets.map((a) => a.id));
    const cropsPerPage: string[] = [];
    for (const page of result.pages) {
      const images = page.layers.filter((l) => l.type === 'image') as Array<{ assetId: string; crop: { x: number; y: number; w: number; h: number }; width: number; height: number }>;
      expect(images).toHaveLength(2);
      expect(images.every((i) => assetIds.has(i.assetId))).toBe(true);
      cropsPerPage.push(JSON.stringify(images.map((i) => i.crop)));
      for (const img of images) {
        const asset = result.assets.find((a) => a.id === img.assetId)!;
        const cropAspect = (img.crop.w * asset.width) / (img.crop.h * asset.height);
        expect(Math.abs(cropAspect - img.width / img.height) / (img.width / img.height)).toBeLessThan(0.02);
        // crops stay inside the image
        expect(img.crop.x + img.crop.w).toBeLessThanOrEqual(1.0001);
        expect(img.crop.y + img.crop.h).toBeLessThanOrEqual(1.0001);
      }
      // editable text + shape layers survive on every page (never flattened)
      expect(page.layers.some((l) => l.type === 'text')).toBe(true);
      expect(page.layers.filter((l) => l.type === 'shape').length).toBeGreaterThanOrEqual(3);
    }
    expect(new Set(cropsPerPage).size).toBe(3);
  });

  it('reflows a missing requested ratio from the closest response page (warning, still editable)', async () => {
    const plan = campaignPlan([pageSpec({ ratio: '1:1', w: 1080, h: 1080 }), pageSpec({ ratio: '16:9', w: 1600, h: 900 })]);
    const mock = makeDeps((kind, prompt) => (kind === 'text' ? textOk(plan) : imageOk(prompt.includes('bottle') ? 'product' : 'backdrop')));
    const result = await generateCampaignSet(
      { brandName: 'AURA', headline: '겨울의 잔향을 피우다', sub: '서브', cta: '보기', ratios: ['square', 'portrait', 'wide'] },
      mock.deps,
    );
    expect(result.pages.map((p) => p.ratioId)).toEqual(['square', 'portrait', 'wide']);
    expect(result.pages[1].artboard).toEqual({ width: 1080, height: 1350 });
    expect(result.warnings.some((w) => w.includes('4:5 페이지가 응답에 없어'))).toBe(true);
    expect(mock.calls.filter((c) => c.kind === 'image')).toHaveLength(2); // reflow does not add image calls
    const portrait = result.pages[1];
    // all layers inside the reflowed portrait artboard, crop aspect still matches boxes
    for (const layer of portrait.layers) {
      expect(layer.x).toBeGreaterThanOrEqual(0);
      expect(layer.y).toBeGreaterThanOrEqual(0);
      expect(layer.x + layer.width).toBeLessThanOrEqual(1080.01);
      expect(layer.y + layer.height).toBeLessThanOrEqual(1350.01);
      if (layer.type === 'image' && layer.assetId) {
        const asset = result.assets.find((a) => a.id === layer.assetId)!;
        const aspect = (layer.crop.w * asset.width) / (layer.crop.h * asset.height);
        expect(Math.abs(aspect - layer.width / layer.height) / (layer.width / layer.height)).toBeLessThan(0.02);
      }
    }
  });

  it('partial completion: one 429 image failure keeps every page usable with text/shape + remaining shared image, no retry loop', async () => {
    const plan = campaignPlan([
      pageSpec({ ratio: '1:1', w: 1080, h: 1080 }),
      pageSpec({ ratio: '4:5', w: 1080, h: 1350 }),
      pageSpec({ ratio: '16:9', w: 1600, h: 900 }),
    ]);
    const mock = makeDeps((kind, prompt) => {
      if (kind === 'text') return textOk(plan);
      if (prompt.includes('bottle')) return { status: 429, json: { error: { code: 429, message: 'Resource exhausted', status: 'RESOURCE_EXHAUSTED' } } };
      return imageOk('backdrop');
    });
    const result = await generateCampaignSet(
      { brandName: 'AURA', headline: '겨울의 잔향을 피우다', sub: '서브', cta: '보기', ratios: ['square', 'portrait', 'wide'] },
      mock.deps,
    );
    // exactly one text + two image attempts (one failed) — no automatic retry loop
    expect(mock.calls.filter((c) => c.kind === 'text')).toHaveLength(1);
    expect(mock.calls.filter((c) => c.kind === 'image')).toHaveLength(2);
    expect(result.failedAssets).toEqual(['product']);
    expect(result.assets).toHaveLength(1);
    expect(result.pages).toHaveLength(3);
    expect(result.warnings.length).toBeGreaterThanOrEqual(1);
    for (const page of result.pages) {
      expect(page.layers.filter((l) => l.type === 'image')).toHaveLength(1);
      expect(page.layers.some((l) => l.type === 'text')).toBe(true);
      expect(page.layers.filter((l) => l.type === 'shape').length).toBeGreaterThanOrEqual(3);
    }
  });

  it('drops references to undefined asset keys with a warning but keeps the rest of the page', async () => {
    const plan = campaignPlan([pageSpec({ ratio: '1:1', w: 1080, h: 1080, assetKeys: ['backdrop', 'ghost_asset'] })], ['backdrop']);
    const mock = makeDeps((kind) => (kind === 'text' ? textOk(plan) : imageOk('backdrop')));
    const result = await generateCampaignSet(
      { brandName: 'AURA', headline: '겨울의 잔향을 피우다', sub: '', cta: '', ratios: ['square'] },
      mock.deps,
    );
    expect(result.pages).toHaveLength(1);
    expect(result.pages[0].layers.filter((l) => l.type === 'image')).toHaveLength(1);
    expect(result.warnings.some((w) => w.includes('ghost_asset'))).toBe(true);
    expect(mock.calls.filter((c) => c.kind === 'image')).toHaveLength(1);
  });
});

describe('REV06 Phase 2 — generateDesigns partial-completion resilience', () => {
  it('keeps text/shape layers and succeeded images when one image call fails (draft not thrown away)', async () => {
    let imageN = 0;
    const fetchImpl = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, any>;
      const isImage = Array.isArray(body?.generationConfig?.responseModalities);
      if (!isImage) {
        const plan = {
          direction: '테스트 방향',
          drafts: [
            {
              label: '시안 A',
              background: '#140D24',
              layers: [
                { type: 'image', name: '배경', x: 0, y: 0, width: 1080, height: 1080, prompt: 'plum silk backdrop, no text' },
                { type: 'image', name: '제품', x: 500, y: 400, width: 420, height: 480, prompt: 'amber perfume bottle, no text' },
                { type: 'text', name: '제목', text: '겨울의 잔향', x: 80, y: 120, width: 800, height: 120, fontSize: 72, color: '#FFFFFF' },
                { type: 'shape', shape: 'rect', name: '바', x: 80, y: 280, width: 80, height: 4, fill: '#E2B04A' },
              ],
            },
          ],
        };
        return { ok: true, status: 200, json: async () => textOk(plan).json, text: async () => JSON.stringify(textOk(plan).json), headers: new Headers() } as unknown as Response;
      }
      imageN += 1;
      if (imageN === 2) {
        const err = { error: { code: 429, message: 'Resource exhausted', status: 'RESOURCE_EXHAUSTED' } };
        return { ok: false, status: 429, json: async () => err, text: async () => JSON.stringify(err), headers: new Headers() } as unknown as Response;
      }
      const reply = imageOk('bg');
      return { ok: true, status: 200, json: async () => reply.json, text: async () => JSON.stringify(reply.json), headers: new Headers() } as unknown as Response;
    });
    const result = await generateDesigns(
      { prompt: '겨울 향수 광고', artboard: { width: 1080, height: 1080 }, name: '정사각' },
      {
        config: { apiKey: 'k', textModel: 'gemini-2.5-flash', imageModel: 'gemini-2.5-flash-image' },
        fetchImpl: fetchImpl as unknown as typeof fetch,
        decodeImage: async () => ({ width: 1024, height: 1024 }),
      },
    );
    expect(result.drafts).toHaveLength(1);
    const draft = result.drafts[0];
    expect(draft.assets).toHaveLength(1);
    expect(draft.doc.layers.filter((l) => l.type === 'image')).toHaveLength(1);
    expect(draft.doc.layers.some((l) => l.type === 'text')).toBe(true);
    expect(draft.doc.layers.some((l) => l.type === 'shape')).toBe(true);
    expect(result.warnings.length).toBe(1);
    expect(result.warnings[0]).toContain('만들지 못해');
    expect(imageN).toBe(2);
  });
});
