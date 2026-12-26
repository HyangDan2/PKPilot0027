import { Bd, F, H, PAL, S, T, TYPO, buildDoc, pill, pic, rule } from './kit';
import type { TemplateBuilder } from '../types';

/** 배너 (16:9 · 1600×900) — 8 new banner layouts. */

const novaLaunch: TemplateBuilder = (meta) => {
  const p = PAL.sky;
  const t = TYPO.modern;
  return buildDoc(meta, p.bg, [
    pic('nv', '오빗 테크', [820, 0, 780, 900], 'orbit-tech', { fx: 0.5, fy: 0.5 }),
    T('nv', '아이브로우', 'NOVA 2.0 — NOW LIVE', [80, 148, 640, 30], 24, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('nv', '제목', '디자인이\n가벼워졌다', [68, 196, 760, 256], 106, p.ink, t, { lh: 1.16 }),
    Bd('nv', '설명', '한 줄 요청으로 시작하는 브랜드 디자인 워크벤치.\n이제 오프라인에서도 초안을 만들고 고칠 수 있어요.', [80, 478, 700, 90], 28, p.muted, t, { lh: 1.5 }),
    ...pill('nv', '무료로 시작하기', [80, 640, 320, 80], p.ink, p.bg, t, { size: 27 }),
    T('nv', '주소', 'nova.studio', [440, 664, 320, 34], 24, { f: F.grotesk, w: 600, c: p.muted }),
  ]);
};

const brewSub: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.gowun;
  return buildDoc(meta, p.bg, [
    pic('bsb', '타탄 포레스트', [760, 0, 840, 900], 'tartan-forest', { fx: 0.5, fy: 0.5 }),
    T('bsb', '아이브로우', 'MORNING BREW SUBSCRIPTION', [80, 108, 640, 28], 22, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('bsb', '제목', '매주 아침,\n원두가 문 앞에', [66, 156, 680, 208], 84, p.ink, t, { lh: 1.22 }),
    Bd('bsb', '설명', '첫 달 30% 할인 · 언제든 일시정지\n서울시 강남구 로스터리에서 당일 로스팅', [80, 392, 650, 86], 27, p.muted, t, { lh: 1.5 }),
    ...pill('bsb', '구독 시작하기', [80, 516, 300, 76], p.accent, p.on, t, { size: 26 }),
    T('bsb', '가격', '월 24,000원~', [428, 540, 320, 36], 26, { f: F.sans, w: 700, c: p.ink }),
    rule('bsb', '구분선', [80, 664, 60, 4], p.accent),
    T('bsb', '하단 문구', '20만 잔을 내린 커피의 노하우', [80, 688, 620, 32], 24, { f: F.sans, w: 500, c: p.muted }),
  ]);
};

const vintageSale: TemplateBuilder = (meta) => {
  const t = TYPO.bebas;
  return buildDoc(meta, '#16110D', [
    pic('vs', '포스트마크 잉크', [0, 0, 1600, 900], 'postmark-ink', { fy: 0.5 }),
    S('vs', '어두운 오버레이', [0, 0, 1600, 900], '#120C08', { o: 0.3 }),
    S('vs', '하단 띠', [0, 620, 1600, 280], '#120C08', { o: 0.76 }),
    T('vs', '아이브로우', 'VINTAGE ARCHIVE — SEASON SALE', [80, 80, 820, 30], 24, { f: F.grotesk, w: 600, c: '#F4E9D8', ls: 5 }),
    H('vs', '제목', 'UP TO 50% OFF', [66, 664, 1060, 160], 136, '#F4E9D8', t, { lh: 1 }),
    T('vs', '일시 장소', '12. 26 – 12. 31 · 서울시 강남구 아카이브 스토어', [80, 832, 860, 34], 24, { f: F.sans, w: 500, c: '#D8C8B2' }),
    ...pill('vs', '세일 보기', [1260, 704, 260, 70], '#F4E9D8', '#120C08', t, { size: 25 }),
  ]);
};

const brandTalk: TemplateBuilder = (meta) => {
  const t = TYPO.modern;
  return buildDoc(meta, '#FFFFFF', [
    pic('bt', '모눈 그래픽', [0, 0, 640, 900], 'grid-paper', { fy: 0.5 }),
    T('bt', '아이브로우', 'BRAND TALK — LIVE WEBINAR', [720, 108, 780, 28], 22, { f: F.grotesk, w: 700, c: '#1E3AA8', ls: 4 }),
    H('bt', '제목', '브랜드의\n첫인상을 만드는 법', [712, 156, 830, 204], 74, '#161616', t, { lh: 1.2 }),
    T('bt', '설명', '12. 23 (수) 오후 8시 · 온라인 생중계\n스피커 사토 렌 · 무료 사전 신청', [720, 390, 760, 88], 27, { f: F.sans, w: 500, c: '#544E68', lh: 1.5 }),
    ...pill('bt', '사전 신청하기', [720, 528, 300, 76], '#1E3AA8', '#FFFFFF', t, { size: 25 }),
    rule('bt', '구분선', [720, 678, 60, 4], '#F26A3D'),
    T('bt', '하단 라벨', 'KOREAN DESIGN COUNCIL · GANGNAM', [720, 700, 720, 26], 20, { f: F.grotesk, w: 600, c: '#544E68', ls: 3 }),
  ]);
};

const sunriseTour: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#082B3C', [
    pic('stb', '웜 듄', [0, 0, 1600, 900], 'dunes-warm', { fy: 0.5 }),
    S('stb', '왼쪽 스크림', [0, 0, 860, 900], '#0E1420', { o: 0.46 }),
    T('stb', '아이브로우', 'SUNRISE TOUR — 2027 WINTER', [80, 118, 720, 30], 24, { f: F.grotesk, w: 600, c: '#FFFFFF', ls: 5 }),
    H('stb', '제목', '해 뜨는 섬으로\n3박 4일', [62, 166, 780, 244], 98, '#FFFFFF', t, { lh: 1.16 }),
    T('stb', '출발', '출발 12. 30 · 서울시 강남구 집결', [80, 438, 660, 36], 26, { f: F.sans, w: 500, c: '#D8EEF2' }),
    ...pill('stb', '일정 확인하기', [80, 528, 300, 76], '#4FD1C5', '#082B3C', t, { size: 25 }),
    T('stb', '가격', 'FROM ₩690,000', [420, 552, 360, 36], 30, { f: F.bebas, w: 400, c: '#FFFFFF', ls: 2 }),
  ]);
};

const serumLaunch: TemplateBuilder = (meta) => {
  const p = PAL.ivory;
  const t = TYPO.editorial;
  return buildDoc(meta, p.bg, [
    pic('sl', '마블 아이보리', [1020, 0, 580, 900], 'marble-ivory', { fx: 0.5, fy: 0.5 }),
    T('sl', '아이브로우', 'NEW SKINCARE — LUMIÈRE', [80, 128, 600, 28], 22, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('sl', '제목', '겨울을 지키는\n한 방울', [66, 176, 720, 208], 86, p.ink, t, { lh: 1.22 }),
    Bd('sl', '설명', '보습 세럼 40ml · 서울시 강남구 뷰티 랩\n런칭 기념 첫 구매 20% 할인', [80, 408, 660, 86], 27, p.muted, t, { lh: 1.5 }),
    ...pill('sl', '제품 보기', [80, 548, 260, 74], p.accent, p.on, t, { size: 25 }),
    T('sl', '가격', '₩ 38,400', [380, 568, 300, 38], 28, { f: F.sans, w: 700, c: p.ink }),
  ]);
};

const jazzWeek: TemplateBuilder = (meta) => {
  const t = TYPO.bebas;
  return buildDoc(meta, '#FFE14D', [
    pic('jw', '색소폰 사진', [0, 0, 720, 900], 'jazz', { fy: 0.4 }),
    S('jw', '옐로 블록', [720, 0, 880, 900], '#FFE14D'),
    T('jw', '아이브로우', 'SEOUL JAZZ WEEK 2027', [780, 118, 740, 28], 22, { f: F.grotesk, w: 700, c: '#161616', ls: 4 }),
    H('jw', '제목', 'JAZZ\nWEEK', [768, 160, 780, 258], 150, '#161616', t, { lh: 0.98 }),
    T('jw', '일시 장소', '12. 20 – 12. 26 · 서울시 강남구', [780, 452, 720, 38], 28, { f: F.sans, w: 700, c: '#161616' }),
    ...pill('jw', '티켓 예매', [780, 540, 280, 76], '#161616', '#FFE14D', t, { size: 26 }),
    T('jw', '가격', '1일권 ₩ 44,000', [1090, 562, 320, 36], 26, { f: F.sans, w: 700, c: '#161616' }),
  ]);
};

const designMentoring: TemplateBuilder = (meta) => {
  const p = PAL.navy;
  const t = TYPO.modern;
  return buildDoc(meta, p.bg, [
    pic('dm', '아크 포레스트', [0, 0, 1600, 900], 'arcs-forest', { fy: 0.5 }),
    S('dm', '어두운 오버레이', [0, 0, 1600, 900], '#0E1A33', { o: 0.6 }),
    T('dm', '아이브로우', 'DESIGN MENTORING — 4TH COHORT', [80, 108, 820, 30], 24, { f: F.grotesk, w: 600, c: p.accent, ls: 5 }),
    H('dm', '제목', '8주 동안,\n포트폴리오를 완성합니다', [66, 156, 1120, 224], 84, '#FFFFFF', t, { lh: 1.2 }),
    T('dm', '설명', '매주 화요일 저녁 8시 · 온라인 + 서울시 강남구 오프라인', [80, 410, 960, 36], 27, { f: F.sans, w: 500, c: '#E3E8F2' }),
    ...pill('dm', '지원하기 · 12. 28 마감', [80, 508, 360, 76], p.accent, p.on, t, { size: 25 }),
  ]);
};

export const BUILDERS: Record<string, TemplateBuilder> = {
  'nova-20-launch-banner': novaLaunch,
  'brew-subscription-banner': brewSub,
  'vintage-archive-sale-banner': vintageSale,
  'brand-talk-webinar-banner': brandTalk,
  'sunrise-tour-banner': sunriseTour,
  'serum-launch-banner': serumLaunch,
  'jazz-week-ticket-banner': jazzWeek,
  'design-mentoring-banner': designMentoring,
};
