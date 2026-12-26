import { E, F, S, T } from '../examples/kit';
import { brandPaletteFromKit } from './brand';
import { RATIOS, type RatioId } from './defaults';
import { round2 } from './documentOps';
import type { Artboard, BrandKit, FontKey, Layer } from './schema';

/**
 * R2.0 campaign set builder — LOCAL layout engine (no AI, works offline).
 *
 * One brief + brand kit → one page per requested ratio (1:1, 4:5, 16:9, 9:16),
 * each laid out with its own composition and the brand's palette + fonts.
 * Every element stays an independent editable layer. The AI (BYOK) campaign
 * path lives in the store and is clearly labelled when used.
 */

export interface CampaignInput {
  brandName: string;
  headline: string;
  sub: string;
  cta: string;
  kit: BrandKit | null;
  ratios: RatioId[];
}

export interface CampaignPageSpec {
  name: string;
  artboard: Artboard;
  layers: Layer[];
}

function safeText(value: string, fallback: string): string {
  const trimmed = value.trim();
  return trimmed || fallback;
}

function buildPage(ratio: RatioId, input: CampaignInput, index: number): CampaignPageSpec | null {
  const spec = RATIOS.find((r) => r.id === ratio);
  if (!spec) return null;
  const W = spec.width;
  const H = spec.height;
  const p = input.kit ? brandPaletteFromKit(input.kit) : { bg: '#FAFAFD', surface: '#E8E4F2', text: '#1D192B', muted: '#544E68', primary: '#6B4CD6', accent: '#A78BFA' };
  const heading: FontKey = input.kit?.fonts.heading ?? 'Pretendard';
  const body: FontKey = input.kit?.fonts.body ?? 'Pretendard';
  const headingWeight = ['Black Han Sans', 'Bebas Neue', 'Nanum Pen Script'].includes(heading) ? 400 : 800;
  const pre = `cp${index}`;
  const brand = safeText(input.brandName, 'BRAND');
  const headline = safeText(input.headline, '새로운 캠페인을 시작합니다');
  const sub = safeText(input.sub, '한 줄 소개를 여기에 적어 주세요.');
  const cta = safeText(input.cta, '자세히 보기');
  const layers: Layer[] = [];
  const logo = input.kit?.logoAssetId
    ? layerLogo(pre, input.kit.logoAssetId, W, H, ratio)
    : null;

  if (ratio === 'square') {
    // Editorial split: type stack left, colour field right.
    layers.push(
      S(`${pre}_field`, '컬러 필드', [W * 0.64, 0, W * 0.36, H], p.primary),
      E(`${pre}_ring`, '링 도형', [W * 0.7, H * 0.56, W * 0.24, W * 0.24], p.accent),
      T(`${pre}_brand`, '브랜드명', brand, [72, 78, 600, 40], 28, { f: F.grotesk, w: 700, c: p.text, ls: 4 }),
      T(`${pre}_headline`, '헤드라인', headline, [68, 170, W * 0.58, 320], Math.round(W * 0.09), { f: heading, w: headingWeight as 400, c: p.text, lh: 1.14 }),
      T(`${pre}_sub`, '부제', sub, [72, H * 0.62, W * 0.5, 110], 30, { f: body, w: 500, c: p.muted, lh: 1.5 }),
      S(`${pre}_cta_bg`, 'CTA 배경', [72, H - 190, 340, 84], p.text, { r: 42 }),
      T(`${pre}_cta`, 'CTA 문구', cta, [72, H - 166, 340, 44], 28, { f: body, w: 700, c: p.bg, align: 'center' }),
      T(`${pre}_foot`, '하단 정보', `${brand} · 2026`, [72, H - 76, 600, 30], 22, { f: F.sans, w: 500, c: p.muted }),
    );
  } else if (ratio === 'portrait') {
    // Centred poster for feed 4:5.
    layers.push(
      S(`${pre}_top`, '상단 띠', [0, 0, W, 26], p.primary),
      T(`${pre}_brand`, '브랜드명', brand, [90, 92, W - 180, 38], 26, { f: F.grotesk, w: 700, c: p.muted, ls: 5, align: 'center' }),
      E(`${pre}_dot`, '장식 원', [W / 2 - 90, 196, 180, 180], p.accent),
      T(`${pre}_headline`, '헤드라인', headline, [80, 430, W - 160, 420], Math.round(W * 0.088), { f: heading, w: headingWeight as 400, c: p.text, lh: 1.18, align: 'center' }),
      S(`${pre}_rule`, '구분선', [W / 2 - 30, H * 0.66, 60, 4], p.primary),
      T(`${pre}_sub`, '부제', sub, [120, H * 0.69, W - 240, 120], 30, { f: body, w: 500, c: p.muted, lh: 1.55, align: 'center' }),
      S(`${pre}_cta_bg`, 'CTA 배경', [W / 2 - 190, H - 260, 380, 88], p.primary, { r: 44 }),
      T(`${pre}_cta`, 'CTA 문구', cta, [W / 2 - 190, H - 234, 380, 46], 28, { f: body, w: 700, c: '#FFFFFF', align: 'center' }),
      T(`${pre}_foot`, '하단 정보', `${brand} · 서울시 강남구`, [90, H - 110, W - 180, 30], 22, { f: F.sans, w: 500, c: p.muted, align: 'center' }),
    );
  } else if (ratio === 'wide') {
    // Banner: left type, right colour panel.
    layers.push(
      S(`${pre}_panel`, '컬러 패널', [W * 0.62, 0, W * 0.38, H], p.surface),
      E(`${pre}_big`, '큰 원', [W - H * 0.66 - 36, 96, H * 0.66, H * 0.66], p.primary),
      E(`${pre}_small`, '작은 원', [W - H * 0.2 - 30, H * 0.58, H * 0.2, H * 0.2], p.accent),
      T(`${pre}_brand`, '브랜드명', brand, [80, 96, 640, 34], 24, { f: F.grotesk, w: 700, c: p.muted, ls: 4 }),
      T(`${pre}_headline`, '헤드라인', headline, [72, 160, W * 0.54, 320], Math.round(H * 0.1), { f: heading, w: headingWeight as 400, c: p.text, lh: 1.14 }),
      T(`${pre}_sub`, '부제', sub, [80, H - 300, W * 0.5, 90], 28, { f: body, w: 500, c: p.muted, lh: 1.5 }),
      S(`${pre}_cta_bg`, 'CTA 배경', [80, H - 180, 320, 78], p.text, { r: 39 }),
      T(`${pre}_cta`, 'CTA 문구', cta, [80, H - 156, 320, 42], 26, { f: body, w: 700, c: p.bg, align: 'center' }),
    );
  } else {
    // Story 9:16: vertical statement.
    layers.push(
      S(`${pre}_band`, '하단 띠', [0, H * 0.7, W, H * 0.3], p.primary),
      T(`${pre}_brand`, '브랜드명', brand, [80, 120, W - 160, 40], 30, { f: F.grotesk, w: 700, c: p.text, ls: 5 }),
      T(`${pre}_headline`, '헤드라인', headline, [72, H * 0.2, W - 144, 620], Math.round(W * 0.1), { f: heading, w: headingWeight as 400, c: p.text, lh: 1.16 }),
      E(`${pre}_dot`, '장식 원', [W - 260, 132, 180, 180], p.accent),
      T(`${pre}_sub`, '부제', sub, [80, H * 0.72, W - 160, 160], 34, { f: body, w: 500, c: '#FFFFFF', lh: 1.55 }),
      S(`${pre}_cta_bg`, 'CTA 배경', [80, H - 320, 420, 96], p.bg, { r: 48 }),
      T(`${pre}_cta`, 'CTA 문구', cta, [80, H - 292, 420, 46], 30, { f: body, w: 700, c: p.text, align: 'center' }),
      T(`${pre}_foot`, '하단 정보', `${brand} · 서울시 강남구`, [80, H - 110, W - 160, 30], 22, { f: F.sans, w: 500, c: p.accent, align: 'center' }),
    );
  }

  if (logo) layers.push(logo);

  return {
    name: `${spec.ratio} · ${spec.name}`,
    artboard: { width: W, height: H, background: p.bg },
    layers: layers.map((l) => roundLayer(l)),
  };
}

function layerLogo(pre: string, assetId: string, W: number, H: number, ratio: RatioId): Layer {
  const box =
    ratio === 'wide'
      ? { x: W * 0.62 + 60, y: 56, w: 160, h: 80 }
      : ratio === 'story'
        ? { x: 80, y: H - 220, w: 140, h: 70 }
        : { x: W - 260, y: 56, w: 160, h: 80 };
  return {
    id: `${pre}_logo`,
    type: 'image',
    name: '브랜드 로고',
    x: box.x,
    y: box.y,
    width: box.w,
    height: box.h,
    rotation: 0,
    opacity: 1,
    locked: false,
    visible: true,
    groupId: null,
    assetId,
    crop: { x: 0, y: 0, w: 1, h: 1 },
  };
}

function roundLayer(layer: Layer): Layer {
  layer.x = round2(Math.max(0, layer.x));
  layer.y = round2(Math.max(0, layer.y));
  layer.width = round2(Math.max(1, layer.width));
  layer.height = round2(Math.max(1, layer.height));
  return layer;
}

/** Build the local (non-AI) multi-ratio campaign pages for a brief. */
export function buildCampaignPages(input: CampaignInput): CampaignPageSpec[] {
  const wanted = input.ratios.length ? input.ratios : (['square', 'portrait', 'wide'] as RatioId[]);
  const specs: CampaignPageSpec[] = [];
  for (const ratio of wanted) {
    const page = buildPage(ratio, input, specs.length);
    if (page) specs.push(page);
  }
  return specs;
}
