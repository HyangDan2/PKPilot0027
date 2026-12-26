import { Bd, E, F, H, PAL, S, T, TYPO, buildDoc, note, pic, rule } from './kit';
import type { TemplateBuilder } from '../types';

/** 브랜드 소개 카드 (1:1 · 1080×1080) — 10 brand story cards. */

const manifesto: TemplateBuilder = (meta) => {
  const p = PAL.ivory;
  const t = TYPO.gowun;
  return buildDoc(meta, p.bg, [
    pic('bmf', '붓결 그래픽', [0, 0, 1080, 440], 'ink-brush', { fy: 0.45 }),
    T('bmf', '아이브로우', 'ABOUT US — MANIFESTO', [72, 486, 660, 28], 22, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('bmf', '제목', '우리는 느리게\n오래 남는 것을 만듭니다', [62, 522, 960, 176], 54, p.ink, t, { lh: 1.32 }),
    Bd('bmf', '설명', '작은 습관이 좋은 물건을 만든다고 믿습니다.\n2019년 서울시 강남구에서 시작했습니다.', [72, 716, 930, 86], 26, p.muted, t, { lh: 1.55 }),
    rule('bmf', '구분선', [72, 838, 60, 4], p.accent),
    T('bmf', '서명', '하루 스튜디오 · HARU STUDIO', [72, 868, 760, 34], 24, { f: F.sans, w: 700, c: p.ink }),
    E('bmf', '장식 원', [900, 848, 80, 80], p.accent),
  ]);
};

const values: TemplateBuilder = (meta) => {
  const t = TYPO.modern;
  const ink = '#161616';
  const accent = '#1E3AA8';
  const muted = '#544E68';
  const items: Array<[string, string, string]> = [
    ['01', '먼저 듣습니다', '고객의 문장을 그대로 디자인에 담아요.'],
    ['02', '쉽게 보여 줍니다', '한눈에 이해되지 않으면 다시 만듭니다.'],
    ['03', '오래 쓰게 만듭니다', '유행보다 내구성과 여백을 먼저 생각합니다.'],
  ];
  return buildDoc(meta, '#FAF5E9', [
    pic('bvl', '린넨 아이보리', [0, 0, 1080, 1080], 'linen-ivory', { fy: 0.5 }),
    S('bvl', '흰 패널', [72, 72, 936, 936], '#FFFFFF', { o: 0.9, r: 20 }),
    T('bvl', '아이브로우', 'OUR VALUES', [120, 118, 600, 28], 22, { f: F.grotesk, w: 700, c: accent, ls: 4 }),
    H('bvl', '제목', '세 가지 원칙', [112, 152, 740, 88], 64, ink, t),
    ...items.flatMap(([no, title, desc], i) => {
      const y = 290 + i * 186;
      return [
        T('bvl', `번호 ${no}`, no, [120, y, 120, 70], 64, { f: F.bebas, w: 400, c: accent, lh: 1 }),
        T('bvl', `제목 ${no}`, title, [252, y + 2, 680, 44], 36, { f: F.sans, w: 800, c: ink }),
        T('bvl', `설명 ${no}`, desc, [252, y + 54, 700, 34], 24, { f: F.sans, w: 500, c: muted }),
        ...(i < items.length - 1 ? [rule('bvl', `구분선 ${no}`, [120, y + 132, 840, 2], '#E2E3D0')] : []),
      ];
    }),
    T('bvl', '서명', 'HARU STUDIO · 서울시 강남구', [120, 912, 840, 30], 22, { f: F.sans, w: 600, c: muted }),
  ]);
};

const numbers: TemplateBuilder = (meta) => {
  const ink = '#16264F';
  const stats: Array<[string, string, number]> = [
    ['120+', '완성한 프로젝트', 110],
    ['38', '함께한 브랜드', 420],
    ['9년', '꾸준히 만든 시간', 730],
  ];
  return buildDoc(meta, '#F2EADB', [
    pic('bnu', '러스트 바우하우스', [0, 0, 1080, 1080], 'rust-bauhaus', { fy: 0.5 }),
    S('bnu', '스탯 카드', [72, 620, 936, 390], '#F2EADB', { o: 0.94, r: 20 }),
    T('bnu', '아이브로우', 'BY THE NUMBERS', [110, 654, 620, 28], 22, { f: F.grotesk, w: 700, c: ink, ls: 4 }),
    ...stats.flatMap(([value, label, x]) => [
      T('bnu', `값 ${label}`, value, [x, 706, 300, 114], 100, { f: F.bebas, w: 400, c: ink, lh: 1 }),
      T('bnu', `라벨 ${label}`, label, [x, 830, 300, 34], 24, { f: F.sans, w: 600, c: ink }),
    ]),
    rule('bnu', '구분선', [110, 898, 840, 2], ink),
    T('bnu', '서명', 'HARU STUDIO — SINCE 2019 · 서울시 강남구', [110, 924, 840, 30], 22, { f: F.sans, w: 600, c: ink }),
  ]);
};

const services: TemplateBuilder = (meta) => {
  const t = TYPO.modern;
  const ink = '#241B33';
  const accent = '#5B3F86';
  const muted = '#5E5373';
  const cards: Array<[string, string, number, number]> = [
    ['브랜드 아이덴티티', '로고 · 컬러 · 타이포그래피', 116, 290],
    ['패키지 디자인', '라벨 · 박스 · 리플릿', 560, 290],
    ['인쇄물 디자인', '포스터 · 브로슈어 · 메뉴판', 116, 540],
    ['디지털 콘텐츠', 'SNS · 배너 · 썸네일', 560, 540],
  ];
  return buildDoc(meta, '#F3EFFF', [
    pic('bsv', '패스텔 블롭', [0, 0, 1080, 1080], 'blob-pastel', { fy: 0.5 }),
    S('bsv', '흰 패널', [72, 72, 936, 936], '#FFFFFF', { o: 0.88, r: 20 }),
    T('bsv', '아이브로우', 'SERVICES', [116, 114, 600, 28], 22, { f: F.grotesk, w: 700, c: accent, ls: 4 }),
    H('bsv', '제목', '이런 일을 합니다', [108, 148, 800, 88], 60, ink, t),
    ...cards.flatMap(([title, desc, x, y], i) => [
      S('bsv', `서비스 카드 ${i + 1}`, [x, y, 404, 210], '#F3F1F6', { r: 16 }),
      T('bsv', `서비스 제목 ${i + 1}`, title, [x + 28, y + 40, 348, 42], 30, { f: F.sans, w: 800, c: ink }),
      T('bsv', `서비스 설명 ${i + 1}`, desc, [x + 28, y + 96, 348, 34], 22, { f: F.sans, w: 500, c: muted }),
    ]),
    ...note('bsv', '프로젝트 문의', [116, 812, 290, 64], accent, t, { size: 24 }),
    T('bsv', '연락처', 'hello@haru.studio · 서울시 강남구', [436, 830, 532, 30], 22, { f: F.sans, w: 600, c: muted, align: 'right' }),
  ]);
};

const founderQuote: TemplateBuilder = (meta) => {
  const t = TYPO.gowun;
  return buildDoc(meta, '#1A120C', [
    pic('bfq', '스튜디오 사진', [0, 0, 1080, 1080], 'studio', { fy: 0.4 }),
    S('bfq', '하단 오버레이', [0, 520, 1080, 560], '#1A120C', { o: 0.62 }),
    T('bfq', '아이브로우', 'FOUNDER’S NOTE', [76, 580, 660, 28], 22, { f: F.grotesk, w: 600, c: '#D9A36B', ls: 4 }),
    H('bfq', '인용문', '“좋은 디자인은\n설명이 필요 없습니다.”', [64, 622, 960, 224], 62, '#FFFFFF', t, { lh: 1.38 }),
    T('bfq', '이름', '사토 렌 — 하루 스튜디오 대표', [76, 878, 820, 36], 28, { f: F.sans, w: 600, c: '#F0D9BE' }),
    T('bfq', '소개', '서울시 강남구에서 2019년부터', [76, 928, 820, 30], 23, { f: F.sans, w: 500, c: '#D9C4AC' }),
  ]);
};

const processCard: TemplateBuilder = (meta) => {
  const p = PAL.cream;
  const t = TYPO.modern;
  const steps: Array<[string, string, string]> = [
    ['01', '상담', '목표와 일정 정리'],
    ['02', '기획', '무드보드와 방향'],
    ['03', '제작', '시안 2~3종 제작'],
    ['04', '납품', '인쇄·파일 인도'],
  ];
  return buildDoc(meta, '#FAF4EA', [
    pic('bpr', '리소 서클', [0, 0, 1080, 430], 'riso-circles', { fy: 0.5 }),
    S('bpr', '하단 종이', [0, 430, 1080, 650], '#FAF4EA'),
    T('bpr', '아이브로우', 'HOW WE WORK', [72, 470, 600, 28], 22, { f: F.grotesk, w: 600, c: p.accent, ls: 4 }),
    H('bpr', '제목', '작업 과정 4단계', [62, 504, 780, 82], 58, p.ink, t),
    ...steps.flatMap(([no, title, desc], i) => {
      const x = 72 + i * 240;
      return [
        T('bpr', `번호 ${no}`, no, [x, 612, 200, 56], 48, { f: F.bebas, w: 400, c: p.accent, lh: 1 }),
        T('bpr', `제목 ${no}`, title, [x, 678, 210, 40], 28, { f: F.sans, w: 800, c: p.ink }),
        T('bpr', `설명 ${no}`, desc, [x, 724, 210, 30], 21, { f: F.sans, w: 500, c: p.muted }),
      ];
    }),
    rule('bpr', '구분선', [72, 824, 936, 2], p.alt),
    T('bpr', '참고', '보통 4주에서 8주가 걸립니다 · 서울시 강남구', [72, 848, 920, 32], 24, { f: F.sans, w: 500, c: p.muted }),
    ...note('bpr', '상담 예약', [72, 920, 260, 64], p.accent, t, { size: 24 }),
  ]);
};

const renewal: TemplateBuilder = (meta) => {
  const t = TYPO.black;
  return buildDoc(meta, '#F7F2E8', [
    pic('brn', '샌드 그라데이션', [0, 0, 1080, 380], 'dunes-warm', { fy: 0.5 }),
    S('brn', '공지 패널', [72, 300, 936, 700], '#FFFFFF', { o: 0.96, r: 24 }),
    T('brn', '아이브로우', 'RENEWAL OPEN — 2027', [112, 348, 640, 28], 22, { f: F.grotesk, w: 700, c: '#C4563A', ls: 4 }),
    H('brn', '제목', '새로운 모습으로\n다시 문을 엽니다', [104, 388, 870, 186], 62, '#1E1B16', t, { lh: 1.28 }),
    T('brn', '일시', '2027. 01. 05 (화) 오전 10시', [112, 596, 820, 40], 30, { f: F.sans, w: 700, c: '#1E1B16' }),
    T('brn', '설명', '로고와 공간을 새롭게 단장했습니다.\n서울시 강남구 하루 스튜디오', [112, 654, 860, 82], 25, { f: F.sans, w: 500, c: '#5A4A3A', lh: 1.5 }),
    rule('brn', '구분선', [112, 770, 60, 4], '#C4563A'),
    T('brn', '안내', '오픈 첫 주 전 품목 20% 할인 · 선착순 50명', [112, 800, 860, 32], 24, { f: F.sans, w: 600, c: '#5A4A3A' }),
    ...note('brn', '오픈 이벤트 보기', [112, 884, 320, 60], '#C4563A', t, { size: 24 }),
  ]);
};

const contact: TemplateBuilder = (meta) => {
  const p = PAL.ocean;
  const t = TYPO.modern;
  const rows: Array<[string, string]> = [
    ['이메일', 'hello@haru.studio'],
    ['전화', '02-555-0190'],
    ['운영시간', '월–금 10:00 – 19:00 · 서울시 강남구'],
    ['SNS', '@haru.studio · Instagram / Behance'],
  ];
  return buildDoc(meta, p.bg, [
    pic('bct', '딥 티드', [0, 0, 1080, 1080], 'tide-deep', { fy: 0.5 }),
    T('bct', '아이브로우', 'CONTACT', [76, 96, 520, 28], 22, { f: F.grotesk, w: 600, c: p.muted, ls: 5 }),
    H('bct', '제목', '연락 주세요', [64, 136, 840, 94], 72, p.ink, t),
    S('bct', '연락처 카드', [72, 290, 936, 540], p.bg, { o: 0.62, r: 20 }),
    ...rows.flatMap(([label, value], i) => {
      const y = 330 + i * 112;
      return [
        T('bct', `라벨 ${i + 1}`, label, [112, y, 240, 28], 22, { f: F.sans, w: 600, c: p.muted }),
        T('bct', `값 ${i + 1}`, value, [112, y + 36, 860, 42], 32, { f: F.sans, w: 700, c: p.ink }),
        ...(i < rows.length - 1 ? [rule('bct', `구분선 ${i + 1}`, [112, y + 94, 856, 2], '#1C4A5E')] : []),
      ];
    }),
    T('bct', '서명', '하루 스튜디오 · HARU STUDIO', [76, 1000, 740, 30], 22, { f: F.sans, w: 600, c: p.muted }),
  ]);
};

const philosophy: TemplateBuilder = (meta) => {
  const t = TYPO.editorial;
  const ink = '#141414';
  return buildDoc(meta, '#F4F0E6', [
    pic('bph', '할프톤 로즈', [0, 0, 1080, 360], 'halftone-rose', { fy: 0.5 }),
    S('bph', '하단 종이', [0, 360, 1080, 720], '#F4F0E6'),
    T('bph', '아이브로우', 'PHILOSOPHY', [72, 400, 520, 28], 22, { f: F.grotesk, w: 600, c: ink, ls: 4 }),
    H('bph', '제목', '여백이\n내용을 만든다', [62, 438, 920, 204], 84, ink, t, { lh: 1.2 }),
    Bd('bph', '에세이', '우리는 채우는 일보다 비우는 일을 먼저 합니다.\n필요 없는 것을 덜어낼수록 메시지는 선명해집니다.\n서울시 강남구, 하루 스튜디오의 작업 원칙.', [72, 676, 940, 144], 27, '#333333', t, { lh: 1.65 }),
    rule('bph', '구분선', [72, 856, 60, 4], ink),
    T('bph', '서명', 'HARU STUDIO · DESIGN NOTE 07', [72, 884, 840, 30], 22, { f: F.grotesk, w: 600, c: '#555555', ls: 3 }),
  ]);
};

const thanks: TemplateBuilder = (meta) => {
  const t = TYPO.gowun;
  const ink = '#2B1D14';
  const muted = '#7C5E49';
  const accent = '#C8553D';
  return buildDoc(meta, '#FFF6EE', [
    pic('bth', '썬버스트 샌드', [0, 0, 1080, 1080], 'sunburst-sand', { fy: 0.5 }),
    S('bth', '감사 카드', [120, 180, 840, 720], '#FFFFFF', { o: 0.9, r: 24 }),
    T('bth', '아이브로우', 'THANK YOU', [180, 240, 720, 30], 22, { f: F.grotesk, w: 700, c: accent, ls: 5, align: 'center' }),
    H('bth', '제목', '함께해 주셔서\n감사합니다', [180, 288, 720, 204], 74, ink, t, { lh: 1.3, align: 'center' }),
    rule('bth', '구분선', [520, 518, 40, 4], accent),
    Bd('bth', '메시지', '2027년에도 좋은 작업으로 보답하겠습니다.\n파트너 브랜드 38곳과 함께한 한 해였습니다.', [180, 556, 720, 92], 26, muted, t, { align: 'center', lh: 1.6 }),
    T('bth', '서명', '하루 스튜디오 드림 · 서울시 강남구', [180, 780, 720, 34], 24, { f: F.sans, w: 600, c: ink, align: 'center' }),
  ]);
};

export const BUILDERS: Record<string, TemplateBuilder> = {
  'brand-manifesto-card': manifesto,
  'brand-values-card': values,
  'brand-numbers-card': numbers,
  'brand-services-card': services,
  'brand-founder-quote-card': founderQuote,
  'brand-process-card': processCard,
  'brand-renewal-card': renewal,
  'brand-contact-card': contact,
  'brand-philosophy-card': philosophy,
  'brand-thanks-card': thanks,
};
