import { F, H, PAL, S, T, TYPO, buildDoc, note, pic, rule } from './kit';
import type { TemplateBuilder } from '../types';

/** 프레젠테이션 표지 (16:9 · 1600×900) — 8 new cover layouts. */

const annualReport: TemplateBuilder = (meta) => {
  const p = PAL.ocean;
  const t = TYPO.playfair;
  return buildDoc(meta, p.bg, [
    pic('ar', '코발트 웨이브', [0, 0, 1600, 900], 'waves-cobalt', { fy: 0.5 }),
    S('ar', '오버레이', [0, 0, 1600, 900], '#082B3C', { o: 0.35 }),
    T('ar', '아이브로우', 'ANNUAL REPORT 2027', [80, 96, 720, 30], 24, { f: F.grotesk, w: 600, c: p.muted, ls: 5 }),
    H('ar', '제목', 'Next Horizon\nReport', [64, 146, 1120, 290], 136, '#EAF6F8', t, { lh: 1.06 }),
    rule('ar', '구분선', [80, 470, 80, 5], p.accent),
    T('ar', '부제', '2027 연간 리포트 · 서울시 강남구', [80, 500, 880, 38], 28, { f: F.sans, w: 500, c: '#D8EEF2' }),
    T('ar', '기관', 'HD2 RESEARCH', [80, 780, 620, 32], 22, { f: F.grotesk, w: 600, c: p.muted, ls: 4 }),
    T('ar', '호수', 'VOL. 07', [1300, 780, 220, 32], 22, { f: F.grotesk, w: 600, c: p.muted, ls: 3, align: 'right' }),
  ]);
};

const luminaPitch: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  const ink = '#16264F';
  return buildDoc(meta, '#F2EADB', [
    pic('lp', '바우하우스 기하', [900, 0, 700, 900], 'bauhaus', { fy: 0.5 }),
    T('lp', '아이브로우', 'SEED ROUND — 2027', [80, 100, 660, 30], 24, { f: F.grotesk, w: 700, c: '#E2573A', ls: 4 }),
    H('lp', '제목', 'LUMINA\n브랜드 스튜디오', [62, 146, 830, 300], 100, ink, t, { lh: 1.2 }),
    T('lp', '부제', '투자 제안서 · 사토 렌 대표', [80, 476, 720, 38], 28, { f: F.sans, w: 600, c: ink }),
    ...note('lp', '2027. 01', [80, 556, 300, 46], ink, t, { size: 28 }),
    T('lp', '기관', 'LUMINA LABS · 서울시 강남구', [80, 800, 800, 30], 22, { f: F.sans, w: 600, c: ink }),
  ]);
};

const studioPortfolio: TemplateBuilder = (meta) => {
  const t = TYPO.modern;
  return buildDoc(meta, '#C4563A', [
    pic('sp', '스튜디오 사진', [0, 0, 900, 900], 'studio', { fx: 0.5, fy: 0.5 }),
    S('sp', '오른쪽 패널', [900, 0, 700, 900], '#C4563A'),
    T('sp', '아이브로우', 'PORTFOLIO 2027', [960, 120, 600, 30], 24, { f: F.grotesk, w: 600, c: '#FFF6EE', ls: 5 }),
    H('sp', '제목', '형태와\n여백의 기록', [952, 166, 620, 244], 86, '#FFF6EE', t, { lh: 1.2 }),
    T('sp', '부제', '스튜디오 하루 · 서울시 강남구', [960, 438, 600, 36], 26, { f: F.sans, w: 500, c: '#FFD7C6' }),
    T('sp', '범위', '01 — 24', [960, 756, 600, 50], 44, { f: F.bebas, w: 400, c: '#FFF6EE', ls: 3 }),
  ]);
};

const lectureDeck: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#FAF5E9', [
    pic('ld', '모노 그리드', [0, 0, 1600, 900], 'grid-mono', { fy: 0.5 }),
    S('ld', '블루 블록', [80, 80, 640, 740], '#1E3AA8'),
    T('ld', '아이브로우', 'LECTURE 01 — DESIGN', [120, 120, 560, 28], 22, { f: F.grotesk, w: 600, c: '#C4D2FF', ls: 4 }),
    H('ld', '제목', '좋은 디자인의\n기본기', [112, 168, 590, 244], 76, '#FFFFFF', t, { lh: 1.22 }),
    T('ld', '부제', '강의 자료 · 12주 과정', [120, 440, 560, 34], 26, { f: F.sans, w: 500, c: '#C4D2FF' }),
    T('ld', '강사', '사토 렌 · 서울시 강남구', [120, 742, 560, 30], 22, { f: F.sans, w: 600, c: '#C4D2FF' }),
    S('ld', '정보 판', [860, 660, 540, 150], '#FFFFFF', { o: 0.93 }),
    T('ld', '정보', '12 WEEKS · 48 SLIDES', [880, 704, 500, 60], 30, { f: F.grotesk, w: 700, c: '#1B1B1B', align: 'center', ls: 2 }),
  ]);
};

const architectProposal: TemplateBuilder = (meta) => {
  const t = TYPO.nsans;
  const ink = '#EEF5FF';
  const soft = '#C9DCF0';
  const yellow = '#FFE14D';
  return buildDoc(meta, '#0E2B4D', [
    pic('apc', '블루프린트 입면 도면', [0, 0, 1600, 900], 'arch-blueprint', { fy: 0.5 }),
    S('apc', '좌측 스크림', [0, 0, 760, 560], '#0B2039', { o: 0.62 }),
    S('apc', '상단 스크림', [0, 0, 1600, 300], '#0B2039', { o: 0.22 }),
    S('apc', '하단 바', [0, 808, 1600, 92], '#0A1E36', { o: 0.92 }),
    T('apc', '아이브로우', 'ARCHITECTURE PROPOSAL — 2027', [80, 70, 760, 28], 22, { f: F.grotesk, w: 600, c: yellow, ls: 5 }),
    H('apc', '제목', '도시 주거\n제안서', [68, 118, 760, 280], 104, ink, t, { lh: 1.16 }),
    rule('apc', '구분선', [80, 426, 96, 6], yellow),
    T('apc', '부제', '서울시 강남구 도시 주거 제안 — 열두 개 타입 연구', [80, 456, 760, 38], 27, { f: F.sans, w: 500, c: soft }),
    T('apc', '도면 정보', 'DWG. A-101 · ELEVATION / PROPOSAL NO. 07', [80, 742, 640, 30], 21, { f: F.grotesk, w: 500, c: '#9FC0E0', ls: 3 }),
    S('apc', '강조 사각', [1494, 70, 28, 28], yellow),
    T('apc', '기관', 'STUDIO SORA ARCHITECTS · 2027. 03', [80, 838, 760, 28], 22, { f: F.grotesk, w: 600, c: soft, ls: 4 }),
    T('apc', '연도', '2027', [1320, 832, 200, 38], 36, { f: F.bebas, w: 400, c: yellow, align: 'right', ls: 3 }),
  ]);
};

const brandBook: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.black;
  return buildDoc(meta, '#FAF4EA', [
    pic('bb', '브라스 프레임', [900, 0, 700, 900], 'frame-brass', { fy: 0.5 }),
    S('bb', '왼쪽 패널', [0, 0, 900, 900], '#FAF4EA'),
    T('bb', '아이브로우', 'BRAND BOOK — V 2.0', [80, 110, 620, 30], 24, { f: F.grotesk, w: 700, c: p.accent, ls: 5 }),
    H('bb', '제목', '브랜드\n가이드북', [62, 156, 760, 248], 96, p.ink, t, { lh: 1.2 }),
    T('bb', '부제', '로고 · 컬러 · 타이포그래피 규정', [80, 438, 720, 36], 28, { f: F.sans, w: 500, c: p.muted }),
    rule('bb', '구분선', [80, 514, 60, 4], p.accent),
    T('bb', '기관', '하루 스튜디오 · 서울시 강남구', [80, 780, 720, 30], 22, { f: F.sans, w: 600, c: p.muted }),
  ]);
};

const workshopDeck: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#FFE14D', [
    pic('wd', '레트로 스트라이프', [0, 0, 1600, 900], 'stripe-retro', { fy: 0.5 }),
    S('wd', '크림 패널', [640, 90, 890, 720], '#FFFDF5'),
    T('wd', '아이브로우', 'WORKSHOP DECK', [700, 140, 780, 28], 22, { f: F.grotesk, w: 700, c: '#161616', ls: 4 }),
    H('wd', '제목', '브랜드 워크숍\n진행 가이드', [692, 186, 800, 226], 74, '#161616', t, { lh: 1.24 }),
    T('wd', '부제', '12. 27 (토) · 서울시 강남구', [700, 430, 760, 36], 28, { f: F.sans, w: 600, c: '#4A4318' }),
    ...note('wd', '팀 워크숍', [700, 540, 300, 46], '#161616', t, { size: 26 }),
  ]);
};

const aiResearch: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#060B18', [
    pic('air', '네이비 도트', [0, 0, 1600, 900], 'dots-navy', { fy: 0.5 }),
    S('air', '오버레이', [0, 0, 1600, 900], '#060B18', { o: 0.3 }),
    T('air', '아이브로우', 'RESEARCH BRIEF — NO.03', [80, 100, 720, 30], 24, { f: F.grotesk, w: 600, c: '#3CFFB0', ls: 5 }),
    H('air', '제목', 'AI 네이티브\n디자인 도구의 경계', [62, 146, 1240, 250], 90, '#FFFFFF', t, { lh: 1.2 }),
    rule('air', '구분선', [80, 420, 80, 4], '#3CFFB0'),
    T('air', '부제', '2027 리서치 브리프 · 서울시 강남구', [80, 450, 860, 38], 28, { f: F.sans, w: 500, c: '#D8E3F5' }),
    T('air', '기관', 'HD2 LAB RESEARCH', [80, 780, 720, 30], 22, { f: F.grotesk, w: 600, c: '#8FA3C8', ls: 4 }),
  ]);
};

export const BUILDERS: Record<string, TemplateBuilder> = {
  'annual-report-2027-cover': annualReport,
  'lumina-pitch-cover': luminaPitch,
  'studio-portfolio-cover': studioPortfolio,
  'lecture-deck-cover': lectureDeck,
  'architect-proposal-cover': architectProposal,
  'brand-book-cover': brandBook,
  'workshop-deck-cover': workshopDeck,
  'ai-research-cover': aiResearch,
};
