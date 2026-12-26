import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dataUrlFor } from './assetFixtures';

/**
 * REV06 Phase 2 — campaign call-count benchmark.
 *
 * Runs the REAL store path (`editorStore.createCampaignSet`) against a
 * synthetic Gemini transport fixture (no network: fetch is stubbed, text/image
 * replies follow the official generateContent contract). Counts every model
 * call split into text-planning vs image-generation, plus the generated pages
 * and how many distinct image assets the pages actually share.
 *
 * Before the Phase 2 refactor: 3 ratios × (1 text + 2 drafts × 2 images) =
 * 3 text + 12 image calls (15 total) — extra drafts are discarded and the same
 * campaign visual is regenerated per ratio.
 * After: 1 text plan + shared art assets reused across every ratio/page.
 */

interface CallLog {
  kind: 'text' | 'image';
  url: string;
  aspectRatio?: string;
}

const pngBase64 = (seed: string) => dataUrlFor('image/png', seed).split(',')[1];

function textReply(json: unknown) {
  return { candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }] };
}
function imageReply(seed: string) {
  return { candidates: [{ content: { parts: [{ text: 'ok' }, { inlineData: { mimeType: 'image/png', data: pngBase64(seed) } }] } }] };
}

function scaledDraft(w: number, h: number, label: string, bg: string) {
  const sx = w / 1080;
  const sy = h / 1080;
  const m = Math.min(sx, sy);
  const bgImage = { type: 'image', name: '배경 아트', x: 0, y: 0, width: w, height: h, source: 'generate', style: 'photo', prompt: 'dark plum silk backdrop with warm golden studio light, soft bokeh, no text' };
  const product = { type: 'image', name: '제품 사진', x: Math.round(560 * sx), y: Math.round(420 * sy), width: Math.round(420 * sx), height: Math.round(520 * sy), source: 'generate', style: 'photo', prompt: 'luxury amber glass perfume bottle on stone plinth, warm rim light, no text' };
  const eyebrow = { type: 'text', name: '아이브로우', text: 'AURA · WINTER 2027', x: Math.round(84 * sx), y: Math.round(96 * sy), width: Math.round(600 * sx), height: Math.round(34 * Math.max(0.6, m)), fontSize: Math.max(14, Math.round(24 * m)), fontWeight: 600, color: '#E9C586', textAlign: 'left' };
  const title = { type: 'text', name: '제목', text: '겨울의 잔향을 피우다', x: Math.round(76 * sx), y: Math.round(150 * sy), width: Math.round(640 * sx), height: Math.round(110 * Math.max(0.6, m)), fontSize: Math.max(28, Math.round(62 * m)), fontWeight: 800, color: '#FFFFFF', fontFamily: 'Noto Serif KR', textAlign: 'left', lineHeight: 1.15 };
  const sub = { type: 'text', name: '부제', text: '오렌지 블로섬 · 시더우드 · 앰버', x: Math.round(84 * sx), y: Math.round(880 * sy), width: Math.round(560 * sx), height: Math.round(40 * Math.max(0.6, m)), fontSize: Math.max(14, Math.round(24 * m)), fontWeight: 500, color: '#EADBC8', textAlign: 'left' };
  const shape = { type: 'shape', shape: 'rect', name: '구분선', x: Math.round(84 * sx), y: Math.round(840 * sy), width: Math.round(80 * sx), height: 4, fill: '#E2B04A' };
  const btn = { type: 'shape', shape: 'rect', name: 'CTA 배경', x: Math.round(84 * sx), y: Math.round(1130 * sy), width: Math.round(310 * sx), height: Math.round(76 * Math.max(0.6, m)), fill: '#E2B04A', cornerRadius: 38 };
  const btnText = { type: 'text', name: 'CTA', text: '지금 만나보기', x: Math.round(84 * sx), y: Math.round(1150 * sy), width: Math.round(310 * sx), height: Math.round(40 * Math.max(0.6, m)), fontSize: Math.max(14, Math.round(26 * m)), fontWeight: 700, color: '#1A1230', textAlign: 'center' };
  return { label, background: bg, layers: [bgImage, product, shape, eyebrow, title, sub, btn, btnText] };
}

function generationPlanFor(w: number, h: number) {
  return {
    direction: '미드나잇 플럼과 골드로 우아한 향수 캠페인을 구성했어요.',
    drafts: [scaledDraft(w, h, '미드나잇 퍼퓱', '#140D24'), scaledDraft(w, h, '로즈 글로우', '#22102E')],
  };
}


function campaignPageFor(key: string, w: number, h: number) {
  const cfg: Record<string, { prod: [number, number, number, number]; titleBox: [number, number, number, number]; titleSize: number; subBox: [number, number, number, number]; subSize: number; ctaBox: [number, number, number, number]; focus: { x: number; y: number }; zoom: number }> = {
    '16:9': { prod: [1020, 220, 480, 560], titleBox: [76, 220, 900, 180], titleSize: 104, subBox: [84, 450, 820, 44], subSize: 28, ctaBox: [84, 720, 310, 76], focus: { x: 0.66, y: 0.5 }, zoom: 1.1 },
    '4:5': { prod: [560, 520, 420, 620], titleBox: [76, 150, 660, 180], titleSize: 72, subBox: [84, 1080, 560, 40], subSize: 24, ctaBox: [84, 1190, 310, 76], focus: { x: 0.5, y: 0.6 }, zoom: 1.15 },
    '1:1': { prod: [560, 420, 420, 480], titleBox: [76, 140, 660, 170], titleSize: 68, subBox: [84, 880, 560, 40], subSize: 24, ctaBox: [84, 990, 310, 76], focus: { x: 0.62, y: 0.56 }, zoom: 1.1 },
    '9:16': { prod: [360, 960, 360, 520], titleBox: [76, 220, 900, 300], titleSize: 86, subBox: [84, 1550, 700, 50], subSize: 30, ctaBox: [84, 1700, 340, 84], focus: { x: 0.5, y: 0.5 }, zoom: 1 },
  };
  const c = cfg[key];
  const [cx, cy, cw, ch] = c.ctaBox;
  const layers = [
    { type: 'image', name: '배경 아트', assetKey: 'backdrop', x: 0, y: 0, width: w, height: h, focus: { x: 0.5, y: 0.5 }, zoom: 1 },
    { type: 'shape', shape: 'rect', name: '텍스트 스크림', x: 0, y: 0, width: w, height: Math.round(h * 0.52), fill: '#0E0818', opacity: 0.72, cornerRadius: 0 },
    { type: 'image', name: '제품 사진', assetKey: 'product', x: c.prod[0], y: c.prod[1], width: c.prod[2], height: c.prod[3], focus: c.focus, zoom: c.zoom },
    { type: 'shape', shape: 'rect', name: '구분선', x: 84, y: c.titleBox[1] - 54, width: 80, height: 4, fill: '#E2B04A' },
    { type: 'text', name: '아이브로우', text: 'AURA · WINTER 2027', x: c.titleBox[0] + 8, y: c.titleBox[1] - 100, width: 520, height: 34, fontSize: 24, fontWeight: 600, color: '#E9C586', textAlign: 'left' },
    { type: 'text', name: '제목', text: '겨울의 잔향을 피우다', x: c.titleBox[0], y: c.titleBox[1], width: c.titleBox[2], height: c.titleBox[3], fontSize: c.titleSize, fontWeight: 800, color: '#FFFFFF', fontFamily: 'Noto Serif KR', textAlign: 'left', lineHeight: 1.15 },
    { type: 'text', name: '부제', text: '오렌지 블로섬 · 시더우드 · 앰버', x: c.subBox[0], y: c.subBox[1], width: c.subBox[2], height: c.subBox[3], fontSize: c.subSize, fontWeight: 500, color: '#EADBC8', textAlign: 'left' },
    { type: 'shape', shape: 'rect', name: 'CTA 배경', x: cx, y: cy, width: cw, height: ch, fill: '#E2B04A', cornerRadius: 38 },
    { type: 'text', name: 'CTA', text: '지금 만나보기', x: cx, y: cy + Math.round(ch * 0.26), width: cw, height: Math.round(ch * 0.5), fontSize: 26, fontWeight: 700, color: '#1A1230', textAlign: 'center' },
  ];
  const name = key === '16:9' ? '가로 배너' : key === '4:5' ? '세로 포스터' : key === '9:16' ? '스토리' : '정사각 게시물';
  return { ratio: key, name, background: '#140D24', layers };
}

function campaignPlanFor(ratios: Array<{ key: string; w: number; h: number }>) {
  return {
    direction: '미드나잇 플럼과 골드를 공유해 하나의 캠페인으로 묶었어요.',
    brandNote: '공용 배경과 제품 아트를 비율마다 재구성했습니다.',
    assets: [
      { key: 'backdrop', name: '플럼 실크 배경', prompt: 'deep plum silk backdrop with warm golden studio light, soft bokeh, clean negative space, no text', style: 'background' },
      { key: 'product', name: '앰버 향수병', prompt: 'luxury amber glass perfume bottle on stone plinth, warm rim light, no text', style: 'photo' },
    ],
    pages: ratios.map((r) => campaignPageFor(r.key, r.w, r.h)),
  };
}

let calls: CallLog[] = [];


function installFetchMock() {
  const original = globalThis.fetch;
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url.startsWith('data:')) {
      return { ok: true, status: 200, blob: async () => new Blob(['img']), json: async () => ({}), text: async () => '' } as unknown as Response;
    }
    const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, any>;
    const isImage = Array.isArray(body?.generationConfig?.responseModalities) && body.generationConfig.responseModalities.includes('IMAGE');
    if (isImage) {
      const prompt = String(body?.contents?.[0]?.parts?.[0]?.text ?? '');
      calls.push({ kind: 'image', url, aspectRatio: body?.generationConfig?.imageConfig?.aspectRatio });
      const seed = /perfume bottle/i.test(prompt) ? 'product' : 'backdrop';
      return { ok: true, status: 200, json: async () => imageReply(seed), text: async () => 'image' } as unknown as Response;
    }
    const user = String(body?.contents?.[0]?.parts?.[0]?.text ?? '');
    calls.push({ kind: 'text', url });
    if (user.includes('캠페인 이름:')) {
      const ratios = [...user.matchAll(/ratio="([^"]+)" · \S+ (\d+) × (\d+) px/g)].map((m) => ({ key: m[1], w: Number(m[2]), h: Number(m[3]) }));
      return { ok: true, status: 200, json: async () => textReply(campaignPlanFor(ratios)), text: async () => 'text' } as unknown as Response;
    }
    const size = /아트보드: (\d+) × (\d+) px/.exec(user);
    const w = size ? Number(size[1]) : 1080;
    const h = size ? Number(size[2]) : 1080;
    return { ok: true, status: 200, json: async () => textReply(generationPlanFor(w, h)), text: async () => 'text' } as unknown as Response;
  });
  globalThis.fetch = fn as unknown as typeof fetch;
  return () => {
    globalThis.fetch = original;
  };
}

beforeEach(() => {
  calls = [];
  (globalThis as unknown as { createImageBitmap?: unknown }).createImageBitmap = async () => ({ width: 1080, height: 1350, close() {} });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('REV06 Phase 2 — campaign shared-asset benchmark (real store path)', () => {
  it('createCampaignSet (AI path): one art direction + shared visuals across 3 ratios, no discarded drafts', async () => {
    const restore = installFetchMock();
    const { editorStore } = await import('../../src/store/store');
    await editorStore.__resetForTests();
    await editorStore.init();
    editorStore.setAiConfig({ apiKey: 'bench-key', sessionOnly: true });

    const beforeProjects = editorStore.getSnapshot().projects.length;
    await editorStore.createCampaignSet({
      brandName: 'AURA',
      headline: '겨울의 잔향을 피우다',
      sub: '오렌지 블로섬 · 시더우드 · 앰버',
      cta: '지금 만나보기',
      kitId: null,
      ratios: ['square', 'portrait', 'wide'],
      useAi: true,
    });
    restore();

    const state = editorStore.getSnapshot();
    const textCalls = calls.filter((c) => c.kind === 'text');
    const imageCalls = calls.filter((c) => c.kind === 'image');
    const doc = state.doc;
    const pages = doc.pages;
    const assetIdsUsed = pages.flatMap((p) =>
      p.layers.filter((l) => l.type === 'image').map((l) => (l as { assetId: string | null }).assetId).filter((id): id is string => Boolean(id)),
    );
    const distinctAssets = [...new Set(assetIdsUsed)];
    const imageAssetsInStore = Object.keys(state.assets).length;
    const metrics = {
      flow: 'createCampaignSet(useAi=true)',
      ratios: 3,
      textCalls: textCalls.length,
      imageCalls: imageCalls.length,
      totalCalls: calls.length,
      imageAspectRatios: imageCalls.map((c) => c.aspectRatio),
      pages: pages.length,
      pageArtboards: pages.map((p) => `${p.artboard.width}x${p.artboard.height}`),
      imageLayers: assetIdsUsed.length,
      distinctAssetsUsedByPages: distinctAssets.length,
      imageAssetsStored: imageAssetsInStore,
      newProjects: state.projects.length - beforeProjects,
      toast: state.toast?.text ?? null,
    };
    // eslint-disable-next-line no-console
    console.log('REV06_CAMPAIGN_BENCH ' + JSON.stringify(metrics));
    const out = process.env.REV06_BENCH_OUT;
    if (out) fs.writeFileSync(out, JSON.stringify(metrics, null, 2));

    expect(pages).toHaveLength(3);
    expect(metrics.newProjects).toBe(1);
    // REV06 target: 1 text plan + 1 image per shared referenced asset (2) = 3 calls total
    expect(metrics.textCalls).toBe(1);
    expect(metrics.imageCalls).toBe(2);
    expect(metrics.totalCalls).toBe(3);
    // shared assets: 2 distinct generated images reused by all 6 image layers across 3 pages
    expect(metrics.distinctAssetsUsedByPages).toBe(2);
    expect(metrics.imageLayers).toBe(6);
    expect(metrics.imageAssetsStored).toBe(2);
    // each page re-frames the shared assets with a ratio-specific crop (no stretch)
    const crops = new Set(pages.map((p) => JSON.stringify(p.layers.filter((l) => l.type === 'image').map((l) => (l as { crop: unknown }).crop))));
    expect(crops.size).toBe(3);
    // Every page uses real editable layers (text + shape + image) and shares identical asset ids
    for (const page of pages) {
      expect(page.layers.some((l) => l.type === 'text')).toBe(true);
      expect(page.layers.some((l) => l.type === 'shape')).toBe(true);
      expect(page.layers.filter((l) => l.type === 'image')).toHaveLength(2);
      const ids = new Set(page.layers.filter((l) => l.type === 'image').map((l) => (l as { assetId: string }).assetId));
      expect(ids.size).toBe(2);
    }
    expect(metrics.toast).toContain('공용 비주얼 2개 재사용');
  });
});
