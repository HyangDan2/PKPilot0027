import { Bd, E, F, H, PAL, S, T, TYPO, buildDoc, frame, note, pic, rule, stamp } from './kit';
import type { TemplateBuilder } from '../types';

/** 상품·브랜드 광고 (4:5 · 1080×1350) — 8 new magazine-style product ads. */

const lumiere: TemplateBuilder = (meta) => {
  const p = PAL.ivory;
  const t = TYPO.editorial;
  return buildDoc(meta, p.bg, [
    T('lu', '마스트헤드', 'LUMIÈRE', [72, 62, 440, 50], 40, { f: F.playfair, w: 700, c: p.ink, ls: 4 }),
    T('lu', '호수', 'BEAUTY ISSUE 12', [640, 80, 368, 26], 21, { f: F.grotesk, w: 600, c: p.muted, ls: 3, align: 'right' }),
    rule('lu', '마스트헤드 선', [72, 132, 936, 2], p.ink),
    pic('lu', '세럼 사진', [72, 176, 936, 700], 'serum', { fy: 0.4 }),
    H('lu', '제목', '겨울 아침의\n첫 방울', [72, 912, 720, 184], 80, p.ink, t, { lh: 1.2 }),
    rule('lu', '구분선', [72, 1118, 60, 4], p.accent),
    Bd('lu', '본문 1', '히알루론산과 판테놀을 담아\n건조한 계절에도 윤기를 지켜요.', [72, 1146, 440, 82], 25, p.muted, t, { lh: 1.55 }),
    Bd('lu', '본문 2', '30ml · 서울시 강남구\nLUMIÈRE 뷰티 랩', [560, 1146, 448, 82], 25, p.muted, t, { lh: 1.55 }),
    ...note('lu', '구매하기 · ₩48,000', [72, 1248, 330, 64], p.accent, t, { size: 24 }),
  ]);
};

const noirChocolate: TemplateBuilder = (meta) => {
  const t = TYPO.playfair;
  return buildDoc(meta, '#15100C', [
    pic('nc', '다크 초콜릿 사진', [0, 0, 1080, 1350], 'cacao', { fy: 0.4 }),
    S('nc', '어두운 오버레이', [0, 0, 1080, 1350], '#0E0A07', { o: 0.38 }),
    frame('nc', '골드 프레임', [40, 40, 1000, 1270], '#D9B46A', 2),
    T('nc', '브랜드', 'CACAO LAB', [72, 108, 520, 42], 34, { f: F.playfair, w: 700, c: '#E2C384', ls: 6 }),
    T('nc', '원산지', 'SINGLE ORIGIN · 68%', [620, 116, 388, 26], 21, { f: F.grotesk, w: 600, c: '#E2C384', ls: 3, align: 'right' }),
    H('nc', '제목', 'NOIR\n68%', [62, 808, 720, 330], 186, '#F6E7C8', t, { lh: 1 }),
    rule('nc', '골드 선', [72, 1160, 50, 3], '#D9B46A'),
    Bd('nc', '설명', '다크 초콜릿의 쌉싸름한 여운\n서울시 강남구 카카오 랩', [72, 1180, 700, 84], 25, '#E8D5A8', t, { lh: 1.5 }),
    T('nc', '가격', '₩ 12,000', [760, 1220, 248, 44], 30, { f: F.playfair, w: 700, c: '#F6E7C8', align: 'right' }),
  ]);
};

const emberCandle: TemplateBuilder = (meta) => {
  const p = PAL.peach;
  const t = TYPO.gowun;
  return buildDoc(meta, p.bg, [
    pic('ec', '캔들 사진', [0, 0, 1080, 820], 'candle', { fy: 0.4 }),
    S('ec', '하단 블록', [0, 820, 1080, 530], p.bg),
    T('ec', '아이브로우', 'EMBER CANDLE — WINTER', [72, 872, 620, 28], 22, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('ec', '제목', '겨울 방 안의\n온도', [64, 910, 740, 174], 86, p.ink, t, { lh: 1.2 }),
    Bd('ec', '노트', 'TOP 베르가못 · MIDDLE 시나몬 · BASE 앰버', [72, 1104, 920, 36], 26, p.muted, t),
    rule('ec', '구분선', [72, 1158, 936, 2], p.alt),
    Bd('ec', '정보', '200g · 약 45시간 연소 · 서울시 강남구 쇼룸', [72, 1180, 900, 34], 24, p.muted, t),
    ...note('ec', '선물 포장으로 주문', [72, 1244, 340, 64], p.accent, t, { size: 23 }),
    T('ec', '가격', '₩ 36,000', [780, 1260, 228, 40], 30, { f: F.sans, w: 700, c: p.ink, align: 'right' }),
  ]);
};

const strideSneaker: TemplateBuilder = (meta) => {
  const p = PAL.sunrise;
  const t = TYPO.bebas;
  return buildDoc(meta, p.bg, [
    pic('st', '스니커즈 사진', [60, 170, 960, 620], 'sneaker', { fy: 0.45, rot: -4 }),
    T('st', '아이브로우', 'STRIDE 03 — LIMITED DROP', [64, 62, 620, 30], 28, { f: F.bebas, w: 400, c: p.ink, ls: 3 }),
    H('st', '제목', 'STRIDE\n03', [52, 744, 700, 420], 206, p.ink, t, { lh: 0.95 }),
    E('st', '가격 배지', [800, 760, 210, 210], '#23140F'),
    T('st', '가격', '₩189K', [800, 838, 210, 46], 36, { f: F.black, w: 400, c: '#FFE08A', align: 'center' }),
    Bd('st', '일시 장소', '드롭: 12. 28 (일) 오전 10시\n서울시 강남구 러닝 스토어', [72, 1168, 640, 80], 26, p.ink, t, { lh: 1.5 }),
    ...note('st', '알림 받기', [72, 1262, 280, 60], p.ink, t, { size: 24 }),
  ]);
};

const pulseEarbuds: TemplateBuilder = (meta) => {
  const p = PAL.navy;
  const t = TYPO.modern;
  return buildDoc(meta, p.bg, [
    T('pe', '아이브로우', 'PULSE AIR · WIRELESS', [72, 58, 600, 28], 22, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    T('pe', '브랜드', 'NOVA AUDIO', [760, 58, 248, 26], 21, { f: F.grotesk, w: 600, c: p.muted, ls: 3, align: 'right' }),
    pic('pe', '이어폰 사진', [0, 118, 1080, 566], 'buds', { fy: 0.5 }),
    H('pe', '제목', '소음을 지우는\n한 쌍', [64, 726, 760, 184], 84, p.ink, t, { lh: 1.2 }),
    rule('pe', '구분선', [72, 928, 60, 4], p.accent),
    T('pe', '스펙 1', '액티브 노이즈 캔슬링 · 최대 -42dB', [72, 956, 900, 36], 26, { f: F.sans, w: 500, c: p.muted }),
    T('pe', '스펙 2', '배터리 36시간 · 10분 충전으로 5시간', [72, 1002, 900, 36], 26, { f: F.sans, w: 500, c: p.muted }),
    T('pe', '스펙 3', '무게 4.8g · IPX5 방수 · 서울시 강남구 쇼룸', [72, 1048, 900, 36], 26, { f: F.sans, w: 500, c: p.muted }),
    ...note('pe', '사전 예약하기', [72, 1200, 300, 72], p.accent, t, { size: 25 }),
    T('pe', '가격', '₩ 159,000', [780, 1218, 228, 42], 30, { f: F.sans, w: 700, c: p.ink, align: 'right' }),
  ]);
};

const auroraPerfume: TemplateBuilder = (meta) => {
  const t = TYPO.playfair;
  const ink = '#F4EFE2';
  const gold = '#D8B677';
  const soft = '#B9CFC4';
  return buildDoc(meta, '#0B2A24', [
    pic('ap', '퍼퓸 사진 프레임', [300, 120, 480, 600], 'aurora', { fy: 0.45 }),
    frame('ap', '골드 프레임', [282, 102, 516, 636], gold, 2),
    T('ap', '아이브로우', 'AURORA CAMPAIGN — 02', [90, 76, 900, 28], 21, { f: F.grotesk, w: 600, c: gold, align: 'center', ls: 6 }),
    T('ap', '제목', 'AURORA', [90, 786, 900, 122], 106, { f: F.playfair, w: 700, c: ink, align: 'center', ls: 14 }),
    T('ap', '타입', 'EAU DE PARFUM', [90, 912, 900, 30], 22, { f: F.grotesk, w: 600, c: gold, align: 'center', ls: 10 }),
    rule('ap', '구분선', [500, 956, 80, 3], gold),
    T('ap', '노트', 'TOP 만다린 · MID 아이리스 · BASE 앰버', [90, 978, 900, 38], 25, { f: F.gowun, w: 500, c: '#EFE9DA', align: 'center' }),
    ...stamp('ap', '100ml · 구매하기', [400, 1064, 280, 64], gold, t, { size: 23, font: F.gowun }),
    T('ap', '가격', '₩ 168,000', [90, 1152, 900, 40], 30, { f: F.sans, w: 700, c: ink, align: 'center' }),
    T('ap', '매장', '서울시 강남구 플래그십 스토어', [90, 1238, 900, 30], 22, { f: F.sans, w: 500, c: soft, align: 'center' }),
  ]);
};

const roasteryBlend: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.modern;
  const notes: Array<[string, string, string, number]> = [
    ['01', '다크 초콜릿', '묵직하고 달콤한', 72],
    ['02', '구운 아몬드', '고소한 마무리', 392],
    ['03', '오렌지 필', '산뜻한 잔향', 712],
  ];
  return buildDoc(meta, p.bg, [
    pic('rb', '원두 사진', [0, 0, 1080, 560], 'brew', { fy: 0.45 }),
    S('rb', '하단 종이', [0, 560, 1080, 790], p.bg),
    T('rb', '아이브로우', 'MORNING BREW ROASTERY', [72, 612, 640, 28], 22, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('rb', '제목', '겨울 블렌드', [64, 648, 720, 102], 82, p.ink, t),
    T('rb', '스펙', 'DARK ROAST · 200g', [72, 762, 600, 28], 22, { f: F.grotesk, w: 600, c: p.muted, ls: 3 }),
    rule('rb', '구분선 1', [72, 812, 936, 2], p.alt),
    ...notes.flatMap(([no, title, desc, x]) => [
      T('rb', `노트 번호 ${no}`, no, [x, 840, 60, 30], 22, { f: F.grotesk, w: 700, c: p.accent, ls: 2 }),
      T('rb', `노트 ${no}`, title, [x, 874, 296, 40], 30, { f: F.sans, w: 700, c: p.ink }),
      T('rb', `노트 설명 ${no}`, desc, [x, 920, 296, 34], 23, { f: F.sans, w: 500, c: p.muted }),
    ]),
    rule('rb', '구분선 2', [72, 968, 936, 2], p.alt),
    Bd('rb', '레시피', '홈카페 추천 레시피: 원두 15g · 물 240ml · 92℃', [72, 992, 920, 36], 25, p.muted, t),
    ...note('rb', '정기 구독 시작', [72, 1230, 320, 68], p.accent, t, { size: 24 }),
    T('rb', '가격', '₩ 18,000', [780, 1248, 228, 40], 28, { f: F.sans, w: 700, c: p.ink, align: 'right' }),
  ]);
};

const nacreSuncare: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#E7F1F6', [
    pic('na', '하프톤 그래픽', [0, 0, 1080, 1350], 'halftone', { fy: 0.5 }),
    S('na', '흰 패널', [72, 96, 560, 900], '#FFFFFF', { o: 0.95 }),
    pic('na', '세럼 사진', [112, 140, 480, 480], 'serum', { fy: 0.5 }),
    T('na', '아이브로우', 'NACRE — DAILY SUN CARE', [112, 646, 480, 26], 21, { f: F.grotesk, w: 700, c: '#2D7FF9', ls: 3 }),
    H('na', '제목', '가볍게 바르는\n하루의 차단', [108, 682, 500, 152], 58, '#102434', t, { lh: 1.22 }),
    T('na', '스펙', 'SPF 50+ PA++++ · 50ml', [112, 846, 480, 32], 26, { f: F.sans, w: 600, c: '#102434' }),
    ...note('na', '지금 확인하기', [112, 912, 248, 60], '#2D7FF9', t, { size: 23 }),
    S('na', 'SPF 판', [616, 1016, 400, 108], '#FFFFFF', { o: 0.94 }),
    T('na', 'SPF', 'SPF 50+', [616, 1032, 400, 88], 78, { f: F.bebas, w: 400, c: '#102434', align: 'center', ls: 2 }),
    T('na', '매장', '서울시 강남구 뷰티 랩', [616, 1148, 400, 30], 22, { f: F.sans, w: 600, c: '#102434', align: 'right' }),
  ]);
};

export const BUILDERS: Record<string, TemplateBuilder> = {
  'lumiere-serum-ad': lumiere,
  'noir-68-chocolate-ad': noirChocolate,
  'ember-candle-ad': emberCandle,
  'stride-03-sneaker-ad': strideSneaker,
  'pulse-air-earbuds-ad': pulseEarbuds,
  'aurora-edp-perfume-ad': auroraPerfume,
  'roastery-blend-ad': roasteryBlend,
  'nacre-suncare-ad': nacreSuncare,
};
