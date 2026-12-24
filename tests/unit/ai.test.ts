import { describe, expect, it } from 'vitest';
import { buildMockDraft } from '../../src/ai/mock';
import { draftToLayers, extractJsonObject, parseDraft, resolveFontKey } from '../../src/ai/parse';
import { buildGenerationPrompt, describeRatio } from '../../src/ai/prompt';
import {
  AiError,
  buildProviderRequest,
  callModel,
  extractResponseText,
  providerInfo,
  redactSecret,
  validateCompatibleBaseUrl,
  type AiSettings,
} from '../../src/ai/providers';
import { createBrandKit, createBlankDocument } from '../../src/domain/defaults';
import { createTextLayer } from '../../src/domain/documentOps';
import { LayoutDraftSchema } from '../../src/domain/schema';

const brand = createBrandKit({ name: '테스트 브랜드', colors: ['#112233', '#222222', '#FAFAFA', '#A78BFA'] });
const SECRET = ['sk', 'test', 'leak', '1234567890'].join('-');

function fakeResponse(status: number, body: unknown) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => (typeof body === 'string' ? JSON.parse(body) : body),
    text: async () => text,
  } as unknown as Response;
}

function settings(provider: AiSettings['provider'], extra: Partial<AiSettings> = {}): AiSettings {
  return { provider, model: '', baseUrl: '', apiKey: SECRET, ...extra };
}

describe('prompt building', () => {
  it('sends only prompt, purpose, artboard and brand info', () => {
    const { system, user } = buildGenerationPrompt({
      prompt: '신제품 SNS 게시물',
      purpose: 'SNS 게시물',
      mode: 'artboard',
      artboard: { width: 1080, height: 1080 },
      brandKit: brand,
      selectedLayers: [],
    });
    expect(system).toContain('layout draft contract');
    expect(system).toContain('Never return HTML');
    expect(user).toContain('신제품 SNS 게시물');
    expect(user).toContain('1080 × 1080 px');
    expect(user).toContain('1:1');
    expect(user).toContain('테스트 브랜드');
    expect(user).toContain('#112233');
    expect(user).not.toContain(SECRET);
    expect(user).not.toContain('assets/');
  });

  it('summarises selected layers for selection redesign without binary data', () => {
    const doc = createBlankDocument({ name: 'x', width: 1600, height: 900 });
    const text = createTextLayer(doc, { text: '선택 제목' });
    const { user } = buildGenerationPrompt({
      prompt: '색을 바꿔줘',
      purpose: '',
      mode: 'selection',
      artboard: { width: 1600, height: 900 },
      brandKit: null,
      selectedLayers: [text],
    });
    expect(user).toContain('선택 레이어 재디자인');
    expect(user).toContain('선택 제목');
    expect(user).toContain('16:9');
    expect(describeRatio(1080, 1350)).toBe('4:5');
  });
});

describe('draft parsing + conversion', () => {
  it('extracts JSON from fenced or prose replies', () => {
    expect(extractJsonObject('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJsonObject('Here you go: {"a":2} thanks')).toEqual({ a: 2 });
    expect(() => extractJsonObject('not json at all')).toThrow(AiError);
  });

  it('rejects schema violations instead of applying them', () => {
    expect(() => parseDraft('{"layers":[]}')).toThrow(/스키마/);
    expect(() => parseDraft('{"layers":[{"type":"text","text":"x","x":0,"y":0,"width":10,"height":10,"fontSize":20,"script":"alert(1)"}]}')).toThrow();
    expect(() => parseDraft('{"layers":[{"type":"image","x":0,"y":0,"width":10,"height":10,"src":"https://evil.example/x.png"}]}')).toThrow();
  });

  it('clamps geometry to the artboard and allow-lists fonts/colours', () => {
    const doc = createBlankDocument({ name: 'd', width: 1080, height: 1080, withStarter: false });
    const draft = parseDraft({
      background: '#abc',
      layers: [
        {
          type: 'text',
          text: '  제목<script>alert(1)</script>  ',
          x: 5000,
          y: -200,
          width: 5000,
          height: 3000,
          fontSize: 380,
          fontFamily: 'Comic Sans',
          color: '#FF00FF',
        },
        { type: 'shape', shape: 'ellipse', x: 20, y: 30, width: 100, height: 80, fill: '#00ff00' },
        { type: 'image', name: '사진', x: 10, y: 10, width: 200, height: 200 },
      ],
    });
    expect(draft.background).toBe('#AABBCC');
    const layers = draftToLayers(draft, doc, brand);
    expect(layers).toHaveLength(3);
    const text = layers[0];
    expect(text.type).toBe('text');
    if (text.type === 'text') {
      expect(text.x).toBe(0);
      expect(text.y).toBe(0);
      expect(text.width).toBe(1080);
      expect(text.height).toBe(1080);
      expect(text.fontSize).toBe(380);
      expect(text.fontFamily).toBe('Noto Sans KR');
      expect(text.color).toBe('#FF00FF');
      expect(text.text).toContain('<script>alert(1)</script>');
      expect(text.text.startsWith('제목')).toBe(true);
    }
    const shape = layers[1];
    expect(shape.type).toBe('shape');
    const image = layers[2];
    expect(image.type).toBe('image');
    if (image.type === 'image') expect(image.assetId).toBeNull();
    expect(resolveFontKey('georgia', 'Noto Sans KR')).toBe('Georgia');
    expect(resolveFontKey('Pretendard', 'Noto Sans KR')).toBe('Pretendard');
  });
});

describe('mock adapter (dev/test only)', () => {
  it.each([
    [1080, 1080],
    [1600, 900],
    [1080, 1350],
  ])('builds a valid draft for %ix%i with text, shape and image slot layers', (w, h) => {
    const draft = buildMockDraft({
      prompt: '봄 시즌 신제품 출시 SNS 게시물',
      purpose: 'SNS 게시물',
      artboard: { width: w, height: h },
      brandKit: brand,
      mode: 'artboard',
    });
    expect(LayoutDraftSchema.safeParse(draft).success).toBe(true);
    const types = new Set(draft.layers.map((l) => l.type));
    expect(types.has('text')).toBe(true);
    expect(types.has('shape')).toBe(true);
    expect(types.has('image')).toBe(true);
    for (const layer of draft.layers) {
      expect(layer.x).toBeGreaterThanOrEqual(0);
      expect(layer.y).toBeGreaterThanOrEqual(0);
      expect(layer.x + layer.width).toBeLessThanOrEqual(w + 0.01);
      expect(layer.y + layer.height).toBeLessThanOrEqual(h + 0.01);
    }
    const doc = createBlankDocument({ name: 'm', width: w, height: h, withStarter: false });
    const layers = draftToLayers(draft, doc, brand);
    expect(layers.length).toBe(draft.layers.length);
  });

  it('is deterministic and supports selection redesign', () => {
    const input = {
      prompt: '버튼 강조',
      purpose: '',
      artboard: { width: 1080, height: 1080 },
      brandKit: brand,
      mode: 'selection' as const,
      selectedLayers: [],
    };
    expect(buildMockDraft(input)).toEqual(buildMockDraft(input));
    const doc = createBlankDocument({ name: 'm', width: 1080, height: 1080 });
    const shape = doc.layers[0];
    const draft = buildMockDraft({ ...input, selectedLayers: [shape] });
    expect(draft.title).toContain('재디자인');
    expect(draft.layers.length).toBeGreaterThan(0);
  });
});

describe('BYOK providers — request contracts (no network)', () => {
  it('builds official endpoints with keys in headers, never in URLs', () => {
    const openai = buildProviderRequest(settings('openai', { model: 'gpt-x' }), { system: 's', user: 'u' });
    expect(openai.url).toBe('https://api.openai.com/v1/chat/completions');
    expect(openai.headers.Authorization).toBe(`Bearer ${SECRET}`);
    expect(openai.body.model).toBe('gpt-x');
    expect(openai.url).not.toContain(SECRET);

    const anthropic = buildProviderRequest(settings('anthropic'), { system: 's', user: 'u' });
    expect(anthropic.url).toBe('https://api.anthropic.com/v1/messages');
    expect(anthropic.headers['x-api-key']).toBe(SECRET);
    expect(anthropic.headers['anthropic-dangerous-direct-browser-access']).toBe('true');
    expect(anthropic.url).not.toContain(SECRET);

    const gemini = buildProviderRequest(settings('gemini', { model: 'gemini-x' }), { system: 's', user: 'u' });
    expect(gemini.url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-x:generateContent');
    expect(gemini.headers['x-goog-api-key']).toBe(SECRET);
    expect(gemini.url).not.toContain(SECRET);

    const compat = buildProviderRequest(
      settings('compatible', { baseUrl: 'https://api.example.com/v1/', model: 'local-1' }),
      { system: 's', user: 'u' },
    );
    expect(compat.url).toBe('https://api.example.com/v1/chat/completions');
    expect(compat.headers.Authorization).toBe(`Bearer ${SECRET}`);
  });

  it('requires a key for official providers and validates compatible URLs', () => {
    expect(() => buildProviderRequest(settings('openai', { apiKey: '' }), { system: 's', user: 'u' })).toThrow(AiError);
    expect(() => buildProviderRequest(settings('compatible', { baseUrl: 'http://evil.example/v1', model: 'm' }), { system: 's', user: 'u' })).toThrow(AiError);
    expect(() => buildProviderRequest(settings('compatible', { baseUrl: '', model: 'm' }), { system: 's', user: 'u' })).toThrow(AiError);
    expect(validateCompatibleBaseUrl('https://api.example.com/v1')).toBe(true);
    expect(validateCompatibleBaseUrl('http://127.0.0.1:11434/v1')).toBe(true);
    expect(validateCompatibleBaseUrl('http://remote.example/v1')).toBe(false);
    expect(providerInfo('mock').live).toBe(false);
    expect(providerInfo('openai').live).toBe(true);
  });

  it('parses each provider response shape', () => {
    expect(extractResponseText('openai', { choices: [{ message: { content: '{"a":1}' } }] })).toBe('{"a":1}');
    expect(extractResponseText('compatible', { choices: [{ message: { content: [{ type: 'text', text: 'x' }] } }] })).toBe('x');
    expect(extractResponseText('anthropic', { content: [{ type: 'text', text: 'A' }, { type: 'text', text: 'B' }] })).toBe('AB');
    expect(extractResponseText('gemini', { candidates: [{ content: { parts: [{ text: 'G' }] } }] })).toBe('G');
    expect(() => extractResponseText('gemini', { candidates: [{ finishReason: 'SAFETY' }] })).toThrow(/SAFETY/);
  });

  it('calls the model through the injected fetch and sends the documented body', async () => {
    let captured: { url?: string; init?: RequestInit } = {};
    const fetchImpl = (async (url: string, init: RequestInit) => {
      captured = { url, init };
      return fakeResponse(200, { choices: [{ message: { content: '{"layers":[]}' } }] });
    }) as unknown as typeof fetch;
    const text = await callModel(settings('openai', { model: 'gpt-x' }), { system: 'S', user: 'U', fetchImpl });
    expect(text).toBe('{"layers":[]}');
    expect(captured.url).toBe('https://api.openai.com/v1/chat/completions');
    const headers = captured.init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Bearer ${SECRET}`);
    expect(captured.init?.credentials).toBe('omit');
    const body = JSON.parse(String(captured.init?.body));
    expect(body.messages[0]).toEqual({ role: 'system', content: 'S' });
    expect(body.response_format).toEqual({ type: 'json_object' });
  });

  it('maps 401/403/429, network failures and aborts without leaking the key', async () => {
    const run = (status: number, body: unknown = { error: { message: `bad key ${SECRET}` } }) =>
      callModel(settings('openai'), {
        system: 's',
        user: 'u',
        fetchImpl: (async () => fakeResponse(status, body)) as unknown as typeof fetch,
      });

    await expect(run(401)).rejects.toMatchObject({ code: 'auth', status: 401 });
    await expect(run(403)).rejects.toMatchObject({ code: 'forbidden', status: 403 });
    await expect(run(429)).rejects.toMatchObject({ code: 'rate_limit', status: 429 });
    try {
      await run(401);
    } catch (error) {
      expect((error as Error).message).not.toContain(SECRET);
      expect((error as Error).message).toContain('***');
    }

    await expect(
      callModel(settings('openai'), {
        system: 's',
        user: 'u',
        fetchImpl: (async () => {
          throw new TypeError('Failed to fetch');
        }) as unknown as typeof fetch,
      }),
    ).rejects.toMatchObject({ code: 'network' });

    const controller = new AbortController();
    controller.abort();
    await expect(
      callModel(settings('openai'), { system: 's', user: 'u', signal: controller.signal, fetchImpl: (async () => fakeResponse(200, {})) as unknown as typeof fetch }),
    ).rejects.toMatchObject({ code: 'aborted' });

    expect(redactSecret(`oops ${SECRET} done`, SECRET)).toBe('oops *** done');
  });
});
