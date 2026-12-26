import { describe, expect, it } from 'vitest';
import { editDesign, generateDesigns, type EngineDeps } from '../../src/ai/engine';
import {
  AiError,
  buildGeminiImageRequest,
  buildGeminiTextRequest,
  callGeminiImage,
  callGeminiText,
  extractGeminiImage,
  extractGeminiText,
  redactSecret,
  type GeminiConfig,
} from '../../src/ai/gemini';
import {
  applyEditPlan,
  collectDraftImageRequests,
  collectEditImageRequests,
  draftToDocLayers,
  extractJsonObject,
  parseEditPlan,
  parseGenerationPlan,
  resolveFontKey,
} from '../../src/ai/plan';
import { AiEditPlanSchema, AiGenerationPlanSchema, AiLayerSchema } from '../../src/ai/planSchema';
import {
  buildEditPrompt,
  buildGenerationPrompt,
  buildImagePrompt,
  closestAspectRatio,
  describeRatio,
} from '../../src/ai/prompt';
import { createBrandKit, createBlankDocument } from '../../src/domain/defaults';
import { createImageSlotLayer, createShapeLayer, createTextLayer, addLayer, applyLayerPatch } from '../../src/domain/documentOps';
import type { AssetRecord } from '../../src/domain/schema';
import { dataUrlFor, makeAsset } from './assetFixtures';

const brand = createBrandKit({ name: '테스트 브랜드', colors: ['#112233', '#222222', '#FAFAFA', '#A78BFA'] });
const SECRET = ['AIza', 'test', 'leak', '1234567890'].join('-');
const config: GeminiConfig = { apiKey: SECRET, textModel: 'gemini-test-text', imageModel: 'gemini-test-image' };

function fakeResponse(status: number, body: unknown) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => (typeof body === 'string' ? JSON.parse(body) : body),
    text: async () => text,
  } as unknown as Response;
}

const pngDataUrl = dataUrlFor('image/png', 'aurora-art');
const pngBase64 = pngDataUrl.slice(pngDataUrl.indexOf(',') + 1);

function textReply(json: unknown) {
  return { candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }] };
}
function imageReply(base64 = pngBase64, mime = 'image/png') {
  return { candidates: [{ content: { parts: [{ text: 'done' }, { inlineData: { mimeType: mime, data: base64 } }] } }] };
}

/* ------------------------------------------------------------------ */
/* Gemini BYOK request / response contract                              */
/* ------------------------------------------------------------------ */

describe('Gemini BYOK client — official generateContent contract', () => {
  it('builds the text request with x-goog-api-key header and never in the URL', () => {
    const req = buildGeminiTextRequest(config, {
      system: 'SYS',
      user: 'USER',
      json: true,
      images: [{ mimeType: 'image/png', data: 'AAAA' }],
    });
    expect(req.url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-test-text:generateContent');
    expect(req.headers['x-goog-api-key']).toBe(SECRET);
    expect(req.url).not.toContain(SECRET);
    expect(req.headers.Authorization).toBeUndefined();
    const body = req.body as Record<string, any>;
    expect(body.systemInstruction).toEqual({ parts: [{ text: 'SYS' }] });
    expect(body.contents[0].parts[0]).toEqual({ text: 'USER' });
    expect(body.contents[0].parts[1]).toEqual({ inlineData: { mimeType: 'image/png', data: 'AAAA' } });
    expect(body.generationConfig.responseMimeType).toBe('application/json');
  });

  it('builds the image request with responseModalities and imageConfig.aspectRatio', () => {
    const req = buildGeminiImageRequest(config, {
      prompt: 'a perfume bottle',
      aspectRatio: '4:5',
      imageSize: '1K',
      images: [{ mimeType: 'image/jpeg', data: 'BBBB' }],
    });
    expect(req.url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-test-image:generateContent');
    expect(req.headers['x-goog-api-key']).toBe(SECRET);
    const body = req.body as Record<string, any>;
    expect(body.contents[0].parts[0]).toEqual({ text: 'a perfume bottle' });
    expect(body.contents[0].parts[1]).toEqual({ inlineData: { mimeType: 'image/jpeg', data: 'BBBB' } });
    expect(body.generationConfig.responseModalities).toEqual(['TEXT', 'IMAGE']);
    expect(body.generationConfig.imageConfig).toEqual({ aspectRatio: '4:5', imageSize: '1K' });
  });

  it('falls back to documented default models and requires a key', () => {
    const noModel = buildGeminiTextRequest({ apiKey: 'k', textModel: '', imageModel: '' }, { system: 's', user: 'u' });
    expect(noModel.url).toContain('/models/gemini-3.8-flash:generateContent');
    const noImageModel = buildGeminiImageRequest({ apiKey: 'k', textModel: '', imageModel: '' }, { prompt: 'p', aspectRatio: '1:1' });
    expect(noImageModel.url).toContain('/models/gemini-3.1-flash-image:generateContent');
    expect(() => buildGeminiTextRequest({ apiKey: '', textModel: '', imageModel: '' }, { system: 's', user: 'u' })).toThrow(AiError);
    expect(() => buildGeminiImageRequest({ apiKey: '  ', textModel: '', imageModel: '' }, { prompt: 'p', aspectRatio: '1:1' })).toThrow(/API 키/);
  });

  it('extracts text parts and explains blocked/empty responses', () => {
    expect(extractGeminiText({ candidates: [{ content: { parts: [{ text: 'A' }, { text: 'B' }] } }] })).toBe('AB');
    expect(() => extractGeminiText({ candidates: [{ finishReason: 'SAFETY' }] })).toThrow(/안전 정책/);
    expect(() => extractGeminiText({ candidates: [{ content: { parts: [] } }] })).toThrow(/빈 응답/);
  });

  it('extracts a generated image as a strict raster data URL and rejects anything else', () => {
    const ok = extractGeminiImage(imageReply());
    expect(ok.mimeType).toBe('image/png');
    expect(ok.dataUrl).toBe(pngDataUrl);
    expect(ok.text).toBe('done');

    // jpg alias is normalised
    const jpegData = dataUrlFor('image/jpeg', 'photo');
    const jpeg = extractGeminiImage(imageReply(jpegData.slice(jpegData.indexOf(',') + 1), 'image/jpg'));
    expect(jpeg.mimeType).toBe('image/jpeg');
    expect(jpeg.dataUrl.startsWith('data:image/jpeg;base64,')).toBe(true);

    // non-raster payload (SVG) declared as image/png is rejected by magic-byte check
    const svgBase64 = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>').toString('base64');
    expect(() => extractGeminiImage(imageReply(svgBase64))).toThrow(/이미지를 만들지 못했어요/);
    // text-only reply = blocked
    expect(() => extractGeminiImage({ candidates: [{ content: { parts: [{ text: 'no image' }] } }] })).toThrow(AiError);
    expect(() => extractGeminiImage({ candidates: [{ finishReason: 'IMAGE_SAFETY' }] })).toThrow(/안전 정책/);
  });

  it('calls the model through injected fetch, omits credentials and sends the documented body', async () => {
    let captured: { url?: string; init?: RequestInit } = {};
    const fetchImpl = (async (url: string, init: RequestInit) => {
      captured = { url, init };
      return fakeResponse(200, textReply({ ok: true }));
    }) as unknown as typeof fetch;
    const text = await callGeminiText(config, { system: 'S', user: 'U' }, { fetchImpl });
    expect(text).toBe('{"ok":true}');
    expect(captured.url).toContain('gemini-test-text:generateContent');
    const headers = captured.init?.headers as Record<string, string>;
    expect(headers['x-goog-api-key']).toBe(SECRET);
    expect(captured.init?.credentials).toBe('omit');
    expect(captured.init?.referrerPolicy).toBe('no-referrer');

    const img = await callGeminiImage(config, { prompt: 'p', aspectRatio: '1:1' }, {
      fetchImpl: (async () => fakeResponse(200, imageReply())) as unknown as typeof fetch,
    });
    expect(img.dataUrl).toBe(pngDataUrl);
  });

  it('maps 400/401/403/429/5xx, network failures and aborts without leaking the key', async () => {
    const run = (status: number, body: unknown = { error: { message: `bad key ${SECRET}` } }) =>
      callGeminiText(config, { system: 's', user: 'u' }, { fetchImpl: (async () => fakeResponse(status, body)) as unknown as typeof fetch });

    await expect(run(400)).rejects.toMatchObject({ code: 'config', status: 400 });
    await expect(run(401)).rejects.toMatchObject({ code: 'auth', status: 401 });
    await expect(run(403)).rejects.toMatchObject({ code: 'forbidden', status: 403 });
    await expect(run(429)).rejects.toMatchObject({ code: 'rate_limit', status: 429 });
    await expect(run(503)).rejects.toMatchObject({ code: 'http', status: 503 });
    try {
      await run(401);
    } catch (error) {
      expect((error as Error).message).not.toContain(SECRET);
      expect((error as Error).message).toContain('***');
    }
    await expect(
      callGeminiText(config, { system: 's', user: 'u' }, {
        fetchImpl: (async () => {
          throw new TypeError('Failed to fetch');
        }) as unknown as typeof fetch,
      }),
    ).rejects.toMatchObject({ code: 'network' });

    const controller = new AbortController();
    controller.abort();
    await expect(
      callGeminiText(config, { system: 's', user: 'u' }, { signal: controller.signal, fetchImpl: (async () => fakeResponse(200, {})) as unknown as typeof fetch }),
    ).rejects.toMatchObject({ code: 'aborted' });

    expect(redactSecret(`oops ${SECRET} done`, SECRET)).toBe('oops *** done');
  });
});

/* ------------------------------------------------------------------ */
/* Prompts — flexible structure, all copy editable, no rigid layer count */
/* ------------------------------------------------------------------ */

describe('AI-first prompts', () => {
  it('generation prompt removes rigid layer counts and requires real editable text + real images', () => {
    const { system, user } = buildGenerationPrompt({
      prompt: '신제품 출시 SNS 광고',
      artboard: { width: 1080, height: 1080 },
      hasReference: true,
      brandKit: brand,
    });
    expect(system).not.toMatch(/4\s*[-~]\s*9/);
    expect(system).toContain('NO fixed layer count');
    expect(system).toContain('real, editable copy');
    expect(system).toContain('"source": "generate"|"reference"');
    expect(system).toContain('must NEVER ask for readable text');
    expect(user).toContain('신제품 출시 SNS 광고');
    expect(user).toContain('1080 × 1080 px');
    expect(user).toContain('1:1');
    expect(user).toContain('참고 이미지: 첨부됨');
    expect(user).toContain('테스트 브랜드');
    expect(user).not.toContain(SECRET);
    expect(describeRatio(1080, 1350)).toBe('4:5');
  });

  it('edit prompt sends the current document with ids, selection, reference flag and history', () => {
    const doc = createBlankDocument({ name: 'd', width: 1600, height: 900, withStarter: false });
    const text = createTextLayer(doc, { text: '원래 제목' });
    addLayer(doc, text);
    const { system, user } = buildEditPrompt({
      instruction: '제목 색만 바꿔줘',
      doc,
      selection: [text.id],
      hasReference: false,
      brandKit: null,
      history: [{ role: 'user', text: '이전 요청' }],
    });
    expect(system).toContain('scope = "patch"');
    expect(system).toContain('Never rebuild the whole layout');
    expect(system).toContain('regenerate_image');
    expect(system).toContain('use_reference_image');
    expect(user).toContain('원래 제목');
    expect(user).toContain(text.id);
    expect(user).toContain('이전 요청');
    expect(user).toContain('1600 × 900 px');
    expect(user).toContain('16:9');
  });

  it('image prompt carries style, palette, aspect ratio, reference and no-text rule', () => {
    const prompt = buildImagePrompt({
      prompt: 'a glass perfume bottle on silk',
      style: 'photo',
      palette: ['#140D24', '#E8B86D'],
      layerAspect: '4:5',
      hasReference: true,
      asBackground: true,
    });
    expect(prompt).toContain('glass perfume bottle');
    expect(prompt).toContain('#140D24');
    expect(prompt).toContain('Aspect ratio 4:5');
    expect(prompt).toContain('reference image');
    expect(prompt).toContain('Do NOT render any text');
    expect(closestAspectRatio(1080, 1350)).toBe('4:5');
    expect(closestAspectRatio(1600, 900)).toBe('16:9');
    expect(closestAspectRatio(1080, 1920)).toBe('9:16');
    expect(closestAspectRatio(1000, 1000)).toBe('1:1');
  });
});

/* ------------------------------------------------------------------ */
/* Plan parsing + layer conversion                                      */
/* ------------------------------------------------------------------ */

describe('AI plan schema + conversion', () => {
  it('accepts a complete generation plan with text, shape and image layers', () => {
    const plan = parseGenerationPlan({
      direction: '미드나잇 퍼플로 우아하게 구성했어요.',
      drafts: [
        {
          label: '미드나잇',
          background: '#140D24',
          layers: [
            { type: 'image', name: '배경', x: 0, y: 0, width: 1080, height: 1350, source: 'generate', prompt: 'dark plum silk', style: 'background' },
            { type: 'shape', shape: 'rect', x: 84, y: 1122, width: 330, height: 92, fill: '#fff', cornerRadius: 46 },
            { type: 'text', text: 'AURORA', x: 80, y: 158, width: 820, height: 170, fontSize: 150, fontWeight: 800, color: '#FFFFFF', fontFamily: 'Georgia' },
          ],
        },
      ],
    });
    expect(AiGenerationPlanSchema.safeParse(plan).success).toBe(true);
    expect(plan.drafts[0].layers).toHaveLength(3);
    const reqs = collectDraftImageRequests(plan.drafts[0], { width: 1080, height: 1350 });
    expect(reqs).toHaveLength(1);
    expect(reqs[0].key).toBe('d0');
    expect(reqs[0].aspectRatio).toBe('4:5');
    expect(reqs[0].asBackground).toBe(true);
  });

  it('rejects strict-schema violations (no scripts, URLs, extra fields or empty drafts)', () => {
    expect(() => parseGenerationPlan('{"direction":"x","drafts":[]}')).toThrow(/형식/);
    expect(() => parseGenerationPlan({ direction: 'x', drafts: [{ layers: [{ type: 'text', text: 'hi', x: 0, y: 0, width: 10, height: 10, fontSize: 20, html: '<b>x</b>' }] }] })).toThrow();
    expect(() =>
      parseGenerationPlan({ direction: 'x', drafts: [{ layers: [{ type: 'image', x: 0, y: 0, width: 10, height: 10, src: 'https://evil.example/x.png' }] }] }),
    ).toThrow();
    // generated image layer without prompt is rejected
    expect(AiLayerSchema.safeParse({ type: 'image', x: 0, y: 0, width: 10, height: 10, source: 'generate' }).success).toBe(false);
    // reference layer does not need a prompt
    expect(AiLayerSchema.safeParse({ type: 'image', x: 0, y: 0, width: 10, height: 10, source: 'reference' }).success).toBe(true);
    expect(() => extractJsonObject('not json at all')).toThrow(AiError);
    expect(extractJsonObject('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJsonObject('Here: {"a":2} thanks')).toEqual({ a: 2 });
  });

  it('converts drafts to strict layers: clamped geometry, allow-listed fonts/colors, no empty image slots', () => {
    const doc = createBlankDocument({ name: 'd', width: 1080, height: 1080, withStarter: false });
    const layers = draftToDocLayers(
      {
        label: 'x',
        background: '#AABBCC',
        layers: [
          { type: 'text', text: '  제목<script>alert(1)</script>  ', x: 5000, y: -200, width: 5000, height: 3000, fontSize: 380, fontFamily: 'Comic Sans', color: '#FF00FF' },
          { type: 'shape', shape: 'ellipse', x: 20, y: 30, width: 100, height: 80, fill: '#00ff00' },
          { type: 'image', name: '생성 사진', x: 10, y: 10, width: 200, height: 200, source: 'generate', prompt: 'a coffee cup' },
          { type: 'image', name: '레퍼런스', x: 0, y: 0, width: 100, height: 100, source: 'reference' },
          { type: 'image', name: '누락', x: 0, y: 0, width: 100, height: 100, source: 'generate', prompt: 'something' },
        ],
      },
      doc.artboard,
      { generated: new Map([['d2', 'as_generated']]), referenceAssetId: 'as_ref', brandKit: brand },
    );
    const texts = layers.filter((l) => l.type === 'text');
    expect(texts).toHaveLength(1);
    const text = texts[0];
    if (text.type === 'text') {
      expect(text.x).toBe(0);
      expect(text.y).toBe(0);
      expect(text.width).toBe(1080);
      expect(text.height).toBe(1080);
      expect(text.fontSize).toBe(380);
      expect(text.fontFamily).toBe('Noto Sans KR');
      expect(text.color).toBe('#FF00FF');
      expect(text.text.startsWith('제목')).toBe(true);
    }
    const shapes = layers.filter((l) => l.type === 'shape');
    expect(shapes).toHaveLength(1);
    const images = layers.filter((l) => l.type === 'image');
    // the third generated image without an asset is dropped — never an empty slot
    expect(images).toHaveLength(2);
    if (images[0].type === 'image') expect(images[0].assetId).toBe('as_generated');
    if (images[1].type === 'image') expect(images[1].assetId).toBe('as_ref');
    expect(resolveFontKey('georgia', 'Noto Sans KR')).toBe('Georgia');
    expect(resolveFontKey('Pretendard', 'Noto Sans KR')).toBe('Pretendard');
  });
});

/* ------------------------------------------------------------------ */
/* Conversational edit operations                                       */
/* ------------------------------------------------------------------ */

function sampleDoc() {
  const doc = createBlankDocument({ name: '디자인', width: 1080, height: 1080, withStarter: false });
  const bg = createShapeLayer(doc, 'rect');
  const photo = createImageSlotLayer(doc, { name: '사진', assetId: 'as_photo', x: 600, y: 500, width: 240, height: 240 });
  const title = createTextLayer(doc, { text: '원래 제목', name: '제목' });
  const sub = createTextLayer(doc, { text: '원래 부제', name: '부제' });
  addLayer(doc, bg);
  addLayer(doc, photo);
  addLayer(doc, title);
  addLayer(doc, sub);
  applyLayerPatch(doc, bg.id, { x: 0, y: 0, width: 1080, height: 1080, fill: '#FAFAFD', cornerRadius: 0 });
  applyLayerPatch(doc, title.id, { x: 120, y: 140, width: 700, height: 120, fontSize: 84, color: '#111111', fontWeight: 800 });
  applyLayerPatch(doc, sub.id, { x: 120, y: 300, width: 600, height: 80, fontSize: 32, color: '#555555' });
  return doc;
}

describe('conversational edit plan (minimal diff, preserves manual edits)', () => {
  it('parses patch operations and rejects invalid ones', () => {
    const plan = parseEditPlan({
      direction: '제목만 바꿨어요.',
      scope: 'patch',
      operations: [{ op: 'update_layer', id: 'l_1', patch: { text: '새 제목' } }],
    });
    expect(plan.operations).toHaveLength(1);
    expect(AiEditPlanSchema.safeParse({ direction: 'x', scope: 'full' }).success).toBe(false);
    expect(() => parseEditPlan({ direction: 'x', scope: 'patch', operations: [{ op: 'update_layer', id: 'l_1', patch: { assetId: 'as_evil' } }] })).toThrow();
    expect(() => parseEditPlan({ direction: 'x', scope: 'patch', operations: [{ op: 'exec', cmd: 'rm' }] })).toThrow();
    expect(() => parseEditPlan({ direction: 'x', scope: 'patch', operations: [{ op: 'set_artboard' }] })).toThrow();
  });

  it('updates only requested layers and keeps every other layer byte-for-byte', () => {
    const doc = sampleDoc();
    const title = doc.layers.find((l) => l.name === '제목')!;
    const sub = doc.layers.find((l) => l.name === '부제')!;
    const photo = doc.layers.find((l) => l.type === 'image')!;
    const before = new Map<string, string>(doc.layers.map((l) => [l.id, JSON.stringify(l)]));

    const plan = parseEditPlan({
      direction: '제목을 새 제목으로 바꾸고 글자를 키웠어요.',
      scope: 'patch',
      operations: [{ op: 'update_layer', id: title.id, patch: { text: '새 제목', fontSize: 96 } }],
    });
    const result = applyEditPlan(doc, plan, { generatedImages: new Map(), referenceAssetId: null });
    expect(result.applied).toBe(1);
    expect(result.skipped).toBe(0);
    expect(result.changedLayerIds).toEqual([title.id]);
    const newTitle = result.doc.layers.find((l) => l.id === title.id)!;
    if (newTitle.type === 'text') {
      expect(newTitle.text).toBe('새 제목');
      expect(newTitle.fontSize).toBe(96);
      // untouched properties of the same layer stay
      expect(newTitle.x).toBe(120);
      expect(newTitle.color).toBe('#111111');
    }
    for (const layer of result.doc.layers) {
      if (layer.id === title.id) continue;
      expect(JSON.stringify(layer)).toBe(before.get(layer.id));
    }
    // original document is never mutated
    expect(doc.layers.find((l) => l.id === title.id)).toMatchObject({ text: '원래 제목' });
    expect(result.doc.layers.find((l) => l.id === sub.id)).toMatchObject({ text: '원래 부제' });
    expect(result.doc.layers.find((l) => l.id === photo.id)).toMatchObject({ width: photo.width });
  });

  it('applies background, artboard, add/remove, regenerate_image and use_reference_image ops', () => {
    const doc = sampleDoc();
    const photo = doc.layers.find((l) => l.type === 'image')!;
    const plan = parseEditPlan({
      direction: '배경과 비율을 바꾸고 이미지를 새로 그렸어요.',
      scope: 'patch',
      operations: [
        { op: 'set_background', background: '#0B1020' },
        { op: 'set_artboard', ratio: '16:9' },
        { op: 'add_layer', index: 0, layer: { type: 'image', name: '새 배경', x: 0, y: 0, width: 1600, height: 900, source: 'generate', prompt: 'deep blue gradient' } },
        { op: 'add_layer', layer: { type: 'text', name: 'CTA', text: '지금 보기', x: 96, y: 700, width: 300, height: 60, fontSize: 36, color: '#FFFFFF' } },
        { op: 'remove_layer', id: doc.layers.find((l) => l.name === '부제')!.id },
        { op: 'regenerate_image', id: photo.id, prompt: 'glass bottle product shot' },
      ],
    });
    const reqs = collectEditImageRequests(plan.operations!, doc);
    expect(reqs.map((r) => r.key)).toEqual(['op:2', 'op:5']);
    expect(reqs[1].aspectRatio).toBe('1:1');

    const result = applyEditPlan(doc, { ...plan, scope: 'patch' }, {
      generatedImages: new Map([['op:2', 'as_bg'], ['op:5', 'as_new']]),
      referenceAssetId: 'as_ref',
    });
    expect(result.applied).toBe(6);
    expect(result.skipped).toBe(0);
    expect(result.doc.artboard).toEqual({ width: 1600, height: 900, background: '#0B1020' });
    expect(result.doc.layers[0]).toMatchObject({ name: '새 배경', assetId: 'as_bg', type: 'image' });
    expect(result.doc.layers.some((l) => l.name === '부제')).toBe(false);
    expect(result.doc.layers.some((l) => l.type === 'text' && l.text === '지금 보기')).toBe(true);
    expect(result.doc.layers.find((l) => l.id === photo.id)).toMatchObject({ assetId: 'as_new', crop: { x: 0, y: 0, w: 1, h: 1 } });

    // reference swap
    const refPlan = parseEditPlan({
      direction: '첨부한 사진으로 바꿨어요.',
      scope: 'patch',
      operations: [{ op: 'use_reference_image', id: photo.id }],
    });
    const refResult = applyEditPlan(result.doc, refPlan, { generatedImages: new Map(), referenceAssetId: 'as_ref' });
    expect(refResult.doc.layers.find((l) => l.id === photo.id)).toMatchObject({ assetId: 'as_ref' });
    // without a reference image the op is skipped and the doc is unchanged
    const skipped = applyEditPlan(result.doc, refPlan, { generatedImages: new Map(), referenceAssetId: null });
    expect(skipped.applied).toBe(0);
    expect(skipped.skipped).toBe(1);
    expect(skipped.doc.layers.find((l) => l.id === photo.id)).toMatchObject({ assetId: 'as_new' });
  });

  it('skips locked or unknown layers and never lets a patch swap image assets', () => {
    const doc = sampleDoc();
    const title = doc.layers.find((l) => l.name === '제목')!;
    const photo = doc.layers.find((l) => l.type === 'image')!;
    title.locked = true;
    const plan = parseEditPlan({
      direction: '바꿨어요.',
      scope: 'patch',
      operations: [
        { op: 'update_layer', id: title.id, patch: { text: '잠긴 제목' } },
        { op: 'update_layer', id: 'l_missing', patch: { text: '없음' } },
        { op: 'remove_layer', id: title.id },
        { op: 'update_layer', id: photo.id, patch: { x: 44, y: 55, fill: '#FF0000' } },
      ],
    });
    const result = applyEditPlan(doc, plan, { generatedImages: new Map(), referenceAssetId: null });
    expect(result.applied).toBe(1);
    expect(result.skipped).toBe(3);
    expect(result.doc.layers.find((l) => l.id === title.id)).toMatchObject({ text: '원래 제목' });
    expect(result.doc.layers.find((l) => l.id === photo.id)).toMatchObject({ x: 44, y: 55, assetId: 'as_photo', type: 'image' });
  });
});

/* ------------------------------------------------------------------ */
/* Engine orchestration (injected fetch + decoder)                      */
/* ------------------------------------------------------------------ */

describe('generation + edit engine', () => {
  const calls: Array<{ url: string; body: any }> = [];
  function engineDeps(reply: (url: string, body: any) => unknown): EngineDeps {
    calls.length = 0;
    return {
      config,
      fetchImpl: (async (url: string, init: RequestInit) => {
        const body = JSON.parse(String(init.body));
        calls.push({ url, body });
        return fakeResponse(200, reply(url, body));
      }) as unknown as typeof fetch,
      decodeImage: async () => ({ width: 1080, height: 1350 }),
    };
  }

  const plan = {
    direction: '미드나잇 퍼플과 골드로 우아하게 구성했어요.',
    drafts: [
      {
        label: '미드나잇 퍼퓱',
        background: '#140D24',
        layers: [
          { type: 'image', name: '배경 아트', x: 0, y: 0, width: 1080, height: 1350, source: 'generate', prompt: 'glass perfume bottle', style: 'photo' },
          { type: 'shape', shape: 'rect', name: 'CTA 버튼', x: 84, y: 1122, width: 330, height: 92, fill: '#FFFFFF', cornerRadius: 46 },
          { type: 'text', name: '제목', text: 'AURORA', x: 80, y: 158, width: 820, height: 170, fontSize: 150, fontWeight: 800, color: '#FFFFFF', fontFamily: 'Georgia' },
        ],
      },
    ],
  };

  it('generateDesigns: text plan → image model → validated editable layers + real image asset', async () => {
    const deps = engineDeps((url) => (url.includes('gemini-test-text') ? textReply(plan) : imageReply()));
    const reference: AssetRecord = makeAsset('as_ref', { width: 400, height: 300 });
    const result = await generateDesigns(
      { prompt: '겨울 향수 포스터', artboard: { width: 1080, height: 1350 }, reference },
      deps,
    );
    expect(calls).toHaveLength(2);
    expect(calls[0].url).toContain('gemini-test-text:generateContent');
    expect(calls[0].body.generationConfig.responseMimeType).toBe('application/json');
    // the reference image is sent as inlineData only when the user attached one
    expect(calls[0].body.contents[0].parts.some((p: any) => p.inlineData?.mimeType === 'image/png')).toBe(true);
    expect(calls[1].url).toContain('gemini-test-image:generateContent');
    expect(calls[1].body.generationConfig.responseModalities).toEqual(['TEXT', 'IMAGE']);
    expect(calls[1].body.generationConfig.imageConfig.aspectRatio).toBe('4:5');
    expect(calls[1].body.contents[0].parts[0].text).toContain('glass perfume bottle');
    expect(calls[1].body.contents[0].parts[0].text).toContain('Do NOT render any text');

    expect(result.direction).toContain('미드나잇');
    expect(result.drafts).toHaveLength(1);
    const draft = result.drafts[0];
    expect(draft.label).toBe('미드나잇 퍼퓱');
    expect(draft.doc.artboard).toEqual({ width: 1080, height: 1350, background: '#140D24' });
    expect(draft.doc.layers.map((l) => l.type)).toEqual(['image', 'shape', 'text']);
    const imageLayer = draft.doc.layers[0];
    expect(imageLayer.type).toBe('image');
    if (imageLayer.type === 'image') {
      expect(imageLayer.assetId).toBe(draft.assets[0].id);
    }
    expect(draft.assets).toHaveLength(1);
    expect(draft.assets[0].dataUrl).toMatch(/^data:image\/png;base64,/);
    expect(draft.assets[0].width).toBe(1080);
    // no empty image slots anywhere
    expect(draft.doc.layers.filter((l) => l.type === 'image' && !l.assetId)).toHaveLength(0);
  });

  it('generateDesigns sends no reference inline data when none is attached', async () => {
    const deps = engineDeps((url) => (url.includes('gemini-test-text') ? textReply(plan) : imageReply()));
    await generateDesigns({ prompt: '포스터', artboard: { width: 1080, height: 1350 } }, deps);
    expect(calls[0].body.contents[0].parts.every((p: any) => !p.inlineData)).toBe(true);
    expect(calls[1].body.contents[0].parts.every((p: any) => !p.inlineData)).toBe(true);
  });

  it('generateDesigns keeps usable text/shape layers, never invents an image and reports a warning when the image model returns no image', async () => {
    const deps = engineDeps((url) => (url.includes('gemini-test-text') ? textReply(plan) : { candidates: [{ content: { parts: [{ text: 'sorry' }] } }] }));
    const result = await generateDesigns({ prompt: '포스터', artboard: { width: 1080, height: 1350 } }, deps);
    expect(result.drafts).toHaveLength(1);
    const doc = result.drafts[0].doc;
    // no image layer is ever invented without a real asset
    expect(doc.layers.filter((l) => l.type === 'image')).toHaveLength(0);
    expect(doc.layers.some((l) => l.type === 'text')).toBe(true);
    expect(doc.layers.some((l) => l.type === 'shape')).toBe(true);
    expect(result.warnings.length).toBe(1);
    expect(result.warnings[0]).toContain('만들지 못해');
  });

  it('editDesign (patch) applies a minimal diff, preserves manual edits and regenerates an image', async () => {
    const doc = sampleDoc();
    const photo = doc.layers.find((l) => l.type === 'image')!;
    // simulate a manual edit the user made earlier
    applyLayerPatch(doc, photo.id, { x: 640, y: 520, width: 260, height: 260 });
    const title = doc.layers.find((l) => l.name === '제목')!;
    const beforeOther = JSON.stringify(doc.layers.find((l) => l.name === '부제')!);

    const editPlan = {
      direction: '제목을 바꾸고 사진을 새로 그렸어요.',
      scope: 'patch',
      operations: [
        { op: 'update_layer', id: title.id, patch: { text: '봄맞이 특가' } },
        { op: 'regenerate_image', id: photo.id, prompt: 'spring sale abstract floral' },
      ],
    };
    const deps = engineDeps((url) => (url.includes('gemini-test-text') ? textReply(editPlan) : imageReply()));
    const result = await editDesign(
      { instruction: '제목을 봄맞이 특가로, 사진 분위기도 바꿔줘', doc, selection: [title.id], history: [] },
      deps,
    );
    expect(result.scope).toBe('patch');
    expect(result.applied).toBe(2);
    expect(calls).toHaveLength(2);
    expect(calls[0].body.contents[0].parts[0].text).toContain(title.id);
    expect(calls[0].body.contents[0].parts[0].text).toContain('원래 제목');
    expect(result.doc).toBeDefined();
    const next = result.doc!;
    expect(next.layers.find((l) => l.id === title.id)).toMatchObject({ text: '봄맞이 특가', x: 120, fontSize: 84 });
    expect(JSON.stringify(next.layers.find((l) => l.name === '부제')!)).toBe(beforeOther);
    expect(next.layers.find((l) => l.id === photo.id)).toMatchObject({ assetId: result.assets[0].id, x: 640, y: 520, width: 260, height: 260 });
    expect(next.artboard).toEqual(doc.artboard);
    // the source document used for the request is untouched
    expect(doc.layers.find((l) => l.id === title.id)).toMatchObject({ text: '원래 제목' });
  });

  it('editDesign (full) returns new drafts without touching the current document', async () => {
    const doc = sampleDoc();
    const editPlan = { direction: '완전히 새로 만들었어요.', scope: 'full', drafts: plan.drafts };
    const deps = engineDeps((url) => (url.includes('gemini-test-text') ? textReply(editPlan) : imageReply()));
    const result = await editDesign({ instruction: '처음부터 완전히 새로 만들어줘', doc, selection: [], history: [] }, deps);
    expect(result.scope).toBe('full');
    expect(result.doc).toBeUndefined();
    expect(result.drafts).toHaveLength(1);
    expect(result.drafts![0].doc.layers.map((l) => l.type)).toEqual(['image', 'shape', 'text']);
    expect(doc.layers.find((l) => l.name === '제목')).toMatchObject({ text: '원래 제목' });
  });

  it('editDesign (patch) skips only the failed image op and preserves the original layer byte-for-byte', async () => {
    const doc = sampleDoc();
    const photo = doc.layers.find((l) => l.type === 'image')!;
    const snapshot = JSON.stringify(doc);
    const editPlan = { direction: 'x', scope: 'patch', operations: [{ op: 'regenerate_image', id: photo.id, prompt: 'a new floral image' }] };
    const deps = engineDeps((url) => (url.includes('gemini-test-text') ? textReply(editPlan) : { candidates: [{ finishReason: 'IMAGE_SAFETY' }] }));
    const result = await editDesign({ instruction: '바꿔줘', doc, selection: [], history: [] }, deps);
    expect(result.scope).toBe('patch');
    expect(result.applied).toBe(0);
    expect(result.skipped).toBe(1);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('건너뛰고');
    expect(JSON.stringify(result.doc)).toBe(snapshot);
    expect(JSON.stringify(doc)).toBe(snapshot);
  });
});
