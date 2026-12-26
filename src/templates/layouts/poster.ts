import { Bd, E, F, H, PAL, S, T, TYPO, buildDoc, pill, pic, rule } from './kit';
import type { TemplateBuilder } from '../types';

/** 포스터/행사 (4:5 · 1080×1350) — 8 new poster layouts. */

const filmPoster: TemplateBuilder = (meta) => {
  const t = TYPO.bebas;
  return buildDoc(meta, '#0B0B0B', [
    pic('fp', '흑백 건축 사진', [0, 0, 1080, 900], 'layer-bw', { fy: 0.4 }),
    S('fp', '하단 빌링 블록', [0, 900, 1080, 450], '#0B0B0B'),
    rule('fp', '구분선', [72, 952, 60, 4], '#E6C866'),
    T('fp', '아이브로우', 'NOCTURNE FILM FESTIVAL · 2027', [72, 976, 720, 28], 23, { f: F.grotesk, w: 600, c: '#B8B3A6', ls: 5 }),
    H('fp', '제목', 'NOCTURNE', [58, 1014, 970, 152], 150, '#F5EFE2', t, { ls: 2 }),
    T('fp', '부제', '밤의 장면들 — 국제 영화제 공식 상영', [72, 1176, 820, 42], 28, { f: F.sans, w: 600, c: '#E6DFCE' }),
    rule('fp', '가는 선', [72, 1236, 936, 2], '#3A3730'),
    T('fp', '기간 장소', '12. 20 – 12. 28 · 서울시 강남구 시네마 하우스', [72, 1254, 760, 32], 24, { f: F.sans, w: 500, c: '#B8B3A6' }),
    T('fp', '하단 라벨', '15 FILMS · 9 DAYS', [760, 1256, 248, 26], 22, { f: F.bebas, w: 400, c: '#E6C866', ls: 3, align: 'right' }),
  ]);
};

const formExhibition: TemplateBuilder = (meta) => {
  const p = PAL.ivory;
  const t = TYPO.editorial;
  return buildDoc(meta, p.bg, [
    T('fe', '아이브로우', 'EXHIBITION — 2027 WINTER', [72, 60, 620, 26], 21, { f: F.grotesk, w: 600, c: p.muted, ls: 4 }),
    pic('fe', '조각 사진', [420, 100, 600, 880], 'sculpture', { fy: 0.4 }),
    H('fe', '제목', '형태의\n기억', [66, 130, 340, 220], 96, p.ink, t, { lh: 1.2 }),
    rule('fe', '구분선', [72, 372, 44, 4], p.accent),
    T('fe', '기간', '12. 18 – 1. 31\n오전 10시 – 오후 7시', [72, 400, 320, 82], 24, { f: F.sans, w: 500, c: p.muted, lh: 1.5 }),
    T('fe', '장소', '갤러리 모루\n서울시 강남구', [72, 512, 300, 72], 24, { f: F.sans, w: 600, c: p.ink, lh: 1.5 }),
    S('fe', '하단 정보 띠', [0, 1010, 1080, 340], p.alt),
    T('fe', '작가', '조각 사토 아오이', [72, 1050, 620, 46], 32, { f: F.sans, w: 700, c: p.ink }),
    T('fe', '설명', '돌과 흙, 종이를 만지며 남긴 열두 점의 기록.\n전시 기간 중 매주 토요일 작가와의 대화.', [72, 1110, 900, 82], 26, { f: F.sans, w: 500, c: p.muted, lh: 1.5 }),
    ...pill('fe', '전시 안내 받기', [72, 1232, 280, 64], p.accent, p.on, t, { size: 24 }),
    E('fe', '장식 원', [856, 1036, 120, 120], p.accent),
  ]);
};

const sunriseFestival: TemplateBuilder = (meta) => {
  const t = TYPO.bebas;
  return buildDoc(meta, '#0E1420', [
    pic('sf', '일출 그래픽', [0, 0, 1080, 1350], 'sunrise', { fy: 0.5 }),
    T('sf', '아이브로우', 'SUNRISE MUSIC FESTIVAL', [72, 84, 720, 30], 24, { f: F.grotesk, w: 600, c: '#FFFFFF', ls: 5 }),
    H('sf', '제목', 'SUNRISE', [58, 116, 970, 172], 172, '#FFFFFF', t, { ls: 2 }),
    S('sf', '하단 패널', [0, 880, 1080, 470], '#0E1420', { o: 0.76 }),
    T('sf', '라인업 라벨', 'LINE UP', [72, 918, 300, 30], 24, { f: F.bebas, w: 400, c: '#F2B33D', ls: 4 }),
    T('sf', '라인업 1', 'HARU · AOI MINA · REN HAYASHI', [72, 956, 940, 46], 40, { f: F.bebas, w: 400, c: '#FFFFFF', ls: 2 }),
    T('sf', '라인업 2', 'SORA NAKAMURA · KEN WATANABE', [72, 1008, 900, 40], 34, { f: F.bebas, w: 400, c: '#D8D2C2', ls: 2 }),
    rule('sf', '구분선', [72, 1070, 936, 2], '#3A4660'),
    T('sf', '일시', '12. 31 (금) 오후 6시 – 자정', [72, 1092, 620, 42], 30, { f: F.sans, w: 700, c: '#FFFFFF' }),
    T('sf', '장소', '서울시 강남구 선라이즈 파크', [72, 1142, 620, 34], 26, { f: F.sans, w: 500, c: '#9DAFC5' }),
    ...pill('sf', '티켓 예매하기', [72, 1210, 300, 76], '#F2B33D', '#0E1420', t, { size: 26 }),
    T('sf', '가격', '₩ 66,000', [780, 1228, 228, 46], 40, { f: F.bebas, w: 400, c: '#FFFFFF', align: 'right' }),
  ]);
};

const risoWorkshop: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.grotesk;
  return buildDoc(meta, p.bg, [
    pic('rw', '리스 그래픽', [0, 0, 1080, 700], 'riso', { fy: 0.5 }),
    S('rw', '하단 종이', [0, 700, 1080, 650], p.bg),
    T('rw', '아이브로우', 'RISOPRINT WORKSHOP — 01', [72, 752, 640, 28], 22, { f: F.grotesk, w: 700, c: p.accent, ls: 4 }),
    H('rw', '제목', '두 가지 색으로\n찍는 판화', [64, 796, 940, 200], 78, p.ink, t, { lh: 1.2 }),
    Bd('rw', '설명', '잉크 두 색만으로 나만의 포스터를 완성합니다.\n초보자 환영 · 재료 포함', [72, 1020, 880, 82], 28, p.muted, t, { lh: 1.5 }),
    rule('rw', '구분선', [72, 1120, 936, 2], p.alt),
    T('rw', '일시', '12. 21 (토) 오후 1시 – 5시', [72, 1146, 700, 42], 30, { f: F.sans, w: 700, c: p.ink }),
    T('rw', '장소', '서울시 강남구 프린트 랩 · 정원 8명', [72, 1196, 700, 36], 26, { f: F.sans, w: 500, c: p.muted }),
    ...pill('rw', '신청하기 · 6만 원', [72, 1260, 320, 70], p.ink, p.bg, t, { size: 25 }),
  ]);
};

const designTalk: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#FAF5E9', [
    pic('dt', '모눈 그리드', [0, 0, 1080, 1350], 'grid-paper', { fy: 0.5 }),
    S('dt', '블루 블록', [56, 56, 560, 360], '#1E3AA8'),
    T('dt', '회차', 'TALK 12', [92, 90, 480, 64], 64, { f: F.bebas, w: 400, c: '#FFFFFF', ls: 3 }),
    H('dt', '제목', '여백은\n디자인이다', [86, 162, 510, 228], 76, '#FFFFFF', t, { lh: 1.22 }),
    T('dt', '아이브로우', 'DESIGN TALK — SEOUL', [640, 70, 380, 26], 22, { f: F.grotesk, w: 700, c: '#1B1B1B', ls: 4, align: 'right' }),
    T('dt', '스피커', '스피커 사토 렌 · 그래픽 디자이너', [560, 1150, 460, 40], 28, { f: F.sans, w: 700, c: '#1B1B1B', align: 'right' }),
    T('dt', '일시 장소', '12. 22 (화) 오후 7시 30분\n서울시 강남구 디자인 홀', [540, 1204, 480, 82], 24, { f: F.sans, w: 500, c: '#544E68', align: 'right', lh: 1.5 }),
    ...pill('dt', '무료 신청', [72, 1170, 260, 68], '#1E3AA8', '#FFFFFF', t, { size: 24 }),
  ]);
};

const bauhausMarket: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.black;
  return buildDoc(meta, p.bg, [
    pic('bm', '바우하우스 기하', [0, 0, 1080, 1350], 'bauhaus', { fy: 0.5 }),
    S('bm', '하단 종이', [0, 980, 1080, 370], p.bg),
    T('bm', '아이브로우', 'BAUHAUS MARKET · VOL.5', [72, 1006, 640, 28], 22, { f: F.grotesk, w: 700, c: p.muted, ls: 4 }),
    H('bm', '제목', '바우하우스\n마켓', [62, 1042, 700, 216], 92, p.ink, t, { lh: 1.16 }),
    T('bm', '일시 장소', '12. 27 – 12. 28 · 서울시 강남구 기하 광장', [72, 1272, 940, 36], 26, { f: F.sans, w: 700, c: p.ink }),
    ...pill('bm', '셀러 참가 신청', [756, 1004, 252, 56], p.accent, p.on, t, { size: 22 }),
  ]);
};

const jazzNight: TemplateBuilder = (meta) => {
  const p = PAL.navy;
  const t = TYPO.bebas;
  return buildDoc(meta, p.bg, [
    S('jn', '옐로 블록', [72, 72, 420, 620], p.accent),
    pic('jn', '색소폰 사진', [112, 112, 440, 620], 'jazz', { fy: 0.4 }),
    H('jn', '제목', 'WINTER\nJAZZ\nNIGHT', [566, 84, 460, 420], 128, '#F4F1E8', t, { lh: 0.96 }),
    rule('jn', '구분선', [566, 520, 60, 4], p.accent),
    T('jn', '부제', '겨울 재즈 나이트', [566, 540, 460, 54], 42, { f: F.black, w: 400, c: p.accent }),
    S('jn', '정보 띠', [0, 760, 1080, 320], p.alt),
    T('jn', '일시', '12. 24 (토) 오후 8시', [72, 796, 620, 54], 42, { f: F.bebas, w: 400, c: '#FFFFFF', ls: 2 }),
    T('jn', '장소 가격', '서울시 강남구 라이브 홀 · 전석 3만 원', [72, 866, 860, 36], 26, { f: F.sans, w: 500, c: p.muted }),
    T('jn', '구성', '트리오 편성: 피아노 · 베이스 · 드럼\n1부 60분, 2부 45분', [72, 920, 820, 72], 24, { f: F.sans, w: 500, c: p.muted, lh: 1.5 }),
    ...pill('jn', '예매', [72, 1170, 240, 72], p.accent, p.on, t, { size: 26 }),
    T('jn', '하단 라벨', 'LIVE AT GANGNAM', [600, 1192, 408, 28], 22, { f: F.bebas, w: 400, c: p.muted, ls: 4, align: 'right' }),
  ]);
};

const yearEndSale: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#111111', [
    pic('ye', '스니커즈 사진', [0, 0, 1080, 620], 'sneaker', { fy: 0.4 }),
    H('ye', '제목', '연말 결산\n최대 할인', [60, 668, 700, 244], 92, '#FFFFFF', t, { lh: 1.18 }),
    E('ye', '할인 배지', [780, 660, 220, 220], '#D7FF3F'),
    T('ye', '할인율', '70%', [780, 738, 220, 84], 80, { f: F.bebas, w: 400, c: '#0E0E0E', align: 'center' }),
    rule('ye', '구분선', [72, 946, 936, 2], '#2E2E2E'),
    T('ye', '설명', '전 품목 12. 26 – 12. 31\n서울시 강남구 드롭 스토어', [72, 972, 720, 86], 28, { f: F.sans, w: 500, c: '#B8B8B8', lh: 1.55 }),
    ...pill('ye', '지금 쇼핑하기', [72, 1100, 320, 76], '#D7FF3F', '#111111', t, { size: 26 }),
    T('ye', '하단 라벨', 'FINAL SALE · NO RESTOCK', [72, 1270, 700, 26], 21, { f: F.bebas, w: 400, c: '#767676', ls: 4 }),
  ]);
};

export const BUILDERS: Record<string, TemplateBuilder> = {
  'nocturne-film-poster': filmPoster,
  'memory-of-form-poster': formExhibition,
  'sunrise-festival-poster': sunriseFestival,
  'risoprint-workshop-poster': risoWorkshop,
  'design-talk-grid-poster': designTalk,
  'bauhaus-market-poster': bauhausMarket,
  'winter-jazz-night-poster': jazzNight,
  'year-end-sale-poster': yearEndSale,
};
