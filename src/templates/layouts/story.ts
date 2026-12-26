import { Bd, E, F, H, PAL, S, T, TYPO, buildDoc, frame, pill, pic, rule } from './kit';
import type { TemplateBuilder } from '../types';

/** 스토리/릴스 (9:16 · 1080×1920) — 12 new vertical layouts. */

const auraStory: TemplateBuilder = (meta) => {
  const p = PAL.purple;
  const t = TYPO.editorial;
  return buildDoc(meta, p.bg, [
    pic('as', '오로라 소프트', [0, 0, 1080, 1920], 'aurora-soft', { fy: 0.42 }),
    S('as', '하단 어두운 띠', [0, 1180, 1080, 740], '#0B0716', { o: 0.58 }),
    T('as', '아이브로우', 'AURA — NEW EAU DE PARFUM', [80, 1236, 720, 30], 24, { f: F.grotesk, w: 600, c: '#D9CFF2', ls: 5 }),
    H('as', '제목', '겨울의 잔향을\n피우다', [72, 1286, 920, 268], 116, '#FFFFFF', t, { lh: 1.12 }),
    Bd('as', '설명', '오렌지 블로섬 · 시더우드 · 앰버\n40ml · 서울시 강남구 플래그십', [80, 1568, 860, 94], 30, '#D9CFF2', t, { lh: 1.55 }),
    ...pill('as', '지금 만나보기', [80, 1692, 320, 80], p.accent, p.on, t, { size: 27 }),
    T('as', '스와이프', 'SWIPE UP', [720, 1724, 280, 28], 22, { f: F.grotesk, w: 600, c: '#B4A6CE', ls: 4, align: 'right' }),
  ]);
};

const brewStory: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.gowun;
  return buildDoc(meta, p.bg, [
    pic('bs', '라떼 사진', [0, 0, 1080, 1140], 'brew', { fy: 0.45 }),
    S('bs', '하단 종이', [0, 1140, 1080, 780], p.bg),
    rule('bs', '구분선', [80, 1210, 60, 4], p.accent),
    T('bs', '아이브로우', 'GRAND OPEN — 12. 27 SAT', [80, 1236, 660, 30], 24, { f: F.grotesk, w: 600, c: p.muted, ls: 4 }),
    H('bs', '제목', 'MORNING BREW\n강남점 오픈', [72, 1286, 940, 244], 88, p.ink, t, { lh: 1.2 }),
    Bd('bs', '설명', '오전 8시 – 오후 9시\n서울시 강남구 브루 스트리트 12', [80, 1556, 820, 94], 30, p.muted, t, { lh: 1.55 }),
    ...pill('bs', '오픈 기념 아메리카노 50%', [80, 1716, 520, 84], p.accent, p.on, t, { size: 27 }),
    T('bs', '하단 라벨', 'FIRST 100 CUPS', [720, 1740, 280, 26], 21, { f: F.grotesk, w: 600, c: p.muted, ls: 3, align: 'right' }),
  ]);
};

const flashSale: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#161616', [
    pic('fs', '체크 팝', [0, 0, 1080, 1000], 'checker-pop', { fy: 0.35 }),
    S('fs', '하단 블록', [0, 1000, 1080, 920], '#161616'),
    T('fs', '숫자 48', '48', [52, 1020, 640, 460], 460, { f: F.bebas, w: 400, c: '#FFE14D', lh: 0.9 }),
    T('fs', 'HOURS', 'HOURS', [64, 1476, 520, 104], 98, { f: F.bebas, w: 400, c: '#FFE14D', ls: 2 }),
    E('fs', '할인 배지', [812, 1050, 204, 204], '#FFB38A'),
    T('fs', '할인율', '-50%', [812, 1122, 204, 60], 50, { f: F.black, w: 400, c: '#161616', align: 'center' }),
    H('fs', '제목', '플래시 세일\n지금 시작합니다', [64, 1612, 880, 176], 66, '#FFFFFF', t, { lh: 1.22 }),
    ...pill('fs', '스토어에서 보기', [64, 1800, 300, 72], '#FFFFFF', '#161616', t, { size: 25 }),
  ]);
};

const liveJazz: TemplateBuilder = (meta) => {
  const t = TYPO.bebas;
  return buildDoc(meta, '#0E0E14', [
    pic('lj', '색소폰 사진', [0, 0, 1080, 1300], 'jazz', { fy: 0.4 }),
    S('lj', '하단 블록', [0, 1300, 1080, 620], '#0E0E14'),
    rule('lj', '구분선', [72, 1368, 80, 5], '#FFB24D'),
    T('lj', '아이브로우', 'LIVE AT GANGNAM — WINTER SERIES', [72, 1394, 820, 28], 23, { f: F.grotesk, w: 600, c: '#D9A3BC', ls: 4 }),
    H('lj', '제목', 'WINTER\nJAZZ NIGHT', [60, 1438, 950, 290], 148, '#FFFFFF', t, { lh: 0.98 }),
    T('lj', '일시 장소', '12. 24 (토) 오후 8시 · 서울시 강남구 라이브 홀', [72, 1732, 920, 36], 26, { f: F.sans, w: 500, c: '#D9A3BC' }),
    ...pill('lj', '티켓 예매', [72, 1800, 260, 72], '#FFB24D', '#5B1F3A', t, { size: 26 }),
  ]);
};

const bloomStory: TemplateBuilder = (meta) => {
  const p = PAL.ivory;
  const t = TYPO.gowun;
  return buildDoc(meta, p.bg, [
    frame('bl', '가는 프레임', [40, 120, 1000, 1500], p.ink, 2),
    pic('bl', '에메랄드 리프', [80, 160, 920, 980], 'emerald-leaf', { fy: 0.42 }),
    H('bl', '제목', '꽃을 다루는\n세 시간', [84, 1176, 720, 228], 94, p.ink, t, { lh: 1.2 }),
    Bd('bl', '설명', 'BLOOM 원데이 클래스 · 12. 28 (일) 오후 2시\n서울시 강남구 블룸 스튜디오 · 4인 소수 정원', [84, 1430, 880, 94], 27, p.muted, t, { lh: 1.55 }),
    ...pill('bl', '신청하기 · 8만 원', [84, 1660, 320, 76], p.accent, p.on, t, { size: 26 }),
    T('bl', '라벨', 'ONE-DAY FLOWER CLASS', [640, 1686, 360, 26], 21, { f: F.grotesk, w: 600, c: p.muted, ls: 3, align: 'right' }),
  ]);
};

const routineStory: TemplateBuilder = (meta) => {
  const p = PAL.mint;
  const t = TYPO.modern;
  const steps: Array<[string, string, string, number]> = [
    ['01', '클렌징', '미지근한 물로 부드럽게 씻어냅니다.', 1262],
    ['02', '세럼', '3방울, 얼굴 중심에서 바깥으로 펴 발라요.', 1422],
    ['03', '크림', '수분을 가둬 주는 마무리 한 겹.', 1582],
  ];
  return buildDoc(meta, p.bg, [
    pic('rt', '세럼 사진', [0, 0, 1080, 900], 'serum', { fy: 0.4 }),
    T('rt', '아이브로우', 'SKINCARE ROUTINE — 3 STEPS', [72, 950, 600, 28], 23, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('rt', '제목', '매일 저녁\n3 STEP 루틴', [64, 992, 820, 200], 84, p.ink, t, { lh: 1.18 }),
    rule('rt', '구분선 1', [72, 1240, 936, 2], p.alt),
    ...steps.flatMap(([no, name, desc, y], i) => [
      rule(`rt`, `구분선 ${i + 2}`, [72, y - 22, 936, 2], p.alt),
      T('rt', `번호 ${no}`, no, [72, y, 110, 66], 54, { f: F.bebas, w: 400, c: p.accent, lh: 1 }),
      T('rt', `스텝 ${no}`, name, [196, y - 2, 420, 62], 46, { f: F.sans, w: 800, c: p.ink }),
      T('rt', `설명 ${no}`, desc, [196, y + 64, 780, 36], 26, { f: F.sans, w: 500, c: p.muted }),
    ]),
    ...pill('rt', '풀 루틴 보기', [72, 1770, 300, 72], p.ink, p.bg, t, { size: 25 }),
  ]);
};

const winterTrip: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#082B3C', [
    pic('wt', '일출 그래픽', [0, 0, 1080, 1920], 'sunrise', { fy: 0.5 }),
    S('wt', '하단 어두운 띠', [0, 1380, 1080, 540], '#082B3C', { o: 0.6 }),
    T('wt', '아이브로우', 'WINTER TRIP 2027', [72, 1450, 600, 30], 24, { f: F.grotesk, w: 600, c: '#EAF6F8', ls: 5 }),
    H('wt', '제목', '해가 뜨는\n곳으로', [62, 1500, 900, 252], 104, '#FFFFFF', t, { lh: 1.16 }),
    T('wt', '일정', '12. 30 – 1. 2 · 3박 4일 · 서울시 강남구 출발', [72, 1776, 920, 36], 27, { f: F.sans, w: 500, c: '#D8EEF2' }),
    ...pill('wt', '일정 보기', [72, 1838, 240, 64], '#4FD1C5', '#082B3C', t, { size: 24 }),
  ]);
};

const sentenceStory: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.editorial;
  return buildDoc(meta, p.bg, [
    T('ss', '아이브로우', 'TODAY’S SENTENCE — VOL. 221', [72, 140, 700, 28], 22, { f: F.grotesk, w: 600, c: p.muted, ls: 4 }),
    rule('ss', '구분선', [72, 192, 60, 4], p.accent),
    H('ss', '인용문', '“책을 읽는 사람은\n혼자서도 많은 사람과\n함께 있다.”', [66, 262, 948, 520], 86, p.ink, t, { lh: 1.44 }),
    Bd('ss', '출처', '— 오늘의 문장, 사토 렌의 독서 노트', [72, 846, 760, 40], 28, p.muted, t),
    ...pill('ss', '문장 저장하기', [72, 1050, 280, 64], p.ink, p.bg, t, { size: 24 }),
    pic('ss', '책 사진', [0, 1240, 1080, 680], 'books', { fy: 0.5 }),
  ]);
};

const newMenuStory: TemplateBuilder = (meta) => {
  const p = PAL.blush;
  const t = TYPO.modern;
  return buildDoc(meta, p.bg, [
    pic('nm', '파스타 사진', [0, 0, 1080, 980], 'pasta', { fy: 0.5 }),
    ...pill('nm', 'NEW', [72, 72, 128, 54], p.accent, p.on, t, { size: 24 }),
    H('nm', '제목', '겨울 신메뉴', [72, 1024, 700, 88], 74, p.ink, t),
    T('nm', '매장', 'BISTRO SERA · 서울시 강남구', [72, 1118, 640, 34], 26, { f: F.sans, w: 500, c: p.muted }),
    rule('nm', '구분선 1', [72, 1180, 936, 2], p.alt),
    T('nm', '메뉴 1', '트러플 크림 파스타', [72, 1206, 680, 50], 34, { f: F.sans, w: 700, c: p.ink }),
    T('nm', '가격 1', '₩ 21,000', [760, 1206, 248, 50], 34, { f: F.sans, w: 700, c: p.ink, align: 'right' }),
    T('nm', '설명 1', '생면 · 블랙 트러플 · 파르미지아노', [72, 1262, 800, 32], 23, { f: F.sans, w: 500, c: p.muted }),
    rule('nm', '구분선 2', [72, 1318, 936, 2], p.alt),
    T('nm', '메뉴 2', '단호박 리조또', [72, 1344, 680, 50], 34, { f: F.sans, w: 700, c: p.ink }),
    T('nm', '가격 2', '₩ 18,000', [760, 1344, 248, 50], 34, { f: F.sans, w: 700, c: p.ink, align: 'right' }),
    T('nm', '설명 2', '단호박 퓨레 · 그레이티드 치즈', [72, 1400, 800, 32], 23, { f: F.sans, w: 500, c: p.muted }),
    ...pill('nm', '예약하기', [72, 1700, 280, 72], p.accent, p.on, t, { size: 25 }),
    T('nm', '영업시간', 'DINNER 17:30 – 22:00', [540, 1722, 468, 28], 22, { f: F.grotesk, w: 600, c: p.muted, ls: 2, align: 'right' }),
  ]);
};

const challengeStory: TemplateBuilder = (meta) => {
  const p = PAL.lime;
  const t = TYPO.black;
  return buildDoc(meta, p.bg, [
    S('ch', '사진 블록', [540, 0, 540, 1920], '#1D1D1D'),
    pic('ch', '러너 사진', [540, 240, 540, 1200], 'run', { fx: 0.4, fy: 0.5 }),
    T('ch', '아이브로우', '30-DAY CHALLENGE', [64, 120, 480, 30], 30, { f: F.bebas, w: 400, c: p.ink, ls: 4 }),
    T('ch', '숫자 30', '30', [40, 210, 520, 440], 440, { f: F.bebas, w: 400, c: p.ink, lh: 0.9 }),
    T('ch', 'DAYS', 'DAYS', [64, 656, 460, 104], 100, { f: F.bebas, w: 400, c: p.ink, ls: 2 }),
    H('ch', '제목', '매일 3km\n걷고 뛰기', [64, 820, 460, 184], 78, p.ink, t, { lh: 1.18 }),
    Bd('ch', '설명', '완주하면 한정 메달과\n리커버리 키트 증정', [68, 1040, 440, 90], 27, p.ink, t, { lh: 1.55 }),
    ...pill('ch', '신청하기', [64, 1560, 280, 76], p.ink, '#D7FF3F', t, { size: 26 }),
    T('ch', '크루', 'GANGNAM RUN CLUB', [64, 1680, 460, 28], 22, { f: F.bebas, w: 400, c: p.ink, ls: 4 }),
    S('ch', '하단 블록', [540, 1560, 540, 360], '#12140D'),
    T('ch', '시작일', '2027. 01. 01\nSTART', [580, 1620, 460, 160], 74, { f: F.bebas, w: 400, c: '#D7FF3F', lh: 1.06, ls: 2 }),
  ]);
};

const galleryNight: TemplateBuilder = (meta) => {
  const t = TYPO.editorial;
  return buildDoc(meta, '#111111', [
    pic('gn', '스타즈 나이트', [0, 0, 1080, 1420], 'stars-night', { fy: 0.4 }),
    frame('gn', '가는 프레임', [36, 36, 1008, 1348], '#F2F2F0', 2),
    S('gn', '하단 블록', [0, 1420, 1080, 500], '#111111'),
    T('gn', '아이브로우', 'GALLERY NIGHT — SEOUL', [72, 1466, 640, 28], 23, { f: F.grotesk, w: 600, c: '#BBBBBB', ls: 5 }),
    H('gn', '제목', '밤의 조각들', [66, 1510, 820, 112], 92, '#FFFFFF', t),
    T('gn', '일시 장소', '12. 20 (토) 오후 6시 – 10시\n서울시 강남구 갤러리 모루', [72, 1642, 760, 86], 27, { f: F.nserif, w: 400, c: '#DDDDDD', lh: 1.55 }),
    ...pill('gn', 'RSVP', [72, 1782, 240, 68], '#F2F2F0', '#111111', t, { size: 26 }),
  ]);
};

const manifestoStory: TemplateBuilder = (meta) => {
  const p = PAL.ivory;
  const t = TYPO.gowun;
  return buildDoc(meta, p.bg, [
    pic('mf', '잉크 리본', [0, 0, 1080, 760], 'ink-ribbon', { fy: 0.45 }),
    T('mf', '아이브로우', 'BRAND MANIFESTO', [72, 820, 600, 28], 23, { f: F.grotesk, w: 600, c: p.accent, ls: 5 }),
    H('mf', '선언', '우리는\n느리게 만들어도\n오래 남는 것을\n만듭니다.', [66, 880, 948, 520], 86, p.ink, t, { lh: 1.42 }),
    rule('mf', '구분선', [72, 1556, 60, 4], p.accent),
    Bd('mf', '서명', '하루 스튜디오 · 서울시 강남구', [72, 1586, 720, 40], 28, p.muted, t),
    Bd('mf', '덧붙임', '2019년부터 작은 물건을 꾸준히 만듭니다.', [72, 1700, 860, 40], 26, p.muted, t),
  ]);
};

export const BUILDERS: Record<string, TemplateBuilder> = {
  'aura-story-launch': auraStory,
  'brew-story-open': brewStory,
  'flash-sale-48h-story': flashSale,
  'live-at-gangnam-story': liveJazz,
  'bloom-story-class': bloomStory,
  'routine-3step-story': routineStory,
  'winter-trip-story': winterTrip,
  'today-sentence-story': sentenceStory,
  'new-menu-story': newMenuStory,
  'challenge-30-story': challengeStory,
  'gallery-night-story': galleryNight,
  'manifesto-story': manifestoStory,
};
