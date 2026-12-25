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
 *
 * The photographic hero art in `./assets/*.jpg` are self-created static sample
 * images (generated locally with the HD2Lab image tool — NOT live Gemini BYOK
 * output, no third-party brands, no watermarks). The headline, copy, CTA and
 * price stay as real editable text/shape layers on top of the image layer.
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
    createdAt: '2026-12-26T00:00:00.000Z',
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
    color: opts.color ?? '#16161D',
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
  box('ex_aurora_line', '골드 라인', [84, 612, 56, 5], '#E4B872', { cornerRadius: 2 }),
  txt('ex_aurora_eyebrow', '아이브로우', 'NEW FRAGRANCE', [84, 96, 520, 36], 26, {
    fontWeight: 600,
    color: '#E9C586',
    letterSpacing: 6,
  }),
  txt('ex_aurora_title', '제목', 'AURORA', [78, 138, 940, 170], 156, {
    fontWeight: 800,
    color: '#FFFFFF',
    letterSpacing: 6,
    lineHeight: 1,
  }),
  txt('ex_aurora_sub', '부제', '겨울의 첫 빛을 담은\n오 드 퍼퓸', [84, 648, 430, 132], 44, {
    fontWeight: 500,
    color: '#F5EDE4',
    lineHeight: 1.42,
  }),
  box('ex_aurora_cta_bg', 'CTA 버튼', [84, 856, 312, 86], '#FFFFFF', { cornerRadius: 43 }),
  txt('ex_aurora_cta', 'CTA 문구', '지금 만나보기', [84, 878, 312, 42], 30, {
    fontWeight: 700,
    color: '#191227',
    textAlign: 'center',
  }),
  txt('ex_aurora_price', '가격', '50ml · ₩128,000', [84, 978, 420, 34], 26, {
    fontWeight: 500,
    color: '#D6C6EC',
  }),
];

const BREW_LAYERS: Layer[] = [
  img('ex_brew_bg', '배경 아트', [0, 0, 1080, 1080], BREW_ASSET.id),
  txt('ex_brew_brand', '브랜드명', 'MORNING BREW', [72, 76, 460, 36], 24, {
    fontWeight: 700,
    color: '#5A3A22',
    letterSpacing: 5,
  }),
  txt('ex_brew_title', '제목', '오늘의 첫 커피', [68, 126, 760, 112], 92, {
    fontWeight: 800,
    color: '#2A1A10',
    lineHeight: 1.15,
  }),
  txt('ex_brew_sub', '부제', '손수 내린 싱글 오리진,\n따뜻한 한 잔으로 시작하는 하루', [72, 256, 640, 104], 31, {
    fontWeight: 500,
    color: '#6B4B35',
    lineHeight: 1.5,
  }),
  box('ex_brew_rule', '구분선', [72, 392, 44, 4], '#8A5A38', { cornerRadius: 2 }),
  box('ex_brew_cta_bg', 'CTA 버튼', [72, 892, 336, 86], '#3E2415', { cornerRadius: 43 }),
  txt('ex_brew_cta', 'CTA 문구', '매장에서 만나기', [72, 914, 336, 42], 28, {
    fontWeight: 700,
    color: '#FFFFFF',
    textAlign: 'center',
  }),
  txt('ex_brew_price', '가격', '아메리카노 · ₩4,500', [72, 1000, 320, 34], 25, {
    fontWeight: 600,
    color: '#694731',
  }),
];

const BUDS_LAYERS: Layer[] = [
  img('ex_buds_bg', '배경 아트', [0, 0, 1600, 900], BUDS_ASSET.id),
  txt('ex_buds_eyebrow', '아이브로우', 'NOVA AUDIO', [96, 92, 400, 34], 24, {
    fontWeight: 700,
    color: '#B6A6FF',
    letterSpacing: 5,
  }),
  txt('ex_buds_title', '제목', 'NOVA BUDS', [90, 132, 800, 140], 122, {
    fontWeight: 800,
    color: '#FFFFFF',
    letterSpacing: 2,
    lineHeight: 1.05,
  }),
  txt('ex_buds_sub', '부제', '소음 없는 몰입,\n42시간 배터리', [96, 302, 620, 122], 42, {
    fontWeight: 500,
    color: '#C7D0F0',
    lineHeight: 1.4,
  }),
  txt('ex_buds_feat', '특징', '노이즈 캔슬링 · 42시간 재생 · 초고속 충전', [96, 468, 760, 36], 26, {
    fontWeight: 600,
    color: '#9FA9CF',
  }),
  box('ex_buds_cta_bg', 'CTA 버튼', [96, 560, 300, 82], '#7C5CFF', { cornerRadius: 41 }),
  txt('ex_buds_cta', 'CTA 문구', '사전 예약하기', [96, 581, 300, 42], 29, {
    fontWeight: 700,
    color: '#FFFFFF',
    textAlign: 'center',
  }),
  txt('ex_buds_price', '가격', '출시 기념 20% 할인 · ₩149,000', [96, 680, 620, 34], 25, {
    fontWeight: 500,
    color: '#8E99BF',
  }),
];

function exampleDoc(name: string, width: number, height: number, background: string, layers: Layer[]): DesignDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: 'ex_doc_placeholder',
    name,
    createdAt: '2026-12-26T00:00:00.000Z',
    updatedAt: '2026-12-26T00:00:00.000Z',
    artboard: { width, height, background },
    layers,
    brandKitId: null,
  };
}

export const EXAMPLES: ExampleDesign[] = [
  {
    id: 'aurora-poster',
    title: 'AURORA 퍼퓸 포스터',
    category: '포스터',
    ratioId: 'portrait',
    prompt: '겨울 향수 신제품 포스터. 미드나잇 퍼플 스튜디오 사진과 골드 포인트, 우아한 대형 제목으로.',
    asset: AURORA_ASSET,
    doc: exampleDoc('AURORA 퍼퓸 포스터', 1080, 1350, '#140D24', AURORA_LAYERS),
  },
  {
    id: 'morning-brew-sns',
    title: 'MORNING BREW 카페 광고',
    category: 'SNS 광고',
    ratioId: 'square',
    prompt: '따뜻한 크림톤의 카페 신메뉴 인스타그램 광고. 라떼 사진과 부드러운 타이포그래피로.',
    asset: BREW_ASSET,
    doc: exampleDoc('MORNING BREW 카페 광고', 1080, 1080, '#F6EADB', BREW_LAYERS),
  },
  {
    id: 'nova-buds-banner',
    title: 'NOVA BUDS 제품 배너',
    category: '제품 배너',
    ratioId: 'wide',
    prompt: '무선 이어폰 신제품 배너. 딥 네이비 스튜디오 제품 사진과 선명한 헤드라인으로.',
    asset: BUDS_ASSET,
    doc: exampleDoc('NOVA BUDS 제품 배너', 1600, 900, '#0B1020', BUDS_LAYERS),
  },
];

export function findExample(id: string): ExampleDesign | undefined {
  return EXAMPLES.find((e) => e.id === id);
}
