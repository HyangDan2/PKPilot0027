import { T, S, E, IMG, templateDoc, type Box } from '../../examples/kit';
import type { DesignDocument, FontKey, FontWeight, Layer } from '../../domain/schema';
import { artOf } from '../art';
import type { TemplateBuilder, TemplateMeta } from '../types';
import { coverCrop, pic, F } from './kit';

/**
 * REV06 presentation content pack — 8 editable multi-page decks (34 slides).
 *
 * Unlike a single cover, every deck carries real content slides: agenda,
 * insights/metrics, strategy/process, data charts (editable shape bars),
 * timeline, pricing and closing. All copy, shapes and photos remain individual
 * editable layers across schemaVersion 2 pages; each deck opens with all pages
 * in the page strip and exports as a multi-page PDF.
 */

const W = 1600;
const HEIGHT = 900;

type Slide = { name: string; bg: string; layers: Layer[] };

function layerId(prefix: string, id: string): string {
  return `${prefix}_${id}`.replace(/[^A-Za-z0-9_-]/g, '_').replace(/_+/g, '_').slice(0, 62).replace(/_+$/, '');
}

/** Per-slide id hygiene: globally unique ids across every page of one deck. */
function buildDeck(meta: TemplateMeta, slides: Slide[]): DesignDocument {
  const docId = `tpl_${meta.id.replace(/-/g, '_')}`;
  const used = new Set<string>();
  const slug = docId.replace(/^tpl_/, '').slice(0, 26);
  const cleanPages = slides.map((slide, pageIndex) => {
    const prefix = `p${pageIndex + 1}`;
    const layers = slide.layers.map((layer) => {
      const base = layerId(prefix, layer.id);
      let candidate = base;
      let n = 2;
      while (used.has(candidate)) {
        candidate = `${base.slice(0, 58)}_${n}`;
        n += 1;
      }
      used.add(candidate);
      return candidate === layer.id ? layer : { ...layer, id: candidate };
    });
    return {
      id: `pg_${slug}_${pageIndex + 1}`,
      name: slide.name.slice(0, 80),
      artboard: { width: W, height: HEIGHT, background: slide.bg },
      layers,
    };
  });
  const first = cleanPages[0];
  const doc = templateDoc(docId, meta.title, W, HEIGHT, first.artboard.background, first.layers);
  doc.pages = cleanPages;
  doc.activePageIndex = 0;
  doc.artboard = { ...first.artboard };
  doc.layers = structuredClone(first.layers);
  return doc;
}

interface TypoPair {
  h: FontKey;
  b: FontKey;
  latin?: FontKey;
}

function H(
  pre: string,
  name: string,
  text: string,
  box: Box,
  size: number,
  color: string,
  t: TypoPair,
  opts: { w?: FontWeight; align?: 'left' | 'center' | 'right'; lh?: number; ls?: number; font?: FontKey } = {},
): Layer {
  return T(pre, name, text, box, size, {
    f: opts.font ?? t.h,
    w: opts.w ?? 700,
    c: color,
    align: opts.align ?? 'left',
    lh: opts.lh ?? 1.18,
    ls: opts.ls ?? 0,
  });
}

function B(
  pre: string,
  name: string,
  text: string,
  box: Box,
  size: number,
  color: string,
  t: TypoPair,
  opts: { w?: FontWeight; align?: 'left' | 'center' | 'right'; lh?: number; ls?: number; font?: FontKey } = {},
): Layer {
  return T(pre, name, text, box, size, {
    f: opts.font ?? t.b,
    w: opts.w ?? 500,
    c: color,
    align: opts.align ?? 'left',
    lh: opts.lh ?? 1.42,
    ls: opts.ls ?? 0,
  });
}

function pageNo(pre: string, n: number, total: number, color: string, latin: FontKey = 'Space Grotesk'): Layer {
  return T(pre, '페이지 번호', `${String(n).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, [1360, 62, 144, 28], 20, {
    f: latin,
    w: 600,
    c: color,
    align: 'right',
    ls: 2,
  });
}

function footer(pre: string, text: string, color: string, t: TypoPair): Layer {
  return B(pre, '푸터', text, [96, 836, 1100, 28], 18, color, t, { w: 500, ls: 0.6 });
}

function eyebrow(pre: string, text: string, box: Box, color: string, latin: FontKey, opts: { align?: 'left' | 'center' | 'right'; size?: number } = {}): Layer {
  return T(pre, '아이브로우', text, box, opts.size ?? 22, {
    f: latin,
    w: 600,
    c: color,
    ls: 4,
    align: opts.align ?? 'left',
  });
}

function chip(pre: string, text: string, box: Box, bg: string, fg: string, t: TypoPair, opts: { size?: number; r?: number; font?: FontKey; w?: FontWeight } = {}): Layer[] {
  const [x, y, w, h] = box;
  const size = opts.size ?? Math.round(h * 0.4);
  return [
    S(`${pre}_bg`, `${text} 배경`, [x, y, w, h], bg, { r: opts.r ?? h / 2 }),
    T(`${pre}_tx`, `${text} 라벨`, text, [x, y + Math.round((h - size * 1.3) / 2), w, Math.round(size * 1.35)], size, {
      f: opts.font ?? t.b,
      w: opts.w ?? 700,
      c: fg,
      align: 'center',
      lh: 1.1,
    }),
  ];
}

function photo(pre: string, name: string, box: Box, key: string, fx = 0.5, fy = 0.5): Layer {
  return pic(pre, name, box, key, { fx, fy });
}

/* ------------------------------------------------------------------ */
/* Deck 1 — KŌRI fragrance brand proposal (5 slides)                   */
/* ------------------------------------------------------------------ */

const KORI = {
  forest: '#0F2A22',
  forest2: '#1B3A2F',
  gold: '#E2B04A',
  ivory: '#F6F1E6',
  sage: '#A9BFA0',
  ink: '#1B1F1A',
  muted: '#5C6B5F',
  type: { h: 'Gowun Batang', b: 'Pretendard', latin: 'Marcellus' } as TypoPair,
};

function koriBrandProposal(meta: TemplateMeta): DesignDocument {
  const c = KORI;
  const t = c.type;
  const total = 5;
  const slides: Slide[] = [
    {
      name: '표지',
      bg: c.forest,
      layers: [
        photo('cover', '캔들 사진', [900, 0, 700, 900], 'candle', 0.55, 0.45),
        S('cover_shade', '사진 좌측 음영', [900, 0, 64, 900], c.forest),
        S('cover_rule', '골드 라인', [96, 178, 72, 4], c.gold, { r: 2 }),
        eyebrow('cover', 'BRAND PROPOSAL · 2027', [96, 198, 700, 32], c.gold, t.latin!, { size: 24 }),
        H('cover', '브랜드 제목', 'KŌRI', [88, 250, 780, 200], 170, c.ivory, t, { w: 700, ls: 8, font: 'Playfair Display', lh: 1 }),
        H('cover', '한글 부제', '고요함을 담은 소이 캔들', [96, 462, 760, 72], 50, c.ivory, t, { w: 700 }),
        B('cover', '설명', '브랜드 제안서 · 2027 봄 컬렉션', [98, 554, 720, 40], 27, c.sage, t),
        S('cover_frame', '사진 골드 프레임', [944, 56, 608, 788], 'transparent', { stroke: c.gold, sw: 2 }),
        footer('cover', 'MAISON KŌRI · 서울시 강남구', c.sage, t),
        pageNo('cover', 1, total, c.gold, t.latin!),
      ],
    },
    {
      name: '목차',
      bg: c.ivory,
      layers: [
        S('agenda_panel', '좌측 짙은 패널', [0, 0, 560, 900], c.forest),
        eyebrow('agenda', 'AGENDA', [72, 104, 400, 30], c.gold, t.latin!),
        H('agenda', '목차 제목', '오늘의\n이야기', [68, 160, 460, 220], 86, c.ivory, t, { w: 700, lh: 1.12 }),
        S('agenda_rule', '구분선', [72, 422, 64, 4], c.gold),
        B('agenda', '목차 안내', '브랜드의 태도가 되는\n공간과 향의 언어', [72, 454, 420, 100], 27, c.sage, t),
        H('agenda', '항목 1 번호', '01', [668, 140, 90, 48], 38, c.gold, t, { font: t.latin!, w: 600 }),
        H('agenda', '항목 1 제목', '브랜드 개요', [772, 138, 680, 52], 40, c.ink, t, { w: 700 }),
        B('agenda', '항목 1 설명', '이름과 태도, 한 줄의 약속으로 정리한 브랜드 기초', [772, 196, 700, 36], 24, c.muted, t),
        S('agenda_div1', '구분선', [668, 262, 836, 1], '#D8D2C4'),
        H('agenda', '항목 2 번호', '02', [668, 292, 90, 48], 38, c.gold, t, { font: t.latin!, w: 600 }),
        H('agenda', '항목 2 제목', '시장과 인사이트', [772, 290, 680, 52], 40, c.ink, t, { w: 700 }),
        B('agenda', '항목 2 설명', '조용한 향을 찾는 고객 데이터와 세 가지 숫자', [772, 348, 700, 36], 24, c.muted, t),
        S('agenda_div2', '구분선', [668, 414, 836, 1], '#D8D2C4'),
        H('agenda', '항목 3 번호', '03', [668, 444, 90, 48], 38, c.gold, t, { font: t.latin!, w: 600 }),
        H('agenda', '항목 3 제목', '캠페인 전략', [772, 442, 680, 52], 40, c.ink, t, { w: 700 }),
        B('agenda', '항목 3 설명', '세 가지 장면으로 풀어내는 일상의 리추얼', [772, 500, 700, 36], 24, c.muted, t),
        S('agenda_div3', '구분선', [668, 566, 836, 1], '#D8D2C4'),
        H('agenda', '항목 4 번호', '04', [668, 596, 90, 48], 38, c.gold, t, { font: t.latin!, w: 600 }),
        H('agenda', '항목 4 제목', '실행 로드맵', [772, 594, 680, 52], 40, c.ink, t, { w: 700 }),
        B('agenda', '항목 4 설명', '12주 일정과 서울시 강남구 쇼룸 오픈', [772, 652, 700, 36], 24, c.muted, t),
        footer('agenda', 'KŌRI 브랜드 제안서', c.muted, t),
        pageNo('agenda', 2, total, c.muted, t.latin!),
      ],
    },
    {
      name: '시장과 인사이트',
      bg: c.ivory,
      layers: [
        eyebrow('insight', 'MARKET INSIGHT · 2027', [96, 76, 700, 28], '#9A7A2E', t.latin!),
        H('insight', '제목', '시장은 조용한 향을 찾고 있습니다', [96, 118, 1360, 76], 56, c.ink, t, { w: 700 }),
        B('insight', '리드', '강한 향보다 오래 남는 잔향, 큰 낭비보다 작은 습관을 원하는 고객이 늘고 있습니다.', [96, 206, 1320, 40], 26, c.muted, t),
        H('insight', '지표 1 숫자', '38%', [96, 300, 300, 120], 108, c.forest, t, { font: 'Playfair Display', w: 700, lh: 1 }),
        B('insight', '지표 1 라벨', '연평균 성장률', [98, 426, 320, 34], 25, c.ink, t, { w: 700 }),
        B('insight', '지표 1 설명', '조용한 우디·플로럴 카테고리', [98, 464, 320, 30], 20, c.muted, t),
        H('insight', '지표 2 숫자', '2.4배', [464, 300, 330, 120], 108, c.forest, t, { font: 'Playfair Display', w: 700, lh: 1 }),
        B('insight', '지표 2 라벨', '미니 캔들 재구매', [466, 426, 320, 34], 25, c.ink, t, { w: 700 }),
        B('insight', '지표 2 설명', '220g 캔들 구매 90일 내 두 번째 구매', [466, 464, 320, 30], 20, c.muted, t),
        H('insight', '지표 3 숫자', '1,200명', [826, 300, 320, 120], 100, c.forest, t, { font: 'Playfair Display', w: 700, lh: 1 }),
        B('insight', '지표 3 라벨', '사전 설문 응답', [828, 426, 320, 34], 25, c.ink, t, { w: 700 }),
        B('insight', '지표 3 설명', '서울시 강남구·서초구 거주 25–39세', [828, 464, 360, 30], 20, c.muted, t),
        // editable bar chart
        S('chart_base', '차트 기준선', [1160, 592, 344, 3], c.ink),
        S('chart_bar1', '2023 막대', [1180, 520, 42, 72], c.sage),
        S('chart_bar2', '2024 막대', [1246, 494, 42, 98], c.sage),
        S('chart_bar3', '2025 막대', [1312, 440, 42, 152], '#7D9B5A'),
        S('chart_bar4', '2026 막대', [1378, 356, 42, 236], c.forest),
        B('chart', '2023 라벨', '23', [1180, 604, 42, 24], 18, c.muted, t, { align: 'center', font: t.latin!, w: 600 }),
        B('chart', '2024 라벨', '24', [1246, 604, 42, 24], 18, c.muted, t, { align: 'center', font: t.latin!, w: 600 }),
        B('chart', '2025 라벨', '25', [1312, 604, 42, 24], 18, c.muted, t, { align: 'center', font: t.latin!, w: 600 }),
        B('chart', '2026 라벨', '26', [1378, 604, 42, 24], 18, c.muted, t, { align: 'center', font: t.latin!, w: 600 }),
        H('chart', '차트 제목', '시장 규모 (억 원)', [1160, 650, 344, 30], 22, c.ink, t, { w: 700 }),
        B('insight', '출처', '출처: 내부 설문 2026. 11 · 표본 1,200명 · 서울시 강남구', [96, 760, 860, 28], 19, c.muted, t),
        footer('insight', 'KŌRI 브랜드 제안서', c.muted, t),
        pageNo('insight', 3, total, c.muted, t.latin!),
      ],
    },
    {
      name: '캠페인 전략',
      bg: c.forest,
      layers: [
        photo('strategy', '보태니컬 일러스트', [96, 132, 540, 620], 'botanical-line', 0.5, 0.5),
        S('strategy_frame', '사진 프레임', [118, 154, 496, 576], 'transparent', { stroke: c.gold, sw: 2 }),
        eyebrow('strategy', 'CAMPAIGN STRATEGY', [724, 96, 620, 28], c.gold, t.latin!),
        H('strategy', '제목', '조용한 향, 세 가지 장면', [724, 138, 760, 72], 52, c.ivory, t, { w: 700 }),
        H('strategy', '포인트 1 번호', '01', [724, 256, 64, 42], 34, c.gold, t, { font: t.latin!, w: 600 }),
        H('strategy', '포인트 1 제목', '아침의 리추얼', [804, 254, 640, 46], 36, c.ivory, t, { w: 700 }),
        B('strategy', '포인트 1 설명', '침실 옆 작은 콘솔에서 시작되는 5분의 첫 호흡', [804, 306, 680, 34], 23, c.sage, t),
        H('strategy', '포인트 2 번호', '02', [724, 396, 64, 42], 34, c.gold, t, { font: t.latin!, w: 600 }),
        H('strategy', '포인트 2 제목', '저녁의 마무리', [804, 394, 640, 46], 36, c.ivory, t, { w: 700 }),
        B('strategy', '포인트 2 설명', '귀가 후 첫 호흡을 위한 진정 노트, 시더우드와 앰버', [804, 446, 680, 34], 23, c.sage, t),
        H('strategy', '포인트 3 번호', '03', [724, 536, 64, 42], 34, c.gold, t, { font: t.latin!, w: 600 }),
        H('strategy', '포인트 3 제목', '선물의 순간', [804, 534, 640, 46], 36, c.ivory, t, { w: 700 }),
        B('strategy', '포인트 3 설명', '포장지 없이도 선물이 되는 캔들 전용 박스와 리본', [804, 586, 680, 34], 23, c.sage, t),
        S('strategy_tag_bg', '키워드 배경', [96, 786, 590, 54], c.forest2, { r: 6 }),
        B('strategy', '태그', '캠페인 키워드 · #고요 #잔향 #KŌRI', [118, 798, 560, 32], 22, c.gold, t, { w: 600 }),
        pageNo('strategy', 4, total, c.gold, t.latin!),
      ],
    },
    {
      name: '실행 로드맵',
      bg: c.ivory,
      layers: [
        eyebrow('roadmap', 'ROADMAP · 12 WEEKS', [96, 76, 620, 28], '#9A7A2E', t.latin!),
        H('roadmap', '제목', '출시까지 12주 로드맵', [96, 118, 1100, 72], 56, c.ink, t, { w: 700 }),
        S('roadmap_line', '타임라인 연결선', [140, 300, 1140, 3], '#C9C0AE'),
        E('roadmap_dot1', '단계 1 점', [120, 280, 42, 42], c.forest),
        E('roadmap_dot2', '단계 2 점', [492, 280, 42, 42], c.forest),
        E('roadmap_dot3', '단계 3 점', [864, 280, 42, 42], c.forest),
        E('roadmap_dot4', '단계 4 점', [1236, 280, 42, 42], c.gold),
        ...chip('roadmap_c1', 'W1–2', [96, 210, 110, 40], c.forest, c.ivory, t, { font: t.latin! }),
        ...chip('roadmap_c2', 'W3–6', [468, 210, 110, 40], c.forest, c.ivory, t, { font: t.latin! }),
        ...chip('roadmap_c3', 'W7–10', [840, 210, 120, 40], c.forest, c.ivory, t, { font: t.latin! }),
        ...chip('roadmap_c4', 'W11–12', [1212, 210, 130, 40], c.gold, c.ink, t, { font: t.latin! }),
        H('roadmap', '단계 1 제목', '브랜드 확정', [96, 356, 336, 44], 34, c.ink, t, { w: 700 }),
        B('roadmap', '단계 1 일정', '네이밍·패키지 시안\n법률 검토와 상표 출원', [96, 414, 336, 96], 22, c.muted, t),
        H('roadmap', '단계 2 제목', '시제품 제작', [468, 356, 336, 44], 34, c.ink, t, { w: 700 }),
        B('roadmap', '단계 2 일정', '왁스 블렌딩 3안 확정\n220g·90g 동시 테스트', [468, 414, 336, 96], 22, c.muted, t),
        H('roadmap', '단계 3 제목', '사전 캠페인', [840, 356, 336, 44], 34, c.ink, t, { w: 700 }),
        B('roadmap', '단계 3 일정', '인플루언서 시향 키트\n예약 판매 오픈', [840, 414, 336, 96], 22, c.muted, t),
        H('roadmap', '단계 4 제목', '출시와 쇼룸', [1212, 356, 336, 44], 34, c.ink, t, { w: 700 }),
        B('roadmap', '단계 4 일정', '서울시 강남구 쇼룸\n오프닝 · 팝업 운영', [1212, 414, 336, 96], 22, c.muted, t),
        S('roadmap_next_bg', '다음 단계 배경', [96, 650, 1408, 112], c.forest, { r: 10 }),
        H('roadmap', '다음 단계 라벨', 'NEXT STEP', [132, 676, 260, 26], 20, c.gold, t, { font: t.latin!, w: 600, ls: 4 }),
        H('roadmap', '다음 단계 문구', '시제품 최종 승인 · 서울시 강남구 쇼룸 오픈 미팅', [132, 708, 1320, 38], 32, c.ivory, t, { w: 700 }),
        footer('roadmap', 'KŌRI 브랜드 제안서', c.muted, t),
        pageNo('roadmap', 5, total, c.muted, t.latin!),
      ],
    },
  ];
  return buildDeck(meta, slides);
}

/* ------------------------------------------------------------------ */
/* Deck 2 — Studio MORU portfolio (4 slides)                           */
/* ------------------------------------------------------------------ */

const MORU = {
  cream: '#F4EDE1',
  ink: '#2B1D14',
  terra: '#C4563A',
  sand: '#E3D3BC',
  muted: '#7C6250',
  espresso: '#2A1A12',
  ivory: '#FAF4E9',
  type: { h: 'Noto Serif KR', b: 'Pretendard', latin: 'Marcellus' } as TypoPair,
};

function studioPortfolio(meta: TemplateMeta): DesignDocument {
  const c = MORU;
  const t = c.type;
  const total = 5;
  const works: Array<[string, string, string, string]> = [
    ['01', '한남 리노베이션 주거', '주거 · 2026', 'arch'],
    ['02', '플라워 아틀리에', '리테일 · 2025', 'bloom'],
    ['03', '강남 작업실 오픈하우스', '문화 · 2026', 'studio'],
  ];
  const slides: Slide[] = [
    {
      name: '포트폴리오 표지',
      bg: c.cream,
      layers: [
        photo('cover', '건축 사진', [860, 0, 740, 900], 'arch', 0.55, 0.5),
        S('cover_bar', '테라코타 바', [96, 560, 10, 170], c.terra),
        eyebrow('cover', 'PORTFOLIO · 2027', [136, 122, 620, 30], c.terra, t.latin!, { size: 24 }),
        H('cover', '스튜디오 이름', 'STUDIO\nMORU', [124, 180, 760, 300], 150, c.ink, t, { font: t.latin!, w: 600, lh: 0.95, ls: 2 }),
        H('cover', '부제', '공간을 짓는 방식', [136, 508, 620, 48], 40, c.ink, t, { w: 700 }),
        B('cover', '설명', '작은 재료와 오래 쓰는 구조,\n그리고 비워 두는 태도에 관한 기록', [136, 600, 660, 96], 25, c.muted, t),
        footer('cover', 'STUDIO MORU · 서울시 강남구', c.muted, t),
        pageNo('cover', 1, total, c.muted, t.latin!),
      ],
    },
    {
      name: '선정 프로젝트',
      bg: c.cream,
      layers: [
        eyebrow('works', 'SELECTED WORKS · 2025–2026', [96, 76, 800, 28], c.terra, t.latin!),
        H('works', '제목', '선정 프로젝트', [96, 118, 1000, 64], 54, c.ink, t, { w: 700 }),
        ...works.flatMap(([num, title, metaText, key], i) => {
          const x = 96 + i * 484;
          return [
            photo(`work${i + 1}`, `${title} 사진`, [x, 236, 444, 330], key, 0.5, 0.5),
            H(`work${i + 1}`, `${title} 번호`, num, [x, 592, 60, 34], 26, c.terra, t, { font: t.latin!, w: 600 }),
            H(`work${i + 1}`, `${title} 이름`, title, [x + 62, 588, 380, 40], 29, c.ink, t, { w: 700 }),
            B(`work${i + 1}`, `${title} 분류`, metaText, [x, 642, 380, 30], 21, c.muted, t),
            S(`work${i + 1}_line`, `${title} 구분선`, [x, 690, 444, 2], '#CDBFA9'),
          ];
        }),
        B('works', '안내', '사진과 글자를 눌러 프로젝트 정보를 바로 바꿀 수 있어요.', [96, 760, 1000, 30], 20, c.muted, t),
        footer('works', 'STUDIO MORU 포트폴리오', c.muted, t),
        pageNo('works', 2, total, c.muted, t.latin!),
      ],
    },
    {
      name: '공간 쇼케이스',
      bg: c.ink,
      layers: [
        // Image-focused showcase slide: full-bleed photo + a soft editable text panel.
        photo('show', '공간 사진', [0, 0, 1600, 900], 'rev07-interior-living', 0.5, 0.5),
        S('show_shade', '하단 명암 패널', [0, 468, 1600, 432], '#1C110C', { o: 0.8 }),
        S('show_bar', '테라코타 바', [96, 584, 10, 148], c.terra),
        eyebrow('show', 'FEATURED SPACE · 2026', [136, 512, 800, 30], '#F2B9A4', t.latin!, { size: 22 }),
        H('show', '쇼케이스 제목', '빛이 머무는 거실, 한남', [132, 556, 1200, 84], 64, '#FFF6EE', t, { w: 700 }),
        B('show', '쇼케이스 설명', '기존 벽을 절반만 남기고 창을 넓혀, 하루의 빛이 바닥을 따라 천천히 움직이도록 설계했습니다.\n가구는 낮게, 재료는 세 가지로 줄였습니다.', [136, 664, 1120, 84], 25, '#F3DED2', t, { lh: 1.5 }),
        ...chip('show_tag1', '한남동 · 주거 132㎡', [136, 782, 260, 44], '#3A2318', '#FFF6EE', t, { size: 19 }),
        ...chip('show_tag2', '2026 · 설계 + 감리', [412, 782, 250, 44], '#3A2318', '#FFF6EE', t, { size: 19 }),
        pageNo('show', 3, total, '#2B1D14', t.latin!),
      ],
    },
    {
      name: '작업 방식',
      bg: c.espresso,
      layers: [
        eyebrow('process', 'PROCESS', [96, 76, 500, 28], '#E2B04A', t.latin!),
        H('process', '제목', '작업 방식', [96, 118, 900, 68], 56, c.ivory, t, { w: 700 }),
        H('process', '단계 1 번호', '01', [96, 250, 120, 90], 78, c.terra, t, { font: t.latin!, w: 600, lh: 1 }),
        H('process', '단계 1 제목', '수집', [96, 350, 400, 44], 34, c.ivory, t, { w: 700 }),
        B('process', '단계 1 설명', '현장의 빛과 동선을 먼저 기록합니다. 도면보다 사람의 하루를 먼저 그립니다.', [96, 404, 400, 110], 22, '#C9B7A4', t),
        H('process', '단계 2 번호', '02', [584, 250, 120, 90], 78, c.terra, t, { font: t.latin!, w: 600, lh: 1 }),
        H('process', '단계 2 제목', '구조', [584, 350, 400, 44], 34, c.ivory, t, { w: 700 }),
        B('process', '단계 2 설명', '재료를 세 가지 이내로 줄이고, 가구와 조명의 비율을 반복해 봅니다.', [584, 404, 400, 110], 22, '#C9B7A4', t),
        H('process', '단계 3 번호', '03', [1072, 250, 120, 90], 78, c.terra, t, { font: t.latin!, w: 600, lh: 1 }),
        H('process', '단계 3 제목', '마감', [1072, 350, 400, 44], 34, c.ivory, t, { w: 700 }),
        B('process', '단계 3 설명', '현장에서 손끝으로 확인합니다. 남는 선은 하나도 없게, 필요한 선은 또렷하게.', [1072, 404, 420, 110], 22, '#C9B7A4', t),
        S('process_line1', '구분선', [96, 246, 392, 2], '#6B4A3A'),
        S('process_line2', '구분선', [584, 246, 392, 2], '#6B4A3A'),
        S('process_line3', '구분선', [1072, 246, 392, 2], '#6B4A3A'),
        S('process_quote_bg', '인용 배경', [96, 640, 1408, 120], '#3B2519', { r: 8 }),
        H('process', '인용', '“비워 둔 곳에서 사람의 생활이 시작된다.”', [132, 668, 1320, 46], 34, c.ivory, t, { w: 700 }),
        footer('process', 'STUDIO MORU 포트폴리오', '#9C8472', t),
        pageNo('process', 4, total, '#E2B04A', t.latin!),
      ],
    },
    {
      name: '연락',
      bg: c.terra,
      layers: [
        eyebrow('contact', 'NEXT PROJECT', [96, 90, 600, 28], '#FFD7C6', t.latin!),
        H('contact', '제목', '다음 프로젝트를\n함께 짓습니다', [88, 180, 1100, 230], 86, '#FFF6EE', t, { w: 700, lh: 1.15 }),
        S('contact_rule', '구분선', [96, 480, 96, 4], '#2B1A16'),
        B('contact', '안내', '주거 · 리테일 · 문화 공간의 설계와 리노베이션\n초기 상담과 현장 방문 일정을 편하게 문의해 주세요.', [96, 520, 780, 100], 27, '#FFE7DB', t),
        ...chip('contact_pill', '상담 문의하기', [96, 680, 300, 72], '#2B1A16', '#FFF6EE', t, { size: 26, r: 6 }),
        B('contact', '주소', '스튜디오 모루 · 서울시 강남구', [96, 786, 700, 32], 22, '#FFD7C6', t, { w: 600 }),
        S('contact_card', '정보 패널', [1040, 180, 464, 560], '#FFF6EE', { r: 14 }),
        H('contact', '정보 라벨', 'CONTACT', [1080, 220, 380, 28], 20, c.terra, t, { font: t.latin!, w: 600, ls: 4 }),
        H('contact', '이메일 라벨', '이메일', [1080, 280, 380, 30], 20, c.muted, t),
        B('contact', '이메일', 'hello@studiomoru.kr', [1080, 312, 384, 36], 26, c.ink, t, { w: 700, font: t.latin! }),
        S('contact_d1', '구분선', [1080, 376, 384, 1], '#DCCDB8'),
        H('contact', '방문 라벨', '쇼룸', [1080, 398, 380, 30], 20, c.muted, t),
        B('contact', '방문 주소', '서울시 강남구 언주로 12길\n평일 10:00 – 18:00 · 예약제', [1080, 430, 384, 76], 23, c.ink, t),
        S('contact_d2', '구분선', [1080, 526, 384, 1], '#DCCDB8'),
        H('contact', '작업 라벨', '진행 중', [1080, 548, 380, 30], 20, c.muted, t),
        B('contact', '작업 목록', '2027 봄 — 서초 단독주택\n2027 여름 — 성수 리테일', [1080, 580, 384, 76], 23, c.ink, t),
        pageNo('contact', 5, total, '#FFD7C6', t.latin!),
      ],
    },
  ];
  return buildDeck(meta, slides);
}

/* ------------------------------------------------------------------ */
/* Deck 3 — Startup investor pitch (5 slides)                          */
/* ------------------------------------------------------------------ */

const PITCH = {
  bg: '#0B1020',
  panel: '#151D36',
  white: '#F8FAFF',
  muted: '#9FB0D0',
  blue: '#4F7CFF',
  yellow: '#FFD166',
  teal: '#2ED3B7',
  type: { h: 'Pretendard', b: 'Pretendard', latin: 'Space Grotesk' } as TypoPair,
};

function startupPitch(meta: TemplateMeta): DesignDocument {
  const c = PITCH;
  const t = c.type;
  const total = 6;
  const compareRows: Array<[string, string, string, string]> = [
    ['발주 방식', '경험과 전화 주문', '엑셀 수기 정리', '예측 제안 자동 발송'],
    ['재고 폐기·할인', '평균 41%', '약 28%', '12% 이하 목표'],
    ['배송 단위', '박스 단위 고정', '소량 고비용', '골목 공동 배송'],
    ['도입 기간', '계약 2–4주', '도구 세팅 1주', '3일'],
  ];
  const slides: Slide[] = [
    {
      name: '피치 표지',
      bg: c.bg,
      layers: [
        photo('cover', '테크 그래픽', [980, 0, 620, 900], 'orbit-tech', 0.55, 0.5),
        S('cover_shade', '사진 좌측 패널', [980, 0, 80, 900], c.bg),
        eyebrow('cover', 'SEED → SERIES A · 2027', [96, 100, 720, 30], c.yellow, t.latin!, { size: 24 }),
        H('cover', '브랜드', 'LOOP\nCARGO', [88, 180, 840, 290], 150, c.white, t, { font: t.latin!, w: 700, lh: 0.94, ls: 2 }),
        H('cover', '태그라인', '동네 상점의 재고를\n12시간 안에 다시 채웁니다', [96, 512, 800, 120], 44, c.white, t, { w: 700, lh: 1.25 }),
        B('cover', '설명', '소상공인을 위한 예측 발주 · 공동 배송 플랫폼', [96, 668, 760, 40], 26, c.muted, t),
        ...chip('cover_stat', '월 재주문 68%', [96, 760, 250, 56], c.blue, c.white, t, { size: 22 }),
        pageNo('cover', 1, total, c.muted, t.latin!),
      ],
    },
    {
      name: '문제',
      bg: '#0E1428',
      layers: [
        eyebrow('problem', 'THE PROBLEM', [96, 76, 500, 28], c.yellow, t.latin!),
        H('problem', '제목', '재고는 쌓이고, 진열대는 비어 있습니다', [96, 122, 1400, 74], 54, c.white, t, { w: 700 }),
        H('problem', '지표 1', '41%', [96, 260, 420, 150], 140, c.yellow, t, { font: t.latin!, w: 700, lh: 1 }),
        B('problem', '지표 1 설명', '동네 상점의 연간 폐기·할인 재고 비율', [100, 420, 440, 40], 25, c.muted, t),
        H('problem', '지표 2', '6.2시간', [592, 260, 480, 150], 130, c.teal, t, { font: t.latin!, w: 700, lh: 1 }),
        B('problem', '지표 2 설명', '점주가 매주 발주에 쓰는 평균 시간', [596, 420, 440, 40], 25, c.muted, t),
        ...['발주는 경험에 의존합니다', '배달은 소량·다빈도로 비쌉니다', '매출 데이터는 엑셀에 남습니다'].flatMap((txt, i) => {
          const y = 520 + i * 82;
          return [
            E(`problem_dot${i + 1}`, `문제 ${i + 1} 점`, [96, y + 8, 26, 26], i === 0 ? c.yellow : i === 1 ? c.teal : c.blue),
            H(`problem_${i + 1}`, `문제 ${i + 1}`, txt, [144, y, 900, 42], 31, c.white, t, { w: 600 }),
            S(`problem_line${i + 1}`, `문제 ${i + 1} 구분선`, [96, y + 58, 1240, 1], '#26304D'),
          ];
        }),
        S('problem_card', '인사이트 카드', [1136, 272, 368, 240], c.panel, { r: 16 }),
        H('problem', '카드 라벨', 'WHO', [1172, 304, 300, 26], 20, c.yellow, t, { font: t.latin!, w: 600, ls: 4 }),
        B('problem', '카드 내용', '서울·경기 소상공인\n사장님 34만 명\n그중 재주문 68%', [1172, 348, 300, 130], 27, c.white, t, { w: 600 }),
        pageNo('problem', 2, total, c.muted, t.latin!),
      ],
    },
    {
      name: '솔루션',
      bg: c.bg,
      layers: [
        eyebrow('solution', 'OUR SOLUTION', [96, 76, 500, 28], c.teal, t.latin!),
        H('solution', '제목', '한 번의 입력으로, 세 가지가 끝납니다', [96, 122, 1360, 74], 54, c.white, t, { w: 700 }),
        ...[
          ['01', '예측 발주', '지난 판매와 날씨·행사 데이터를 묶어 내일 필요한 수량을 제안합니다.', c.blue, 'grid-mono'],
          ['02', '공동 배송', '같은 골목의 상점을 묶어 소량 배송을 합쳐 요금을 30% 줄입니다.', c.teal, 'riso-circles'],
          ['03', '매출 정리', '판매·입고·폐기 데이터를 자동으로 한 장의 리포트로 정리합니다.', c.yellow, 'blob-pastel'],
        ].flatMap(([num, title, desc, accent, art], i) => {
          const x = 96 + i * 484;
          return [
            S(`sol${i + 1}_card`, `${title} 카드`, [x, 250, 444, 470], c.panel, { r: 18 }),
            photo(`sol${i + 1}`, `${title} 그래픽`, [x + 24, 274, 396, 170], art, 0.5, 0.5),
            H(`sol${i + 1}`, `${title} 번호`, num, [x + 28, 486, 70, 34], 26, accent, t, { font: t.latin!, w: 600 }),
            H(`sol${i + 1}`, `${title} 제목`, title, [x + 28, 524, 380, 46], 35, c.white, t, { w: 700 }),
            B(`sol${i + 1}`, `${title} 설명`, desc, [x + 28, 582, 388, 100], 22, c.muted, t),
          ];
        }),
        S('solution_bar', '하단 강조 바', [96, 760, 1408, 76], c.blue, { r: 12 }),
        H('solution', '강조 문구', '설치 3일이면 다음 날 발주 제안서가 도착합니다.', [132, 778, 1340, 40], 32, c.white, t, { w: 700 }),
        pageNo('solution', 3, total, c.muted, t.latin!),
      ],
    },
    {
      name: '경쟁 비교',
      bg: '#0E1428',
      layers: [
        // Comparison-table slide: every cell is its own editable text layer.
        eyebrow('compare', 'WHY LOOP CARGO', [96, 76, 600, 28], c.teal, t.latin!),
        H('compare', '제목', '기존 발주 방식과 무엇이 다른가', [96, 122, 1400, 74], 54, c.white, t, { w: 700 }),
        S('compare_hdr', '헤더 배경', [96, 246, 1408, 64], c.panel, { r: 12 }),
        S('compare_hero', 'LOOP 열 배경', [1140, 246, 364, 522], '#1D2B52', { r: 14, stroke: c.blue, sw: 2 }),
        H('compare', '헤더 항목', '비교 항목', [132, 262, 300, 34], 24, c.muted, t, { w: 700 }),
        H('compare', '헤더 도매', '기존 도매', [460, 262, 300, 34], 24, c.white, t, { w: 700 }),
        H('compare', '헤더 직접', '직접 발주', [820, 262, 300, 34], 24, c.white, t, { w: 700 }),
        H('compare', '헤더 루프', 'LOOP CARGO', [1176, 262, 300, 34], 24, c.yellow, t, { w: 700, font: t.latin!, ls: 2 }),
        ...compareRows.flatMap(([label, a, b, d], i) => {
          const y = 326 + i * 106;
          return [
            H(`compare${i + 1}`, `${label} 항목`, label, [132, y + 28, 300, 38], 27, c.white, t, { w: 700 }),
            B(`compare${i + 1}`, `${label} 도매`, a, [460, y + 32, 320, 34], 23, c.muted, t),
            B(`compare${i + 1}`, `${label} 직접`, b, [820, y + 32, 320, 34], 23, c.muted, t),
            B(`compare${i + 1}`, `${label} 루프`, d, [1176, y + 32, 310, 34], 23, c.white, t, { w: 700 }),
            S(`compare${i + 1}_line`, `${label} 구분선`, [96, y + 96, 1408, 1], '#26304D'),
          ];
        }),
        B('compare', '출처', '출처: 2026 자체 고객 인터뷰 48명 · 파일럿 12개 매장 평균', [96, 792, 1000, 30], 20, c.muted, t),
        pageNo('compare', 4, total, c.muted, t.latin!),
      ],
    },
    {
      name: '트랙션',
      bg: '#0E1428',
      layers: [
        eyebrow('traction', 'TRACTION · 2026', [96, 76, 500, 28], c.yellow, t.latin!),
        H('traction', '제목', '숫자가 먼저 말합니다', [96, 122, 1200, 74], 54, c.white, t, { w: 700 }),
        H('traction', '지표 1', '3.2배', [96, 250, 320, 110], 96, c.white, t, { font: t.latin!, w: 700, lh: 1 }),
        B('traction', '지표 1 라벨', '18개월 매출 성장', [100, 366, 320, 32], 24, c.muted, t),
        H('traction', '지표 2', '41%', [468, 250, 320, 110], 96, c.teal, t, { font: t.latin!, w: 700, lh: 1 }),
        B('traction', '지표 2 라벨', '재고 회전 개선', [472, 366, 320, 32], 24, c.muted, t),
        H('traction', '지표 3', '68%', [840, 250, 320, 110], 96, c.yellow, t, { font: t.latin!, w: 700, lh: 1 }),
        B('traction', '지표 3 라벨', '90일 내 재주문', [844, 366, 320, 32], 24, c.muted, t),
        // editable growth chart
        S('chart_axis', '차트 축', [96, 610, 880, 2], '#33415F'),
        S('chart_bar1', '1분기 막대', [160, 520, 86, 90], '#2A3A66'),
        S('chart_bar2', '2분기 막대', [304, 468, 86, 142], '#354B85'),
        S('chart_bar3', '3분기 막대', [448, 410, 86, 200], c.blue),
        S('chart_bar4', '4분기 막대', [592, 348, 86, 262], c.teal),
        S('chart_bar5', '5분기 막대', [736, 276, 86, 334], c.yellow),
        B('chart', '1분기 라벨', 'Q1', [160, 622, 86, 26], 20, c.muted, t, { align: 'center', font: t.latin!, w: 600 }),
        B('chart', '2분기 라벨', 'Q2', [304, 622, 86, 26], 20, c.muted, t, { align: 'center', font: t.latin!, w: 600 }),
        B('chart', '3분기 라벨', 'Q3', [448, 622, 86, 26], 20, c.muted, t, { align: 'center', font: t.latin!, w: 600 }),
        B('chart', '4분기 라벨', 'Q4', [592, 622, 86, 26], 20, c.muted, t, { align: 'center', font: t.latin!, w: 600 }),
        B('chart', '5분기 라벨', 'Q5', [736, 622, 86, 26], 20, c.muted, t, { align: 'center', font: t.latin!, w: 600 }),
        H('chart', '차트 캡션', '분기별 거래액 (2025 Q1 = 100)', [160, 668, 620, 30], 22, c.muted, t, { w: 600 }),
        S('traction_quote', '인용 패널', [1080, 470, 424, 260], c.panel, { r: 16 }),
        H('traction', '인용 라벨', 'CUSTOMER SAYS', [1116, 502, 360, 26], 19, c.teal, t, { font: t.latin!, w: 600, ls: 3 }),
        B('traction', '인용 내용', '“새벽 발주 고민이\n사라졌어요. 이제\n커피부터 마십니다.”', [1116, 546, 356, 140], 27, c.white, t, { w: 600 }),
        pageNo('traction', 5, total, c.muted, t.latin!),
      ],
    },
    {
      name: '투자 요청',
      bg: c.bg,
      layers: [
        eyebrow('ask', 'THE ASK', [96, 76, 500, 28], c.yellow, t.latin!),
        H('ask', '제목', '시리즈 A · ₩15억', [96, 122, 1200, 84], 66, c.white, t, { w: 700 }),
        B('ask', '설명', '18개월 운영 자금 · 서울시 강남구 포함 5개 권역 확장', [96, 220, 1000, 40], 27, c.muted, t),
        H('ask', '항목 1', '제품 개발 45%', [96, 330, 620, 36], 27, c.white, t, { w: 600 }),
        S('ask_bar1_bg', '항목 1 배경', [96, 376, 980, 28], '#1C2745', { r: 14 }),
        S('ask_bar1', '항목 1 바', [96, 376, 441, 28], c.blue, { r: 14 }),
        H('ask', '항목 2', '영업·확장 35%', [96, 440, 620, 36], 27, c.white, t, { w: 600 }),
        S('ask_bar2_bg', '항목 2 배경', [96, 486, 980, 28], '#1C2745', { r: 14 }),
        S('ask_bar2', '항목 2 바', [96, 486, 343, 28], c.teal, { r: 14 }),
        H('ask', '항목 3', '운영·인력 20%', [96, 550, 620, 36], 27, c.white, t, { w: 600 }),
        S('ask_bar3_bg', '항목 3 배경', [96, 596, 980, 28], '#1C2745', { r: 14 }),
        S('ask_bar3', '항목 3 바', [96, 596, 196, 28], c.yellow, { r: 14 }),
        S('ask_card', '요약 카드', [1140, 330, 364, 430], c.panel, { r: 18 }),
        H('ask', '카드 라벨', 'MILESTONES', [1176, 364, 300, 26], 20, c.yellow, t, { font: t.latin!, w: 600, ls: 3 }),
        H('ask', '마일스톤 1', '2027. 03 · 2억 매출', [1176, 418, 300, 34], 27, c.white, t, { w: 700 }),
        H('ask', '마일스톤 2', '2027. 09 · 권역 5개', [1176, 486, 300, 34], 27, c.white, t, { w: 700 }),
        H('ask', '마일스톤 3', '2028. 01 · 손익분기', [1176, 554, 300, 34], 27, c.white, t, { w: 700 }),
        B('ask', '연락', '자료 요청 · 루프 카고 팀\n서울시 강남구 테헤란로', [1176, 646, 300, 76], 21, c.muted, t),
        pageNo('ask', 6, total, c.muted, t.latin!),
      ],
    },
  ];
  return buildDeck(meta, slides);
}

/* ------------------------------------------------------------------ */
/* Deck 4 — Annual report (4 slides)                                   */
/* ------------------------------------------------------------------ */

const REPORT = {
  sand: '#EDE3D2',
  ink: '#22261F',
  muted: '#6A6557',
  sage: '#4F6B3A',
  gold: '#B98A3D',
  white: '#FBF8F1',
  type: { h: 'Hahmlet', b: 'Pretendard', latin: 'Spectral' } as TypoPair,
};

function annualReport(meta: TemplateMeta): DesignDocument {
  const c = REPORT;
  const t = c.type;
  const total = 5;
  const kpis: Array<[string, string, string]> = [
    ['480억', '연결 매출', '전년 대비 +22%'],
    ['14.2%', '영업이익률', '전년 대비 +3.1p'],
    ['92만', '활성 고객', '신규 18만 명'],
    ['47%', '재구매율', '90일 기준'],
  ];
  const divisions: Array<[string, number, string]> = [
    ['리테일', 42, '#4F6B3A'],
    ['커머스', 28, '#B98A3D'],
    ['글로벌', 18, '#22261F'],
    ['서비스', 12, '#8FA37B'],
  ];
  const slides: Slide[] = [
    {
      name: '연간 리포트 표지',
      bg: c.sand,
      layers: [
        photo('cover', '도시 전망 사진', [0, 560, 1600, 340], 'outlook', 0.5, 0.55),
        S('cover_rule', '구분선', [96, 120, 96, 4], c.sage),
        eyebrow('cover', 'ANNUAL REPORT · 2027', [96, 146, 800, 30], c.sage, t.latin!, { size: 24 }),
        H('cover', '영문 제목', 'STEADY\nGROWTH', [88, 200, 900, 250], 128, c.ink, t, { font: t.latin!, w: 600, lh: 0.95, ls: 2 }),
        H('cover', '한글 부제', '2027 연간 리포트', [96, 462, 700, 60], 44, c.ink, t, { w: 700 }),
        B('cover', '설명', '기록으로 남기는 한 해 — 숫자 뒤의 사람과 과정', [98, 536, 800, 34], 24, c.muted, t),
        S('cover_card', '발행 정보', [1170, 452, 334, 150], c.white, { r: 10, o: 0.9 }),
        H('cover', '발행 라벨', 'PUBLISHED', [1200, 478, 260, 24], 18, c.sage, t, { font: t.latin!, w: 600, ls: 3 }),
        B('cover', '발행 정보 내용', 'HD2Lab Holdings\n서울시 강남구 · 2027. 12', [1200, 514, 280, 70], 22, c.ink, t, { w: 600 }),
        pageNo('cover', 1, total, c.muted, t.latin!),
      ],
    },
    {
      name: '핵심 지표',
      bg: c.white,
      layers: [
        eyebrow('kpi', 'HIGHLIGHTS · 2027', [96, 76, 600, 28], c.sage, t.latin!),
        H('kpi', '제목', '한 해의 핵심 지표', [96, 118, 1100, 68], 54, c.ink, t, { w: 700 }),
        ...kpis.flatMap(([num, label, sub], i) => {
          const x = 96 + (i % 2) * 704;
          const y = 240 + Math.floor(i / 2) * 260;
          return [
            S(`kpi${i + 1}_card`, `${label} 카드`, [x, y, 672, 224], c.sand, { r: 14 }),
            H(`kpi${i + 1}`, `${label} 숫자`, num, [x + 36, y + 28, 600, 96], 88, c.sage, t, { w: 700, lh: 1 }),
            H(`kpi${i + 1}`, `${label} 라벨`, label, [x + 38, y + 128, 500, 40], 30, c.ink, t, { w: 700 }),
            B(`kpi${i + 1}`, `${label} 보조`, sub, [x + 38, y + 172, 500, 30], 21, c.muted, t),
          ];
        }),
        footer('kpi', 'STEADY GROWTH · 2027 연간 리포트', c.muted, t),
        pageNo('kpi', 2, total, c.muted, t.latin!),
      ],
    },
    {
      name: '영역별 성과',
      bg: c.white,
      layers: [
        eyebrow('perf', 'PERFORMANCE BY DIVISION', [96, 76, 800, 28], c.sage, t.latin!),
        H('perf', '제목', '영역별 매출 비중', [96, 118, 1100, 68], 54, c.ink, t, { w: 700 }),
        ...divisions.flatMap(([name, pct, color], i) => {
          const y = 262 + i * 130;
          return [
            H(`div${i + 1}`, `${name} 라벨`, name, [96, y, 240, 42], 30, c.ink, t, { w: 700 }),
            B(`div${i + 1}`, `${name} 설명`, `${pct}%`, [296, y + 4, 100, 36], 26, c.muted, t, { w: 700, font: t.latin! }),
            S(`div${i + 1}_bg`, `${name} 바 배경`, [400, y + 4, 880, 46], c.sand, { r: 23 }),
            S(`div${i + 1}_bar`, `${name} 바`, [400, y + 4, Math.round(880 * (pct / 50)), 46], color, { r: 23 }),
            B(`div${i + 1}_val`, `${name} 값`, `${pct}%`, [1320, y + 4, 120, 40], 30, c.ink, t, { w: 700, font: t.latin!, align: 'right' }),
          ];
        }),
        S('perf_note_bg', '메모 배경', [400, 786, 1024, 74], c.sand, { r: 10 }),
        B('perf', '메모', '리테일은 신규 매장 4곳과 기존 매장 객단가 상승이 함께 이끌었습니다.', [430, 804, 960, 34], 23, c.ink, t, { w: 600 }),
        pageNo('perf', 3, total, c.muted, t.latin!),
      ],
    },
    {
      name: '대표의 편지',
      bg: c.white,
      layers: [
        // Text-focused editorial slide: pull quote + two-column letter, fully editable type.
        eyebrow('letter', 'LETTER FROM THE CEO', [96, 76, 700, 28], c.sage, t.latin!),
        S('letter_rule', '상단 구분선', [96, 126, 1408, 2], c.ink),
        H('letter', '큰 따옴표', '“', [84, 140, 200, 170], 200, c.gold, t, { font: t.latin!, w: 600, lh: 1 }),
        H('letter', '제목', '숫자보다 먼저,\n사람의 하루를 봤습니다', [96, 268, 1100, 200], 74, c.ink, t, { w: 700, lh: 1.22 }),
        B('letter', '본문 1단', '올해의 성장은 한 장의 표가 아니라, 매일 아침 문을 여는 매장과 그 문을 두드리는 고객의 습관에서 시작되었습니다.\n\n작은 매장이 좋은 재료를 고를 수 있게, 그리고 오늘 쓰지 않은 물건이 내일 낭네되지 않게 하는 일. 그 느린 변화를 2027년에도 이어갑니다.', [96, 512, 620, 250], 24, '#4A4B42', t, { lh: 1.7 }),
        S('letter_div', '세로 구분선', [770, 512, 2, 240], '#D8D2C4'),
        H('letter', '서명', 'Together, steady.', [828, 512, 620, 60], 46, c.sage, t, { font: t.latin!, w: 600 }),
        B('letter', '서명자', '사토 렌 · 대표이사 (가상 인물)\nHD2Lab Holdings · 서울시 강남구', [830, 592, 620, 100], 22, c.muted, t, { lh: 1.6 }),
        S('letter_foot', '하단 구분선', [96, 800, 1408, 1], '#CFC3AC'),
        footer('letter', 'STEADY GROWTH · 2027 연간 리포트', c.muted, t),
        pageNo('letter', 4, total, c.muted, t.latin!),
      ],
    },
    {
      name: '전망',
      bg: c.sand,
      layers: [
        eyebrow('outlook', 'OUTLOOK · 2028', [96, 76, 600, 28], c.sage, t.latin!),
        H('outlook', '제목', '내년을 준비하는 세 가지', [96, 118, 1200, 68], 54, c.ink, t, { w: 700 }),
        H('outlook', '전망 1 번호', '01', [96, 264, 90, 50], 36, c.gold, t, { font: t.latin!, w: 600 }),
        H('outlook', '전망 1 제목', '작은 매장의 경쟁력', [196, 262, 760, 46], 34, c.ink, t, { w: 700 }),
        B('outlook', '전망 1 설명', '동네 단위 재고와 배송 데이터를 묶어 1인 매장의 운영을 돕습니다.', [196, 318, 980, 36], 23, c.muted, t),
        S('outlook_l1', '구분선', [96, 390, 1408, 1], '#CFC3AC'),
        H('outlook', '전망 2 번호', '02', [96, 430, 90, 50], 36, c.gold, t, { font: t.latin!, w: 600 }),
        H('outlook', '전망 2 제목', '지속 가능한 포장', [196, 428, 760, 46], 34, c.ink, t, { w: 700 }),
        B('outlook', '전망 2 설명', '포장재의 70%를 재생 섬유로 바꾸고, 배송 상자를 돌려 쓰는 순환을 시작합니다.', [196, 484, 980, 36], 23, c.muted, t),
        S('outlook_l2', '구분선', [96, 556, 1408, 1], '#CFC3AC'),
        H('outlook', '전망 3 번호', '03', [96, 596, 90, 50], 36, c.gold, t, { font: t.latin!, w: 600 }),
        H('outlook', '전망 3 제목', '함께 읽는 리포트', [196, 594, 760, 46], 34, c.ink, t, { w: 700 }),
        B('outlook', '전망 3 설명', '분기마다 고객과 파트너가 함께 쓰는 열린 리포트를 발행합니다.', [196, 650, 980, 36], 23, c.muted, t),
        S('outlook_close', '마무리 패널', [96, 760, 1408, 78], c.ink, { r: 10 }),
        H('outlook', '마무리 문구', '함께 만들어 주신 고객과 파트너에게 감사드립니다.', [132, 780, 1340, 40], 30, c.white, t, { w: 700 }),
        pageNo('outlook', 5, total, c.muted, t.latin!),
      ],
    },
  ];
  return buildDeck(meta, slides);
}

/* ------------------------------------------------------------------ */
/* Deck 5 — One-day flower class (4 slides)                            */
/* ------------------------------------------------------------------ */

const FLEUR = {
  peach: '#FFE3D3',
  cream: '#FFF7F0',
  coral: '#E2573A',
  forest: '#264A3A',
  ink: '#3A1E14',
  muted: '#8A5A48',
  pink: '#F4A6B8',
  type: { h: 'Jua', b: 'Pretendard', latin: 'Space Grotesk' } as TypoPair,
};

function workshopClass(meta: TemplateMeta): DesignDocument {
  const c = FLEUR;
  const t = c.type;
  const total = 4;
  const steps: Array<[string, string, string, string]> = [
    ['14:00', '도착 & 웰컴티', '따뜻한 허브티와 함께 오늘의 꽃을 소개해요.', 'petals-blush'],
    ['14:20', '꽃과 친해지기', '꽃잎의 결을 살펴보고 줄기를 다듬는 연습을 해요.', 'bloom'],
    ['15:00', '다발 만들기', '같은 꽃도 사람마다 다르게 완성되는 시간이에요.', 'emerald-leaf'],
  ];
  const schedule: Array<[string, string, string]> = [
    ['14:00', '도착 · 웰컴티', '예약 확인 후 자리에 앉아요'],
    ['14:20', '꽃 소재 이해', '꽃잎·잎·줄기 손질법'],
    ['15:00', '다발 만들기', '나만의 색과 리듬으로'],
    ['16:30', '포장 & 사진', '엽서 쓰기 · 기념 촬영'],
  ];
  const slides: Slide[] = [
    {
      name: '클래스 표지',
      bg: c.peach,
      layers: [
        photo('cover', '꽃다발 사진', [900, 0, 700, 900], 'bloom', 0.5, 0.5),
        E('cover_blob', '장식 원', [790, 620, 140, 140], c.pink, { o: 0.9 }),
        eyebrow('cover', 'ONE-DAY FLOWER CLASS', [96, 96, 700, 30], c.coral, t.latin!, { size: 22 }),
        H('cover', '제목', 'FLEUR\n원데이 플라워', [88, 160, 820, 240], 104, c.ink, t, { w: 400, lh: 1.08 }),
        B('cover', '부제', '처음이어도 괜찮아요.\n두 시간이면 내 손으로 만든 꽃다발 하나가 남습니다.', [96, 430, 760, 96], 27, c.muted, t, { lh: 1.5 }),
        ...chip('cover_date', '2027. 01. 24 (토) 14:00', [96, 580, 360, 62], c.coral, '#FFFFFF', t, { size: 23 }),
        B('cover', '장소', '루나 가든 · 서울시 강남구', [96, 668, 620, 34], 24, c.forest, t, { w: 700 }),
        B('cover', '정원', '정원 12명 · 1인 68,000원 (재료비 포함)', [96, 716, 620, 32], 22, c.muted, t),
        pageNo('cover', 1, total, c.ink, t.latin!),
      ],
    },
    {
      name: '오늘 배우는 것',
      bg: c.cream,
      layers: [
        eyebrow('learn', 'WHAT YOU WILL LEARN', [96, 76, 800, 28], c.coral, t.latin!),
        H('learn', '제목', '오늘 세 가지를 가져갑니다', [96, 118, 1200, 64], 50, c.ink, t, { w: 400 }),
        ...steps.flatMap(([time, title, desc, art], i) => {
          const x = 96 + i * 484;
          return [
            S(`learn${i + 1}_card`, `${title} 카드`, [x, 228, 444, 510], c.peach, { r: 22 }),
            photo(`learn${i + 1}`, `${title} 사진`, [x + 20, 248, 404, 230], art, 0.5, 0.5),
            H(`learn${i + 1}`, `${title} 시간`, time, [x + 28, 500, 180, 30], 22, c.coral, t, { font: t.latin!, w: 600 }),
            H(`learn${i + 1}`, `${title} 제목`, title, [x + 28, 540, 388, 44], 32, c.ink, t, { w: 400 }),
            B(`learn${i + 1}`, `${title} 설명`, desc, [x + 28, 596, 388, 100], 22, c.muted, t),
          ];
        }),
        footer('learn', 'FLEUR 원데이 플라워 클래스', c.muted, t),
        pageNo('learn', 2, total, c.muted, t.latin!),
      ],
    },
    {
      name: '타임테이블',
      bg: c.cream,
      layers: [
        eyebrow('time', 'TIMETABLE', [96, 76, 500, 28], c.coral, t.latin!),
        H('time', '제목', '두 시간 반의 흐름', [96, 118, 1100, 64], 50, c.ink, t, { w: 400 }),
        S('time_line', '타임라인 세로선', [240, 250, 4, 470], '#F0C9B6'),
        ...schedule.flatMap(([time, title, desc], i) => {
          const y = 250 + i * 120;
          return [
            E(`time_dot${i + 1}`, `${title} 점`, [224, y + 14, 36, 36], i === 3 ? c.coral : c.forest),
            H(`time${i + 1}`, `${title} 시간`, time, [96, y + 10, 110, 40], 26, c.coral, t, { font: t.latin!, w: 600 }),
            H(`time${i + 1}`, `${title} 제목`, title, [296, y + 2, 520, 46], 33, c.ink, t, { w: 400 }),
            B(`time${i + 1}`, `${title} 설명`, desc, [296, y + 52, 620, 34], 23, c.muted, t),
          ];
        }),
        S('time_card', '안내 카드', [1040, 250, 464, 470], c.peach, { r: 22 }),
        H('time', '카드 제목', '수업이 끝나면', [1080, 292, 380, 44], 32, c.ink, t, { w: 400 }),
        B('time', '카드 내용', '· 완성한 꽃다발과 포장지\n· 꽃 관리 엽서 한 장\n· 수업 사진 2장 전달\n· 다음 계절 클래스 우선 초대', [1080, 360, 380, 220], 24, c.muted, t, { lh: 1.6 }),
        ...chip('time_note', '재료와 가위는 모두 준비돼 있어요', [1080, 616, 384, 56], c.forest, '#FFFFFF', t, { size: 20 }),
        pageNo('time', 3, total, c.muted, t.latin!),
      ],
    },
    {
      name: '준비물과 장소',
      bg: c.forest,
      layers: [
        eyebrow('venue', 'VENUE & PREP', [96, 76, 600, 28], '#F4A6B8', t.latin!),
        H('venue', '제목', '가볍게 오시면 됩니다', [96, 118, 1100, 66], 52, '#FFF7F0', t, { w: 400 }),
        S('venue_panel', '준비물 패널', [96, 240, 640, 500], '#1F3B2E', { r: 20 }),
        H('venue', '준비물 제목', '준비물', [136, 282, 520, 42], 32, '#FFF7F0', t, { w: 400 }),
        B('venue', '준비물 내용', '· 편한 옷과 미끄러지지 않는 신발\n· 꽃에 물이 묻어도 괜찮은 소매\n· 가져가실 꽃다발 보관용 에코백 (현장 제공)', [136, 346, 560, 180], 24, '#F4D9CC', t, { lh: 1.65 }),
        H('venue', '주차 제목', '주차 · 찾아오는 길', [136, 550, 520, 42], 30, '#FFF7F0', t, { w: 400 }),
        B('venue', '주차 내용', '건물 지하 1시간 무료 · 지하철 2호선 강남역 도보 6분\n서울시 강남구 테헤란로 12길', [136, 606, 560, 90], 22, '#F4D9CC', t),
        photo('venue', '꽃 일러스트', [800, 240, 704, 500], 'petals-blush', 0.5, 0.5),
        ...chip('venue_cta', '예약 문의 · 루나 가든', [800, 768, 704, 64], c.pink, c.ink, t, { size: 24 }),
        pageNo('venue', 4, total, '#F4A6B8', t.latin!),
      ],
    },
  ];
  return buildDeck(meta, slides);
}

/* ------------------------------------------------------------------ */
/* Deck 6 — Product launch plan (4 slides)                             */
/* ------------------------------------------------------------------ */

const LAUNCH = {
  bg: '#082B3C',
  panel: '#0F3D52',
  aqua: '#4FD1C5',
  sand: '#F0E4CE',
  white: '#EAF6F8',
  muted: '#8FB7C4',
  amber: '#F2B33D',
  type: { h: 'Pretendard', b: 'Pretendard', latin: 'Space Grotesk' } as TypoPair,
};

function productLaunch(meta: TemplateMeta): DesignDocument {
  const c = LAUNCH;
  const t = c.type;
  const total = 5;
  const phases: Array<[string, string, string]> = [
    ['D-14', '티저 캠페인', '리드 확보 · 기대감 조성'],
    ['D-7', '사전예약', '얼리버드 20% 오픈'],
    ['D-Day', '공식 출시', '라이브 커머스 · 매장 체험'],
    ['D+14', '리뷰 캠페인', '후기 UGC와 재구매 쿠폰'],
  ];
  const channels: Array<[string, number, string]> = [
    ['디지털 광고', 45, c.aqua],
    ['체험 매장', 25, c.amber],
    ['크리에이터', 20, '#7DD3FC'],
    ['리테일 전단', 10, '#E0F2F7'],
  ];
  const slides: Slide[] = [
    {
      name: '런치 표지',
      bg: c.bg,
      layers: [
        photo('cover', '이어폰 사진', [860, 0, 740, 900], 'buds', 0.5, 0.5),
        S('cover_shade', '좌측 그라디언트 패널', [860, 0, 120, 900], c.bg),
        eyebrow('cover', 'PRODUCT LAUNCH PLAN · 2027', [96, 100, 720, 30], c.aqua, t.latin!, { size: 22 }),
        H('cover', '제품명', 'PULSE\nWAVE 2', [88, 170, 760, 290], 146, c.white, t, { font: t.latin!, w: 700, lh: 0.95, ls: 2 }),
        H('cover', '부제', '소음 없는 하루를 위한\n오픈이어 런치 플랜', [96, 506, 720, 96], 38, c.white, t, { w: 600, lh: 1.35 }),
        ...chip('cover_chip', '출시 D-30 · 준비 완료', [96, 656, 300, 56], c.aqua, c.bg, t, { size: 22 }),
        B('cover', '푸터', 'NOVA AUDIO · 서울시 강남구', [96, 786, 640, 32], 22, c.muted, t),
        pageNo('cover', 1, total, c.muted, t.latin!),
      ],
    },
    {
      name: '시장과 타깃',
      bg: '#0B3346',
      layers: [
        eyebrow('market', 'MARKET & TARGET', [96, 76, 600, 28], c.aqua, t.latin!),
        H('market', '제목', '누가, 왜 기다리는가', [96, 118, 1200, 68], 54, c.white, t, { w: 700 }),
        H('market', '숫자', '64%', [96, 250, 430, 140], 132, c.aqua, t, { font: t.latin!, w: 700, lh: 1 }),
        B('market', '숫자 설명', '출퇴근길 배터리 부족을\n가장 큰 불편으로 꼽은 응답', [100, 404, 420, 80], 25, c.muted, t, { lh: 1.5 }),
        ...[
          ['출퇴근러', '하루 2시간 이상 이어폰을 끼는 2030 직장인', 'mesh-sage'],
          ['재택 작업자', '집중을 위해 노이즈 컨트롤이 필요한 프리랜서', 'mesh-iris'],
          ['러너', '땀과 바람에도 흘러내리지 않는 착용감을 찾는 사람', 'mesh-warm'],
        ].flatMap(([title, desc, art], i) => {
          const y = 250 + i * 182;
          return [
            S(`target${i + 1}_card`, `${title} 카드`, [584, y, 920, 156], c.panel, { r: 16 }),
            photo(`target${i + 1}`, `${title} 그래픽`, [600, y + 16, 200, 124], art, 0.5, 0.5),
            H(`target${i + 1}`, `${title} 제목`, title, [832, y + 28, 620, 42], 32, c.white, t, { w: 700 }),
            B(`target${i + 1}`, `${title} 설명`, desc, [832, y + 78, 640, 54], 22, c.muted, t),
          ];
        }),
        pageNo('market', 2, total, c.muted, t.latin!),
      ],
    },
    {
      name: '런치 타임라인',
      bg: '#0B3346',
      layers: [
        eyebrow('timeline', 'LAUNCH TIMELINE', [96, 76, 600, 28], c.amber, t.latin!),
        H('timeline', '제목', '출시 전후 4주, 네 개의 장면', [96, 118, 1200, 68], 54, c.white, t, { w: 700 }),
        S('timeline_line', '연결선', [150, 360, 1300, 4], '#2B5C70'),
        ...phases.flatMap(([day, title, desc], i) => {
          const x = 96 + i * 356;
          return [
            E(`time${i + 1}_dot`, `${title} 점`, [x + 48, 342, 40, 40], i === 2 ? c.amber : c.aqua),
            H(`time${i + 1}`, `${title} 시점`, day, [x, 240, 240, 40], 30, i === 2 ? c.amber : c.aqua, t, { font: t.latin!, w: 700 }),
            H(`time${i + 1}`, `${title} 제목`, title, [x, 420, 320, 46], 34, c.white, t, { w: 700 }),
            B(`time${i + 1}`, `${title} 설명`, desc, [x, 478, 316, 80], 23, c.muted, t),
            S(`time${i + 1}_card`, `${title} 카드`, [x, 576, 316, 130], c.panel, { r: 14 }),
            H(`time${i + 1}`, `${title} 지표`, i === 0 ? '리드 5만' : i === 1 ? '예약 1.2만' : i === 2 ? '판매 8천' : '후기 2천', [x + 24, 608, 268, 40], 30, c.white, t, { w: 700 }),
            B(`time${i + 1}`, `${title} 지표 라벨`, '목표 수치', [x + 24, 654, 200, 26], 19, c.muted, t),
          ];
        }),
        footer('timeline', 'PULSE WAVE 2 런치 플랜', c.muted, t),
        pageNo('timeline', 3, total, c.muted, t.latin!),
      ],
    },
    {
      name: '런치 플로우',
      bg: '#0B3346',
      layers: [
        // Flowchart / process slide: step boxes, a decision node and a YES/NO branch.
        eyebrow('flow', 'LAUNCH FLOWCHART', [96, 76, 600, 28], c.aqua, t.latin!),
        H('flow', '제목', '예약에서 출시까지, 하나의 흐름', [96, 118, 1300, 68], 54, c.white, t, { w: 700 }),
        S('flow_b1', '단계 1 박스', [96, 256, 256, 138], c.panel, { r: 16, stroke: c.aqua, sw: 2 }),
        H('flow', '단계 1 라벨', 'STEP 01 · D-14', [124, 276, 220, 24], 17, c.aqua, t, { font: t.latin!, w: 700, ls: 1 }),
        H('flow', '단계 1 제목', '티저 캠페인', [124, 306, 220, 40], 29, c.white, t, { w: 700 }),
        B('flow', '단계 1 설명', '리드 5만 · 기대감 조성', [124, 352, 220, 26], 18, c.muted, t),
        T('flow', '화살표 1', '→', [360, 296, 50, 56], 44, { f: 'Pretendard', w: 700, c: c.aqua, align: 'center' }),
        S('flow_b2', '단계 2 박스', [420, 256, 256, 138], c.panel, { r: 16, stroke: c.aqua, sw: 2 }),
        H('flow', '단계 2 라벨', 'STEP 02 · D-7', [448, 276, 220, 24], 17, c.aqua, t, { font: t.latin!, w: 700, ls: 1 }),
        H('flow', '단계 2 제목', '사전예약 오픈', [448, 306, 220, 40], 29, c.white, t, { w: 700 }),
        B('flow', '단계 2 설명', '얼리버드 20% · 목표 1.2만', [448, 352, 224, 26], 18, c.muted, t),
        T('flow', '화살표 2', '→', [684, 296, 50, 56], 44, { f: 'Pretendard', w: 700, c: c.aqua, align: 'center' }),
        S('flow_d', '판단 노드', [744, 252, 292, 146], '#3A2F12', { r: 73, stroke: c.amber, sw: 2.5 }),
        H('flow', '판단 라벨', 'DECISION', [800, 276, 180, 22], 16, c.amber, t, { font: t.latin!, w: 700, ls: 2, align: 'center' }),
        H('flow', '판단 질문', '예약 1.2만 달성?', [778, 306, 224, 44], 30, c.white, t, { w: 700, align: 'center' }),
        H('flow', '예 분기 라벨', 'YES', [1044, 258, 60, 22], 16, c.aqua, t, { font: t.latin!, w: 700, ls: 2 }),
        T('flow', '화살표 예', '→', [1044, 296, 50, 56], 44, { f: 'Pretendard', w: 700, c: c.aqua, align: 'center' }),
        S('flow_b4', '단계 4 박스', [1108, 256, 396, 138], '#0F3D52', { r: 16, stroke: c.amber, sw: 2.5 }),
        H('flow', '단계 4 라벨', 'STEP 04 · D-DAY', [1136, 276, 340, 24], 17, c.amber, t, { font: t.latin!, w: 700, ls: 1 }),
        H('flow', '단계 4 제목', '공식 출시 & 리뷰', [1136, 306, 340, 40], 29, c.white, t, { w: 700 }),
        B('flow', '단계 4 설명', '라이브 커머스 · 매장 체험 · UGC', [1136, 352, 350, 26], 18, c.muted, t),
        S('flow_no_line', '미달 분기선', [888, 398, 4, 118], c.amber),
        H('flow', '아니오 분기 라벨', 'NO', [904, 430, 60, 22], 16, c.amber, t, { font: t.latin!, w: 700, ls: 2 }),
        S('flow_b3', '단계 3 박스', [744, 516, 292, 138], c.panel, { r: 16, stroke: c.amber, sw: 2 }),
        H('flow', '단계 3 라벨', 'STEP 03 · D-4', [772, 536, 240, 24], 17, c.amber, t, { font: t.latin!, w: 700, ls: 1 }),
        H('flow', '단계 3 제목', '리타게팅 3일 연장', [772, 566, 250, 40], 29, c.white, t, { w: 700 }),
        B('flow', '단계 3 설명', '예약 페이지 재오픈 · 예산 15%', [772, 612, 250, 26], 18, c.muted, t),
        T('flow', '화살표 복귀', '↺', [1046, 560, 50, 56], 44, { f: 'Pretendard', w: 700, c: c.amber, align: 'center' }),
        B('flow', '복귀 안내', '3일 뒤 자동 재판단', [1104, 574, 380, 30], 21, c.muted, t),
        S('flow_notes', '하단 요약 바', [96, 704, 1408, 78], c.panel, { r: 12 }),
        H('flow', '요약 라벨', 'KEY METRIC', [128, 728, 220, 24], 18, c.amber, t, { font: t.latin!, w: 600, ls: 3 }),
        H('flow', '요약 문구', '예약 전환 6.4% · 예약 단가 ₩159,000 · 노쇼율 3% 이하', [346, 724, 1120, 40], 28, c.white, t, { w: 700 }),
        footer('flow', 'PULSE WAVE 2 런치 플랜', c.muted, t),
        pageNo('flow', 4, total, c.muted, t.latin!),
      ],
    },
    {
      name: '채널과 예산',
      bg: c.bg,
      layers: [
        eyebrow('budget', 'CHANNELS & BUDGET', [96, 76, 600, 28], c.aqua, t.latin!),
        H('budget', '제목', '예산은 채널에 이렇게 나눕니다', [96, 118, 1320, 68], 54, c.white, t, { w: 700 }),
        ...channels.flatMap(([name, pct, color], i) => {
          const y = 250 + i * 118;
          return [
            H(`ch${i + 1}`, `${name} 라벨`, name, [96, y, 260, 42], 29, c.white, t, { w: 600 }),
            S(`ch${i + 1}_bg`, `${name} 배경`, [370, y + 6, 880, 40], c.panel, { r: 20 }),
            S(`ch${i + 1}_bar`, `${name} 바`, [370, y + 6, Math.round(880 * (pct / 50)), 40], color, { r: 20 }),
            H(`ch${i + 1}`, `${name} 값`, `${pct}%`, [1290, y + 2, 120, 44], 32, color, t, { w: 700, font: t.latin!, align: 'right' }),
          ];
        }),
        S('budget_msg_bg', '메시지 패널', [96, 740, 1408, 94], c.panel, { r: 12 }),
        H('budget', '메시지 라벨', 'KEY MESSAGE', [128, 762, 260, 24], 18, c.amber, t, { font: t.latin!, w: 600, ls: 3 }),
        H('budget', '메시지', '“42시간, 충전은 잊고 음악만.”', [128, 790, 1320, 40], 30, c.white, t, { w: 700 }),
        pageNo('budget', 5, total, c.muted, t.latin!),
      ],
    },
  ];
  return buildDeck(meta, slides);
}

/* ------------------------------------------------------------------ */
/* Deck 7 — Cafe brand book (4 slides)                                 */
/* ------------------------------------------------------------------ */

const BREWBOOK = {
  bg: '#2A1A12',
  cream: '#F6EADB',
  caramel: '#C98A4B',
  muted: '#C9AE95',
  ink: '#2A1A12',
  soft: '#EBDCC8',
  type: { h: 'Gowun Batang', b: 'Pretendard', latin: 'Playfair Display' } as TypoPair,
};

function cafeBrandBook(meta: TemplateMeta): DesignDocument {
  const c = BREWBOOK;
  const t = c.type;
  const total = 4;
  const values: Array<[string, string]> = [
    ['첫 잔의 온도', '손님이 문을 열 때 가장 먼저 닿는 감각을 매일 같은 온도로 지킵니다.'],
    ['매일의 리듬', '아침 7시의 로스팅 향, 오후 3시의 잔잔한 음악이 동네의 시간표가 됩니다.'],
    ['동네의 자리', '모르는 사람과도 눈인사를 나누는 작은 거실을 지향합니다.'],
  ];
  const menu: Array<[string, string, string]> = [
    ['아메리카노', '싱글 오리진 · 산뜻한 산미', '4,500'],
    ['카페 라떼', '고소한 우유와 부드러운 바디', '5,000'],
    ['플랫 화이트', '진한 리스트레토 두 샷', '5,200'],
    ['콜드브루', '12시간 저온 추출', '5,000'],
    ['바닐라 빈 라떼', '마다가스카르 바닐라', '5,800'],
  ];
  const slides: Slide[] = [
    {
      name: '브랜드 북 표지',
      bg: c.bg,
      layers: [
        photo('cover', '커피 사진', [880, 0, 720, 900], 'brew', 0.5, 0.5),
        S('cover_shade', '좌측 패널', [880, 0, 80, 900], c.bg),
        eyebrow('cover', 'BRAND BOOK · 2027', [96, 100, 620, 30], c.caramel, t.latin!, { size: 22 }),
        H('cover', '브랜드 이름', 'MORNING\nBREW', [88, 180, 780, 270], 132, c.cream, t, { font: t.latin!, w: 700, lh: 0.96, ls: 2 }),
        H('cover', '한글 부제', '동네 커피의 브랜드 북', [96, 488, 700, 60], 44, c.cream, t, { w: 700 }),
        S('cover_rule', '구분선', [96, 566, 72, 4], c.caramel),
        B('cover', '설명', '이름과 로고, 컬러와 활자,\n그리고 매일 지키는 세 가지 약속', [96, 594, 700, 92], 25, c.muted, t, { lh: 1.55 }),
        footer('cover', 'MORNING BREW · 서울시 강남구', c.muted, t),
        pageNo('cover', 1, total, c.caramel, t.latin!),
      ],
    },
    {
      name: '브랜드 스토리',
      bg: c.cream,
      layers: [
        eyebrow('story', 'OUR STORY', [96, 76, 500, 28], '#A8652C', t.latin!),
        H('story', '제목', '매일 아침, 같은 온도로', [96, 118, 1200, 66], 52, c.ink, t, { w: 700 }),
        B('story', '스토리 본문', '모닝 브루는 작은 로스터리에서 시작했습니다.\n좋은 원두를 어렵지 않게, 매일 마셔도 부담 없는 한 잔으로 전하고 싶었습니다.\n그래서 메뉴는 다섯 가지, 우유는 매일 아침 들이고, 첫 잔은 항상 같은 온도로 내립니다.', [96, 208, 900, 120], 25, '#5B4030', t, { lh: 1.65 }),
        ...values.flatMap(([title, desc], i) => {
          const x = 96 + i * 484;
          return [
            S(`value${i + 1}_card`, `${title} 카드`, [x, 388, 444, 340], '#EBDCC8', { r: 18 }),
            E(`value${i + 1}_num_bg`, `${title} 번호 원`, [x + 28, 424, 64, 64], c.caramel),
            H(`value${i + 1}`, `${title} 번호`, String(i + 1).padStart(2, '0'), [x + 28, 440, 64, 32], 24, c.cream, t, { align: 'center', font: t.latin!, w: 700 }),
            H(`value${i + 1}`, `${title} 제목`, title, [x + 28, 520, 388, 44], 34, c.ink, t, { w: 700 }),
            B(`value${i + 1}`, `${title} 설명`, desc, [x + 28, 580, 388, 120], 22, '#5B4030', t),
          ];
        }),
        footer('story', 'MORNING BREW 브랜드 북', '#8A6A52', t),
        pageNo('story', 2, total, '#8A6A52', t.latin!),
      ],
    },
    {
      name: '아이덴티티 토큰',
      bg: c.cream,
      layers: [
        eyebrow('token', 'IDENTITY TOKENS', [96, 76, 600, 28], '#A8652C', t.latin!),
        H('token', '제목', '컬러와 활자', [96, 118, 1000, 66], 52, c.ink, t, { w: 700 }),
        ...[
          ['#2A1A12', '에스프레소', '#F6EADB'],
          ['#C98A4B', '캐러멜', '#2A1A12'],
          ['#F6EADB', '크림', '#2A1A12'],
          ['#6B8F71', '세이지', '#F6EADB'],
        ].flatMap(([hex, label, fg], i) => {
          const x = 96 + i * 236;
          return [
            S(`swatch${i + 1}`, `${label} 스와치`, [x, 240, 212, 180], hex, { r: 14 }),
            H(`swatch${i + 1}`, `${label} 이름`, label, [x, 436, 212, 32], 25, c.ink, t, { w: 700 }),
            B(`swatch${i + 1}`, `${label} 코드`, hex, [x, 474, 212, 26], 19, '#8A6A52', t, { font: t.latin!, w: 600 }),
            B(`swatch${i + 1}_dummy`, `${label} 대비`, fg === '#F6EADB' ? '밝은 글자' : '어두운 글자', [x, 502, 212, 24], 16, '#A38B76', t),
          ];
        }),
        S('token_type1', '활자 카드 1', [96, 580, 688, 214], c.ink, { r: 18 }),
        eyebrow('token', 'HEADING · PLAYFAIR DISPLAY', [128, 610, 620, 24], c.caramel, t.latin!, { size: 18 }),
        H('token', '헤드라인 샘플', 'Freshly brewed,\nevery morning', [128, 650, 620, 100], 44, c.cream, t, { font: t.latin!, w: 700, lh: 1.12 }),
        S('token_type2', '활자 카드 2', [816, 580, 688, 214], '#EBDCC8', { r: 18 }),
        eyebrow('token', 'BODY · PRETENDARD', [848, 610, 620, 24], '#A8652C', t.latin!, { size: 18 }),
        H('token', '본문 샘플', '좋은 원두를 어렵지 않게,\n매일 마셔도 부담 없는 한 잔.', [848, 650, 620, 100], 36, c.ink, t, { w: 700, lh: 1.35 }),
        pageNo('token', 3, total, '#8A6A52', t.latin!),
      ],
    },
    {
      name: '메뉴와 매장',
      bg: c.bg,
      layers: [
        eyebrow('menu', 'MENU & STORE', [96, 76, 600, 28], c.caramel, t.latin!),
        H('menu', '제목', '다섯 가지 메뉴, 하나의 매장', [96, 118, 1300, 66], 52, c.cream, t, { w: 700 }),
        ...menu.flatMap(([name, desc, price], i) => {
          const y = 250 + i * 92;
          return [
            H(`menu${i + 1}`, `${name} 이름`, name, [96, y, 320, 38], 30, c.cream, t, { w: 700 }),
            B(`menu${i + 1}`, `${name} 설명`, desc, [420, y + 4, 520, 32], 21, c.muted, t),
            H(`menu${i + 1}`, `${name} 가격`, `₩${price}`, [960, y, 160, 38], 28, c.caramel, t, { font: t.latin!, w: 700, align: 'right' }),
            S(`menu${i + 1}_line`, `${name} 구분선`, [96, y + 62, 1024, 1], '#4A2F22'),
          ];
        }),
        S('store_card', '매장 정보 카드', [1180, 250, 324, 520], c.cream, { r: 18 }),
        photo('store', '매장 사진', [1200, 270, 284, 200], 'cafe-tile', 0.5, 0.5),
        H('store', '매장 이름', 'MORNING BREW', [1204, 496, 276, 34], 25, c.ink, t, { font: t.latin!, w: 700 }),
        B('store', '매장 주소', '서울시 강남구 테헤란로 8길\n매일 07:00 – 21:00', [1204, 544, 276, 70], 20, '#5B4030', t),
        S('store_d', '구분선', [1204, 630, 276, 1], '#D9C5AE'),
        B('store', '매장 안내', '원두 200g · 드립백 10입\n테이크아웃 텀블러 2,000원 할인', [1204, 650, 276, 80], 19, '#5B4030', t),
        pageNo('menu', 4, total, c.caramel, t.latin!),
      ],
    },
  ];
  return buildDeck(meta, slides);
}

/* ------------------------------------------------------------------ */
/* Deck 8 — Event sponsorship proposal (4 slides)                      */
/* ------------------------------------------------------------------ */

const SPONSOR = {
  bg: '#241B3A',
  panel: '#33264F',
  lavender: '#C9A7FF',
  amber: '#FFB24D',
  white: '#F4EEFF',
  muted: '#B4A6CE',
  type: { h: 'Pretendard', b: 'Pretendard', latin: 'Bebas Neue' } as TypoPair,
};

function eventSponsorship(meta: TemplateMeta): DesignDocument {
  const c = SPONSOR;
  const t = c.type;
  const total = 4;
  const tiers: Array<[string, string, string[]]> = [
    ['SILVER', '₩800만', ['로고 노출 2회', 'SNS 멘션 1회', '현장 부스 1면']],
    ['GOLD', '₩2,000만', ['타이틀 영상 로고 노출', 'SNS 멘션 4회', '현장 부스 2면', 'VIP 티켓 20매']],
    ['TITLE', '₩5,000만', ['행사명 공동 브랜딩', '무대 백월 로고', '티켓 100매', '아티스트 미팅']],
  ];
  const slides: Slide[] = [
    {
      name: '스폰서십 표지',
      bg: c.bg,
      layers: [
        photo('cover', '재즈 공연 사진', [0, 0, 700, 900], 'jazz', 0.5, 0.45),
        S('cover_shade', '사진 우측 패널', [640, 0, 120, 900], c.bg),
        eyebrow('cover', 'SPONSORSHIP PROPOSAL · 2027', [780, 100, 720, 30], c.amber, t.latin!, { size: 30 }),
        H('cover', '행사명', 'JAZZ IN\nGANGNAM', [770, 176, 780, 260], 138, c.white, t, { font: t.latin!, w: 400, lh: 0.95, ls: 2 }),
        H('cover', '한글 부제', '7일간의 라이브 · 스폰서십 제안', [780, 466, 740, 56], 36, c.white, t, { w: 700 }),
        B('cover', '설명', '강남 도심과 어울리는 겨울 재즈 페스티벌에\n당신의 브랜드를 초대합니다.', [780, 540, 720, 84], 25, c.muted, t, { lh: 1.5 }),
        ...chip('cover_date', '2027. 02. 19 – 25 · 강남아트홀', [780, 668, 480, 60], c.lavender, c.bg, t, { size: 23 }),
        B('cover', '푸터', '서울시 강남구 · 재즈 위크 조직위', [780, 786, 700, 32], 21, c.muted, t),
        pageNo('cover', 1, total, c.amber, t.latin!),
      ],
    },
    {
      name: '행사 개요',
      bg: '#2B2145',
      layers: [
        eyebrow('overview', 'EVENT OVERVIEW', [96, 76, 600, 28], c.lavender, t.latin!, { size: 28 }),
        H('overview', '제목', '일곱 밤, 도심이 무대가 됩니다', [96, 118, 1320, 68], 52, c.white, t, { w: 700 }),
        ...[
          ['12,000명', '총 관객'],
          ['18팀', '참여 아티스트'],
          ['7일', '공연 기간'],
          ['320만', '예상 미디어 노출'],
        ].flatMap(([num, label], i) => {
          const x = 96 + i * 356;
          return [
            S(`stat${i + 1}_card`, `${label} 카드`, [x, 250, 332, 210], c.panel, { r: 16 }),
            H(`stat${i + 1}`, `${label} 숫자`, num, [x + 24, 282, 288, 82], 68, c.amber, t, { w: 700, lh: 1 }),
            H(`stat${i + 1}`, `${label} 라벨`, label, [x + 26, 374, 280, 36], 26, c.white, t, { w: 600 }),
            B(`stat${i + 1}`, `${label} 설명`, '2026 자체 집계 기준', [x + 26, 418, 280, 24], 17, c.muted, t),
          ];
        }),
        S('overview_lineup_bg', '라인업 패널', [96, 520, 1408, 240], c.panel, { r: 16 }),
        H('overview', '라인업 라벨', 'LINEUP', [132, 550, 300, 28], 22, c.lavender, t, { font: t.latin!, w: 600, ls: 4 }),
        B('overview', '라인업 목록', '사토 렌 트리오 · 다카하시 유키 콰르텟 · 미나 퀸텟 · 아오이 빅밴드\n하루 재즈 오케스트라 · 서울 스윙 유닛 · 강남 청소년 재즈 앙상블', [132, 594, 1320, 120], 29, c.white, t, { w: 600, lh: 1.7 }),
        pageNo('overview', 2, total, c.amber, t.latin!),
      ],
    },
    {
      name: '스폰서십 패키지',
      bg: c.bg,
      layers: [
        eyebrow('tier', 'SPONSORSHIP PACKAGES', [96, 76, 700, 28], c.amber, t.latin!, { size: 28 }),
        H('tier', '제목', '브랜드에 맞는 세 가지 패키지', [96, 118, 1300, 68], 52, c.white, t, { w: 700 }),
        ...tiers.flatMap(([name, price, benefits], i) => {
          const x = 96 + i * 484;
          const hot = i === 2;
          return [
            S(`tier${i + 1}_card`, `${name} 카드`, [x, 240, 444, 500], hot ? c.lavender : c.panel, { r: 20 }),
            H(`tier${i + 1}`, `${name} 이름`, name, [x + 32, 276, 380, 54], 44, hot ? c.bg : c.amber, t, { font: t.latin!, w: 400, ls: 3 }),
            H(`tier${i + 1}`, `${name} 가격`, price, [x + 32, 342, 380, 60], 50, hot ? c.bg : c.white, t, { w: 700 }),
            S(`tier${i + 1}_rule`, `${name} 구분선`, [x + 32, 422, 380, 2], hot ? '#8E6BD4' : '#54437A'),
            ...benefits.map((b, bi) =>
              H(`tier${i + 1}_b${bi + 1}`, `${name} 혜택 ${bi + 1}`, `· ${b}`, [x + 32, 448 + bi * 62, 386, 38], 25, hot ? c.bg : c.white, t, { w: 600 }),
            ),
          ];
        }),
        B('tier', '안내', '모든 패키지에 공식 프로그램북 · 현장 안내 노출이 포함됩니다.', [96, 774, 1100, 32], 21, c.muted, t),
        pageNo('tier', 3, total, c.amber, t.latin!),
      ],
    },
    {
      name: '기대 효과와 문의',
      bg: '#2B2145',
      layers: [
        eyebrow('impact', 'EXPECTED IMPACT', [96, 76, 600, 28], c.lavender, t.latin!, { size: 28 }),
        H('impact', '제목', '브랜드가 기억되는 7가지 밤', [96, 118, 1300, 68], 52, c.white, t, { w: 700 }),
        ...['주 타깃 2535 도심 직장인과의 접점', '아티스트 협업 콘텐츠 2편 제작', '현장 체험 부스에서 제품 시연'].flatMap((txt, i) => {
          const y = 254 + i * 112;
          return [
            H(`impact${i + 1}`, `기대 효과 ${i + 1} 번호`, `0${i + 1}`, [96, y, 90, 44], 32, c.amber, t, { font: t.latin!, w: 400 }),
            H(`impact${i + 1}`, `기대 효과 ${i + 1}`, txt, [190, y, 720, 44], 31, c.white, t, { w: 600 }),
            S(`impact${i + 1}_line`, `기대 효과 ${i + 1} 구분선`, [96, y + 72, 840, 1], '#4B3B70'),
          ];
        }),
        S('impact_card', '문의 카드', [1020, 240, 484, 500], c.amber, { r: 20 }),
        eyebrow('impact', 'CONTACT', [1060, 282, 400, 28], c.bg, t.latin!, { size: 26 }),
        H('impact', '문의 제목', '함께 만들어\n주세요', [1058, 334, 410, 130], 56, c.bg, t, { w: 700, lh: 1.2 }),
        B('impact', '문의 내용', '스폰서십 담당 · 재즈 위크 조직위\n서울시 강남구 테헤란로 24길\nsponsor@jazzweek.kr', [1060, 520, 400, 120], 24, c.bg, t, { w: 600, lh: 1.6 }),
        ...chip('impact_chip', '제안서 요청하기', [1060, 660, 320, 60], c.bg, c.white, t, { size: 23 }),
        pageNo('impact', 4, total, c.amber, t.latin!),
      ],
    },
  ];
  return buildDeck(meta, slides);
}

/* ------------------------------------------------------------------ */
/* Builder registry                                                    */
/* ------------------------------------------------------------------ */

export const BUILDERS: Record<string, TemplateBuilder> = {
  'deck-kori-brand-proposal': koriBrandProposal,
  'deck-studio-portfolio': studioPortfolio,
  'deck-startup-pitch': startupPitch,
  'deck-annual-report': annualReport,
  'deck-workshop-class': workshopClass,
  'deck-product-launch': productLaunch,
  'deck-cafe-brandbook': cafeBrandBook,
  'deck-event-sponsorship': eventSponsorship,
};

void IMG;
void coverCrop;
void artOf;
void F;
