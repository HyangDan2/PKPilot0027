import { Bd, E, F, H, PAL, S, T, TYPO, buildDoc, pill, pic, rule, frame } from './kit';
import type { TemplateBuilder } from '../types';

/** SNS 카드 (1:1 · 1080×1080) — 8 new curated layouts on top of the 4 R1.0 cards. */

const aura: TemplateBuilder = (meta) => {
  const p = PAL.ivory;
  const t = TYPO.editorial;
  return buildDoc(meta, p.bg, [
    rule('a', '상단 선', [72, 86, 60, 4], p.accent),
    T('a', '에디션', 'NO. 07 — WINTER EDITION', [72, 104, 440, 30], 21, { f: F.grotesk, w: 600, c: p.muted, ls: 4 }),
    H('a', '제목', '겨울의\n잔향', [64, 176, 500, 300], 132, p.ink, t, { lh: 1.06 }),
    Bd('a', '부제', 'AURA Eau de Parfum · 40ml\n서울시 강남구 플래그십 스토어', [72, 508, 440, 90], 27, p.muted, t, { lh: 1.55 }),
    rule('a', '구분선', [72, 640, 44, 4], p.accent),
    Bd('a', '설명', '오렌지 블로섬과 시더우드가\n남기는 조용한 밤의 잔향.', [72, 672, 430, 90], 26, p.ink, t, { lh: 1.55 }),
    ...pill('a', '향 알아보기', [72, 852, 280, 72], p.ink, p.bg, t, { size: 26 }),
    T('a', '가격', '₩ 128,000', [72, 956, 320, 44], 30, { f: F.sans, w: 700, c: p.ink }),
    pic('a', '세럼 사진', [540, 0, 540, 1080], 'serum', { fx: 0.5, fy: 0.45 }),
  ]);
};

const coffeeQuote: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.gowun;
  return buildDoc(meta, p.bg, [
    pic('q', '라떼 사진', [0, 0, 1080, 620], 'brew', { fy: 0.45 }),
    S('q', '하단 종이', [0, 620, 1080, 460], p.bg),
    T('q', '아이브로우', 'MORNING NOTE — 10:00 AM', [72, 664, 620, 28], 21, { f: F.grotesk, w: 600, c: p.muted, ls: 4 }),
    H('q', '인용문', '“천천히 내린 커피는\n식어도 괜찮아요.”', [66, 706, 950, 196], 62, p.ink, t, { lh: 1.36 }),
    Bd('q', '부제', '오전 열 시, 창가 자리에서\n오늘의 첫 잔을 함께해요.', [72, 924, 600, 90], 28, p.muted, t, { lh: 1.5 }),
    ...pill('q', 'MORNING BREW · 강남', [756, 956, 256, 56], p.accent, p.on, t, { size: 21 }),
  ]);
};

const run5k: TemplateBuilder = (meta) => {
  const p = PAL.lime;
  const t = TYPO.black;
  return buildDoc(meta, p.bg, [
    S('r', '사진 블록', [540, 0, 540, 1080], '#1D1D1D'),
    pic('r', '러너 사진', [576, 60, 504, 960], 'run', { fx: 0.35, fy: 0.5 }),
    T('r', '아이브로우', 'GANGNAM RUN CLUB · 2027', [64, 72, 540, 34], 30, { f: F.bebas, w: 400, c: p.ink, ls: 3 }),
    T('r', '숫자 5K', '5K', [44, 112, 520, 420], 420, { f: F.bebas, w: 400, c: p.ink, lh: 0.92 }),
    H('r', '제목', '겨울 아침\n러닝 크루', [68, 548, 480, 186], 84, p.ink, t, { lh: 1.12 }),
    Bd('r', '설명', '매주 토요일 오전 7시\n한강 공원 5km · 페이스 메이커 동행', [72, 760, 452, 84], 24, p.ink, t, { lh: 1.55 }),
    ...pill('r', '지금 합류하기', [72, 876, 300, 72], p.ink, p.bg, t, { size: 26 }),
    T('r', '하단 라벨', 'SEOUL · GANGNAM · FREE ENTRY', [72, 1000, 460, 28], 20, { f: F.bebas, w: 400, c: p.ink, ls: 4 }),
  ]);
};

const fleur: TemplateBuilder = (meta) => {
  const p = PAL.sage;
  const t = TYPO.gowun;
  return buildDoc(meta, p.bg, [
    frame('f', '가는 프레임', [48, 48, 984, 984], p.ink, 2),
    pic('f', '꽃 사진', [88, 88, 904, 560], 'bloom', { fy: 0.42 }),
    H('f', '제목', '꽃을 담는 시간', [84, 682, 820, 84], 68, p.ink, t, { lh: 1.15 }),
    Bd('f', '부제', 'FLEUR 원데이 플라워 클래스 · 12. 20 (일) 오후 2시', [86, 782, 900, 40], 27, p.muted, t),
    rule('f', '구분선', [88, 842, 40, 3], p.accent),
    Bd('f', '설명', '계절의 꽃으로 작은 바구니를 만듭니다.\n서울시 강남구 FLEUR 아틀리에 · 6인 소수 정원', [88, 870, 900, 90], 25, p.muted, t, { lh: 1.6 }),
    ...pill('f', '예약하기 · 7만 원', [88, 984, 288, 58], p.accent, p.on, t, { size: 24 }),
    E('f', '장식 원', [920, 700, 44, 44], p.accent),
  ]);
};

const cinema: TemplateBuilder = (meta) => {
  const p = PAL.purple;
  const t = TYPO.bebas;
  return buildDoc(meta, p.bg, [
    pic('c', '오로라 배경', [0, 0, 1080, 1080], 'aurora-ribbon'),
    S('c', '어두운 오버레이', [0, 0, 1080, 1080], '#08080F', { o: 0.5 }),
    T('c', '아이브로우', 'MIDNIGHT CINEMA · SEOUL', [72, 84, 700, 30], 24, { f: F.grotesk, w: 600, c: '#F4EEFF', ls: 5 }),
    H('c', '제목', 'MIDNIGHT\nCINEMA', [60, 176, 960, 350], 190, '#FFFFFF', t, { lh: 0.95 }),
    rule('c', '구분선', [72, 566, 120, 4], p.accent),
    T('c', '상영작', '심야 상영 — 달 아래의 두 사람', [72, 604, 860, 62], 46, { f: F.black, w: 400, c: '#FFFFFF' }),
    T('c', '일시 장소', '12. 31 (금) 23:30 · 서울시 강남구 시네마 하우스', [72, 690, 900, 40], 26, { f: F.sans, w: 500, c: '#D9D2E8' }),
    ...pill('c', '예매하기', [72, 878, 260, 72], p.accent, p.on, t, { size: 26 }),
    T('c', '안내', '₩ 15,000 · 2시간 8분 · 15세 이상 관람가', [72, 984, 640, 32], 23, { f: F.sans, w: 500, c: p.muted }),
  ]);
};

const sunpress: TemplateBuilder = (meta) => {
  const p = PAL.cobalt;
  const t = TYPO.black;
  return buildDoc(meta, p.bg, [
    pic('s', '시트러스 팝 배경', [0, 0, 1080, 1080], 'citrus-pop'),
    E('s', '원형 스티커', [76, 176, 572, 572], '#FFFFFF'),
    H('s', '제목', 'SUNPRESS\n오렌지 100%', [110, 290, 504, 220], 64, '#1E46D6', t, { lh: 1.22, align: 'center' }),
    T('s', '부제', '착즙한 그대로, 무설탕\n시즌 한정 신제품', [110, 544, 504, 84], 28, { f: F.sans, w: 600, c: '#1E46D6', align: 'center', lh: 1.45 }),
    E('s', '가격 배지', [796, 68, 220, 220], '#FFB38A'),
    T('s', '배지 라벨', 'NEW', [796, 108, 220, 30], 26, { f: F.grotesk, w: 700, c: '#161616', align: 'center', ls: 4 }),
    T('s', '가격', '₩4,800', [796, 148, 220, 56], 42, { f: F.black, w: 400, c: '#161616', align: 'center' }),
    ...pill('s', '지금 맛보기', [80, 900, 300, 72], '#161616', '#FFFFFF', t, { size: 26 }),
    T('s', '브랜드', 'SUNPRESS JUICE BAR · 강남', [420, 922, 580, 30], 22, { f: F.grotesk, w: 600, c: '#161616', align: 'right', ls: 1 }),
  ]);
};

const drawingRoom: TemplateBuilder = (meta) => {
  const p = PAL.ivory;
  const t = TYPO.modern;
  return buildDoc(meta, p.bg, [
    T('d', '마스트헤드', 'DRAWING ROOM', [72, 78, 600, 54], 44, { f: F.grotesk, w: 700, c: p.ink, ls: 3 }),
    T('d', '호수', 'CLASS 04', [846, 92, 194, 30], 22, { f: F.grotesk, w: 600, c: p.muted, align: 'right', ls: 2 }),
    rule('d', '마스트헤드 선', [72, 150, 936, 3], p.ink),
    pic('d', '작업실 사진', [72, 190, 936, 440], 'desk', { fx: 0.5, fy: 0.5 }),
    H('d', '제목', '선 하나로 시작하는\n드로잉 클래스', [72, 672, 640, 154], 64, p.ink, t, { lh: 1.22 }),
    rule('d', '구분선', [72, 848, 60, 4], p.accent),
    Bd('d', '왼쪽 설명', '기초 선 연습부터\n정물 스케치까지,\n4주 완성 커리큘럼', [72, 878, 360, 124], 26, p.muted, t, { lh: 1.55 }),
    H('d', '일정', '매주 수요일\n저녁 7시 · 8명 정원', [496, 878, 430, 88], 30, p.ink, t, { lh: 1.4 }),
    Bd('d', '장소', '서울시 강남구 드로잉룸 스튜디오\n수강료 24만 원 · 재료 포함', [496, 978, 500, 72], 24, p.muted, t, { lh: 1.5 }),
  ]);
};

const weekendMarket: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.gowun;
  return buildDoc(meta, p.bg, [
    pic('w', '리스 아트', [0, 0, 1080, 620], 'riso', { fy: 0.5 }),
    S('w', '제목 판', [56, 356, 700, 234], p.bg, { o: 0.94 }),
    T('w', '아이브로우', 'WEEKEND MARKET — VOL.12', [92, 380, 620, 28], 21, { f: F.grotesk, w: 600, c: p.muted, ls: 4 }),
    H('w', '제목', '강남 주말\n마켓', [88, 414, 560, 150], 70, p.ink, t, { lh: 1.12 }),
    S('w', '하단 종이', [0, 620, 1080, 460], p.bg),
    T('w', '일시 라벨', '일시', [72, 700, 150, 30], 24, { f: F.sans, w: 600, c: p.muted }),
    T('w', '일시 값', '12. 27 (토) – 12. 28 (일)', [236, 694, 760, 42], 32, { f: F.sans, w: 700, c: p.ink }),
    rule('w', '구분선 1', [72, 760, 936, 2], p.alt),
    T('w', '시간 라벨', '시간', [72, 786, 150, 30], 24, { f: F.sans, w: 600, c: p.muted }),
    T('w', '시간 값', '오전 11시 – 오후 6시', [236, 780, 760, 42], 32, { f: F.sans, w: 700, c: p.ink }),
    rule('w', '구분선 2', [72, 846, 936, 2], p.alt),
    T('w', '장소 라벨', '장소', [72, 872, 150, 30], 24, { f: F.sans, w: 600, c: p.muted }),
    T('w', '장소 값', '서울시 강남구 마켓 광장 일대', [236, 866, 760, 42], 32, { f: F.sans, w: 700, c: p.ink }),
    ...pill('w', '셀러 라인업 보기', [72, 964, 300, 64], p.accent, p.on, t, { size: 23 }),
    Bd('w', '안내', '핸드메이드 소품 · 빈티지 · 스트리트 푸드', [404, 980, 606, 32], 24, p.muted, t, { align: 'right' }),
  ]);
};

export const BUILDERS: Record<string, TemplateBuilder> = {
  'aura-fragrance-sns': aura,
  'ten-am-coffee-quote': coffeeQuote,
  'gangnam-run-5k': run5k,
  'fleur-workshop-sns': fleur,
  'midnight-cinema-sns': cinema,
  'sunpress-juice-sns': sunpress,
  'drawing-room-class': drawingRoom,
  'gangnam-weekend-market': weekendMarket,
};
