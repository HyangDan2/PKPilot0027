import { F, IMG, S, T, templateDoc } from '../kit';
import type { TemplateDesign } from '../types';

/**
 * Shelf 4 — 배너 (1600×900, 16:9).
 * Dark tech audio · colourful summer sale pop · clean design-class corporate ·
 * warm restaurant dining.
 */

const budsArt = {
  id: 'as_t13_buds',
  name: 'nova-buds-banner-art.jpg',
  file: 'templates/art/buds.jpg',
  width: 1600,
  height: 900,
  bytes: 67816,
};
const summerArt = {
  id: 'as_t14_summer',
  name: 'summer-sale-art.jpg',
  file: 'templates/art/summer.jpg',
  width: 1600,
  height: 900,
  bytes: 147100,
};
const deskArt = {
  id: 'as_t15_desk',
  name: 'design-class-art.jpg',
  file: 'templates/art/desk.jpg',
  width: 1600,
  height: 900,
  bytes: 118424,
};
const pastaArt = {
  id: 'as_t16_pasta',
  name: 'dining-banner-art.jpg',
  file: 'templates/art/pasta.jpg',
  width: 1600,
  height: 900,
  bytes: 333069,
};

export const BANNER_TEMPLATES: TemplateDesign[] = [
  {
    id: 'nova-buds-banner',
    title: 'NOVA BUDS 제품 배너',
    category: 'banner',
    style: '다크 테크',
    ratio: '16:9',
    width: 1600,
    height: 900,
    prompt: '무선 이어폰 신제품 배너. 딥 네이비 스튜디오 제품 사진과 선명한 헤드라인으로.',
    keywords: ['이어폰', '무선', '오디오', '전자제품', '신제품', '예약', '테크', '다크'],
    featured: true,
    assets: [budsArt],
    doc: templateDoc('tpl_nova_buds_banner', 'NOVA BUDS 제품 배너', 1600, 900, '#0B1020', [
      IMG('t13_bg', '배경 아트', [0, 0, 1600, 900], budsArt.id),
      T('t13_eyebrow', '아이브로우', 'NOVA AUDIO', [96, 92, 400, 34], 24, { w: 700, c: '#B6A6FF', ls: 5 }),
      T('t13_title', '제목', 'NOVA BUDS', [88, 132, 860, 140], 126, {
        f: F.grotesk,
        w: 700,
        c: '#FFFFFF',
        lh: 1.05,
      }),
      T('t13_sub', '부제', '소음 없는 몰입,\n42시간 배터리', [96, 300, 620, 122], 42, { w: 500, c: '#C7D0F0', lh: 1.4 }),
      T('t13_feat', '특징', '노이즈 캔슬링 · 42시간 재생 · 초고속 충전', [96, 468, 760, 36], 26, { w: 600, c: '#9FA9CF' }),
      S('t13_cta_bg', 'CTA 버튼', [96, 560, 300, 82], '#7C5CFF', { r: 41 }),
      T('t13_cta', 'CTA 문구', '사전 예약하기', [96, 581, 300, 42], 29, { w: 700, c: '#FFFFFF', align: 'center' }),
      T('t13_price', '가격', '출시 기념 20% 할인 · ₩149,000', [96, 680, 620, 34], 25, { w: 500, c: '#8E99BF' }),
    ]),
  },
  {
    id: 'summer-sale-banner',
    title: 'SUMMER ICE SALE 배너',
    category: 'banner',
    style: '컬러풀 팝',
    ratio: '16:9',
    width: 1600,
    height: 900,
    prompt: '코발트블루와 레몬 옐로우 배경, 아이스 음료 사진과 유쾌한 대형 타이틀의 여름 세일 배너.',
    keywords: ['여름', '세일', '할인', '음료', '아이스', '프로모션', '컬러풀', '팝', '배너'],
    assets: [summerArt],
    doc: templateDoc('tpl_summer_sale_banner', 'SUMMER ICE SALE 배너', 1600, 900, '#2E62C9', [
      IMG('t14_bg', '배경 사진', [0, 0, 1600, 900], summerArt.id),
      T('t14_tiny', '상단 라벨', 'SUMMER POP-UP STORE', [76, 48, 480, 28], 24, { f: F.grotesk, w: 700, c: '#163B8F', ls: 6 }),
      T('t14_title1', '제목 1', 'SUMMER', [66, 84, 720, 210], 200, { f: F.bebas, w: 400, c: '#163B8F', lh: 1.0, ls: 2 }),
      T('t14_ko', '한글 카피', '여름맞이 아이스 음료\n최대 50% 할인', [76, 312, 620, 140], 54, { f: F.black, w: 400, c: '#163B8F', lh: 1.25 }),
      T('t14_title2', '제목 2', 'ICE SALE', [66, 540, 760, 200], 196, { f: F.bebas, w: 400, c: '#FFFFFF', lh: 1.0, ls: 2 }),
      S('t14_line', '구분선', [76, 770, 56, 3], '#FFFFFF'),
      T('t14_bottom', '기간 · 채널', '~ 8. 31 · ONLINE & STORE', [76, 792, 540, 30], 26, { w: 700, c: '#FFFFFF', ls: 1 }),
    ]),
  },
  {
    id: 'design-class-banner',
    title: '브랜드 디자인 클래스 배너',
    category: 'banner',
    style: '클린 코퍼레이트',
    ratio: '16:9',
    width: 1600,
    height: 900,
    prompt: '밝은 작업실 사진과 네이비 타이포그래피로 만든 온라인 브랜드 디자인 클래스 모집 배너.',
    keywords: ['클래스', '강의', '온라인', '디자인', '교육', '모집', '브랜드', '코퍼레이트', '배너'],
    assets: [deskArt],
    doc: templateDoc('tpl_design_class_banner', '브랜드 디자인 클래스 배너', 1600, 900, '#EDEAE3', [
      IMG('t15_bg', '배경 사진', [0, 0, 1600, 900], deskArt.id),
      T('t15_eyebrow', '아이브로우', 'ONLINE CLASS · 6 WEEKS', [84, 84, 520, 30], 24, { f: F.grotesk, w: 600, c: '#3B4A63', ls: 6 }),
      T('t15_title', '제목', '브랜드 디자인,\n처음부터 끝까지', [78, 130, 760, 190], 76, { w: 800, c: '#182338', lh: 1.22 }),
      T('t15_sub', '부제', '로고부터 시스템까지, 6주 완성 온라인 클래스', [84, 340, 720, 42], 30, { w: 500, c: '#4A5870' }),
      T('t15_points', '커리큘럼', '기초 · 타이포그래피 · 브랜드 시스템 · 포트폴리오', [84, 428, 780, 34], 26, { w: 600, c: '#182338' }),
      S('t15_cta_bg', 'CTA 버튼', [84, 548, 330, 72], '#182338', { r: 36 }),
      T('t15_cta', 'CTA 문구', '1기 모집 · 신청하기', [84, 568, 330, 34], 24, { w: 700, c: '#FFFFFF', align: 'center' }),
      T('t15_bottom', '오픈 · 정원', '2027. 1. 6 오픈 · 선착순 40명', [84, 652, 560, 30], 24, { w: 500, c: '#6B7890' }),
    ]),
  },
  {
    id: 'dining-banner',
    title: 'OSTERIA SERA 파스타 배너',
    category: 'banner',
    style: '웜 다이닝',
    ratio: '16:9',
    width: 1600,
    height: 900,
    prompt: '어두운 나무 테이블 위 생면 파스타와 와인 사진, 세리프 타이틀의 이탈리안 레스토랑 배너.',
    keywords: ['레스토랑', '파스타', '이탈리안', '음식', '와인', '예약', '런치', '다이닝', '웜'],
    assets: [pastaArt],
    doc: templateDoc('tpl_dining_banner', 'OSTERIA SERA 파스타 배너', 1600, 900, '#2A1A10', [
      IMG('t16_bg', '배경 사진', [0, 0, 1600, 900], pastaArt.id),
      T('t16_eyebrow', '아이브로우', 'OSTERIA SERA · 강남구', [84, 88, 480, 30], 24, { w: 600, c: '#E8C9A0', ls: 5 }),
      T('t16_title', '제목', 'Handmade\nPasta', [76, 136, 640, 290], 132, { f: F.playfair, w: 700, c: '#F7ECDD', lh: 1.04 }),
      T('t16_sub', '부제', '매일 아침 반죽하는 생면 파스타', [84, 452, 660, 48], 38, { f: F.gowun, w: 500, c: '#EAD9C4' }),
      S('t16_line', '구분선', [84, 524, 64, 3], '#C9743C'),
      T('t16_menu', '메뉴', '트러플 탈리아텔레 · 아마트리치아나 · 카치오 에 페페', [84, 548, 800, 34], 26, { w: 500, c: '#D9C3AA' }),
      T('t16_price', '가격', '런치 세트 ₩18,000', [84, 596, 420, 40], 32, { w: 700, c: '#F2B56B' }),
      S('t16_cta_bg', 'CTA 버튼', [84, 692, 300, 70], '#F5E9D9', { r: 35 }),
      T('t16_cta', 'CTA 문구', '테이블 예약', [84, 710, 300, 34], 26, { w: 700, c: '#2A1B12', align: 'center' }),
      T('t16_hours', '영업시간', '화–일 11:30–22:00 · 월요일 휴무', [84, 792, 600, 30], 24, { w: 500, c: '#CDB79E' }),
    ]),
  },
];
