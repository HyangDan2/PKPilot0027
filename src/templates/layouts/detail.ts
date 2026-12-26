import { Bd, E, F, H, PAL, S, T, TYPO, buildDoc, pic, rule, stamp } from './kit';
import type { TemplateBuilder } from '../types';
import type { Layer } from '../../domain/schema';

/** 상품 상세 이미지 (4:5 · 1080×1350) — 10 product-detail blocks. */

const serumHowto: TemplateBuilder = (meta) => {
  const t = TYPO.modern;
  const ink = '#2B1D14';
  const muted = '#7A5348';
  const accent = '#C4563A';
  const steps: Array<[string, string, string]> = [
    ['1', '세안 후 3방울', '손바닥에 덜어 얼굴 전체에 부드럽게 펴 바릅니다.'],
    ['2', '가볍게 두드리기', '손끝으로 두드리며 흡수를 돕습니다.'],
    ['3', '크림으로 마무리', '수분 증발을 막아 주는 한 겹을 더해요.'],
  ];
  return buildDoc(meta, '#FBF6F0', [
    pic('sh', '로즈 아치', [0, 0, 1080, 600], 'arch-rose', { fy: 0.4 }),
    T('sh', '아이브로우', 'HOW TO USE — LUMIÈRE SERUM', [72, 648, 660, 26], 21, { f: F.grotesk, w: 600, c: accent, ls: 4 }),
    H('sh', '제목', '세럼, 이렇게 써요', [62, 682, 940, 88], 66, ink, t),
    ...steps.flatMap(([no, title, desc], i) => {
      const y = 796 + i * 92;
      return [
        E('sh', `스텝 ${no} 배지`, [72, y, 54, 54], accent),
        T('sh', `스텝 ${no} 번호`, no, [72, y + 8, 54, 36], 28, { f: F.sans, w: 800, c: '#FFFFFF', align: 'center' }),
        T('sh', `스텝 ${no} 제목`, title, [148, y - 2, 460, 40], 30, { f: F.sans, w: 700, c: ink }),
        T('sh', `스텝 ${no} 설명`, desc, [148, y + 44, 860, 30], 23, { f: F.sans, w: 500, c: muted }),
      ];
    }),
    S('sh', '가격 바', [72, 1090, 936, 110], '#FFE3D3', { r: 18 }),
    T('sh', '가격', '₩ 48,000', [100, 1114, 380, 52], 40, { f: F.sans, w: 800, c: ink }),
    T('sh', '배송', '무료배송 · 30ml', [520, 1126, 460, 32], 24, { f: F.sans, w: 600, c: muted, align: 'right' }),
    T('sh', '참고', '서울시 강남구 뷰티 랩 · 전성분 표기', [72, 1240, 900, 28], 22, { f: F.sans, w: 500, c: muted }),
  ]);
};

const sneakerSpec: TemplateBuilder = (meta) => {
  const p = PAL.lime;
  const t = TYPO.bebas;
  const cards: Array<[string, string, number, number]> = [
    ['소재', '엔지니어드 메시', 72, 740],
    ['무게', '218g (270mm)', 560, 740],
    ['사이즈', '225 – 290mm', 72, 900],
    ['쿠셔닝', '리바운드 폼 8mm', 560, 900],
  ];
  return buildDoc(meta, p.bg, [
    pic('ss', '스니커즈 사진', [72, 72, 560, 620], 'sneaker', { fy: 0.4 }),
    T('ss', '아이브로우', 'STRIDE 03 — SPEC SHEET', [640, 84, 368, 26], 21, { f: F.grotesk, w: 700, c: p.ink, ls: 3, align: 'right' }),
    T('ss', '번호', '03', [640, 120, 368, 226], 220, { f: F.bebas, w: 400, c: p.ink, align: 'right', lh: 0.95 }),
    T('ss', '이름', 'STRIDE 03', [640, 344, 368, 42], 36, { f: F.bebas, w: 400, c: p.ink, align: 'right', ls: 2 }),
    ...cards.flatMap(([label, value, x, y], i) => [
      S('ss', `스펙 카드 ${i + 1}`, [x, y, 448, 140], '#EAF9A6', { r: 16 }),
      T('ss', `스펙 라벨 ${i + 1}`, label, [x + 28, y + 22, 392, 28], 22, { f: F.sans, w: 600, c: '#414A2A' }),
      T('ss', `스펙 값 ${i + 1}`, value, [x + 28, y + 62, 392, 46], 34, { f: F.sans, w: 700, c: p.ink }),
    ]),
    T('ss', '설명', '발을 감싸는 메시 어퍼와 반응형 폼 쿠셔닝.\n가벼운 일상 러닝부터 인터벌까지.', [72, 1068, 936, 82], 24, { f: F.sans, w: 500, c: p.ink, lh: 1.5 }),
    ...stamp('ss', '사이즈 표 보기', [72, 1210, 300, 68], '#D7FF3F', t, { fill: p.ink, size: 24 }),
    T('ss', '가격', '₩ 189,000', [640, 1226, 368, 46], 34, { f: F.sans, w: 800, c: p.ink, align: 'right' }),
  ]);
};

const cacaoOrigin: TemplateBuilder = (meta) => {
  const t = TYPO.editorial;
  const ink = '#F6E7C8';
  const gold = '#D9B46A';
  const dim = '#B8A68C';
  const rows: Array<[string, string]> = [
    ['카카오 함량', '68% 싱글 오리진'],
    ['원산지', '에콰도르 로스 리오스'],
    ['보관법', '16–20℃ 서늘한 곳'],
    ['중량', '80g · 바 4조각'],
  ];
  return buildDoc(meta, '#17110C', [
    pic('co', '초콜릿 사진', [0, 0, 1080, 700], 'cacao', { fy: 0.4 }),
    S('co', '하단 패널', [0, 700, 1080, 650], '#17110C'),
    T('co', '아이브로우', 'ORIGIN & CACAO', [72, 744, 600, 26], 21, { f: F.grotesk, w: 600, c: gold, ls: 4 }),
    H('co', '제목', '카카오 68%, 한 잔의 원산지', [62, 778, 960, 82], 54, ink, t),
    ...rows.flatMap(([label, value], i) => {
      const y = 890 + i * 64;
      return [
        T('co', `라벨 ${i + 1}`, label, [72, y + 2, 300, 30], 22, { f: F.sans, w: 500, c: dim }),
        T('co', `값 ${i + 1}`, value, [400, y - 2, 608, 38], 27, { f: F.sans, w: 600, c: ink }),
        rule('co', `구분선 ${i + 1}`, [72, y + 44, 936, 2], '#3A2E20'),
      ];
    }),
    T('co', '참고', '서울시 강남구 카카오 랩 · 직접 로스팅한 카카오빈', [72, 1152, 920, 28], 22, { f: F.sans, w: 500, c: dim }),
    ...stamp('co', '구매하기 ₩12,000', [72, 1210, 320, 68], '#17110C', t, { fill: gold, size: 24 }),
  ]);
};

const candleNotes: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.gowun;
  const notes: Array<[string, string, number]> = [
    ['TOP', '베르가못 · 레몬', 72],
    ['MIDDLE', '시나몬 · 클로브', 392],
    ['BASE', '앰버 · 샌달우드', 712],
  ];
  return buildDoc(meta, p.bg, [
    T('cn', '아이브로우', 'SCENT NOTES — EMBER CANDLE', [72, 72, 680, 26], 21, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('cn', '제목', '향은 세 겹으로 피어납니다', [62, 106, 980, 82], 58, p.ink, t),
    pic('cn', '캔들 사진', [320, 220, 440, 520], 'candle', { fy: 0.4 }),
    E('cn', '장식 원', [860, 220, 120, 120], p.accent),
    rule('cn', '구분선 1', [72, 772, 936, 2], p.alt),
    ...notes.flatMap(([tag, text, x]) => [
      T('cn', `${tag} 라벨`, tag, [x, 800, 280, 30], 24, { f: F.bebas, w: 400, c: p.accent, ls: 3 }),
      T('cn', `${tag} 노트`, text, [x, 840, 296, 42], 28, { f: F.sans, w: 700, c: p.ink }),
    ]),
    rule('cn', '구분선 2', [72, 912, 936, 2], p.alt),
    Bd('cn', '설명', '200g · 약 45시간 연소 · 면 심지\n서울시 강남구 쇼룸 · 선물 포장 가능', [72, 940, 900, 84], 25, p.muted, t, { lh: 1.55 }),
    S('cn', '가격 바', [72, 1090, 936, 110], p.alt, { r: 18 }),
    T('cn', '가격', '₩ 36,000', [100, 1114, 380, 52], 40, { f: F.sans, w: 800, c: p.ink }),
    T('cn', '담기', '장바구니 담기 →', [520, 1128, 460, 36], 26, { f: F.sans, w: 700, c: p.ink, align: 'right' }),
    T('cn', '참고', '천연 소이왁스 · 비건 포뮬러', [72, 1240, 900, 28], 22, { f: F.sans, w: 500, c: p.muted }),
  ]);
};

const pulseFeatures: TemplateBuilder = (meta) => {
  const p = PAL.navy;
  const t = TYPO.bebas;
  const cards: Array<[string, string, number, number]> = [
    ['-42dB', '액티브 노이즈 캔슬링', 72, 706],
    ['36h', '케이스 포함 배터리', 560, 706],
    ['4.8g', '한쪽 무게', 72, 880],
    ['IPX5', '땀과 비에 강한 방수', 560, 880],
  ];
  return buildDoc(meta, p.bg, [
    pic('pf', '이어폰 사진', [0, 0, 1080, 520], 'buds', { fy: 0.5 }),
    T('pf', '아이브로우', 'PULSE AIR — FEATURES', [72, 562, 620, 26], 22, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('pf', '제목', '작지만 빠진 것 없는', [62, 596, 960, 82], 60, p.ink, t),
    ...cards.flatMap(([big, desc, x, y], i) => [
      S('pf', `특징 카드 ${i + 1}`, [x, y, 448, 150], p.alt, { r: 16 }),
      T('pf', `특징 값 ${i + 1}`, big, [x + 28, y + 18, 392, 62], 48, { f: F.bebas, w: 400, c: p.accent }),
      T('pf', `특징 설명 ${i + 1}`, desc, [x + 28, y + 88, 392, 34], 24, { f: F.sans, w: 500, c: p.ink }),
    ]),
    T('pf', '참고', '서울시 강남구 체험 스토어에서 청음 가능', [72, 1070, 920, 30], 24, { f: F.sans, w: 500, c: p.muted }),
    ...stamp('pf', '사전 예약하기', [72, 1160, 300, 72], p.on, t, { fill: p.accent, size: 25 }),
    T('pf', '가격', '₩ 159,000', [640, 1178, 368, 42], 32, { f: F.sans, w: 700, c: p.ink, align: 'right' }),
  ]);
};

const brewRoast: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.gowun;
  const rows: Array<[string, string]> = [
    ['원두', '브라질 60% · 콜롬비아 40%'],
    ['가공', '내추럴 · 워시드 블렌드'],
    ['추천', '에스프레소 · 모카포트 · 콜드브루'],
  ];
  return buildDoc(meta, p.bg, [
    pic('br', '웜 페이퍼', [0, 0, 1080, 560], 'paper-warm', { fy: 0.45 }),
    S('br', '하단 종이', [0, 560, 1080, 790], p.bg),
    T('br', '아이브로우', 'ROAST PROFILE — WINTER BLEND', [72, 604, 720, 26], 21, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('br', '제목', '로스팅 정보', [62, 638, 640, 82], 64, p.ink, t),
    S('br', '라이트 바', [72, 748, 312, 20], p.alt, { r: 10 }),
    S('br', '미디움 바', [384, 748, 312, 20], '#D9B46A', { r: 10 }),
    S('br', '다크 바', [696, 748, 312, 20], p.accent, { r: 10 }),
    T('br', '라이트', '라이트', [72, 780, 300, 28], 22, { f: F.sans, w: 600, c: p.muted }),
    T('br', '미디움', '미디움', [384, 780, 300, 28], 22, { f: F.sans, w: 600, c: p.muted }),
    T('br', '다크', '다크 · 우리 블렌드', [696, 780, 312, 28], 22, { f: F.sans, w: 700, c: p.accent, align: 'right' }),
    ...rows.flatMap(([label, value], i) => {
      const y = 852 + i * 72;
      return [
        T('br', `라벨 ${i + 1}`, label, [72, y + 2, 180, 30], 22, { f: F.sans, w: 600, c: p.muted }),
        T('br', `값 ${i + 1}`, value, [264, y - 2, 744, 38], 27, { f: F.sans, w: 600, c: p.ink }),
        rule('br', `구분선 ${i + 1}`, [72, y + 46, 936, 2], p.alt),
      ];
    }),
    T('br', '가격', '₩ 18,000 (200g)', [72, 1086, 620, 46], 32, { f: F.sans, w: 700, c: p.ink }),
    ...stamp('br', '정기 구독', [72, 1190, 280, 68], p.bg, t, { fill: p.ink, size: 24 }),
    T('br', '안내', '로스팅일로부터 7일 이내 발송 · 서울시 강남구', [520, 1210, 488, 28], 21, { f: F.sans, w: 500, c: p.muted, align: 'right' }),
  ]);
};

const pastaKit: TemplateBuilder = (meta) => {
  const t = TYPO.modern;
  const ink = '#3A1E14';
  const muted = '#8A5A48';
  const accent = '#E2573A';
  const parts: Array<[string, number, number]> = [
    ['생면 200g', 72, 730],
    ['트러플 크림 소스', 560, 730],
    ['파르미지아노 20g', 72, 810],
    ['블랙 트러플 오일', 560, 810],
  ];
  return buildDoc(meta, '#FFF4EC', [
    pic('pk', '파스타 사진', [0, 0, 1080, 540], 'pasta', { fy: 0.5 }),
    ...stamp('pk', '밀키트', [72, 72, 150, 50], '#FFFFFF', t, { fill: accent, size: 22 }),
    T('pk', '아이브로우', 'PASTA KIT — 2 SERVINGS', [72, 584, 700, 26], 21, { f: F.grotesk, w: 600, c: accent, ls: 4 }),
    H('pk', '제목', '트러플 크림 파스타 밀키트', [62, 618, 960, 78], 56, ink, t),
    ...parts.flatMap(([name, x, y], i) => [
      E('pk', `구성 체크 ${i + 1}`, [x, y + 6, 34, 34], accent),
      T('pk', `구성 ${i + 1}`, name, [x + 52, y, 412, 40], 28, { f: F.sans, w: 700, c: ink }),
    ]),
    rule('pk', '구분선', [72, 902, 936, 2], '#F3DCD0'),
    T('pk', '조리 정보', '조리 시간 8분 · 냉장 보관 5일 · 2인분', [72, 926, 920, 36], 26, { f: F.sans, w: 600, c: muted }),
    T('pk', '설명', '끓는 물에 생면을 3분, 소스를 데워 섞기만 하면 완성.\n서울시 강남구 파스타 공방에서 만든 신선 밀키트.', [72, 986, 920, 84], 24, { f: F.sans, w: 500, c: muted, lh: 1.55 }),
    S('pk', '구매 바', [72, 1126, 936, 110], ink, { r: 18 }),
    T('pk', '가격', '₩ 16,900', [100, 1150, 380, 52], 38, { f: F.sans, w: 800, c: '#FFF4EC' }),
    T('pk', '담기', '장바구니 담기', [560, 1158, 420, 40], 26, { f: F.sans, w: 700, c: '#FFCDB4', align: 'right' }),
    T('pk', '매장', '서울시 강남구 파스타 공방', [72, 1266, 920, 28], 22, { f: F.sans, w: 500, c: muted }),
  ]);
};

const bloomCare: TemplateBuilder = (meta) => {
  const p = PAL.sage;
  const t = TYPO.gowun;
  const steps: Array<[string, string, string]> = [
    ['01', '물은 하루에 한 번 갈아 주세요', '줄기 끝을 2cm 비스듬히 자르면 물을 잘 먹어요.'],
    ['02', '직사광선과 에어컨 바람을 피해요', '서늘한 실내, 18–22℃가 좋습니다.'],
    ['03', '시든 꽃은 바로 골라내요', '남은 꽃이 더 오래 버팁니다.'],
  ];
  return buildDoc(meta, p.bg, [
    pic('bc', '보태니컬 라인', [520, 72, 488, 560], 'botanical-line', { fy: 0.4 }),
    T('bc', '아이브로우', 'FLOWER CARE', [72, 96, 420, 26], 21, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('bc', '제목', '꽃다발,\n일주일 더\n오래 보는 법', [60, 140, 450, 336], 64, p.ink, t, { lh: 1.3 }),
    T('bc', '부제', 'FLEUR 관리 안내 · 서울시 강남구', [72, 506, 430, 30], 24, { f: F.gowun, w: 400, c: p.muted }),
    ...steps.flatMap(([no, title, desc], i) => {
      const y = 700 + i * 112;
      const out: Layer[] = [];
      if (i > 0) out.push(rule('bc', `구분선 ${i}`, [72, y - 20, 936, 2], p.alt));
      out.push(
        T('bc', `번호 ${no}`, no, [72, y, 84, 46], 38, { f: F.bebas, w: 400, c: p.accent, lh: 1 }),
        T('bc', `제목 ${no}`, title, [160, y - 4, 860, 42], 30, { f: F.sans, w: 700, c: p.ink }),
        T('bc', `설명 ${no}`, desc, [160, y + 42, 860, 32], 23, { f: F.sans, w: 500, c: p.muted }),
      );
      return out;
    }),
    ...stamp('bc', '관리 키트 함께 받기', [72, 1236, 350, 68], p.on, t, { fill: p.accent, size: 24 }),
    T('bc', '가격', '₩ 4,900', [760, 1254, 248, 38], 28, { f: F.sans, w: 700, c: p.ink, align: 'right' }),
  ]);
};

const auroraNotes: TemplateBuilder = (meta) => {
  const t = TYPO.gowun;
  const ink = '#241B33';
  const muted = '#6B5F80';
  const accent = '#5B3F86';
  const tiers: Array<[string, string, string, string, number, number]> = [
    ['TOP', '만다린 · 핑크 페퍼', '#EEE7F7', ink, 350, 380],
    ['MID', '아이리스 · 재스민 · 피오니', '#8B6FD0', '#FFFFFF', 260, 560],
    ['BASE', '시더우드 · 앰버 · 머스크', '#241B33', '#F1EAFB', 160, 760],
  ];
  const facts: Array<[string, string, number]> = [
    ['지속 시간', '6–8시간', 72],
    ['확산', '중간', 392],
    ['계절', '가을 · 겨울', 712],
  ];
  return buildDoc(meta, '#F5F1EA', [
    S('an', '상단 라인', [0, 0, 1080, 14], accent),
    T('an', '아이브로우', 'AURORA CAMPAIGN — 03 · FRAGRANCE PYRAMID', [72, 78, 860, 26], 20, { f: F.grotesk, w: 600, c: accent, ls: 4 }),
    H('an', '제목', 'AURORA 노트 피라미드', [62, 116, 956, 86], 62, ink, t),
    T('an', '부제', '세 겹으로 피어나는 향의 층위 — 100ml 오 드 퍼퓸', [72, 212, 820, 34], 25, { f: F.sans, w: 500, c: muted }),
    ...tiers.flatMap(([tag, notes, fill, textColor, x, w], i) => {
      const y = 392 + i * 122;
      const stroke = fill === '#EEE7F7' ? '#C9B6E6' : fill;
      return [
        S('an', `${tag} 바`, [x, y, w, 104], fill, { r: 16, stroke, sw: fill === '#EEE7F7' ? 2 : 0 }),
        T('an', `${tag} 라벨`, tag, [x + 30, y + 28, 100, 50], 32, { f: F.bebas, w: 400, c: textColor, ls: 2 }),
        T('an', `${tag} 노트`, notes, [x + 136, y + 30, w - 166, 46], 25, { f: F.sans, w: 700, c: textColor }),
      ];
    }),
    T('an', '설명', '탑에서 베이스로 갈수록 잔향이 오래 남습니다.', [72, 786, 900, 32], 24, { f: F.sans, w: 500, c: muted }),
    rule('an', '구분선 1', [72, 850, 936, 2], '#D8CFE4'),
    ...facts.flatMap(([label, value, x]) => [
      T('an', `${label} 라벨`, label, [x, 878, 280, 28], 21, { f: F.sans, w: 600, c: muted }),
      T('an', `${label} 값`, value, [x, 910, 300, 44], 32, { f: F.sans, w: 800, c: ink }),
    ]),
    rule('an', '구분선 2', [72, 990, 936, 2], '#D8CFE4'),
    T('an', '가격', '₩ 168,000', [640, 1018, 368, 46], 36, { f: F.sans, w: 800, c: ink, align: 'right' }),
    T('an', '매장', 'AURORA 플래그십 · 서울시 강남구', [72, 1028, 520, 30], 22, { f: F.sans, w: 500, c: muted }),
    S('an', 'CTA 배경', [72, 1130, 300, 66], accent, { r: 4 }),
    T('an', 'CTA 문구', '지금 만나보기', [72, 1147, 300, 36], 23, { f: F.sans, w: 700, c: '#FFFFFF', align: 'center', ls: 1 }),
  ]);
};

const ebookToc: TemplateBuilder = (meta) => {
  const t = TYPO.editorial;
  const ink = '#22261F';
  const muted = '#5C6355';
  const accent = '#4F6B3A';
  const rows: Array<[string, string]> = [
    ['01 판형의 이해', 'p.12'],
    ['02 여백과 그리드', 'p.34'],
    ['03 활자와 행간', 'p.58'],
    ['04 표지 디자인', 'p.86'],
    ['05 인쇄와 후가공', 'p.104'],
  ];
  return buildDoc(meta, '#F7F1E4', [
    pic('et', '책 사진', [72, 72, 420, 540], 'books', { fy: 0.45 }),
    T('et', '아이브로우', 'E-BOOK PREVIEW', [540, 84, 468, 26], 21, { f: F.grotesk, w: 600, c: accent, ls: 4 }),
    H('et', '제목', '북 디자인\n워크북', [530, 122, 478, 156], 56, ink, t, { lh: 1.22 }),
    T('et', '판형', 'PDF · 124쪽 · 2026 개정판', [540, 292, 460, 30], 24, { f: F.sans, w: 500, c: muted }),
    T('et', '저자', '사토 렌 지음', [540, 334, 460, 30], 24, { f: F.sans, w: 600, c: ink }),
    T('et', '설명', '좋은 책의 판형과 여백, 활자를\n직접 조판하며 배우는 워크북.', [540, 390, 460, 82], 23, { f: F.sans, w: 500, c: muted, lh: 1.5 }),
    ...stamp('et', '미리보기', [540, 500, 200, 60], p_on(), t, { fill: accent, size: 23 }),
    T('et', '목차 제목', '목차 미리보기', [72, 648, 520, 38], 28, { f: F.sans, w: 700, c: ink }),
    rule('et', '구분선', [72, 700, 936, 2], '#D8CFBB'),
    ...rows.flatMap(([name, page], i) => {
      const y = 722 + i * 78;
      return [
        T('et', `목차 ${i + 1}`, name, [72, y, 720, 38], 28, { f: F.sans, w: 600, c: ink }),
        T('et', `페이지 ${i + 1}`, page, [860, y + 2, 148, 32], 24, { f: F.sans, w: 500, c: muted, align: 'right' }),
      ];
    }),
    S('et', '구매 바', [72, 1150, 936, 102], ink, { r: 18 }),
    T('et', '가격', '₩ 22,000', [100, 1172, 380, 50], 36, { f: F.sans, w: 800, c: '#F7F1E4' }),
    T('et', '구매', '구매하기', [560, 1180, 420, 40], 26, { f: F.sans, w: 700, c: '#D6E2C4', align: 'right' }),
  ]);
};

function p_on(): string {
  return '#FFFFFF';
}

export const BUILDERS: Record<string, TemplateBuilder> = {
  'serum-howto-detail': serumHowto,
  'sneaker-spec-detail': sneakerSpec,
  'cacao-origin-detail': cacaoOrigin,
  'candle-notes-detail': candleNotes,
  'pulse-air-features-detail': pulseFeatures,
  'brew-beans-roast-detail': brewRoast,
  'pasta-kit-detail': pastaKit,
  'bloom-care-detail': bloomCare,
  'aurora-note-detail': auroraNotes,
  'ebook-toc-detail': ebookToc,
};
