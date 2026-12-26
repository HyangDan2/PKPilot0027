import { E, F, H, PAL, S, T, TYPO, buildDoc, pill, pic, rule } from './kit';
import type { TemplateBuilder } from '../types';
import type { FontKey, Layer } from '../../domain/schema';

/** 메뉴/가격표 (4:5 · 1080×1350) — 10 menu & price-list layouts. */

interface RowOpts {
  x?: number;
  w?: number;
  size?: number;
  nameFont?: FontKey;
  nameWeight?: 400 | 500 | 600 | 700 | 800;
  descColor?: string;
  color: string;
}

/** One menu row: name on the left, price right-aligned, optional description line. */
function itemRow(pre: string, i: number, name: string, price: string, y: number, desc: string | undefined, o: RowOpts): Layer[] {
  const x = o.x ?? 72;
  const w = o.w ?? 936;
  const size = o.size ?? 32;
  const layers: Layer[] = [
    T(`${pre}_n${i}`, `메뉴 ${name}`, name, [x, y, w - 210, size + 12], size, {
      f: o.nameFont ?? F.sans,
      w: o.nameWeight ?? 700,
      c: o.color,
    }),
    T(`${pre}_p${i}`, `가격 ${name}`, price, [x + w - 230, y, 230, size + 12], size, {
      f: F.sans,
      w: 700,
      c: o.color,
      align: 'right',
    }),
  ];
  if (desc) {
    layers.push(
      T(`${pre}_d${i}`, `${name} 설명`, desc, [x, y + size + 10, w - 160, 30], 22, {
        f: F.sans,
        w: 500,
        c: o.descColor ?? o.color,
      }),
    );
  }
  return layers;
}

const brewDrinkMenu: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.gowun;
  const left: Array<[string, string]> = [
    ['에스프레소', '₩4,500'],
    ['아메리카노', '₩4,800'],
    ['카페 라떼', '₩5,500'],
    ['바닐라 라떼', '₩6,000'],
    ['플랫 화이트', '₩5,800'],
  ];
  const right: Array<[string, string]> = [
    ['콜드브루', '₩5,500'],
    ['오트 라떼', '₩6,300'],
    ['말차 라떼', '₩6,500'],
    ['밀크티', '₩5,800'],
    ['수제 청 에이드', '₩6,800'],
  ];
  return buildDoc(meta, p.bg, [
    pic('bdm', '라떼 사진', [0, 0, 1080, 380], 'brew', { fy: 0.45 }),
    S('bdm', '하단 종이', [0, 380, 1080, 970], p.bg),
    T('bdm', '아이브로우', 'MORNING BREW — DRINK MENU', [72, 420, 660, 26], 21, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('bdm', '제목', '음료 메뉴', [64, 452, 620, 88], 70, p.ink, t),
    rule('bdm', '구분선 1', [72, 548, 936, 3], p.ink),
    ...left.flatMap(([name, price], i) => itemRow('bdm', i, name, price, 580 + i * 92, undefined, { x: 72, w: 440, size: 30, color: p.ink })),
    ...right.flatMap(([name, price], i) => itemRow('bdm', i + 10, name, price, 580 + i * 92, undefined, { x: 568, w: 440, size: 30, color: p.ink })),
    rule('bdm', '구분선 2', [72, 1076, 936, 2], p.alt),
    T('bdm', '참고', '샷 추가 +500 · 오트 밀크 +700 · 서울시 강남구', [72, 1098, 920, 30], 24, { f: F.sans, w: 500, c: p.muted }),
    ...pill('bdm', '시그니처 세트 ₩9,800', [72, 1186, 330, 66], p.accent, p.on, t, { size: 23 }),
    T('bdm', '영업시간', 'OPEN 08:00 – 21:00', [560, 1206, 448, 28], 22, { f: F.grotesk, w: 600, c: p.muted, ls: 2, align: 'right' }),
  ]);
};

const bistroSera: TemplateBuilder = (meta) => {
  const t = TYPO.editorial;
  const rows: Array<[string, string, string]> = [
    ['아뮤즈 부이용', '₩12,000', '제철 채소 벨루테 · 허브 오일'],
    ['부라타 샐러드', '₩18,000', '토마토 · 바질 · 발사믹'],
    ['트러플 크림 파스타', '₩21,000', '생면 · 블랙 트러플 · 파르미지아노'],
    ['한우 채끝 스테이크', '₩38,000', '구운 채소 · 레드와인 소스'],
    ['티라미수', '₩9,000', '마스카포네 · 에스프레소'],
  ];
  const ink = '#F4E9D8';
  const gold = '#C9A26B';
  const dim = '#B8A68C';
  return buildDoc(meta, '#15110E', [
    pic('bds', '파스타 사진', [0, 0, 1080, 400], 'pasta', { fy: 0.5 }),
    T('bds', '아이브로우', 'BISTRO SERA — DINNER COURSE', [72, 444, 720, 26], 21, { f: F.grotesk, w: 600, c: gold, ls: 4 }),
    H('bds', '제목', '저녁 메뉴', [64, 478, 640, 90], 70, ink, t),
    rule('bds', '구분선 1', [72, 580, 936, 2], '#5A4A38'),
    ...rows.flatMap(([name, price, desc], i) => itemRow('bds', i, name, price, 610 + i * 118, desc, { size: 32, nameFont: F.nserif, color: ink, descColor: dim })),
    rule('bds', '구분선 2', [72, 1208, 936, 2], '#5A4A38'),
    T('bds', '참고', '코스 3종 ₩58,000 · 서울시 강남구 · 17:30 – 22:00', [72, 1228, 936, 30], 23, { f: F.gowun, w: 500, c: dim }),
  ]);
};

const panAndCo: TemplateBuilder = (meta) => {
  const t = TYPO.modern;
  const items: Array<[string, string]> = [
    ['소금빵', '₩3,200'],
    ['크루아상', '₩3,800'],
    ['바게트', '₩5,000'],
    ['치아바타', '₩4,200'],
    ['시나몬 롤', '₩4,500'],
    ['레몬 타르트', '₩5,800'],
  ];
  const ink = '#2B1D14';
  return buildDoc(meta, '#FFF8EF', [
    pic('pnc', '웜 메시', [0, 0, 1080, 340], 'mesh-warm', { fy: 0.5 }),
    S('pnc', '하단 종이', [0, 340, 1080, 1010], '#FFF8EF'),
    T('pnc', '아이브로우', 'PAN & CO — BAKERY PRICE', [72, 378, 660, 26], 21, { f: F.grotesk, w: 600, c: '#C8553D', ls: 4 }),
    H('pnc', '제목', '빵 가격표', [64, 410, 620, 88], 70, ink, t),
    ...items.flatMap(([name, price], i) => {
      const y = 528 + i * 84;
      return [...itemRow('pnc', i, name, price, y, undefined, { size: 32, color: ink }), ...(i < items.length - 1 ? [rule('pnc', `구분선 ${i}`, [72, y + 66, 936, 2], '#EAD9C3')] : [])];
    }),
    S('pnc', '세트 박스', [72, 1060, 936, 122], '#FFE3D3', { r: 18 }),
    T('pnc', '세트 라벨', '추천 세트', [100, 1080, 220, 36], 26, { f: F.sans, w: 700, c: '#3A1E14' }),
    T('pnc', '세트 구성', '소금빵 2 + 크루아상 1 + 아메리카노 2', [100, 1128, 580, 32], 24, { f: F.sans, w: 500, c: '#8A5A48' }),
    T('pnc', '세트 가격', '₩ 12,000', [700, 1088, 280, 56], 46, { f: F.sans, w: 800, c: '#C4563A', align: 'right' }),
    T('pnc', '참고', '매일 오전 8시 첫 굽기 · 서울시 강남구 판앤코 베이커리', [72, 1218, 936, 30], 23, { f: F.sans, w: 500, c: '#7C5E49' }),
  ]);
};

const haruSushi: TemplateBuilder = (meta) => {
  const p = PAL.ivory;
  const t = TYPO.editorial;
  const rows: Array<[string, string, string]> = [
    ['런치 오마카세 · 12점', '₩58,000', '계절 생선 · 차완무시 · 된장국'],
    ['디너 오마카세 · 18점', '₩110,000', '오늘의 추천 6점 포함'],
    ['특선 오마카세 · 22점', '₩150,000', '성게 · 참다랑어 대뱃살 · 캐비어'],
    ['사케 페어링', '₩45,000', '준마이 3종'],
  ];
  return buildDoc(meta, '#F7F3EA', [
    pic('hrs', '붓결 그래픽', [0, 0, 1080, 300], 'ink-brush', { fy: 0.5 }),
    T('hrs', '아이브로우', '하루 스시 — OMAKASE', [72, 336, 660, 26], 21, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('hrs', '제목', '오마카세', [64, 368, 640, 88], 70, p.ink, t),
    T('hrs', '위치', '스시야 하루 · 서울시 강남구', [72, 462, 640, 30], 24, { f: F.sans, w: 500, c: p.muted }),
    rule('hrs', '구분선 1', [72, 518, 936, 3], p.ink),
    ...rows.flatMap(([name, price, desc], i) => itemRow('hrs', i, name, price, 550 + i * 118, desc, { size: 31, nameFont: F.nserif, color: p.ink, descColor: p.muted })),
    rule('hrs', '구분선 2', [72, 1034, 936, 2], p.alt),
    T('hrs', '예약 안내', '2부제 · 예약 필수 · 18:00 / 20:30', [72, 1056, 660, 32], 25, { f: F.sans, w: 600, c: p.ink }),
    T('hrs', '참고', '서울시 강남구 스시야 하루 · 정원 8석', [72, 1104, 900, 30], 23, { f: F.sans, w: 500, c: p.muted }),
    ...pill('hrs', '예약 문의', [72, 1190, 250, 66], p.ink, p.bg, t, { size: 24 }),
    T('hrs', '전화', '02-555-0188', [560, 1210, 448, 28], 22, { f: F.grotesk, w: 600, c: p.muted, align: 'right' }),
  ]);
};

const gardenBrunch: TemplateBuilder = (meta) => {
  const p = PAL.sage;
  const t = TYPO.gowun;
  const rows: Array<[string, string, string]> = [
    ['아보카도 토스트', '₩14,000', '사워도우 · 수란 · 칠리 플레이크'],
    ['에그 베네딕트', '₩16,000', '홀랜다이즈 · 햄 · 잉글리시 머핀'],
    ['리코타 팬케이크', '₩15,000', '메이플 시럽 · 버터'],
    ['그린 샐러드 볼', '₩13,000', '케일 · 퀴노아 · 레몬 드레싱'],
    ['트러플 머시룸 수프', '₩11,000', '사워크림 · 허브 오일'],
  ];
  return buildDoc(meta, p.bg, [
    pic('gdb', '세이지 메시', [0, 0, 1080, 320], 'mesh-sage', { fy: 0.5 }),
    S('gdb', '하단 종이', [0, 320, 1080, 1030], p.bg),
    T('gdb', '아이브로우', 'GARDEN — BRUNCH MENU', [72, 356, 660, 26], 21, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('gdb', '제목', '브런치 메뉴', [64, 388, 720, 88], 70, p.ink, t),
    rule('gdb', '구분선 1', [72, 484, 936, 3], p.ink),
    ...rows.flatMap(([name, price, desc], i) => itemRow('gdb', i, name, price, 506 + i * 108, desc, { size: 31, nameFont: F.gowun, color: p.ink, descColor: p.muted })),
    rule('gdb', '구분선 2', [72, 1042, 936, 2], p.alt),
    T('gdb', '음료', '음료 추가: 아메리카노 +3,000 · 오렌지 주스 +4,000', [72, 1064, 920, 30], 24, { f: F.sans, w: 500, c: p.muted }),
    ...pill('gdb', '브런치 세트 ₩19,000', [72, 1140, 330, 66], p.accent, p.on, t, { size: 24 }),
    T('gdb', '영업시간', 'SAT–SUN 10:00 – 15:00 · 서울시 강남구', [500, 1160, 508, 28], 22, { f: F.sans, w: 500, c: p.muted, align: 'right' }),
  ]);
};

const draftRoom: TemplateBuilder = (meta) => {
  const t = TYPO.bebas;
  const ink = '#F5F5F2';
  const dim = '#A6A6A1';
  const rows: Array<[string, string, string]> = [
    ['강남 페일에일', '₩8,000', 'APA · 5.8% · 시트러스 홉'],
    ['드래프트 라거', '₩7,000', 'LAGER · 4.8% · 깔끔한 탄산'],
    ['흑맥주 스타우트', '₩8,500', 'STOUT · 6.4% · 커피 향'],
    ['밀맥주 바이젠', '₩8,000', 'WEIZEN · 5.2% · 바나나 노트'],
    ['더블 IPA', '₩9,500', 'DIPA · 8.1% · 자몽 · 솔잎'],
    ['무알콜 시트러스', '₩6,500', 'NA · 0.0% · 자몽 에일'],
  ];
  return buildDoc(meta, '#141414', [
    pic('dtr', '하프톤 그래픽', [0, 0, 1080, 330], 'halftone', { fy: 0.5 }),
    T('dtr', '아이브로우', 'DRAFT ROOM — TAP LIST', [72, 72, 640, 30], 24, { f: F.grotesk, w: 700, c: '#141414', ls: 4 }),
    S('dtr', '하단 패널', [0, 330, 1080, 1020], '#141414'),
    H('dtr', '제목', 'TAP LIST', [60, 356, 760, 156], 140, ink, t, { ls: 2 }),
    T('dtr', '부제', '수제맥주 6종 · 서울시 강남구 드래프트룸', [72, 516, 920, 32], 26, { f: F.sans, w: 500, c: dim }),
    rule('dtr', '구분선 1', [72, 570, 936, 2], '#333333'),
    ...rows.flatMap(([name, price, desc], i) => itemRow('dtr', i, name, price, 594 + i * 106, desc, { size: 31, color: ink, descColor: dim })),
    rule('dtr', '구분선 2', [72, 1240, 936, 2], '#333333'),
    T('dtr', '참고', '피처(1.5L) +18,000 · 감자튀김 ₩7,000', [72, 1258, 936, 30], 23, { f: F.sans, w: 500, c: dim }),
  ]);
};

const mignonDessert: TemplateBuilder = (meta) => {
  const t = TYPO.playfair;
  const ink = '#3A1E2B';
  const rows: Array<[string, string]> = [
    ['딸기 쇼트케이크', '₩8,500'],
    ['바스크 치즈케이크', '₩8,000'],
    ['피스타치오 마카롱', '₩3,200'],
    ['바닐라 크렘 브륄레', '₩7,500'],
    ['초코 퐁당', '₩9,000'],
    ['레몬 커드 타르트', '₩8,000'],
  ];
  return buildDoc(meta, '#FFF9FB', [
    pic('mgn', '아이리스 메시', [0, 0, 1080, 330], 'mesh-iris', { fy: 0.5 }),
    S('mgn', '하단 종이', [0, 330, 1080, 1020], '#FFF9FB'),
    T('mgn', '아이브로우', 'MIGNON — DESSERT MENU', [72, 366, 660, 26], 21, { f: F.grotesk, w: 600, c: '#B05A7A', ls: 4 }),
    H('mgn', '제목', 'Dessert', [60, 394, 680, 114], 96, ink, t),
    T('mgn', '부제', '디저트 메뉴 · 서울시 강남구', [72, 512, 620, 32], 26, { f: F.sans, w: 500, c: '#7A5348' }),
    rule('mgn', '구분선 1', [72, 566, 936, 2], '#E8CBD6'),
    ...rows.flatMap(([name, price], i) => itemRow('mgn', i, name, price, 582 + i * 100, undefined, { size: 31, nameFont: F.gowun, nameWeight: 700, color: ink })),
    ...pill('mgn', '2층 티 세트 ₩24,000', [72, 1204, 330, 66], '#B05A7A', '#FFFFFF', t, { size: 23 }),
    T('mgn', '매장', 'MIGNON PÂTISSERIE · 강남', [480, 1224, 528, 28], 22, { f: F.grotesk, w: 600, c: '#7A5348', align: 'right' }),
  ]);
};

const picnicCatering: TemplateBuilder = (meta) => {
  const t = TYPO.modern;
  const ink = '#2E2418';
  const accent = '#3E5C4B';
  const rows: Array<[string, string, string]> = [
    ['A. 피크닉 박스', '₩ 25,000', '샌드위치 2 · 과일 컵 · 쿠키 · 음료 2'],
    ['B. 브런치 보드', '₩ 38,000', '치즈 · 크래커 · 계절 과일 · 샴페인 1잔'],
    ['C. 파티 플래터', '₩ 62,000', '4인용 · 카나페 · 롤 · 와인 1병'],
  ];
  return buildDoc(meta, '#F2EADB', [
    pic('pcc', '모눈 그래픽', [0, 0, 1080, 300], 'grid-paper', { fy: 0.5 }),
    S('pcc', '하단 종이', [0, 300, 1080, 1050], '#F2EADB'),
    T('pcc', '아이브로우', 'PICNIC CATERING — PACKAGE', [72, 334, 680, 26], 21, { f: F.grotesk, w: 700, c: accent, ls: 4 }),
    H('pcc', '제목', '케이터링 가격표', [62, 366, 800, 90], 68, ink, t),
    T('pcc', '표 라벨 1', '패키지', [72, 488, 300, 26], 22, { f: F.sans, w: 600, c: '#75634C' }),
    T('pcc', '표 라벨 2', '가격', [760, 488, 248, 26], 22, { f: F.sans, w: 600, c: '#75634C', align: 'right' }),
    rule('pcc', '표 머리 선', [72, 524, 936, 3], ink),
    ...rows.flatMap(([name, price, desc], i) => {
      const y = 548 + i * 124;
      return [
        ...itemRow('pcc', i, name, price, y, desc, { size: 32, color: ink, descColor: '#75634C' }),
        rule('pcc', `행 구분 ${i}`, [72, y + 104, 936, 2], '#D6C5A8'),
      ];
    }),
    S('pcc', '안내 박스', [72, 944, 936, 152], accent, { r: 18 }),
    T('pcc', '혜택', '4인 이상 주문 시 배달 무료', [104, 968, 760, 38], 28, { f: F.sans, w: 700, c: '#F2EADB' }),
    T('pcc', '예약', '서울시 강남구 케이터링 키친 · 24시간 전 예약', [104, 1024, 860, 32], 24, { f: F.sans, w: 500, c: '#D6C5A8' }),
    ...pill('pcc', '견적 문의', [72, 1154, 260, 68], ink, '#F2EADB', t, { size: 24 }),
    T('pcc', '부가세', 'VAT 별도', [780, 1174, 228, 28], 22, { f: F.sans, w: 500, c: '#75634C', align: 'right' }),
  ]);
};

const chaiTea: TemplateBuilder = (meta) => {
  const t = TYPO.gowun;
  const ink = '#F2F1E3';
  const dim = '#A9BFA0';
  const gold = '#E9D98C';
  const rows: Array<[string, string, string]> = [
    ['마살라 차이', '₩6,500', '아삼 홍차 · 향신료 · 우유'],
    ['얼그레이', '₩5,800', '실론 · 베르가못'],
    ['제주 녹차', '₩6,000', '서설 · 구수한 잎차'],
    ['루이보스 오렌지', '₩6,200', '남아공 · 무카페인'],
    ['캐모마일 블렌드', '₩6,000', '허브 · 숙면'],
    ['대추 생강차', '₩6,800', '국산 대추 · 생강 · 꿀'],
  ];
  return buildDoc(meta, '#1E2A20', [
    pic('cht', '리스 그래픽', [0, 0, 1080, 320], 'riso', { fy: 0.5 }),
    S('cht', '하단 패널', [0, 320, 1080, 1030], '#1E2A20'),
    T('cht', '아이브로우', 'CHAI TEA HOUSE — TEA LIST', [72, 354, 680, 26], 21, { f: F.grotesk, w: 600, c: gold, ls: 4 }),
    H('cht', '제목', '차 메뉴', [64, 386, 620, 88], 70, ink, t),
    rule('cht', '구분선 1', [72, 484, 936, 2], '#42583F'),
    ...rows.flatMap(([name, price, desc], i) => itemRow('cht', i, name, price, 508 + i * 104, desc, { size: 31, nameFont: F.gowun, color: ink, descColor: dim })),
    rule('cht', '구분선 2', [72, 1134, 936, 2], '#42583F'),
    T('cht', '참고', '포트 서비스 +2,000 · 서울시 강남구 차이 티하우스', [72, 1154, 920, 30], 24, { f: F.sans, w: 500, c: dim }),
    ...pill('cht', '티 세트 ₩12,500', [72, 1210, 290, 66], gold, '#1E2A20', t, { size: 24 }),
  ]);
};

const weeklyLunch: TemplateBuilder = (meta) => {
  const t = TYPO.modern;
  const ink = '#16202B';
  const accent = '#1F6F8B';
  const days: Array<[string, string, string]> = [
    ['월', '소고기 미역국 정식', '잡채 · 계란말이'],
    ['화', '치킨 데리야끼 덮밥', '미소국 · 샐러드'],
    ['수', '해물 짬뽕밥', '단무지 · 군만두'],
    ['목', '돈카츠 정식', '양배추 샐러드 · 된장국'],
    ['금', '버섯 크림 파스타', '브레드 · 수프'],
  ];
  return buildDoc(meta, '#F4F6F8', [
    pic('wkl', '작업실 사진', [0, 0, 1080, 300], 'desk', { fy: 0.5 }),
    S('wkl', '하단 종이', [0, 300, 1080, 1050], '#F4F6F8'),
    T('wkl', '아이브로우', 'WEEKLY LUNCH — 12. 21 – 12. 25', [72, 334, 720, 26], 21, { f: F.grotesk, w: 600, c: accent, ls: 4 }),
    H('wkl', '제목', '점심 주간 메뉴', [64, 366, 800, 88], 68, ink, t),
    ...days.flatMap(([day, menu, side], i) => {
      const y = 490 + i * 126;
      return [
        E('wkl', `${day} 배지`, [72, y, 64, 64], accent),
        T('wkl', `${day} 요일`, day, [72, y + 12, 64, 40], 34, { f: F.sans, w: 800, c: '#FFFFFF', align: 'center' }),
        T('wkl', `${day} 메뉴`, menu, [168, y - 2, 640, 46], 32, { f: F.sans, w: 700, c: ink }),
        T('wkl', `${day} 반찬`, side, [168, y + 50, 720, 32], 23, { f: F.sans, w: 500, c: '#46647A' }),
        rule('wkl', `${day} 구분선`, [168, y + 100, 840, 2], '#D6E5EE'),
      ];
    }),
    T('wkl', '가격', '한 끼 8,500원 · 서울시 강남구 구내식당', [72, 1170, 920, 32], 25, { f: F.sans, w: 600, c: ink }),
    T('wkl', '시간', '11:30 – 13:30', [640, 1220, 368, 28], 22, { f: F.grotesk, w: 600, c: '#46647A', align: 'right' }),
  ]);
};

export const BUILDERS: Record<string, TemplateBuilder> = {
  'brew-drink-menu': brewDrinkMenu,
  'bistro-sera-dinner-menu': bistroSera,
  'pan-and-co-bakery-menu': panAndCo,
  'haru-sushi-omakase-menu': haruSushi,
  'garden-brunch-menu': gardenBrunch,
  'draft-room-beer-menu': draftRoom,
  'mignon-dessert-menu': mignonDessert,
  'picnic-catering-price': picnicCatering,
  'chai-tea-house-menu': chaiTea,
  'weekly-lunch-menu': weeklyLunch,
};
