import { F, IMG, S, T, templateDoc } from '../kit';
import type { TemplateDesign } from '../types';

/**
 * Shelf 3 — 상품·브랜드 광고 (1080×1350, 4:5 magazine ad).
 * Luxury minimal skincare · dark indulgent cacao · cozy Korean editorial
 * candle · loud sporty sneaker drop.
 */

const serumArt = {
  id: 'as_t09_serum',
  name: 'serum-ad-art.jpg',
  file: 'templates/art/serum.jpg',
  width: 1080,
  height: 1350,
  bytes: 124114,
};
const cacaoArt = {
  id: 'as_t10_cacao',
  name: 'cacao-ad-art.jpg',
  file: 'templates/art/cacao.jpg',
  width: 1080,
  height: 1350,
  bytes: 215380,
};
const candleArt = {
  id: 'as_t11_candle',
  name: 'candle-ad-art.jpg',
  file: 'templates/art/candle.jpg',
  width: 1080,
  height: 1350,
  bytes: 182015,
};
const sneakerArt = {
  id: 'as_t12_sneaker',
  name: 'sneaker-ad-art.jpg',
  file: 'templates/art/sneaker.jpg',
  width: 1080,
  height: 1350,
  bytes: 153291,
};

export const PRODUCT_TEMPLATES: TemplateDesign[] = [
  {
    id: 'serum-ad',
    title: 'MAISON ONYX 세럼 광고',
    category: 'product',
    style: '럭셔리 미니멀',
    ratio: '4:5',
    width: 1080,
    height: 1350,
    prompt: '베이지 트래버틴 위에 놓인 유리 세럼병 사진과 하이패션 세리프로 만든 럭셔리 스킨케어 광고.',
    keywords: ['화장품', '세럼', '스킨케어', '뷰티', '제품', '광고', '럭셔리', '미니멀', '베이지'],
    assets: [serumArt],
    doc: templateDoc('tpl_serum_ad', 'MAISON ONYX 세럼 광고', 1080, 1350, '#E9DFD1', [
      IMG('t09_bg', '제품 사진', [0, 0, 1080, 1350], serumArt.id),
      S('t09_band', '하단 라벨 띠', [40, 1096, 1000, 214], '#E9DFD1', { o: 0.9 }),
      S('t09_frame', '가는 프레임', [40, 40, 1000, 1270], 'transparent', { stroke: '#C9B99F', sw: 2 }),
      T('t09_brand', '브랜드명', 'MAISON ONYX', [84, 78, 460, 34], 26, { f: F.playfair, w: 600, c: '#3A3026', ls: 9 }),
      T('t09_no', '제품 번호', 'N°01', [860, 78, 136, 36], 28, { f: F.playfair, w: 500, c: '#3A3026', align: 'right' }),
      T('t09_title', '제목', 'The Serum', [72, 1104, 780, 100], 96, { f: F.playfair, w: 500, c: '#2A231B', lh: 1.0 }),
      T('t09_sub', '부제', '24시간 수분 장벽 세럼', [80, 1204, 480, 38], 28, { f: F.gowun, w: 400, c: '#4A3E30' }),
      T('t09_price', '가격', '50ml · ₩68,000', [80, 1252, 300, 30], 22, { w: 500, c: '#5A4C3C' }),
      S('t09_cta_bg', 'CTA 버튼', [820, 1222, 184, 60], '#2A231B', { r: 30 }),
      T('t09_cta', 'CTA 문구', '구매하기', [820, 1240, 184, 30], 23, { w: 700, c: '#F4ECE0', align: 'center' }),
    ]),
  },
  {
    id: 'cacao-ad',
    title: 'CACAO LAB 72% 다크초콜릿',
    category: 'product',
    style: '다크 인덜전트',
    ratio: '4:5',
    width: 1080,
    height: 1350,
    prompt: '검은 슬레이트 위 다크초콜릿 클로즈업과 골드 세리프로 만든 초콜릿 브랜드 광고.',
    keywords: ['초콜릿', '카카오', '디저트', '식품', '브랜드', '광고', '다크', '골드', '프리미엄'],
    assets: [cacaoArt],
    doc: templateDoc('tpl_cacao_ad', 'CACAO LAB 72% 다크초콜릿', 1080, 1350, '#140D09', [
      IMG('t10_bg', '제품 사진', [0, 0, 1080, 1350], cacaoArt.id),
      T('t10_eyebrow', '아이브로우', 'BEAN TO BAR · EST. 2019', [72, 76, 560, 28], 22, { w: 600, c: '#C9A36B', ls: 5 }),
      T('t10_brand', '브랜드명', 'CACAO LAB', [68, 110, 520, 52], 42, { f: F.playfair, w: 600, c: '#F3E4C9', ls: 6 }),
      S('t10_band', '하단 어두운 띠', [0, 940, 1080, 410], '#120B07', { o: 0.74 }),
      T('t10_title', '퍼센트', '72%', [56, 952, 440, 200], 190, { f: F.playfair, w: 700, c: '#F3E4C9', lh: 1.0 }),
      T('t10_title_ko', '제목', '다크 초콜릿', [462, 1022, 560, 76], 58, { f: F.gowun, w: 700, c: '#F3E4C9' }),
      T('t10_sub', '부제', '카카오 72%, 단 다섯 가지 재료', [72, 1160, 620, 36], 28, { w: 500, c: '#D9C2A0' }),
      T('t10_price', '가격', '100g · ₩12,000', [72, 1212, 400, 40], 30, { w: 700, c: '#E8B45A' }),
      S('t10_cta_bg', 'CTA 버튼', [812, 1200, 196, 60], '#C9A36B', { r: 30 }),
      T('t10_cta', 'CTA 문구', '구매하기', [812, 1218, 196, 30], 24, { w: 700, c: '#1A110B', align: 'center' }),
    ]),
  },
  {
    id: 'candle-ad',
    title: '겨울의 온도 캔들 광고',
    category: 'product',
    style: '코지 에디토리얼',
    ratio: '4:5',
    width: 1080,
    height: 1350,
    prompt: '창가 니트 위에 놓인 앰버 캔들 사진과 바탕체 카피로 만든 홈프래그런스 광고.',
    keywords: ['캔들', '홈프래그런스', '향', '겨울', '인테리어', '라이프스타일', '광고', '감성', '바탕체'],
    assets: [candleArt],
    doc: templateDoc('tpl_candle_ad', '겨울의 온도 캔들 광고', 1080, 1350, '#F4EEE3', [
      IMG('t11_bg', '제품 사진', [0, 0, 1080, 1350], candleArt.id),
      S('t11_panel', '상단 종이 패널', [0, 0, 1080, 430], '#F4EEE3', { o: 0.95 }),
      T('t11_eyebrow', '아이브로우', 'WINTER EDITION · NO. 04', [84, 78, 560, 28], 22, { w: 600, c: '#8C7A66', ls: 5 }),
      T('t11_title', '제목', '겨울의 온도', [76, 126, 760, 130], 108, { f: F.gowun, w: 700, c: '#3A2E24', lh: 1.12 }),
      T('t11_sub', '부제', '소나무와 베르가못, 그리고 따뜻한 밤', [80, 282, 780, 44], 34, { f: F.gowun, w: 400, c: '#5C4B3B' }),
      S('t11_line', '구분선', [84, 346, 56, 3], '#B08968'),
      T('t11_price', '가격', '양초 220g · ₩42,000', [84, 364, 420, 38], 28, { w: 600, c: '#3A2E24' }),
      S('t11_caption_bg', '캡션 띠', [700, 1252, 316, 48], '#2A2018', { o: 0.72 }),
      T('t11_caption', '캡션', 'HAND POURED IN CHANGWON', [700, 1266, 316, 24], 17, { w: 600, c: '#F4EEE3', ls: 2, align: 'center' }),
    ]),
  },
  {
    id: 'sneaker-ad',
    title: 'VELOCITY 02 스니커즈 드롭',
    category: 'product',
    style: '스포티 볼드',
    ratio: '4:5',
    width: 1080,
    height: 1350,
    prompt: '비비드한 오렌지 배경 위에 떠 있는 스니커즈 사진과 콘덴스드 대형 타이틀의 한정판 드롭 광고.',
    keywords: ['스니커즈', '운동화', '신발', '한정판', '드롭', '패션', '스포츠', '오렌지', '볼드'],
    assets: [sneakerArt],
    doc: templateDoc('tpl_sneaker_ad', 'VELOCITY 02 스니커즈 드롭', 1080, 1350, '#F0621F', [
      IMG('t12_bg', '제품 사진', [0, 0, 1080, 1350], sneakerArt.id),
      T('t12_drop', '상단 라벨', 'LIMITED DROP', [64, 66, 420, 56], 48, { f: F.bebas, w: 400, c: '#1A1A1A', ls: 6 }),
      T('t12_when', '드롭 일시', '03. 14 SAT', [740, 66, 280, 56], 48, { f: F.bebas, w: 400, c: '#1A1A1A', align: 'right', ls: 3 }),
      T('t12_title', '제목', 'VELOCITY 02', [52, 130, 1000, 190], 176, { f: F.bebas, w: 400, c: '#141414', lh: 1.0, ls: 1 }),
      T('t12_sub', '부제 · 가격', '가벼움의 기준을 다시 세우다 · ₩189,000', [64, 1196, 760, 40], 30, { w: 700, c: '#141414' }),
      T('t12_small', '안내', 'EARLY ACCESS 03.14 10:00 · ONLINE ONLY', [64, 1248, 620, 28], 22, { w: 600, c: '#1A1A1A', ls: 1 }),
      S('t12_cta_bg', 'CTA 버튼', [828, 1192, 188, 64], '#141414', { r: 32 }),
      T('t12_cta', 'CTA 문구', '알림 받기', [828, 1212, 188, 30], 24, { w: 700, c: '#FFFFFF', align: 'center' }),
    ]),
  },
];
