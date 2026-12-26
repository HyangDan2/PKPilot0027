import { nowIso, uid } from './ids';
import {
  SCHEMA_VERSION,
  type BrandKit,
  type DesignDocument,
  type FontKey,
  type ImageLayer,
  type Layer,
  type ShapeLayer,
  type TextLayer,
} from './schema';

export const PRESETS = [
  { id: 'square', label: 'SNS 게시물 1:1', width: 1080, height: 1080 },
  { id: 'wide', label: '배너 16:9', width: 1600, height: 900 },
  { id: 'portrait', label: '표지 4:5', width: 1080, height: 1350 },
  { id: 'story', label: '스토리 9:16', width: 1080, height: 1920 },
  { id: 'a4', label: '문서 A4 세로', width: 1240, height: 1754 },
] as const;

export type PresetId = (typeof PRESETS)[number]['id'];

export const RATIO_PRESETS = [
  { id: '16:9', label: '16:9 와이드', width: 1600, height: 900 },
  { id: '1:1', label: '1:1 정사각', width: 1080, height: 1080 },
  { id: '4:5', label: '4:5 세로', width: 1080, height: 1350 },
  { id: '9:16', label: '9:16 스토리', width: 1080, height: 1920 },
] as const;

/** AI-first first-screen aspect ratio picker (one tap, no settings form). */
export const RATIOS = [
  { id: 'square', label: '1:1', name: '정사각', width: 1080, height: 1080, ratio: '1:1', gemini: '1:1' },
  { id: 'portrait', label: '4:5', name: '세로', width: 1080, height: 1350, ratio: '4:5', gemini: '4:5' },
  { id: 'wide', label: '16:9', name: '가로', width: 1600, height: 900, ratio: '16:9', gemini: '16:9' },
  { id: 'story', label: '9:16', name: '스토리', width: 1080, height: 1920, ratio: '9:16', gemini: '9:16' },
] as const;

export type RatioId = (typeof RATIOS)[number]['id'];
export const RATIO_KEYS = ['1:1', '4:5', '16:9', '9:16'] as const;
export type RatioKey = (typeof RATIO_KEYS)[number];
export const DEFAULT_RATIO_ID: RatioId = 'square';

export function ratioById(id: string): (typeof RATIOS)[number] {
  return RATIOS.find((r) => r.id === id) ?? RATIOS[0];
}

/**
 * REV01: the first screen no longer shows ratio chips — the artboard size is
 * inferred from what the user writes (explicit 4:5 / 16:9 / 9:16 wins, then
 * everyday words like 포스터·배너·스토리) and defaults to 1:1. It can still be
 * changed later in chat or in Studio (크기 변경).
 */
export function inferRatioIdFromPrompt(text: string): RatioId {
  const t = text.toLowerCase();
  if (/4\s*[:：]\s*5|4x5/.test(t)) return 'portrait';
  if (/16\s*[:：]\s*9|16x9/.test(t)) return 'wide';
  if (/9\s*[:：]\s*16|9x16/.test(t)) return 'story';
  if (/1\s*[:：]\s*1|1x1/.test(t)) return 'square';
  if (/스토리|릴스|쇼츠|세로\.?영상/.test(t)) return 'story';
  if (/배너|썸네일|와이드|가로|현수막|유튜브/.test(t)) return 'wide';
  if (/포스터|전단|표지|리플릿|브로슈어|세로/.test(t)) return 'portrait';
  return DEFAULT_RATIO_ID;
}

export function artboardForRatio(ratio: string): { width: number; height: number } | null {
  const match = RATIOS.find((r) => r.ratio === ratio);
  return match ? { width: match.width, height: match.height } : null;
}

export function ratioIdForArtboard(width: number, height: number): RatioId {
  const target = width / height;
  let best: RatioId = 'square';
  let bestDiff = Infinity;
  for (const r of RATIOS) {
    const diff = Math.abs(r.width / r.height - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = r.id;
    }
  }
  return best;
}

export const DEFAULT_BRAND_COLORS = ['#6B4CD6', '#1D192B', '#FAFAFD', '#A78BFA', '#E8E4F2'];

export const COLOR_SWATCHES = [
  '#1D192B',
  '#544E68',
  '#FFFFFF',
  '#FAFAFD',
  '#6B4CD6',
  '#8B6CE8',
  '#A78BFA',
  '#F1ECFE',
  '#0B1020',
  '#12192E',
  '#34D399',
  '#F59E0B',
  '#EF4444',
  '#3B82F6',
];

export function createBrandKit(input?: Partial<BrandKit> & { name?: string }): BrandKit {
  const now = nowIso();
  return {
    id: input?.id ?? uid('bk'),
    name: input?.name ?? '내 브랜드',
    logoAssetId: input?.logoAssetId ?? null,
    colors: input?.colors ? [...input.colors] : [...DEFAULT_BRAND_COLORS],
    fonts: input?.fonts ?? { heading: 'Noto Sans KR', body: 'Noto Sans KR' },
    createdAt: input?.createdAt ?? now,
    updatedAt: input?.updatedAt ?? now,
  };
}

export function createDefaultBrandKit(): BrandKit {
  return createBrandKit({
    name: 'HD2Lab 기분',
    colors: ['#6B4CD6', '#1D192B', '#FAFAFD', '#A78BFA', '#E8E4F2'],
    fonts: { heading: 'Noto Sans KR', body: 'Noto Sans KR' },
  });
}

function round(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Starter composition that scales with the artboard — editable, no AI involved. */
export function createStarterLayers(width: number, height: number, brand?: BrandKit | null): Layer[] {
  const unit = Math.min(width, height);
  const headingFont: FontKey = brand?.fonts.heading ?? 'Noto Sans KR';
  const bodyFont: FontKey = brand?.fonts.body ?? 'Noto Sans KR';
  const accent = brand?.colors[0] ?? '#6B4CD6';
  const dark = brand?.colors[1] ?? '#1D192B';
  const light = brand?.colors[2] ?? '#FAFAFD';

  const baseFields = {
    rotation: 0,
    opacity: 1,
    locked: false,
    visible: true,
    groupId: null,
  };

  const circle: ShapeLayer = {
    ...baseFields,
    id: uid('l'),
    type: 'shape',
    shape: 'ellipse',
    name: '강조 원',
    x: round(width * 0.68),
    y: round(height * 0.1),
    width: round(unit * 0.24),
    height: round(unit * 0.24),
    fill: accent,
    stroke: 'transparent',
    strokeWidth: 0,
    cornerRadius: 0,
  };

  const slot: ImageLayer = {
    ...baseFields,
    id: uid('l'),
    type: 'image',
    name: '이미지 슬롯',
    x: round(width * 0.08),
    y: round(height * 0.56),
    width: round(width * 0.84),
    height: round(height * 0.34),
    assetId: null,
    crop: { x: 0, y: 0, w: 1, h: 1 },
  };

  const title: TextLayer = {
    ...baseFields,
    id: uid('l'),
    type: 'text',
    name: '제목',
    x: round(width * 0.08),
    y: round(height * 0.14),
    width: round(width * 0.56),
    height: round(unit * 0.22),
    text: '여기에 제목을\n넣어 보세요',
    fontFamily: headingFont,
    fontSize: Math.round(unit * 0.088),
    fontWeight: 800,
    color: dark,
    textAlign: 'left',
    lineHeight: 1.15,
    letterSpacing: 0,
  };

  const subtitle: TextLayer = {
    ...baseFields,
    id: uid('l'),
    type: 'text',
    name: '부제',
    x: round(width * 0.08),
    y: round(height * 0.42),
    width: round(width * 0.62),
    height: round(unit * 0.08),
    text: '브랜드 키트와 AI 초안으로 빠르게 시작하세요.',
    fontFamily: bodyFont,
    fontSize: Math.round(unit * 0.03),
    fontWeight: 500,
    color: '#544E68',
    textAlign: 'left',
    lineHeight: 1.4,
    letterSpacing: 0,
  };

  const bar: ShapeLayer = {
    ...baseFields,
    id: uid('l'),
    type: 'shape',
    shape: 'rect',
    name: '하단 바',
    x: round(width * 0.08),
    y: round(height * 0.925),
    width: round(width * 0.84),
    height: Math.max(4, round(unit * 0.012)),
    fill: light,
    stroke: accent,
    strokeWidth: 1,
    cornerRadius: 6,
    opacity: 0.9,
  };

  return [circle, slot, title, subtitle, bar];
}

export function createBlankDocument(input: {
  name?: string;
  width: number;
  height: number;
  background?: string;
  brandKitId?: string | null;
  layers?: Layer[];
  withStarter?: boolean;
  brand?: BrandKit | null;
}): DesignDocument {
  const now = nowIso();
  const width = Math.max(16, Math.min(6000, Math.round(input.width)));
  const height = Math.max(16, Math.min(6000, Math.round(input.height)));
  const layers =
    input.layers ??
    (input.withStarter === false ? [] : createStarterLayers(width, height, input.brand ?? null));
  const artboard = {
    width,
    height,
    background: input.background ?? '#FAFAFD',
  };
  return {
    schemaVersion: SCHEMA_VERSION,
    id: uid('proj'),
    name: input.name?.trim() || '새 디자인',
    createdAt: now,
    updatedAt: now,
    artboard,
    layers,
    pages: [{ id: uid('pg'), name: '페이지 1', artboard: { ...artboard }, layers }],
    activePageIndex: 0,
    brandKitId: input.brandKitId ?? null,
  };
}
