import { E, F, IMG, S, T, templateDoc } from '../kit';
import type { TemplateDesign } from '../types';

/**
 * Shelf 2 — 포스터/행사 (1080×1350, 4:5).
 * Luxury fragrance · bold jazz typographic · literary book-talk editorial ·
 * neo-retro 70s market.
 */

const auroraArt = {
  id: 'as_t05_aurora',
  name: 'aurora-poster-art.jpg',
  file: 'templates/art/aurora.jpg',
  width: 1080,
  height: 1350,
  bytes: 102246,
};
const jazzArt = {
  id: 'as_t06_jazz',
  name: 'jazz-week-art.jpg',
  file: 'templates/art/jazz.jpg',
  width: 1080,
  height: 1350,
  bytes: 210599,
};
const booksArt = {
  id: 'as_t07_books',
  name: 'book-talk-art.jpg',
  file: 'templates/art/books.jpg',
  width: 1080,
  height: 1350,
  bytes: 204331,
};
const vintageArt = {
  id: 'as_t08_vintage',
  name: 'vintage-market-art.jpg',
  file: 'templates/art/vintage.jpg',
  width: 1080,
  height: 1350,
  bytes: 255556,
};

export const POSTER_TEMPLATES: TemplateDesign[] = [
  {
    id: 'aurora-poster',
    title: 'AURORA 퍼퓸 포스터',
    category: 'poster',
    style: '럭셔리',
    ratio: '4:5',
    width: 1080,
    height: 1350,
    prompt: '겨울 향수 신제품 포스터. 미드나잇 퍼플 스튜디오 사진과 골드 포인트, 우아한 대형 제목으로.',
    keywords: ['향수', '퍼퓸', '신제품', '출시', '럭셔리', '골드', '화장품', '포스터'],
    featured: true,
    assets: [auroraArt],
    doc: templateDoc('tpl_aurora_poster', 'AURORA 퍼퓸 포스터', 1080, 1350, '#140D24', [
      IMG('t05_bg', '배경 아트', [0, 0, 1080, 1350], auroraArt.id),
      // REV06 contrast fix — editable dark shadow plate behind the subtitle + type line
      S('t05_sub_scrim', '부제 스크림', [64, 594, 486, 146], '#0F0918', { r: 12, o: 0.82 }),
      S('t05_line', '골드 라인', [84, 606, 64, 4], '#E4B872', { r: 2 }),
      T('t05_eyebrow', '아이브로우', 'NEW FRAGRANCE · 2027 WINTER', [84, 94, 620, 30], 21, { w: 600, c: '#E9C586', ls: 8 }),
      T('t05_title', '제목', 'AURORA', [66, 130, 960, 178], 158, {
        f: F.playfair,
        w: 700,
        c: '#FFFFFF',
        ls: 14,
        lh: 1.0,
      }),
      T('t05_sub', '부제', '겨울의 첫 빛을 담은', [84, 628, 540, 54], 40, {
        f: F.gowun,
        w: 600,
        c: '#FFF8EE',
        ls: 0,
        lh: 1.3,
      }),
      T('t05_sub_type', '타입 라인', '오 드 퍼퓸', [86, 688, 420, 38], 25, {
        f: F.gowun,
        w: 700,
        c: '#FFF3E2',
        ls: 10,
        lh: 1.2,
      }),
      S('t05_cta_bg', 'CTA 스탬프 테두리', [84, 804, 292, 78], 'transparent', { stroke: '#FFFFFF', sw: 2, r: 2 }),
      T('t05_cta', 'CTA 문구', '지금 만나보기', [84, 824, 292, 40], 27, { w: 700, c: '#FFFFFF', align: 'center', ls: 2 }),
      T('t05_price', '가격', '₩128,000', [84, 916, 320, 46], 34, { w: 700, c: '#FFFFFF' }),
      T('t05_volume', '용량', '50ml · EAU DE PARFUM', [86, 968, 420, 28], 20, { w: 500, c: '#D6C6EC', ls: 3 }),
    ]),
  },
  {
    id: 'jazz-week',
    title: 'SEOUL JAZZ WEEK 포스터',
    category: 'poster',
    style: '볼드 타이포그래픽',
    ratio: '4:5',
    width: 1080,
    height: 1350,
    prompt: '무대 위 색소폰 사진과 압도적인 콘덴스드 타이포그래피로 만든 재즈 페스티벌 포스터.',
    keywords: ['재즈', '페스티벌', '공연', '음악', '콘서트', '공연장', '밤', '볼드'],
    assets: [jazzArt],
    doc: templateDoc('tpl_jazz_week', 'SEOUL JAZZ WEEK 포스터', 1080, 1350, '#061218', [
      IMG('t06_bg', '배경 사진', [0, 0, 1080, 1350], jazzArt.id),
      S('t06_top', '상단 어두운 띠', [0, 0, 1080, 500], '#061218', { o: 0.78 }),
      S('t06_bottom', '하단 어두운 띠', [0, 1010, 1080, 340], '#061218', { o: 0.84 }),
      T('t06_eyebrow', '아이브로우', 'SEOUL JAZZ WEEK · 2027', [72, 72, 700, 38], 34, { f: F.bebas, w: 400, c: '#E8B45A', ls: 6 }),
      T('t06_title', '제목', 'JAZZ', [52, 114, 960, 370], 400, { f: F.bebas, w: 400, c: '#F7EFE2', lh: 0.92, ls: 2 }),
      T('t06_label', '라벨', '7 NIGHTS · 21 ARTISTS', [72, 1042, 620, 40], 36, { f: F.bebas, w: 400, c: '#E8B45A', ls: 5 }),
      T('t06_date', '기간', '2027. 2. 19 — 25', [66, 1088, 660, 104], 100, { f: F.bebas, w: 400, c: '#F7EFE2', lh: 1 }),
      T('t06_place', '장소 · 가격', '강남아트홀, 서울시 강남구 · 전석 55,000원 · 예매 오픈 1. 15', [72, 1202, 900, 36], 26, { w: 500, c: '#C9D6DA' }),
      T('t06_lineup', '라인업', '사토 렌 트리오 · 다카하시 유키 콰르텟 · 미나 퀸텟 · 아오이 빅밴드', [72, 1254, 940, 32], 24, { w: 400, c: '#8FA6AD' }),
      E('t06_badge', '7N 배지', [878, 1062, 122, 122], '#E8B45A'),
      T('t06_badge_txt', '배지 문구', '7N', [878, 1096, 122, 56], 56, { f: F.bebas, w: 400, c: '#061218', align: 'center', lh: 1 }),
    ]),
  },
  {
    id: 'book-talk',
    title: '우리는 어떻게 읽는가 북토크',
    category: 'poster',
    style: '북 에디토리얼',
    ratio: '4:5',
    width: 1080,
    height: 1350,
    prompt: '책 사진과 고운 바탕체로 만든 겨울 북토크 포스터. 종이 질감의 차분한 문학 에디토리얼.',
    keywords: ['북토크', '책', '작가', '강연', '문학', '독서', '서점', '에디토리얼', '바탕체'],
    assets: [booksArt],
    doc: templateDoc('tpl_book_talk', '우리는 어떻게 읽는가 북토크', 1080, 1350, '#F4EEE2', [
      IMG('t07_bg', '배경 사진', [0, 0, 1080, 1350], booksArt.id),
      S('t07_panel', '하단 종이 패널', [0, 800, 1080, 550], '#F4EEE2'),
      T('t07_eyebrow', '아이브로우', 'BOOK TALK · 2027 겨울', [84, 824, 600, 28], 22, { w: 700, c: '#8A6F4D', ls: 4 }),
      T('t07_title', '제목', '우리는 어떻게\n읽는가', [78, 862, 860, 224], 96, { f: F.gowun, w: 700, c: '#23201B', lh: 1.16 }),
      S('t07_line', '구분선', [84, 1104, 64, 3], '#8A6F4D'),
      T('t07_sub', '부제', '느리게 읽고 오래 남기는 법 —\n작가 사토 하루와의 겨울 북토크', [84, 1124, 700, 96], 31, {
        f: F.gowun,
        w: 400,
        c: '#4A4438',
        lh: 1.5,
      }),
      T('t07_date', '일시 · 장소', '2027. 1. 24 (일) 오후 4시 · 책방 오후, 서울시 강남구', [84, 1240, 700, 34], 26, { w: 600, c: '#23201B' }),
      S('t07_cta_bg', 'CTA 스탬프 테두리', [800, 1222, 204, 58], 'transparent', { stroke: '#23201B', sw: 3, r: 4 }),
      T('t07_cta', 'CTA 문구', '신청하기', [800, 1238, 204, 30], 24, { w: 700, c: '#23201B', align: 'center' }),
    ]),
  },
  {
    id: 'vintage-market',
    title: '강남 빈티지 마켓 포스터',
    category: 'poster',
    style: '네오 레트로',
    ratio: '4:5',
    width: 1080,
    height: 1350,
    prompt: '70년대 오렌지·티얼 컬러의 빈티지 마켓 포스터. 레코드와 필름카메라 플랫레이 사진, 굵은 고딕 제목과 원형 배지.',
    keywords: ['빈티지', '마켓', '플리마켓', '레트로', '주말', '행사', '음악', '카메라', '오렌지'],
    assets: [vintageArt],
    doc: templateDoc('tpl_vintage_market', '강남 빈티지 마켓 포스터', 1080, 1350, '#E9DCC3', [
      S('t08_bg', '배경', [0, 0, 1080, 1350], '#E9DCC3'),
      IMG('t08_photo', '플랫레이 사진', [48, 48, 984, 800], vintageArt.id, { crop: [0, 0.12, 1, 0.6504] }),
      S('t08_sticker', '스티커', [72, 72, 262, 50], '#1E3D3B', { r: 25 }),
      T('t08_sticker_txt', '스티커 문구', '2027 WINTER', [72, 86, 262, 24], 22, { f: F.bebas, w: 400, c: '#E9DCC3', ls: 4, align: 'center', lh: 1 }),
      T('t08_title', '제목', '강남 빈티지 마켓', [56, 878, 960, 104], 92, { f: F.black, w: 400, c: '#C4521F', lh: 1.1 }),
      T('t08_latin', '영문 제목', 'VINTAGE MARKET', [64, 996, 760, 66], 64, { f: F.bebas, w: 400, c: '#1E3D3B', ls: 8 }),
      T('t08_date', '일시', '12. 27 – 12. 28 · 11:00–18:00', [64, 1082, 640, 40], 32, { w: 800, c: '#1E3D3B', ls: 1 }),
      T('t08_place', '장소', '서울시 강남구 옛 시장 골목 일대 · 셀러 24팀', [64, 1136, 740, 34], 26, { w: 500, c: '#3F4F4C' }),
      T('t08_footer', '주최', '주최 강남 골목 상인회 · 무료 입장', [64, 1258, 620, 30], 22, { w: 500, c: '#3F4F4C' }),
      E('t08_badge', '무료 입장 배지', [838, 1060, 190, 190], '#F2B544'),
      E('t08_badge_ring', '배지 테두리', [850, 1072, 166, 166], 'transparent', { stroke: '#1E3D3B', sw: 4 }),
      T('t08_badge_txt', '배지 문구', '입장 무료', [838, 1132, 190, 46], 42, { f: F.black, w: 400, c: '#1E3D3B', align: 'center' }),
    ]),
  },
];
