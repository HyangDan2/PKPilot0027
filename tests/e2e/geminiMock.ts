import fs from 'node:fs';
import path from 'node:path';
import type { Page, Route } from '@playwright/test';
import { ART_DIR } from './helpers';

/**
 * E2E transport mock for the official Gemini generateContent endpoint.
 * Nothing here is app code: the browser talks to the real endpoint URL and
 * this Playwright route answers with contract-shaped responses (text plan JSON
 * + inlineData raster images) so the real parsing/engine/renderer pipeline runs.
 * Live BYOK generation itself remains NOT RUN without a real key.
 */

type Plan = Record<string, any>;

export interface GeminiMockState {
  queuedGenerations: Plan[];
  queuedEdits: Plan[];
  /** REV07 — queued critique plans (first round) and follow-up plans (after tool results). */
  queuedCritiques: Plan[];
  queuedCritiqueFollowups: Plan[];
  textRequests: Array<{ url: string; headers: Record<string, string>; body: any; system: string; user: string }>;
  imageRequests: Array<{ url: string; headers: Record<string, string>; body: any; prompt: string; aspectRatio: string }>;
  critiqueRequests: Array<{ user: string; followup: boolean }>;
  allRequests: Array<{ url: string; headers: Record<string, string>; body: any }>;
}

const artCache: Record<string, string> = {};
function artBase64(name: string): string {
  if (!artCache[name]) {
    const file = path.join(ART_DIR, name);
    artCache[name] = fs.readFileSync(file).toString('base64');
  }
  return artCache[name];
}

function scaleLayers(layers: Plan[], baseW: number, baseH: number, targetW: number, targetH: number): Plan[] {
  const sx = targetW / baseW;
  const sy = targetH / baseH;
  const s = Math.min(sx, sy);
  return layers.map((l) => ({
    ...l,
    x: Math.round(l.x * sx),
    y: Math.round(l.y * sy),
    width: Math.round(l.width * sx),
    height: Math.round(l.height * sy),
    ...(l.type === 'text' ? { fontSize: Math.max(8, Math.round(l.fontSize * s)) } : {}),
    ...(l.type === 'shape'
      ? {
          ...(l.strokeWidth ? { strokeWidth: Math.max(1, Math.round(l.strokeWidth * s)) } : {}),
          ...(l.cornerRadius ? { cornerRadius: Math.round(l.cornerRadius * s) } : {}),
        }
      : {}),
  }));
}

const AURORA_LAYERS: Plan[] = [
  { type: 'image', name: '배경 아트', x: 0, y: 0, width: 1080, height: 1350, source: 'generate', style: 'photo', prompt: 'luxury glass perfume bottle on dark plum silk, warm golden glow, soft bokeh, studio product photography' },
  { type: 'shape', shape: 'rect', name: '골드 라인', x: 84, y: 838, width: 64, height: 6, fill: '#E8B86D', cornerRadius: 3 },
  { type: 'text', name: '아이브로우', text: 'NEW FRAGRANCE', x: 84, y: 112, width: 520, height: 40, fontSize: 26, fontWeight: 700, color: '#F2C879', fontFamily: 'Arial', letterSpacing: 6 },
  { type: 'text', name: '제목', text: 'AURORA', x: 80, y: 158, width: 820, height: 170, fontSize: 150, fontWeight: 800, color: '#FFFFFF', fontFamily: 'Georgia', letterSpacing: 10, lineHeight: 1 },
  { type: 'text', name: '부제', text: '겨울의 첫 빛을 담은\n오 드 퍼퓸', x: 84, y: 880, width: 560, height: 140, fontSize: 42, fontWeight: 500, color: '#F7EFE6', lineHeight: 1.38 },
  { type: 'shape', shape: 'rect', name: 'CTA 버튼', x: 84, y: 1122, width: 330, height: 92, fill: '#FFFFFF', cornerRadius: 46 },
  { type: 'text', name: 'CTA 문구', text: '지금 만나보기', x: 84, y: 1150, width: 330, height: 44, fontSize: 32, fontWeight: 700, color: '#1A1230', textAlign: 'center' },
  { type: 'text', name: '가격', text: '50ml · ₩128,000', x: 84, y: 1244, width: 420, height: 34, fontSize: 26, fontWeight: 500, color: '#CDBFE6' },
];

const BREW_LAYERS: Plan[] = [
  { type: 'image', name: '배경 아트', x: 0, y: 0, width: 1080, height: 1080, source: 'generate', style: 'illustration', prompt: 'top-down flat lay of a warm coffee cup with cream swirl on a cream table, soft caramel tones, editorial food illustration' },
  { type: 'shape', shape: 'rect', name: '배지', x: 76, y: 76, width: 252, height: 64, fill: '#3B2416', cornerRadius: 32 },
  { type: 'text', name: '브랜드명', text: 'MORNING BREW', x: 76, y: 94, width: 252, height: 34, fontSize: 23, fontWeight: 700, color: '#F6EADB', textAlign: 'center', letterSpacing: 2 },
  { type: 'text', name: '제목', text: '오늘의 첫 커피', x: 78, y: 176, width: 680, height: 112, fontSize: 92, fontWeight: 800, color: '#2E1A0E', lineHeight: 1.12 },
  { type: 'text', name: '부제', text: '손수 내린 싱글 오리진,\n따뜻한 한 잔으로 시작하는 하루', x: 82, y: 306, width: 560, height: 112, fontSize: 32, fontWeight: 500, color: '#6B4A33', lineHeight: 1.45 },
  { type: 'shape', shape: 'rect', name: 'CTA 버튼', x: 82, y: 864, width: 348, height: 92, fill: '#C97B3C', cornerRadius: 46 },
  { type: 'text', name: 'CTA 문구', text: '매장에서 만나기', x: 82, y: 893, width: 348, height: 42, fontSize: 30, fontWeight: 700, color: '#FFFFFF', textAlign: 'center' },
  { type: 'text', name: '가격', text: '신메뉴 아메리카노 · ₩4,500', x: 82, y: 972, width: 520, height: 30, fontSize: 24, fontWeight: 500, color: '#8A6A52' },
];

const BUDS_LAYERS: Plan[] = [
  { type: 'image', name: '배경 아트', x: 0, y: 0, width: 1600, height: 900, source: 'generate', style: 'graphic', prompt: 'wireless earbuds charging case floating with soft violet rim light, dark navy studio background, premium product render' },
  { type: 'text', name: '아이브로우', text: 'NOVA AUDIO', x: 96, y: 104, width: 400, height: 34, fontSize: 26, fontWeight: 700, color: '#A78BFA', fontFamily: 'Arial', letterSpacing: 6 },
  { type: 'text', name: '제목', text: 'NOVA BUDS', x: 92, y: 150, width: 800, height: 150, fontSize: 124, fontWeight: 800, color: '#FFFFFF', letterSpacing: 2 },
  { type: 'text', name: '부제', text: '소음 없는 몰입,\n42시간 배터리', x: 96, y: 330, width: 640, height: 132, fontSize: 44, fontWeight: 500, color: '#C7D2FE', lineHeight: 1.35 },
  { type: 'shape', shape: 'rect', name: '특징 1 배경', x: 96, y: 548, width: 246, height: 64, fill: '#1E2A55', stroke: '#7C5CFF', strokeWidth: 2, cornerRadius: 32 },
  { type: 'text', name: '특징 1', text: '노이즈 캔슬링', x: 96, y: 567, width: 246, height: 34, fontSize: 25, fontWeight: 600, color: '#E0E7FF', textAlign: 'center' },
  { type: 'shape', shape: 'rect', name: '특징 2 배경', x: 358, y: 548, width: 216, height: 64, fill: '#1E2A55', stroke: '#7C5CFF', strokeWidth: 2, cornerRadius: 32 },
  { type: 'text', name: '특징 2', text: '42시간 재생', x: 358, y: 567, width: 216, height: 34, fontSize: 25, fontWeight: 600, color: '#E0E7FF', textAlign: 'center' },
  { type: 'shape', shape: 'rect', name: '특징 3 배경', x: 590, y: 548, width: 216, height: 64, fill: '#1E2A55', stroke: '#7C5CFF', strokeWidth: 2, cornerRadius: 32 },
  { type: 'text', name: '특징 3', text: '초고속 충전', x: 590, y: 567, width: 216, height: 34, fontSize: 25, fontWeight: 600, color: '#E0E7FF', textAlign: 'center' },
  { type: 'shape', shape: 'rect', name: 'CTA 버튼', x: 96, y: 686, width: 310, height: 92, fill: '#7C5CFF', cornerRadius: 46 },
  { type: 'text', name: 'CTA 문구', text: '사전 예약하기', x: 96, y: 714, width: 310, height: 42, fontSize: 32, fontWeight: 700, color: '#FFFFFF', textAlign: 'center' },
  { type: 'text', name: '가격', text: '출시 기념 20% 할인 · ₩149,000', x: 96, y: 806, width: 620, height: 32, fontSize: 26, fontWeight: 500, color: '#94A3B8' },
];

function detectScenario(text: string): 'aurora' | 'brew' | 'buds' {
  if (/커피|카페|brew|coffee/i.test(text)) return 'brew';
  if (/이어폰|버드|헤드폰|buds|earbud|노바|배너/i.test(text)) return 'buds';
  return 'aurora';
}

function variant(base: Plan, label: string, background: string, accent: string): Plan {
  const layers = JSON.parse(JSON.stringify(base.layers)) as Plan[];
  for (const layer of layers) {
    if (layer.type === 'shape' && layer.name === 'CTA 버튼') layer.fill = accent;
    if (layer.type === 'shape' && layer.name === '골드 라인') layer.fill = accent;
  }
  // second direction: keep the same editable typography, shift the background + accent colors
  return { ...base, label, background, layers };
}

/** Default generation plan derived from the request text (used when no queued plan is given). */
export function deriveGenerationPlan(userText: string): Plan {
  const promptMatch = /요청: (.+)/.exec(userText);
  const prompt = promptMatch ? promptMatch[1] : userText;
  const artMatch = /아트보드: (\d+) × (\d+) px/.exec(userText);
  const w = artMatch ? Number(artMatch[1]) : 1080;
  const h = artMatch ? Number(artMatch[2]) : 1080;
  const scenario = detectScenario(prompt);
  if (scenario === 'brew') {
    const layers = scaleLayers(BREW_LAYERS, 1080, 1080, w, h);
    const base = { label: '모닝 브루', background: '#F6EADB', layers };
    return {
      direction: '따뜻한 크림톤에 커피 컵 일러스트를 크게 배치했어요. 두 가지 방향으로 준비했어요.',
      drafts: [base, variant(base, '크림 미니멀', '#EFE0CB', '#8C5A2E')],
    };
  }
  if (scenario === 'buds') {
    const layers = scaleLayers(BUDS_LAYERS, 1600, 900, w, h);
    const base = { label: '노바 나이트', background: '#0B1020', layers };
    return {
      direction: '딥 네이비 배경에 바이올렛 포인트로 제품을 돋보이게 구성했어요.',
      drafts: [base, variant(base, '노바 바이올렛', '#120E2C', '#A78BFA')],
    };
  }
  const layers = scaleLayers(AURORA_LAYERS, 1080, 1350, w, h);
  const base = { label: '미드나잇 퍼퓱', background: '#140D24', layers };
  return {
    direction: '미드나잇 퍼플과 골드로 우아한 향수 포스터를 구성했어요. 두 가지 방향을 준비했어요.',
    drafts: [base, variant(base, '로즈 글로우', '#22102E', '#D46A80')],
  };
}

/**
 * REV06 campaign plan for the E2E transport mock: ONE art direction + 2 shared
 * asset briefs (backdrop, product) + one adapted page per requested ratio.
 * The real engine generates one image call per shared asset — never per ratio.
 */
export function deriveCampaignPlan(userText: string): Plan {
  const ratios = [...userText.matchAll(/ratio="([^"]+)" · \S+ (\d+) × (\d+) px/g)].map((m) => ({ key: m[1], w: Number(m[2]), h: Number(m[3]) }));
  const list = ratios.length ? ratios : [{ key: '1:1', w: 1080, h: 1080 }];
  const pages = list.map(({ key, w, h }) => {
    const wide = key === '16:9';
    const tall = key === '9:16';
    const product = wide
      ? { x: 1020, y: 220, width: 480, height: 560, focus: { x: 0.66, y: 0.5 }, zoom: 1.1 }
      : tall
        ? { x: 360, y: 980, width: 360, height: 520, focus: { x: 0.5, y: 0.5 }, zoom: 1 }
        : key === '4:5'
          ? { x: 560, y: 520, width: 420, height: 620, focus: { x: 0.5, y: 0.6 }, zoom: 1.15 }
          : { x: 560, y: 420, width: 420, height: 480, focus: { x: 0.62, y: 0.56 }, zoom: 1.1 };
    const title = wide
      ? { x: 76, y: 220, width: 900, height: 180, size: 104 }
      : tall
        ? { x: 76, y: 240, width: 900, height: 300, size: 86 }
        : key === '4:5'
          ? { x: 76, y: 150, width: 660, height: 180, size: 72 }
          : { x: 76, y: 150, width: 660, height: 170, size: 68 };
    const subY = wide ? 450 : tall ? 1550 : key === '4:5' ? 1080 : 880;
    const ctaY = wide ? 720 : tall ? 1700 : key === '4:5' ? 1190 : 990;
    const name = wide ? '가로 배너' : tall ? '스토리' : key === '4:5' ? '세로 포스터' : '정사각 게시물';
    return {
      ratio: key,
      name,
      background: '#140D24',
      layers: [
        { type: 'image', name: '공용 배경', assetKey: 'backdrop', x: 0, y: 0, width: w, height: h, focus: { x: 0.5, y: 0.5 }, zoom: 1 },
        { type: 'shape', shape: 'rect', name: '텍스트 스크림', x: 0, y: 0, width: w, height: Math.round(h * 0.5), fill: '#0E0818', opacity: 0.78, cornerRadius: 0 },
        { type: 'image', name: '공용 제품 아트', assetKey: 'product', ...product },
        { type: 'shape', shape: 'rect', name: '골드 라인', x: 84, y: title.y - 52, width: 80, height: 4, fill: '#E2B04A', cornerRadius: 2 },
        { type: 'text', name: '아이브로우', text: 'AURA · WINTER 2027', x: 84, y: title.y - 98, width: 520, height: 34, fontSize: 24, fontWeight: 600, color: '#E9C586', letterSpacing: 4 },
        { type: 'text', name: '제목', text: '겨울의 잔향을 피우다', x: title.x, y: title.y, width: title.width, height: title.height, fontSize: title.size, fontWeight: 800, color: '#FFFFFF', fontFamily: 'Noto Serif KR', lineHeight: 1.15 },
        { type: 'text', name: '부제', text: '오렌지 블로섬 · 시더우드 · 앰버', x: 84, y: subY, width: 640, height: 44, fontSize: 26, fontWeight: 500, color: '#EADBC8' },
        { type: 'shape', shape: 'rect', name: 'CTA 버튼', x: 84, y: ctaY, width: 320, height: 78, fill: '#E2B04A', cornerRadius: 39 },
        { type: 'text', name: 'CTA 문구', text: '지금 만나보기', x: 84, y: ctaY + 20, width: 320, height: 40, fontSize: 27, fontWeight: 700, color: '#1A1230', textAlign: 'center' },
      ],
    };
  });
  return {
    direction: '미드나잇 플럼과 골드를 하나의 캠페인 아트 방향으로 묶고, 공용 배경·제품 비주얼을 비율마다 다시 구성했어요.',
    brandNote: '공용 비주얼 2종을 모든 비율이 재사용합니다.',
    assets: [
      { key: 'backdrop', name: '플럼 실크 배경', prompt: 'deep plum silk backdrop with warm golden studio light, soft bokeh, clean negative space, no text', style: 'background' },
      { key: 'product', name: '앰버 향수병', prompt: 'luxury glass perfume bottle on dark plum silk, warm golden glow, studio product photography, no text', style: 'photo' },
    ],
    pages,
  };
}

function parseDoc(userText: string): any | null {
  const match = /현재 문서\(JSON\):\n(\{[\s\S]*\})\n위 계약을/.exec(userText);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

function largestText(doc: any): any | null {
  const texts = doc.layers.filter((l: any) => l.type === 'text');
  if (!texts.length) return null;
  return texts.sort((a: any, b: any) => b.fontSize - a.fontSize)[0];
}

function titleLayer(doc: any): any | null {
  return (
    doc.layers.find((l: any) => l.type === 'text' && l.name === '제목') ??
    largestText(doc)
  );
}

/** REV07 — deterministic self-review plan (queued plans take priority). */
export function deriveCritiquePlan(userText: string): Plan {
  const keep = {
    verdict: 'keep',
    critique: {
      aesthetics: '색과 여백이 안정적입니다.',
      meaning: '제품 사진과 문구가 일치합니다.',
      composition: '제목 위계가 분명합니다.',
      purpose: '브리프 의도에 맞습니다.',
    },
  };
  return keep;
}

/** Default edit plan derived from the instruction text (queued plans take priority). */
export function deriveEditPlan(userText: string): Plan {
  const instruction = (/사용자 요청: (.+)/.exec(userText)?.[1] ?? userText).trim();
  const doc = parseDoc(userText);
  if (!doc) return { direction: '문서를 읽지 못했어요.', scope: 'patch', operations: [] };
  const selMatch = /선택된 레이어 id: (\[.*\])/.exec(userText);
  const selection: string[] = selMatch ? JSON.parse(selMatch[1]) : [];

  if (/처음부터|완전히.*새|전체.*새|다시 만들어/.test(instruction)) {
    const gen = deriveGenerationPlan(`요청: ${instruction}\n아트보드: ${doc.artboard.width} × ${doc.artboard.height} px`);
    return { direction: '완전히 새로운 방향으로 다시 만들었어요.', scope: 'full', drafts: gen.drafts };
  }

  const ops: Plan[] = [];
  const quoted = /['"“”‘’]([^'"“”‘’]{1,40})['"“”‘’]/.exec(instruction)?.[1];

  if (/제목/.test(instruction) && /바꿔|바꾸|변경|수정/.test(instruction)) {
    const t = titleLayer(doc);
    if (t) ops.push({ op: 'update_layer', id: t.id, patch: { text: quoted || '봄맞이 특가' } });
  }
  if (/배경/.test(instruction) && /밝|화사|밝게/.test(instruction)) {
    ops.push({ op: 'set_background', background: '#FFFFFF' });
  }
  if (/제목/.test(instruction) && /크게|커지|키워/.test(instruction)) {
    const t = titleLayer(doc);
    if (t) {
      ops.push({
        op: 'update_layer',
        id: t.id,
        patch: { fontSize: Math.round(t.fontSize * 1.25), height: Math.round(t.height * 1.25) },
      });
    }
  }
  if (/(색|컬러)/.test(instruction)) {
    const targetId = selection[0];
    const target = targetId ? doc.layers.find((l: any) => l.id === targetId) : null;
    if (target) {
      if (target.type === 'text') ops.push({ op: 'update_layer', id: target.id, patch: { color: '#FF3366' } });
      if (target.type === 'shape') ops.push({ op: 'update_layer', id: target.id, patch: { fill: '#FF3366' } });
    }
  }
  if (/(4:5|1:1|16:9|9:16)/.test(instruction)) {
    const ratio = /(4:5|1:1|16:9|9:16)/.exec(instruction)![1];
    ops.push({ op: 'set_artboard', ratio });
  }
  if (/(이미지|사진).*(바꿔|바꾸|새로)|분위기.*(바꿔|바꾸)/.test(instruction)) {
    const img = doc.layers.find((l: any) => l.type === 'image');
    if (img) {
      ops.push({ op: 'regenerate_image', id: img.id, prompt: 'luxury glass perfume bottle with warm golden light, plum silk background' });
    }
  }
  if (/첨부한 사진|이 사진|첨부 이미지|첨부한 이미지/.test(instruction)) {
    const img = doc.layers.find((l: any) => l.type === 'image');
    if (img) ops.push({ op: 'use_reference_image', id: img.id });
    else ops.push({ op: 'add_layer', layer: { type: 'image', name: '첨부 사진', x: Math.round(doc.artboard.width * 0.08), y: Math.round(doc.artboard.height * 0.55), width: Math.round(doc.artboard.width * 0.84), height: Math.round(doc.artboard.height * 0.36), source: 'reference' } });
  }

  return {
    direction: '요청하신 부분만 콕 집어서 바꿨어요. 다른 레이어와 직접 편집한 내용은 그대로 두었어요.',
    scope: 'patch',
    operations: ops,
  };
}

export async function installGeminiMock(page: Page): Promise<GeminiMockState> {
  const state: GeminiMockState = {
    queuedGenerations: [],
    queuedEdits: [],
    queuedCritiques: [],
    queuedCritiqueFollowups: [],
    textRequests: [],
    imageRequests: [],
    critiqueRequests: [],
    allRequests: [],
  };

  await page.route('https://generativelanguage.googleapis.com/**', async (route: Route) => {
    const req = route.request();
    const headers = req.headers();
    let body: any = {};
    try {
      body = JSON.parse(req.postData() || '{}');
    } catch {
      body = {};
    }
    state.allRequests.push({ url: req.url(), headers, body });

    const isImage = Array.isArray(body?.generationConfig?.responseModalities) &&
      body.generationConfig.responseModalities.includes('IMAGE');

    if (isImage) {
      const prompt = body?.contents?.[0]?.parts?.[0]?.text ?? '';
      const aspectRatio = body?.generationConfig?.imageConfig?.aspectRatio ?? '';
      state.imageRequests.push({ url: req.url(), headers, body, prompt, aspectRatio });
      let art = 'aurora-art.jpg';
      if (/coffee|espresso|brew|cup/i.test(prompt)) art = 'brew-art.jpg';
      else if (/earbud|buds|headphone|charging case/i.test(prompt)) art = 'buds-art.jpg';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  { text: 'generated' },
                  { inlineData: { mimeType: 'image/jpeg', data: artBase64(art) } },
                ],
              },
            },
          ],
        }),
      });
      return;
    }

    if (body?.generationConfig?.responseMimeType === 'application/json') {
      const system = body?.systemInstruction?.parts?.[0]?.text ?? '';
      const user = body?.contents?.[0]?.parts?.[0]?.text ?? '';
      const isEdit = /refining an existing design/.test(system);
      const isCampaign = /campaign art director/.test(system);
      const isCritique = /doing ONE optional self-review/.test(system);
      state.textRequests.push({ url: req.url(), headers, body, system, user });
      let plan: Plan;
      if (isCritique) {
        const followup = user.includes('도구 결과 (search_library / search_fonts)');
        state.critiqueRequests.push({ user, followup });
        plan = followup
          ? state.queuedCritiqueFollowups.shift() ?? deriveCritiquePlan(user)
          : state.queuedCritiques.shift() ?? deriveCritiquePlan(user);
      } else {
        plan = isCampaign
          ? deriveCampaignPlan(user)
          : isEdit
            ? state.queuedEdits.shift() ?? deriveEditPlan(user)
            : state.queuedGenerations.shift() ?? deriveGenerationPlan(user);
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify(plan) }] } }],
          usageMetadata: { promptTokenCount: 110, candidatesTokenCount: 35, totalTokenCount: 145 },
        }),
      });
      return;
    }

    await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: { message: 'unexpected mock request' } }) });
  });

  return state;
}
