import { E, F, H, PAL, S, T, TYPO, buildDoc, pill, pic } from './kit';
import type { TemplateBuilder } from '../types';

/** 유튜브/콘텐츠 썸네일 (16:9 · 1600×900) — 10 bold, readable thumbnail layouts. */

const cafeReview: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#2A1A10', [
    pic('cr', '카페 타일', [0, 0, 860, 900], 'cafe-tile', { fy: 0.45 }),
    S('cr', '오른쪽 패널', [860, 0, 740, 900], '#2A1A10'),
    T('cr', '아이브로우', 'CAFE VLOG EP.12', [920, 108, 620, 30], 24, { f: F.grotesk, w: 600, c: '#D9A36B', ls: 4 }),
    H('cr', '제목', '강남 라떼\n찾았습니다', [906, 164, 680, 262], 100, '#FFFFFF', t, { lh: 1.18 }),
    T('cr', '부제', '12곳 먹어본 진짜 리뷰', [920, 464, 620, 40], 32, { f: F.sans, w: 600, c: '#F0D9BE' }),
    E('cr', '별점 배지', [920, 592, 150, 150], '#F2B33D'),
    T('cr', '별점', '4.8', [920, 636, 150, 70], 60, { f: F.bebas, w: 400, c: '#2A1A10', align: 'center' }),
    T('cr', '매장', 'MORNING BREW · 강남', [1100, 646, 440, 42], 28, { f: F.sans, w: 600, c: '#F0D9BE' }),
  ]);
};

const designTip: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#111827', [
    pic('dtp', '작업실 사진', [0, 0, 1600, 900], 'desk', { fy: 0.5 }),
    S('dtp', '어두운 오버레이', [0, 0, 1600, 900], '#0E1A33', { o: 0.25 }),
    S('dtp', '하단 띠', [0, 560, 1600, 340], '#111827', { o: 0.9 }),
    T('dtp', '아이브로우', 'DESIGN TIP #05', [80, 60, 640, 34], 26, { f: F.grotesk, w: 700, c: '#FFE14D', ls: 4 }),
    H('dtp', '제목', '여백만 넣어도\n달라 보이는 이유', [68, 594, 1180, 222], 90, '#FFFFFF', t, { lh: 1.22 }),
    ...pill('dtp', '5분 정리', [1250, 696, 280, 80], '#FFE14D', '#111827', t, { size: 30 }),
  ]);
};

const seoulVlog: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.black;
  return buildDoc(meta, p.bg, [
    pic('sv', '윈도우 라이트', [0, 0, 1000, 900], 'window-light', { fy: 0.5 }),
    S('sv', '오른쪽 패널', [1000, 0, 600, 900], '#FAF4EA'),
    T('sv', '아이브로우', 'SEOUL VLOG', [1040, 100, 520, 30], 24, { f: F.grotesk, w: 700, c: p.accent, ls: 4 }),
    H('sv', '제목', '서울 골목\n하루 산책', [1032, 148, 560, 248], 86, p.ink, t, { lh: 1.2 }),
    T('sv', '날짜', '12. 21 SAT', [1040, 824, 520, 40], 32, { f: F.bebas, w: 400, c: p.muted, ls: 3 }),
    E('sv', '장식 원', [1424, 420, 110, 110], p.accent),
  ]);
};

const techReview: TemplateBuilder = (meta) => {
  const t = TYPO.bebas;
  return buildDoc(meta, '#0E1A33', [
    pic('tr', '이어폰 사진', [0, 0, 1600, 900], 'buds', { fy: 0.5 }),
    S('tr', '오버레이', [0, 0, 1600, 900], '#0E1A33', { o: 0.45 }),
    H('tr', '제목', '이어폰\n끝판왕?', [68, 356, 900, 430], 168, '#FFE14D', t, { lh: 0.95 }),
    T('tr', '부제', '노이즈캔슬링 비교 리뷰', [80, 792, 760, 44], 34, { f: F.sans, w: 700, c: '#FFFFFF' }),
    S('tr', 'VS 배지', [1250, 110, 270, 100], '#E2452F'),
    T('tr', 'VS', 'VS', [1250, 128, 270, 72], 76, { f: F.bebas, w: 400, c: '#FFFFFF', align: 'center' }),
  ]);
};

const runningGuide: TemplateBuilder = (meta) => {
  const p = PAL.lime;
  const t = TYPO.black;
  return buildDoc(meta, p.bg, [
    pic('rg', '러너 사진', [600, 0, 1000, 900], 'run', { fx: 0.4, fy: 0.5 }),
    S('rg', '왼쪽 블록', [0, 0, 640, 900], '#D7FF3F'),
    T('rg', '아이브로우', 'RUNNING GUIDE', [64, 88, 540, 32], 30, { f: F.bebas, w: 400, c: p.ink, ls: 4 }),
    H('rg', '제목', '러닝 초보\n3주 계획', [56, 148, 560, 262], 88, p.ink, t, { lh: 1.2 }),
    T('rg', '부제', '매일 20분이면 충분', [64, 700, 540, 40], 30, { f: F.sans, w: 700, c: p.ink }),
    T('rg', '크루', 'GANGNAM RUN CLUB', [64, 820, 540, 28], 22, { f: F.bebas, w: 400, c: p.ink, ls: 4 }),
  ]);
};

const bookSummary: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#1F2E22', [
    pic('bk', '책 사진', [0, 0, 860, 900], 'books', { fy: 0.45 }),
    S('bk', '오른쪽 패널', [860, 0, 740, 900], '#1F2E22'),
    T('bk', '아이브로우', 'BOOK SUMMARY', [910, 100, 620, 30], 24, { f: F.grotesk, w: 600, c: '#E9D98C', ls: 4 }),
    H('bk', '제목', '읽고\n정리하는 법', [902, 150, 640, 262], 92, '#F2F1E3', t, { lh: 1.2 }),
    T('bk', '부제', '한 달 4권 북노트', [910, 470, 600, 40], 30, { f: F.sans, w: 500, c: '#A9BFA0' }),
    ...pill('bk', '30분 요약', [910, 616, 300, 84], '#E9D98C', '#1F2E22', t, { size: 30 }),
  ]);
};

const cookingEp: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#1A0C06', [
    pic('ck', '파스타 사진', [0, 0, 1600, 900], 'pasta', { fy: 0.5 }),
    S('ck', '하단 어두운 띠', [0, 588, 1600, 312], '#1A0C06', { o: 0.86 }),
    E('ck', 'EP 배지', [64, 64, 144, 144], '#E2452F'),
    T('ck', 'EP', 'EP.7', [64, 104, 144, 62], 46, { f: F.bebas, w: 400, c: '#FFFFFF', align: 'center' }),
    T('ck', '코너 라벨', 'MORNING KITCHEN · 매주 금요일', [920, 74, 616, 34], 25, { f: F.sans, w: 700, c: '#FFFFFF', align: 'right' }),
    T('ck', '아이브로우', 'TRUFFLE PASTA RECIPE', [72, 620, 760, 30], 26, { f: F.bebas, w: 400, c: '#FFD166', ls: 6 }),
    H('ck', '제목', '집에서 만드는\n트러플 파스타', [64, 660, 1080, 200], 84, '#FFFFFF', t, { lh: 1.18 }),
    ...pill('ck', '8분 완성', [1290, 706, 250, 76], '#FFD166', '#1A0C06', t, { size: 30 }),
  ]);
};

const moneyTalk: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#FAF5E9', [
    pic('mt', '모눈 그래픽', [0, 0, 1600, 900], 'grid-paper', { fy: 0.5 }),
    T('mt', '아이브로우', 'MONEY TALK — EP.8', [72, 70, 660, 34], 24, { f: F.grotesk, w: 700, c: '#16264F', ls: 4 }),
    H('mt', '제목', '월급의 30%를\n남기는 법', [64, 110, 780, 420], 98, '#16264F', t, { lh: 1.22 }),
    S('mt', '하단 띠', [0, 560, 1600, 340], '#16264F'),
    T('mt', '부제', '재테크 초보를 위한 5가지 습관', [80, 604, 960, 46], 34, { f: F.sans, w: 700, c: '#FFE14D' }),
    T('mt', '숫자', '30%', [1060, 580, 460, 270], 220, { f: F.bebas, w: 400, c: '#FFFFFF', align: 'right', lh: 0.95 }),
  ]);
};

const exhibitionVlog: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#111111', [
    pic('ev', '조각 사진', [0, 0, 1600, 900], 'sculpture', { fy: 0.4 }),
    S('ev', '오버레이', [0, 0, 1600, 900], '#111111', { o: 0.22 }),
    S('ev', '하단 띠', [0, 620, 1600, 280], '#111111', { o: 0.8 }),
    T('ev', '아이브로우', 'ART VLOG', [72, 80, 520, 32], 24, { f: F.grotesk, w: 600, c: '#FFFFFF', ls: 5 }),
    H('ev', '제목', '이번 주 전시,\n세 곳만 골랐다', [64, 646, 1280, 214], 80, '#FFFFFF', t, { lh: 1.22 }),
    T('ev', '장소', 'GALLERY NIGHT · 서울시 강남구', [880, 832, 640, 34], 26, { f: F.sans, w: 500, c: '#DDDDDD', align: 'right' }),
  ]);
};

const qnaPop: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#2146D8', [
    pic('qp', '체크 팝', [0, 0, 1600, 900], 'checker-pop', { fy: 0.5 }),
    S('qp', '흰 패널', [72, 72, 1456, 756], '#FFFFFF', { o: 0.93, r: 24 }),
    H('qp', 'Q&A', 'Q&A', [96, 112, 720, 320], 260, '#1E46D6', TYPO.bebas, { lh: 0.9 }),
    H('qp', '제목', '다들 묻는\n세 가지 질문', [852, 150, 620, 264], 82, '#161616', t, { lh: 1.25 }),
    ...pill('qp', '답변 영상', [860, 560, 300, 84], '#1E46D6', '#FFFFFF', t, { size: 30 }),
    E('qp', '장식 원', [636, 606, 126, 126], '#FFB38A'),
  ]);
};

export const BUILDERS: Record<string, TemplateBuilder> = {
  'cafe-review-thumb': cafeReview,
  'design-tip-thumb': designTip,
  'seoul-vlog-thumb': seoulVlog,
  'tech-review-thumb': techReview,
  'running-beginner-thumb': runningGuide,
  'book-summary-thumb': bookSummary,
  'cooking-episode-thumb': cookingEp,
  'money-talk-thumb': moneyTalk,
  'exhibition-vlog-thumb': exhibitionVlog,
  'qna-pop-thumb': qnaPop,
};
