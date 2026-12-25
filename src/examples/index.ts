import {
  SCHEMA_VERSION,
  type AssetRecord,
  type DesignDocument,
  type ImageLayer,
  type Layer,
  type ShapeLayer,
  type TextLayer,
} from '../domain/schema';
import type { RatioId } from '../domain/defaults';
import auroraArt from './assets/aurora-art.jpg?inline';
import brewArt from './assets/brew-art.jpg?inline';
import budsArt from './assets/buds-art.jpg?inline';

/**
 * First-screen example gallery: three complete, editable designs (poster, SNS
 * ad, product banner). Every example is a normal schemaVersion 1 document —
 * opening one copies it into a new project, so the user can edit, export and
 * continue from it with or without an API key.
 */

function bytesOfDataUrl(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  const payload = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  return Math.floor((payload.length * 3) / 4);
}

function makeAsset(id: string, name: string, dataUrl: string, width: number, height: number): AssetRecord {
  return {
    id,
    name,
    mime: 'image/jpeg',
    dataUrl,
    width,
    height,
    size: bytesOfDataUrl(dataUrl),
    createdAt: '2026-12-25T00:00:00.000Z',
  };
}

const base = {
  rotation: 0,
  opacity: 1,
  locked: false,
  visible: true,
  groupId: null,
};

function txt(
  id: string,
  name: string,
  text: string,
  box: [number, number, number, number],
  fontSize: number,
  opts: Partial<Pick<TextLayer, 'fontFamily' | 'fontWeight' | 'color' | 'textAlign' | 'lineHeight' | 'letterSpacing' | 'opacity'>> = {},
): TextLayer {
  return {
    ...base,
    id,
    type: 'text',
    name,
    text,
    x: box[0],
    y: box[1],
    width: box[2],
    height: box[3],
    fontFamily: opts.fontFamily ?? 'Noto Sans KR',
    fontSize,
    fontWeight: opts.fontWeight ?? 700,
    color: opts.color ?? '#1D192B',
    textAlign: opts.textAlign ?? 'left',
    lineHeight: opts.lineHeight ?? 1.2,
    letterSpacing: opts.letterSpacing ?? 0,
    opacity: opts.opacity ?? 1,
  };
}

function box(
  id: string,
  name: string,
  box: [number, number, number, number],
  fill: string,
  opts: Partial<Pick<ShapeLayer, 'shape' | 'stroke' | 'strokeWidth' | 'cornerRadius' | 'opacity'>> = {},
): ShapeLayer {
  return {
    ...base,
    id,
    type: 'shape',
    name,
    shape: opts.shape ?? 'rect',
    x: box[0],
    y: box[1],
    width: box[2],
    height: box[3],
    fill,
    stroke: opts.stroke ?? 'transparent',
    strokeWidth: opts.strokeWidth ?? 0,
    cornerRadius: opts.cornerRadius ?? 0,
    opacity: opts.opacity ?? 1,
  };
}

function img(
  id: string,
  name: string,
  box: [number, number, number, number],
  assetId: string,
  opacity = 1,
): ImageLayer {
  return {
    ...base,
    id,
    type: 'image',
    name,
    x: box[0],
    y: box[1],
    width: box[2],
    height: box[3],
    assetId,
    crop: { x: 0, y: 0, w: 1, h: 1 },
    opacity,
  };
}

export interface ExampleDesign {
  id: string;
  title: string;
  category: string;
  ratioId: RatioId;
  prompt: string;
  asset: AssetRecord;
  doc: DesignDocument;
}

const AURORA_ASSET = makeAsset('as_ex_aurora', 'aurora-art.jpg', auroraArt, 1080, 1350);
const BREW_ASSET = makeAsset('as_ex_brew', 'brew-art.jpg', brewArt, 1080, 1080);
const BUDS_ASSET = makeAsset('as_ex_buds', 'buds-art.jpg', budsArt, 1600, 900);

const AURORA_LAYERS: Layer[] = [
  img('ex_aurora_bg', '배경 아트', [0, 0, 1080, 1350], AURORA_ASSET.id),
  box('ex_aurora_line', '골드 라인', [84, 838, 64, 6], '#E8B86D', { cornerRadius: 3 }),
  txt('ex_aurora_eyebrow', '아이브로우', 'NEW FRAGRANCE', [84, 112, 520, 40], 26, {
    fontFamily: 'Arial',
    fontWeight: 700,
    color: '#F2C879',
    letterSpacing: 6,
  }),
  txt('ex_aurora_title', '제목', 'AURORA', [80, 158, 820, 170], 150, {
    fontFamily: 'Georgia',
    fontWeight: 800,
    color: '#FFFFFF',
    letterSpacing: 10,
    lineHeight: 1,
  }),
  txt('ex_aurora_sub', '부제', '겨울의 첫 빛을 담은\n오 드 퍼퓸', [84, 880, 560, 140], 42, {
    fontWeight: 500,
    color: '#F7EFE6',
    lineHeight: 1.38,
  }),
  box('ex_aurora_cta_bg', 'CTA 버튼', [84, 1122, 330, 92], '#FFFFFF', { cornerRadius: 46 }),
  txt('ex_aurora_cta', 'CTA 문구', '지금 만나보기', [84, 1150, 330, 44], 32, {
    fontWeight: 700,
    color: '#1A1230',
    textAlign: 'center',
  }),
  txt('ex_aurora_price', '가격', '50ml · ₩128,000', [84, 1244, 420, 34], 26, {
    fontWeight: 500,
    color: '#CDBFE6',
  }),
];

const BREW_LAYERS: Layer[] = [
  img('ex_brew_bg', '배경 아트', [0, 0, 1080, 1080], BREW_ASSET.id),
  box('ex_brew_badge_bg', '배지', [76, 76, 252, 64], '#3B2416', { cornerRadius: 32 }),
  txt('ex_brew_badge', '브랜드명', 'MORNING BREW', [76, 94, 252, 34], 23, {
    fontWeight: 700,
    color: '#F6EADB',
    textAlign: 'center',
    letterSpacing: 2,
  }),
  txt('ex_brew_title', '제목', '오늘의 첫 커피', [78, 176, 680, 112], 92, {
    fontWeight: 800,
    color: '#2E1A0E',
    lineHeight: 1.12,
  }),
  txt('ex_brew_sub', '부제', '손수 내린 싱글 오리진,\n따뜻한 한 잔으로 시작하는 하루', [82, 306, 560, 112], 32, {
    fontWeight: 500,
    color: '#6B4A33',
    lineHeight: 1.45,
  }),
  box('ex_brew_cta_bg', 'CTA 버튼', [82, 864, 348, 92], '#C97B3C', { cornerRadius: 46 }),
  txt('ex_brew_cta', 'CTA 문구', '매장에서 만나기', [82, 893, 348, 42], 30, {
    fontWeight: 700,
    color: '#FFFFFF',
    textAlign: 'center',
  }),
  txt('ex_brew_price', '가격', '신메뉴 아메리카노 · ₩4,500', [82, 972, 520, 30], 24, {
    fontWeight: 500,
    color: '#8A6A52',
  }),
];

const BUDS_LAYERS: Layer[] = [
  img('ex_buds_bg', '배경 아트', [0, 0, 1600, 900], BUDS_ASSET.id),
  txt('ex_buds_eyebrow', '아이브로우', 'NOVA AUDIO', [96, 104, 400, 34], 26, {
    fontFamily: 'Arial',
    fontWeight: 700,
    color: '#A78BFA',
    letterSpacing: 6,
  }),
  txt('ex_buds_title', '제목', 'NOVA BUDS', [92, 150, 800, 150], 124, {
    fontWeight: 800,
    color: '#FFFFFF',
    letterSpacing: 2,
  }),
  txt('ex_buds_sub', '부제', '소음 없는 몰입,\n42시간 배터리', [96, 330, 640, 132], 44, {
    fontWeight: 500,
    color: '#C7D2FE',
    lineHeight: 1.35,
  }),
  box('ex_buds_chip1_bg', '특징 1 배경', [96, 548, 246, 64], '#1E2A55', { stroke: '#7C5CFF', strokeWidth: 2, cornerRadius: 32 }),
  txt('ex_buds_chip1', '특징 1', '노이즈 캔슬링', [96, 567, 246, 34], 25, { fontWeight: 600, color: '#E0E7FF', textAlign: 'center' }),
  box('ex_buds_chip2_bg', '특징 2 배경', [358, 548, 216, 64], '#1E2A55', { stroke: '#7C5CFF', strokeWidth: 2, cornerRadius: 32 }),
  txt('ex_buds_chip2', '특징 2', '42시간 재생', [358, 567, 216, 34], 25, { fontWeight: 600, color: '#E0E7FF', textAlign: 'center' }),
  box('ex_buds_chip3_bg', '특징 3 배경', [590, 548, 216, 64], '#1E2A55', { stroke: '#7C5CFF', strokeWidth: 2, cornerRadius: 32 }),
  txt('ex_buds_chip3', '특징 3', '초고속 충전', [590, 567, 216, 34], 25, { fontWeight: 600, color: '#E0E7FF', textAlign: 'center' }),
  box('ex_buds_cta_bg', 'CTA 버튼', [96, 686, 310, 92], '#7C5CFF', { cornerRadius: 46 }),
  txt('ex_buds_cta', 'CTA 문구', '사전 예약하기', [96, 714, 310, 42], 32, { fontWeight: 700, color: '#FFFFFF', textAlign: 'center' }),
  txt('ex_buds_price', '가격', '출시 기념 20% 할인 · ₩149,000', [96, 806, 620, 32], 26, { fontWeight: 500, color: '#94A3B8' }),
];

function exampleDoc(name: string, width: number, height: number, background: string, layers: Layer[]): DesignDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: 'ex_doc_placeholder',
    name,
    createdAt: '2026-12-25T00:00:00.000Z',
    updatedAt: '2026-12-25T00:00:00.000Z',
    artboard: { width, height, background },
    layers,
    brandKitId: null,
  };
}

export const EXAMPLES: ExampleDesign[] = [
  {
    id: 'aurora-poster',
    title: 'AURORA 퍼퓱 포스터',
    category: '포스터',
    ratioId: 'portrait',
    prompt: '겨울 향수 신제품 포스터. 미드나잇 퍼플과 골드, 우아한 세리프 제목으로.',
    asset: AURORA_ASSET,
    doc: exampleDoc('AURORA 퍼퓱 포스터', 1080, 1350, '#140D24', AURORA_LAYERS),
  },
  {
    id: 'morning-brew-sns',
    title: 'MORNING BREW 카페 광고',
    category: 'SNS 광고',
    ratioId: 'square',
    prompt: '따뜻한 크림톤의 카페 신메뉴 인스타그램 광고. 커피 컵 일러스트와 부드러운 타이포.',
    asset: BREW_ASSET,
    doc: exampleDoc('MORNING BREW 카페 광고', 1080, 1080, '#F6EADB', BREW_LAYERS),
  },
  {
    id: 'nova-buds-banner',
    title: 'NOVA BUDS 제품 배너',
    category: '제품 배너',
    ratioId: 'wide',
    prompt: '무선 이어폰 신제품 배너. 딥 네이비와 바이올렛 광, 제품 클로즈업과 강한 헤드라인.',
    asset: BUDS_ASSET,
    doc: exampleDoc('NOVA BUDS 제품 배너', 1600, 900, '#0B1020', BUDS_LAYERS),
  },
];

export function findExample(id: string): ExampleDesign | undefined {
  return EXAMPLES.find((e) => e.id === id);
}
