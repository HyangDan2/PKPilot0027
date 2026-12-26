import { Bd, E, F, H, PAL, S, T, TYPO, buildDoc, frame, note, pic, rule, type Typo } from './kit';
import type { TemplateBuilder } from '../types';

/** 초대·안내 카드 (4:5 · 1080×1350) — 8 new invitation layouts. */

const housewarming: TemplateBuilder = (meta) => {
  const t = TYPO.gowun;
  const ink = '#26301F';
  const muted = '#5B6A4E';
  const accent = '#7D9B5A';
  return buildDoc(meta, '#E8EADB', [
    pic('hw', '폴드 크림', [0, 0, 1080, 1350], 'fold-cream', { fy: 0.5 }),
    S('hw', '초대 카드', [150, 150, 780, 1050], '#FFFDF7', { o: 0.94, r: 20 }),
    E('hw', '장식 원', [470, 226, 140, 140], accent),
    T('hw', '아이브로우', 'HOUSEWARMING', [190, 408, 700, 30], 24, { f: F.grotesk, w: 600, c: accent, ls: 5, align: 'center' }),
    H('hw', '제목', '우리 집에\n놀러 오세요', [190, 446, 700, 196], 74, ink, t, { lh: 1.26, align: 'center' }),
    T('hw', '일시', '12. 28 (일) 오후 1시', [190, 686, 700, 40], 30, { f: F.sans, w: 700, c: ink, align: 'center' }),
    T('hw', '장소', '서울시 강남구 하우스웨이 8길 12', [190, 740, 700, 34], 24, { f: F.sans, w: 500, c: muted, align: 'center' }),
    Bd('hw', '메모', '점심 준비할게요. 편하게 오세요!', [190, 806, 700, 36], 24, muted, t, { align: 'center' }),
    ...note('hw', '참석 여부 · 12. 26까지', [270, 936, 540, 48], accent, t, { size: 24, align: 'center' }),
  ]);
};

const babyShower: TemplateBuilder = (meta) => {
  const t = TYPO.gowun;
  const ink = '#3A1E3A';
  const muted = '#8A5A70';
  const accent = '#E97CA8';
  return buildDoc(meta, '#FFF3F8', [
    pic('bsh', '아이리스 메시', [0, 0, 1080, 1350], 'mesh-iris', { fy: 0.5 }),
    S('bsh', '초대 카드', [110, 180, 860, 990], '#FFFFFF', { o: 0.9, r: 24 }),
    E('bsh', '풍선 1', [300, 250, 118, 148], accent, { o: 0.9 }),
    E('bsh', '풍선 2', [424, 222, 100, 126], '#C9A7FF', { o: 0.92 }),
    E('bsh', '풍선 3', [520, 262, 110, 136], '#FFD1E3', { o: 0.95 }),
    T('bsh', '아이브로우', 'BABY SHOWER', [160, 448, 760, 30], 24, { f: F.grotesk, w: 600, c: accent, ls: 5, align: 'center' }),
    H('bsh', '제목', '작은 만남을\n축하해 주세요', [160, 488, 760, 196], 70, ink, t, { lh: 1.28, align: 'center' }),
    T('bsh', '일시', '12. 27 (토) 오후 3시', [160, 706, 760, 40], 30, { f: F.sans, w: 700, c: ink, align: 'center' }),
    T('bsh', '장소', '서울시 강남구 루나 가든 · 4층', [160, 760, 760, 34], 24, { f: F.sans, w: 500, c: muted, align: 'center' }),
    ...note('bsh', '참석 회신 · 12. 24까지', [270, 896, 540, 48], accent, t, { size: 24, align: 'center' }),
  ]);
};

const anniversary: TemplateBuilder = (meta) => {
  const t = TYPO.editorial;
  return buildDoc(meta, '#0E0B1A', [
    pic('ann', '골드 보케', [0, 0, 1080, 1350], 'coin-gold', { fy: 0.5 }),
    S('ann', '오버레이', [0, 0, 1080, 1350], '#0E0B1A', { o: 0.32 }),
    S('ann', '초대 카드', [90, 180, 900, 990], '#0E0B1A', { o: 0.55, r: 20 }),
    T('ann', '아이브로우', '10TH ANNIVERSARY', [140, 228, 800, 28], 23, { f: F.grotesk, w: 600, c: '#C9A7FF', ls: 5, align: 'center' }),
    H('ann', '숫자', '10', [140, 286, 800, 304], 300, '#FFFFFF', TYPO.bebas, { align: 'center', lh: 0.95 }),
    T('ann', '부제', '함께해 주신 모든 분께', [140, 606, 800, 42], 32, { f: F.gowun, w: 500, c: '#F4EEFF', align: 'center' }),
    rule('ann', '구분선', [500, 678, 80, 3], '#C9A7FF'),
    T('ann', '일시', '12. 30 (수) 오후 7시', [140, 712, 800, 40], 30, { f: F.sans, w: 700, c: '#FFFFFF', align: 'center' }),
    T('ann', '장소', '서울시 강남구 갤러리 모루', [140, 766, 800, 34], 24, { f: F.sans, w: 500, c: '#D9CFF2', align: 'center' }),
    ...note('ann', '참석 회신 · 12. 28까지', [270, 900, 540, 48], '#C9A7FF', t, { size: 24, align: 'center' }),
  ]);
};

const galleryOpening: TemplateBuilder = (meta) => {
  const t = TYPO.editorial;
  return buildDoc(meta, '#111111', [
    pic('go', '흑백 건축 사진', [0, 0, 1080, 940], 'layer-bw', { fy: 0.4 }),
    frame('go', '가는 프레임', [36, 36, 1008, 868], '#F2F2F0', 2),
    S('go', '하단 정보 띠', [0, 940, 1080, 410], '#F4F2EC'),
    T('go', '아이브로우', 'GALLERY OPENING — INVITATION', [72, 984, 760, 26], 21, { f: F.grotesk, w: 600, c: '#555555', ls: 4 }),
    H('go', '제목', '새로운 벽을 열다', [64, 1018, 920, 76], 56, '#151515', t),
    T('go', '정보', '12. 20 (토) 오후 6시 · 서울시 강남구 갤러리 모루\n전시: 12. 20 – 1. 18 · 화–일 11:00 – 19:00', [72, 1104, 920, 86], 25, { f: F.sans, w: 500, c: '#333333', lh: 1.55 }),
    ...note('go', 'RSVP · 12. 18까지', [72, 1220, 360, 44], '#151515', t, { size: 23 }),
  ]);
};

const miniBirthday: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#FFE14D', [
    pic('mb', '썬 배지', [0, 0, 1080, 1350], 'badge-sun', { fy: 0.3 }),
    S('mb', '초대 카드', [110, 240, 860, 940], '#FFFFFF', { o: 0.93, r: 24 }),
    E('mb', '풍선 1', [260, 300, 118, 142], '#FF6B6B'),
    E('mb', '풍선 2', [400, 272, 100, 118], '#6B8CFF'),
    E('mb', '풍선 3', [520, 312, 110, 130], '#FFB38A'),
    T('mb', '아이브로우', 'HAPPY BIRTHDAY', [160, 478, 760, 34], 24, { f: F.grotesk, w: 700, c: '#161616', ls: 4, align: 'center' }),
    H('mb', '제목', '하루의\n일곱 번째 생일', [160, 518, 760, 208], 70, '#161616', t, { lh: 1.26, align: 'center' }),
    T('mb', '일시', '12. 28 (일) 오후 2시', [160, 750, 760, 40], 30, { f: F.sans, w: 700, c: '#161616', align: 'center' }),
    T('mb', '장소', '서울시 강남구 키즈 파티룸', [160, 804, 760, 34], 24, { f: F.sans, w: 500, c: '#4A4318', align: 'center' }),
    ...note('mb', '참석 회신 · 12. 26까지', [270, 920, 540, 48], '#161616', t, { size: 24, align: 'center' }),
  ]);
};

const oneDayClass: TemplateBuilder = (meta) => {
  const t = TYPO.gowun;
  const ink = '#26261F';
  const muted = '#4A4A3E';
  const accent = '#2F3A2A';
  return buildDoc(meta, '#F5EFE3', [
    pic('odc', '페이털 블러시', [0, 0, 1080, 760], 'petals-blush', { fy: 0.4 }),
    S('odc', '하단 종이', [0, 760, 1080, 590], '#F5EFE3'),
    T('odc', '아이브로우', 'ONE-DAY CLASS 안내', [72, 806, 700, 28], 22, { f: F.grotesk, w: 600, c: '#5F6B52', ls: 4 }),
    H('odc', '제목', '꽃다발 만들기\n원데이 클래스', [62, 842, 900, 174], 74, ink, t, { lh: 1.24 }),
    T('odc', '정보', '12. 28 (일) 오후 2시 · 3시간\n서울시 강남구 블룸 스튜디오 · 4인 정원', [72, 1034, 880, 86], 27, { f: F.gowun, w: 400, c: muted, lh: 1.55 }),
    ...note('odc', '신청 · 8만 원 · 12. 20 마감', [72, 1170, 420, 48], accent, t, { size: 25 }),
    T('odc', '참고', '재료 · 꽃 · 포장 포함', [520, 1188, 488, 30], 23, { f: F.sans, w: 500, c: muted, align: 'right' }),
    E('odc', '장식 원', [916, 862, 60, 60], '#5F6B52'),
  ]);
};

const privateDinner: TemplateBuilder = (meta) => {
  const t = TYPO.editorial;
  const ink = '#F4E9D8';
  const gold = '#C9A26B';
  const dim = '#D8C8B2';
  return buildDoc(meta, '#15100C', [
    pic('pd', '벨벳 플럼', [0, 0, 1080, 880], 'velvet-plum', { fy: 0.5 }),
    S('pd', '하단 패널', [0, 880, 1080, 470], '#15100C', { o: 0.95 }),
    frame('pd', '골드 프레임', [38, 38, 1004, 804], gold, 2),
    T('pd', '아이브로우', 'PRIVATE DINNER — INVITATION', [72, 920, 740, 26], 21, { f: F.grotesk, w: 600, c: gold, ls: 4 }),
    H('pd', '제목', '작은 저녁 초대', [62, 952, 860, 86], 64, ink, t),
    T('pd', '정보', '12. 29 (화) 오후 7시 · 서울시 강남구 비스트로 세라\n함께 와인 한 병 들고 오세요.', [72, 1048, 920, 86], 27, { f: F.nserif, w: 400, c: dim, lh: 1.55 }),
    ...note('pd', '참석 회신 · 12. 22까지', [72, 1188, 380, 48], gold, t, { size: 24 }),
    T('pd', '가격', '5코스 · ₩58,000', [560, 1208, 448, 30], 24, { f: F.sans, w: 500, c: gold, align: 'right' }),
  ]);
};

const smallConcert: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.gowun;
  return buildDoc(meta, p.bg, [
    pic('sc', '누아르 글래스', [0, 0, 620, 1350], 'noir-glass', { fy: 0.4 }),
    S('sc', '오른쪽 패널', [620, 0, 460, 1350], p.bg),
    T('sc', '아이브로우', 'RECITAL', [664, 110, 380, 26], 22, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('sc', '제목', '겨울의\n작은\n연주회', [660, 148, 400, 256], 68, p.ink, t, { lh: 1.26 }),
    rule('sc', '구분선', [664, 438, 50, 4], p.accent),
    T('sc', '정보', '12. 27 (토) 오후 5시\n서울시 강남구 소극장 온\n피아노 사토 렌 · 바이올린 미나', [664, 468, 390, 156], 25, { f: F.sans, w: 500, c: p.muted, lh: 1.6 }),
    ...note('sc', '초대 · 12. 24까지', [664, 700, 320, 44], p.accent, t, { size: 24 }),
    T('sc', '참고', '관객 40석 · 조용한 박수 부탁드려요', [664, 1216, 390, 64], 22, { f: F.sans, w: 500, c: p.muted, lh: 1.5 }),
  ]);
};

export const BUILDERS: Record<string, TemplateBuilder> = {
  'housewarming-invite': housewarming,
  'baby-shower-invite': babyShower,
  '10th-anniversary-invite': anniversary,
  'gallery-opening-invite': galleryOpening,
  'mini-birthday-invite': miniBirthday,
  'one-day-class-invite': oneDayClass,
  'private-dinner-invite': privateDinner,
  'small-concert-invite': smallConcert,
};

// keep the Typo import used when editing recipes
export type { Typo };
