import { describe, expect, it, vi } from 'vitest';
import {
  CRITIQUE_SYSTEM_PROMPT,
  browserFontCheck,
  buildCritiquePrompt,
  critiqueDraft,
  observeDraft,
  searchFontsForModel,
  type CritiqueToolset,
} from '../../src/ai/critique';
import { generateDesigns, type EngineDeps } from '../../src/ai/engine';
import { parseCritiquePlan } from '../../src/ai/plan';
import { createBlankDocument } from '../../src/domain/defaults';
import { addLayer, createImageSlotLayer, createShapeLayer, createTextLayer } from '../../src/domain/documentOps';
import { parseDocument, type AssetRecord } from '../../src/domain/schema';
import { TEMPLATE_META, findTemplateMeta, loadTemplate } from '../../src/templates/registry';
import { dataUrlFor, makeAsset } from './assetFixtures';

const pngDataUrl = dataUrlFor('image/png', 'rev07-preview');
const pngB64 = pngDataUrl.slice(pngDataUrl.indexOf(',') + 1);
const config = { apiKey: 'test-key-rev07', textModel: 'gemini-test-text', imageModel: 'gemini-test-image' };

/* ------------------------------------------------------------------ */
/* Step 1 — artwork quality: KŌRI candle line + AURORA scrim removed   */
/* ------------------------------------------------------------------ */

describe('REV07 Step 1 — KŌRI is a coherent soy-candle line (no perfume units on a candle photo)', () => {
  it('poster / SNS / detail-ad copy uses 220g · 45시간 · SOY WAX CANDLE and a candle price — no 50ml/Eau de Parfum mismatch', async () => {
    const ids = ['kori-fragrance-poster', 'kori-fragrance-sns', 'kori-fragrance-detail-ad'];
    for (const id of ids) {
      const t = await loadTemplate(id);
      expect(t, id).toBeTruthy();
      const texts = t!.doc.layers.filter((l) => l.type === 'text').map((l) => (l as { text: string }).text).join('\n');
      expect(texts, id).not.toMatch(/EAU DE PARFUM|50ml|8–10시간|무광 유리병/);
      expect(texts, id).toMatch(/220g/);
      expect(texts, id).toMatch(/45시간/);
      expect(texts, id).toMatch(/SOY WAX CANDLE|소이 캔들/);
      expect(texts, id).toMatch(/₩58,000/);
      // the candle photo stays the hero, as an independent editable image layer
      const img = t!.doc.layers.find((l) => l.type === 'image' && l.name.includes('캔들'));
      expect(img, `${id} candle photo layer`).toBeTruthy();
      // metadata follows: no perfume keywords on the candle campaign
      const meta = findTemplateMeta(id)!;
      expect(meta.keywords).not.toContain('향수');
      expect(meta.art).toContain('candle');
    }
  });

  it('KŌRI brand proposal deck (5 slides) speaks candle units throughout', async () => {
    const deck = await loadTemplate('deck-kori-brand-proposal');
    const texts = deck!.doc.pages.flatMap((p) => p.layers.filter((l) => l.type === 'text').map((l) => (l as { text: string }).text)).join('\n');
    expect(texts).not.toMatch(/50ml|10ml|프래그런스|EAU DE PARFUM/);
    expect(texts).toMatch(/소이 캔들/);
    expect(texts).toMatch(/220g·90g/);
    expect(texts).toMatch(/220g 캔들 구매/);
  });

  it('REV06 product templates with hardware show the real product photo (soundbar, sphere speaker)', async () => {
    const soundbar = await loadTemplate('noir-soundbar-ad');
    const speaker = await loadTemplate('speaker-spec-detail');
    expect(soundbar?.art).toEqual(['rev07-soundbar']);
    expect(speaker?.art).toEqual(['rev07-speaker-sphere']);
    expect(soundbar!.doc.layers.some((l) => l.type === 'image' && l.name.includes('사운드바'))).toBe(true);
    expect(speaker!.doc.layers.some((l) => l.type === 'image' && l.name.includes('스피커'))).toBe(true);
    // no REV06 template still pairs a perfume unit with a candle photo
    const rev06 = TEMPLATE_META.filter((m) => m.source === 'rev06' && m.category !== 'presentation');
    for (const meta of rev06) {
      const t = await loadTemplate(meta.id);
      const texts = t!.doc.layers.filter((l) => l.type === 'text').map((l) => (l as { text: string }).text).join(' ');
      if (meta.art.includes('candle')) expect(texts, meta.id).not.toMatch(/EAU DE PARFUM|50ml/);
    }
  });
});

describe('REV07 Step 1 — AURORA poster: open negative space instead of a boxy scrim over the bottle', () => {
  it('removes the dark scrim rectangle and keeps the subtitle column left of the bottle (editable text layers)', async () => {
    const poster = await loadTemplate('aurora-poster');
    expect(poster).toBeTruthy();
    const doc = parseDocument(poster!.doc);
    expect(doc.layers.some((l) => l.type === 'shape' && l.name === '부제 스크림')).toBe(false);
    const sub = doc.layers.find((l) => l.type === 'text' && l.text === '겨울의 첫 빛을 담은') as { x: number; width: number; color: string; fontWeight: number };
    const typeLine = doc.layers.find((l) => l.type === 'text' && l.text === '오 드 퍼퓸') as { x: number; width: number; color: string };
    expect(sub).toBeTruthy();
    expect(typeLine).toBeTruthy();
    // the hero bottle starts around x≈505 in aurora.jpg — the text boxes stay clear of it (no overlap)
    expect(sub.x + sub.width).toBeLessThanOrEqual(500);
    expect(typeLine.x + typeLine.width).toBeLessThanOrEqual(500);
    expect(sub.color).toBe('#FFF8EE');
    expect(sub.fontWeight).toBeGreaterThanOrEqual(600);
    expect(typeLine.color).toBe('#FFF3E2');
    // background photo and CTA shapes remain separate editable layers
    expect(doc.layers.some((l) => l.type === 'image')).toBe(true);
    expect(doc.layers.filter((l) => l.type === 'shape').length).toBeGreaterThanOrEqual(1);
  });
});

/* ------------------------------------------------------------------ */
/* Step 1 — upgraded multi-page deck layouts                           */
/* ------------------------------------------------------------------ */

describe('REV07 Step 1 — presentation decks cover varied editable slide layouts', () => {
  it('comparison table slide (pitch deck): every cell is an editable text layer, no flattened bitmap', async () => {
    const deck = await loadTemplate('deck-startup-pitch');
    expect(deck!.doc.pages).toHaveLength(6);
    const table = deck!.doc.pages.find((p) => p.name === '경쟁 비교')!;
    expect(table).toBeTruthy();
    const texts = table.layers.filter((l) => l.type === 'text').map((l) => (l as { text: string }).text);
    expect(texts).toEqual(expect.arrayContaining(['비교 항목', '기존 도매', '직접 발주', 'LOOP CARGO', '재고 폐기·할인', '12% 이하 목표']));
    expect(table.layers.filter((l) => l.type === 'shape').length).toBeGreaterThanOrEqual(6);
    expect(table.layers.filter((l) => l.type === 'image')).toHaveLength(0);
  });

  it('flowchart / process slide (launch deck): step boxes, decision node and YES/NO branches are editable layers', async () => {
    const deck = await loadTemplate('deck-product-launch');
    expect(deck!.doc.pages).toHaveLength(5);
    const flow = deck!.doc.pages.find((p) => p.name === '런치 플로우')!;
    expect(flow).toBeTruthy();
    const names = flow.layers.map((l) => l.name);
    expect(names).toEqual(expect.arrayContaining(['판단 노드', '미달 분기선', '화살표 1', '화살표 예']));
    const texts = flow.layers.filter((l) => l.type === 'text').map((l) => (l as { text: string }).text);
    expect(texts).toEqual(expect.arrayContaining(['예약 1.2만 달성?', 'YES', 'NO', '리타게팅 3일 연장']));
    expect(flow.layers.some((l) => l.type === 'shape' && l.name === '판단 노드')).toBe(true);
  });

  it('text-focused editorial slide (annual report) and image-focused showcase slide (studio portfolio)', async () => {
    const annual = await loadTemplate('deck-annual-report');
    expect(annual!.doc.pages).toHaveLength(5);
    const letter = annual!.doc.pages.find((p) => p.name === '대표의 편지')!;
    expect(letter).toBeTruthy();
    const letterTexts = letter.layers.filter((l) => l.type === 'text').map((l) => (l as { text: string }).text).join('\n');
    expect(letterTexts).toContain('숫자보다 먼저,');
    expect(letterTexts).toContain('사토 렌');
    expect(letter.layers.some((l) => l.type === 'shape' && l.name === '세로 구분선')).toBe(true);

    const moru = await loadTemplate('deck-studio-portfolio');
    expect(moru!.doc.pages).toHaveLength(5);
    const show = moru!.doc.pages.find((p) => p.name === '공간 쇼케이스')!;
    expect(show).toBeTruthy();
    const image = show.layers.find((l) => l.type === 'image') as { x: number; y: number; width: number; height: number };
    expect(image).toMatchObject({ x: 0, y: 0, width: 1600, height: 900 });
    expect(show.layers.some((l) => l.type === 'shape' && l.name === '하단 명암 패널')).toBe(true);
    expect(show.layers.filter((l) => l.type === 'text').length).toBeGreaterThanOrEqual(4);
  });

  it('all 8 decks now hold 38 slides and still parse as strict editable v2 documents', async () => {
    const decks = TEMPLATE_META.filter((m) => m.category === 'presentation');
    expect(decks.reduce((sum, d) => sum + (d.pages ?? 0), 0)).toBe(38);
    for (const meta of decks) {
      const t = await loadTemplate(meta.id);
      const doc = parseDocument(t!.doc);
      expect(doc.pages.length).toBe(meta.pages);
    }
  });
});

/* ------------------------------------------------------------------ */
/* Step 3 — AI critique & refinement contract                          */
/* ------------------------------------------------------------------ */

function makeDoc() {
  const doc = createBlankDocument({ name: '테스트 시안', width: 1080, height: 1350, background: '#140D24', withStarter: false });
  const img = createImageSlotLayer(doc, { name: '배경 아트', assetId: 'as_bg', x: 0, y: 0, width: 1080, height: 1350 });
  addLayer(doc, img);
  const title = createTextLayer(doc, { text: '겨울의 잔향', name: '제목', x: 80, y: 100 });
  title.fontSize = 48;
  title.height = 70;
  title.width = 700;
  title.color = '#FFFFFF';
  addLayer(doc, title);
  const shape = createShapeLayer(doc, 'rect', { x: 80, y: 300 });
  shape.name = '골드 라인';
  shape.fill = '#E2B04A';
  shape.width = 64;
  shape.height = 6;
  addLayer(doc, shape);
  return { doc, ids: { img: img.id, title: title.id, shape: shape.id } };
}

const critic = (extra: Record<string, unknown> = {}) => ({
  aesthetics: '색과 여백이 안정적이에요.',
  meaning: '제품 사진과 문구가 일치해요.',
  composition: '제목 위계가 분명해요.',
  purpose: '브리프의 향초 포스터 의도에 맞아요.',
  ...extra,
});

function fakeGemini(queue: Array<{ plan?: unknown; status?: number; abort?: boolean; rawText?: string }>) {
  const calls = { text: [] as Array<{ system: string; user: string; body: any }>, image: [] as Array<{ prompt: string }> };
  const fetchImpl = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, any>;
    const isImage = Array.isArray(body?.generationConfig?.responseModalities) && body.generationConfig.responseModalities.includes('IMAGE');
    if (isImage) {
      const prompt = String(body?.contents?.[0]?.parts?.[0]?.text ?? '');
      calls.image.push({ prompt });
      return {
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ content: { parts: [{ text: 'ok' }, { inlineData: { mimeType: 'image/png', data: pngB64 } }] } }] }),
        text: async () => '{}',
      } as unknown as Response;
    }
    const system = String(body?.systemInstruction?.parts?.[0]?.text ?? '');
    const user = String(body?.contents?.[0]?.parts?.[0]?.text ?? '');
    calls.text.push({ system, user, body });
    const next = queue.shift();
    if (!next) throw new Error('unexpected extra model call');
    if (next.abort) {
      const err = new Error('aborted');
      err.name = 'AbortError';
      throw err;
    }
    const payload = next.rawText ?? JSON.stringify(next.plan);
    const status = next.status ?? 200;
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => (status >= 300 ? { error: { message: 'boom' } } : { candidates: [{ content: { parts: [{ text: payload }] } }], usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 40, totalTokenCount: 160 } }),
      text: async () => (status >= 300 ? '{"error":{"message":"boom"}}' : payload),
      headers: new Headers({ 'content-type': 'application/json' }),
    } as unknown as Response;
  });
  return { fetchImpl: fetchImpl as unknown as typeof fetch, calls, fetchMock: fetchImpl };
}

function toolStub() {
  const searchLibrary = vi.fn(async (query: string) => [
    { key: 'ph-tech-soundbar', name: '사운드바 라운지', category: 'photo', categoryLabel: '사진', tags: ['사운드바', query], width: 1422, height: 800, family: 'rev07-photo' },
  ]);
  const resolveLibraryAsset = vi.fn(async (key: string): Promise<AssetRecord | null> => {
    if (key === 'ph-tech-soundbar') return { ...makeAsset('lib_ph_tech_soundbar', { mime: 'image/webp', width: 1422, height: 800 }), name: '사운드바 라운지' };
    if (key === 'chart-donut') return { ...makeAsset('lib_chart_donut', { width: 800, height: 800 }), name: '도넛 차트' };
    return null;
  });
  const tools: Partial<CritiqueToolset> = { searchLibrary, searchFonts: searchFontsForModel, resolveLibraryAsset };
  return { tools, searchLibrary, resolveLibraryAsset };
}

describe('REV07 Step 3 — critique & refinement contract (deterministic synthetic transport)', () => {
  it('parses the strict critique schema and rejects a refine verdict without operations', () => {
    const ok = parseCritiquePlan(JSON.stringify({ verdict: 'keep', critique: critic() }));
    expect(ok.verdict).toBe('keep');
    expect(() => parseCritiquePlan({ verdict: 'refine', critique: critic() })).toThrow(/비평 응답 형식/);
    expect(() => parseCritiquePlan({ verdict: 'keep', critique: critic(), operations: [{ op: 'update_layer', id: 'x', patch: { bogus: 1 } }] })).toThrow();
  });

  it('verdict "keep" → one text call with the rendered preview attached, document untouched, token usage accounted', async () => {
    const { doc } = makeDoc();
    const q = fakeGemini([{ plan: { verdict: 'keep', critique: critic() } }]);
    const fonts = vi.fn(() => [{ family: 'Pretendard', loaded: true, usedBy: [] }]);
    const res = await critiqueDraft(doc, {}, '겨울 향초 포스터', {
      config,
      fetchImpl: q.fetchImpl,
      renderPreview: async () => pngDataUrl,
      checkFonts: fonts,
    });
    expect(res.verdict).toBe('keep');
    expect(res.changed).toBe(false);
    expect(res.doc).toBe(doc);
    expect(res.applied).toBe(0);
    expect(res.summary).toContain('AI 자가 점검: 유지');
    expect(res.budget).toMatchObject({ textCalls: 1, imageCalls: 0, toolCalls: 0, totalTokens: 160 });
    expect(q.calls.text).toHaveLength(1);
    expect(q.calls.text[0].system).toBe(CRITIQUE_SYSTEM_PROMPT);
    // preview bitmap attached as inlineData + deterministic measurement report in the prompt
    expect(q.calls.text[0].body.contents[0].parts).toHaveLength(2);
    expect(q.calls.text[0].body.contents[0].parts[1].inlineData.mimeType).toBe('image/png');
    expect(q.calls.text[0].user).toContain('관찰 리포트');
    expect(fonts).toHaveBeenCalledTimes(1);
  });

  it('refine: model searches library + fonts once, then minimal operations are applied by tools (ids preserved, no new image call)', async () => {
    const { doc, ids } = makeDoc();
    const { tools, searchLibrary, resolveLibraryAsset } = toolStub();
    const q = fakeGemini([
      {
        plan: {
          verdict: 'refine',
          critique: critic(),
          issues: [{ layerId: ids.title, kind: 'hierarchy', note: '제목을 조금 더 키우면 좋아요' }],
          toolCalls: [
            { tool: 'search_library', query: '사운드바', category: 'photo' },
            { tool: 'search_fonts', query: '명조' },
          ],
        },
      },
      {
        plan: {
          verdict: 'refine',
          critique: critic(),
          issues: [{ layerId: ids.title, kind: 'hierarchy', note: '제목 확대' }],
          operations: [
            { op: 'update_layer', id: ids.title, patch: { fontSize: 62, color: '#FFE9B8' } },
            { op: 'use_library_asset', id: ids.img, assetKey: 'ph-tech-soundbar' },
            { op: 'use_library_asset', assetKey: 'chart-donut', x: 620, y: 980, width: 300, height: 300, name: '도넛 차트' },
          ],
        },
      },
    ]);
    const res = await critiqueDraft(doc, {}, '겨울 향초 포스터', {
      config,
      fetchImpl: q.fetchImpl,
      renderPreview: async () => pngDataUrl,
      checkFonts: () => [],
      tools,
    });
    expect(res.verdict, res.warnings.join(' | ')).toBe('refine');
    expect(res.changed).toBe(true);
    expect(res.budget).toMatchObject({ textCalls: 2, imageCalls: 0, toolCalls: 2, totalTokens: 320 });
    expect(q.calls.text).toHaveLength(2);
    expect(q.calls.image).toHaveLength(0);
    // follow-up carried the real tool results (library hit + Korean serif font search)
    expect(q.calls.text[1].user).toContain('ph-tech-soundbar');
    expect(q.calls.text[1].user).toContain('search_fonts');
    expect(searchLibrary).toHaveBeenCalledWith('사운드바', 'photo');
    expect(resolveLibraryAsset).toHaveBeenCalledWith('ph-tech-soundbar');
    expect(resolveLibraryAsset).toHaveBeenCalledWith('chart-donut');
    // operations applied with stable ids
    const title = res.doc.layers.find((l) => l.id === ids.title)!;
    expect(title.type === 'text' && title.fontSize).toBe(62);
    expect(title.type === 'text' && title.color).toBe('#FFE9B8');
    const img = res.doc.layers.find((l) => l.id === ids.img)!;
    expect(img.type === 'image' && img.assetId).toBe('lib_ph_tech_soundbar');
    const added = res.doc.layers.find((l) => l.name === '도넛 차트')!;
    expect(added.type === 'image' && added.assetId).toBe('lib_chart_donut');
    expect(res.doc.layers).toHaveLength(doc.layers.length + 1);
    expect(res.applied).toBe(3);
    expect(res.assets.map((a) => a.id)).toEqual(['lib_ph_tech_soundbar', 'lib_chart_donut']);
    expect(res.summary).toContain('AI 자가 점검:');
    expect(res.summary).toContain('3건 다듬음');
  });

  it('budget: maxTextCalls=1 skips the tool follow-up; image ops beyond maxImageCalls=0 are dropped with a warning', async () => {
    const { doc, ids } = makeDoc();
    const { tools } = toolStub();
    const q = fakeGemini([
      {
        plan: {
          verdict: 'refine',
          critique: critic(),
          toolCalls: [{ tool: 'search_library', query: '사운드바' }],
          operations: [
            { op: 'update_layer', id: ids.title, patch: { fontSize: 60 } },
            { op: 'regenerate_image', id: ids.img, prompt: 'amber candle on marble' },
          ],
        },
      },
    ]);
    const res = await critiqueDraft(
      doc,
      {},
      '겨울 향초 포스터',
      { config, fetchImpl: q.fetchImpl, checkFonts: () => [], tools },
      { maxTextCalls: 1, maxImageCalls: 0 },
    );
    expect(res.budget).toMatchObject({ textCalls: 1, toolCalls: 1, imageCalls: 0 });
    expect(q.calls.text).toHaveLength(1);
    expect(res.warnings.join(' ')).toMatch(/예산/);
    // only the non-image op is applied, the image op is skipped
    expect(res.applied).toBe(1);
    expect(res.doc.layers.find((l) => l.id === ids.title)!.type === 'text' && (res.doc.layers.find((l) => l.id === ids.title) as any).fontSize).toBe(60);
    expect(res.doc.layers.find((l) => l.id === ids.img)!.type === 'image' && (res.doc.layers.find((l) => l.id === ids.img) as any).assetId).toBe('as_bg');
  });

  it('cancellation & model failure preserve the completed draft untouched (never throws)', async () => {
    const { doc } = makeDoc();
    // already aborted
    const ac = new AbortController();
    ac.abort();
    const q0 = fakeGemini([]);
    const pre = await critiqueDraft(doc, {}, '브리프', { config, fetchImpl: q0.fetchImpl, signal: ac.signal });
    expect(pre.verdict).toBe('aborted');
    expect(pre.changed).toBe(false);
    expect(q0.calls.text).toHaveLength(0);

    // abort mid-request
    const ac2 = new AbortController();
    ac2.abort();
    const q1 = fakeGemini([{ abort: true }]);
    const mid = await critiqueDraft(doc, {}, '브리프', { config, fetchImpl: q1.fetchImpl, signal: ac2.signal });
    expect(mid.verdict).toBe('aborted');
    expect(mid.changed).toBe(false);
    expect(mid.doc).toBe(doc);

    // HTTP failure / bad schema
    const q2 = fakeGemini([{ status: 500 }]);
    const err = await critiqueDraft(doc, {}, '브리프', { config, fetchImpl: q2.fetchImpl });
    expect(err.verdict).toBe('error');
    expect(err.changed).toBe(false);
    expect(err.doc).toBe(doc);
    expect(err.warnings.length).toBeGreaterThan(0);

    const q3 = fakeGemini([{ plan: { verdict: 'keep' } }]); // missing critique block → schema error
    const bad = await critiqueDraft(doc, {}, '브리프', { config, fetchImpl: q3.fetchImpl });
    expect(bad.verdict).toBe('error');
    expect(bad.changed).toBe(false);
  });

  it('observeDraft combines deterministic layout measurements + font load report (no browser needed)', async () => {
    const { doc, ids } = makeDoc();
    // push the title outside the artboard → deterministic out_of_bounds measurement
    doc.layers.find((l) => l.id === ids.title)!.x = 900;
    const obs = await observeDraft(doc, {}, { renderPreview: async () => null, checkFonts: () => [{ family: 'Pretendard', loaded: false, usedBy: [] }] });
    expect(obs.previewAttached).toBe(false);
    expect(obs.layout.issues.some((i) => i.kind === 'out_of_bounds')).toBe(true);
    expect(obs.fonts).toMatchObject({ checked: true, allLoaded: false });
    // pure catalog font search (Korean + latin)
    expect(searchFontsForModel('명조').map((f) => f.family)).toContain('Noto Serif KR');
    expect(searchFontsForModel('pretendard')[0].family).toBe('Pretendard');
    expect(browserFontCheck(doc)).toEqual([]); // jsdom/node: no document.fonts → skipped honestly
    expect(buildCritiquePrompt({ brief: 'b', doc, observation: obs }).system).toBe(CRITIQUE_SYSTEM_PROMPT);
  });

  it('generateDesigns: refine is OFF by default (no extra calls); when ON it runs render→observe→refine and keeps the 15→3 campaign baseline lean', async () => {
    const plan = {
      direction: '향초 포스터 방향이에요.',
      drafts: [
        {
          label: '앰버 캔들',
          background: '#140D24',
          layers: [
            { type: 'image', name: '배경', x: 0, y: 0, width: 1080, height: 1080, source: 'generate', prompt: 'amber candle jar on snowy windowsill, no text', style: 'photo' },
            { type: 'text', name: '제목', text: '고요가 남긴 향', x: 80, y: 100, width: 700, height: 100, fontSize: 72, fontWeight: 700, color: '#FFFFFF' },
          ],
        },
      ],
    };
    const deps = (fetchImpl: typeof fetch, extra: Partial<EngineDeps> = {}): EngineDeps => ({
      config,
      fetchImpl,
      decodeImage: async () => ({ width: 1024, height: 1024 }),
      renderPreview: async () => pngDataUrl,
      checkFonts: () => [],
      ...extra,
    });

    // baseline: refine off → exactly 1 text + 1 image call, no critique calls
    const qOff = fakeGemini([{ plan }]);
    const off = await generateDesigns({ prompt: '겨울 향초 포스터', artboard: { width: 1080, height: 1080 } }, deps(qOff.fetchImpl));
    expect(qOff.calls.text).toHaveLength(1);
    expect(qOff.calls.image).toHaveLength(1);
    expect(qOff.calls.text.some((c) => c.system === CRITIQUE_SYSTEM_PROMPT)).toBe(false);
    expect(off.drafts[0].critique).toBeUndefined();

    // refine on + keep verdict → +1 critique text call, zero extra image calls, draft intact
    const qKeep = fakeGemini([{ plan }, { plan: { verdict: 'keep', critique: critic() } }]);
    const keep = await generateDesigns({ prompt: '겨울 향초 포스터', artboard: { width: 1080, height: 1080 }, refine: true }, deps(qKeep.fetchImpl));
    expect(qKeep.calls.text).toHaveLength(2);
    expect(qKeep.calls.image).toHaveLength(1);
    expect(keep.drafts[0].critique).toMatchObject({ verdict: 'keep', textCalls: 1, imageCalls: 0, applied: 0 });
    expect(keep.drafts[0].critique!.summary).toContain('유지');

    // refine on + refine verdict with library reuse → ops applied without any extra image generation
    const { tools } = toolStub();
    const qRef = fakeGemini([
      { plan },
      {
        plan: {
          verdict: 'refine',
          critique: critic(),
          operations: [
            { op: 'set_background', background: '#0B1B12' },
            { op: 'use_library_asset', assetKey: 'ph-tech-soundbar', x: 120, y: 760, width: 420, height: 236, name: '사운드바' },
          ],
        },
      },
    ]);
    const ref = await generateDesigns(
      { prompt: '겨울 향초 포스터', artboard: { width: 1080, height: 1080 }, refine: true },
      deps(qRef.fetchImpl, { critiqueTools: tools }),
    );
    expect(qRef.calls.image).toHaveLength(1); // still only the original generation image call
    expect(ref.drafts[0].critique).toMatchObject({ verdict: 'refine', textCalls: 1, imageCalls: 0, applied: 2 });
    expect(ref.drafts[0].doc.artboard.background).toBe('#0B1B12');
    expect(ref.drafts[0].doc.layers.some((l) => l.name === '사운드바' && l.type === 'image' && l.assetId === 'lib_ph_tech_soundbar')).toBe(true);
    expect(ref.drafts[0].assets.map((a) => a.id)).toContain('lib_ph_tech_soundbar');
    // the generated draft stays a valid strict document after refinement
    expect(() => parseDocument(ref.drafts[0].doc)).not.toThrow();
  });
});
