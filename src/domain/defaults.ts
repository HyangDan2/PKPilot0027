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
] as const;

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
  return {
    schemaVersion: SCHEMA_VERSION,
    id: uid('proj'),
    name: input.name?.trim() || '새 디자인',
    createdAt: now,
    updatedAt: now,
    artboard: {
      width,
      height,
      background: input.background ?? '#FAFAFD',
    },
    layers,
    brandKitId: input.brandKitId ?? null,
  };
}
