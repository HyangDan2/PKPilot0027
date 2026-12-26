import type { FontWeight, Layer } from '../../domain/schema';
import type { TemplateBuilder, TemplateMeta } from '../types';
import { T, S, E, buildDoc, pic, H, Bd, stamp, note, pill, rule, frame, type Typo } from './kit';

/**
 * REV06 content pack — 13 new single-page templates across Poster, SNS,
 * Product, Detail, Brand and Invite. They extend the representative sets with
 * new art direction, type pairings, layouts and copy (including the KŌRI
 * three-piece campaign series) — every layer stays individually editable.
 */

const ty = (h: Typo['h'], hw: FontWeight, b: Typo['b'], bw: FontWeight): Typo => ({ h, hw, b, bw });

/* ------------------------------ posters ------------------------------ */

function koriPoster(meta: TemplateMeta) {
  const t = ty('Gowun Batang', 700, 'Pretendard', 500);
  return buildDoc(meta, '#F3EADF', [
    pic('pk', '캔들 사진', [0, 0, 1080, 800], 'candle', { fx: 0.52, fy: 0.45 }),
    S('pk_shade', '하단 페이드', [0, 620, 1080, 180], '#1A120E', { o: 0.28 }),
    pic('pk', '리넨 패널', [0, 800, 1080, 550], 'linen-ivory'),
    S('pk_rule', '골드 라인', [84, 862, 64, 4], '#B8863B', { r: 2 }),
    T('pk_eyebrow', '아이브로우', 'MAISON KŌRI · CAMPAIGN 01', [84, 884, 760, 30], 23, { f: 'Marcellus', w: 600, c: '#8C3A28', ls: 6 }),
    H('pk', '제목', '고요가 남긴 향', [78, 930, 930, 124], 98, '#2A1B14', t, { w: 700, ls: 1 }),
    Bd('pk', '노트', '오렌지 블로섬 · 시더우드 · 앰버', [84, 1064, 860, 40], 29, '#6B4A33', t, { w: 600 }),
    rule('pk', '구분선', [84, 1124, 912, 1], '#C9B8A2'),
    T('pk_size', '용량', '220g · 45시간 연소 · SOY WAX CANDLE', [84, 1146, 560, 28], 21, { f: 'Pretendard', w: 600, c: '#7C5E49', ls: 2 }),
    T('pk_price', '가격', '₩58,000', [84, 1184, 420, 46], 36, { f: 'Playfair Display', w: 700, c: '#2A1B14' }),
    ...stamp('pk_cta', '지금 만나보기', [756, 1176, 240, 68], '#2A1B14', t, { size: 24, r: 4 }),
    T('pk_place', '매장', 'MAISON KŌRI · 서울시 강남구', [84, 1284, 700, 28], 20, { w: 500, c: '#7C5E49', ls: 1 }),
  ]);
}

function bookmarketPoster(meta: TemplateMeta) {
  return buildDoc(meta, '#F2EDE3', [
    pic('bm', '모눈 패널', [0, 0, 1080, 180], 'grid-paper', { fy: 0.2 }),
    T('bm_eyebrow', '아이브로우', 'WINTER BOOK MARKET · 2027', [72, 72, 720, 30], 23, { f: 'Space Grotesk', w: 700, c: '#1F3A5F', ls: 5 }),
    T('bm_title', '제목', '겨울\n책마켓', [62, 214, 760, 420], 204, { f: 'Black Han Sans', w: 400, c: '#1B1B1B', lh: 1.02 }),
    pic('bm', '책 사진', [792, 236, 228, 380], 'books', { fx: 0.5, fy: 0.45 }),
    S('bm_tag_bg', '무료 배지', [792, 636, 228, 56], '#E2573A', { r: 4 }),
    T('bm_tag', '무료 배지 문구', '입장 무료', [792, 650, 228, 30], 24, { f: 'Noto Sans KR', w: 700, c: '#FFF8EE', align: 'center' }),
    T('bm_date_label', '일시 라벨', '일시', [72, 700, 120, 28], 22, { f: 'Noto Sans KR', w: 700, c: '#C8553D' }),
    T('bm_date', '일시', '2027. 12. 12 – 13 · 11:00–19:00', [72, 734, 900, 48], 38, { f: 'Noto Sans KR', w: 700, c: '#1B1B1B' }),
    T('bm_place_label', '장소 라벨', '장소', [72, 808, 120, 28], 22, { f: 'Noto Sans KR', w: 700, c: '#C8553D' }),
    T('bm_place', '장소', '책방 오후 · 서울시 강남구 대치동', [72, 842, 900, 44], 32, { f: 'Noto Sans KR', w: 600, c: '#3A342C' }),
    S('bm_band', '하단 네이비 밴드', [0, 980, 1080, 370], '#1F3A5F'),
    T('bm_band_label', '밴드 라벨', 'PROGRAM', [72, 1024, 420, 28], 20, { f: 'Space Grotesk', w: 700, c: '#F2B33D', ls: 5 }),
    T('bm_band_title', '밴드 제목', '중고책 · 독립출판\n작가 사인회 · 북토크', [68, 1070, 900, 180], 62, { f: 'Noto Serif KR', w: 700, c: '#F7F1E6', lh: 1.28 }),
    T('bm_band_note', '밴드 안내', '주최 · 책방 오후    후원 · 서울시 강남구', [72, 1282, 800, 28], 20, { f: 'Noto Sans KR', w: 500, c: '#A9B8CC' }),
  ]);
}

function yogaPoster(meta: TemplateMeta) {
  const t = ty('Gowun Batang', 700, 'Pretendard', 500);
  return buildDoc(meta, '#FCE3C9', [
    E('yg_sun', '해 원', [70, 70, 940, 940], '#FFD3A8', { o: 0.75 }),
    pic('yg', '선라이즈 그래픽', [140, 120, 800, 560], 'sunrise'),
    S('yg_frame', '아치 프레임', [120, 100, 840, 600], 'transparent', { stroke: '#B23A2A', sw: 3, r: 8 }),
    T('yg_eyebrow', '아이브로우', 'WINTER SUNRISE YOGA RETREAT', [96, 730, 760, 28], 22, { f: 'Space Grotesk', w: 700, c: '#B23A2A', ls: 4 }),
    H('yg', '제목', '겨울의 해를\n천천히 맞이하는 시간', [94, 772, 900, 196], 68, '#2A1F18', t, { w: 700, lh: 1.22 }),
    Bd('yg', '설명', '초보자도 함께하는 2박 3일 요가 리트리트', [98, 986, 820, 40], 28, '#6B4A33', t, { w: 600 }),
    ...note('yg_note', '2027. 01. 09 – 11 · 강남 요가 스튜디오', [98, 1054, 720, 36], '#2A1F18', t, { size: 24 }),
    pic('yg', '보태니컬 라인', [800, 1010, 220, 220], 'botanical-line'),
    ...stamp('yg_cta', '조기 신청하기', [98, 1158, 270, 70], '#2A1F18', t, { size: 26, r: 4 }),
    T('yg_place', '장소', '서울시 강남구 역삼동 · 정원 16명', [98, 1268, 700, 28], 22, { f: 'Pretendard', w: 500, c: '#6B4A33' }),
  ]);
}

/* -------------------------------- SNS -------------------------------- */

function koriSns(meta: TemplateMeta) {
  const t = ty('Playfair Display', 700, 'Pretendard', 500);
  return buildDoc(meta, '#14261F', [
    S('ks_frame', '사진 프레임', [70, 96, 456, 580], 'transparent', { stroke: '#E2B04A', sw: 2 }),
    pic('ks', '캔들 사진', [82, 108, 432, 556], 'candle', { fx: 0.5, fy: 0.42 }),
    T('ks_eyebrow', '아이브로우', 'MAISON KŌRI · CAMPAIGN 02', [572, 126, 460, 26], 19, { f: 'Marcellus', w: 600, c: '#E2B04A', ls: 4 }),
    H('ks', '브랜드', 'KŌRI', [566, 180, 460, 128], 122, '#F6F1E6', t, { w: 700, ls: 4, lh: 1 }),
    H('ks', '제목', '고요함을\n담은 향', [572, 330, 430, 140], 56, '#F6F1E6', t, { w: 700, lh: 1.2, f: 'Gowun Batang' }),
    Bd('ks', '노트', '오렌지 블로섬 · 시더우드 · 앰버\n220g 소이 캔들 · 45시간의 고요', [572, 492, 440, 80], 24, '#A9BFA0', t, { lh: 1.5 }),
    S('ks_line', '구분선', [572, 600, 420, 1], '#3D5A4D'),
    T('ks_price', '가격', '₩58,000', [572, 626, 300, 44], 34, { f: 'Playfair Display', w: 700, c: '#F6F1E6' }),
    T('ks_size', '용량', '220g · SOY WAX CANDLE', [572, 680, 420, 26], 19, { f: 'Pretendard', w: 500, c: '#A9BFA0', ls: 2 }),
    ...pill('ks_cta', '지금 만나보기', [572, 742, 300, 66], '#E2B04A', '#14261F', t, { size: 24 }),
    S('ks_band', '하단 밴드', [0, 900, 1080, 180], '#0E1C16'),
    T('ks_band_1', '하단 문구 1', '겨울 한정 컬렉션', [72, 944, 500, 34], 26, { f: 'Gowun Batang', w: 700, c: '#F6F1E6' }),
    T('ks_band_2', '하단 문구 2', 'MAISON KŌRI · 서울시 강남구 쇼룸', [72, 992, 700, 28], 20, { f: 'Pretendard', w: 500, c: '#A9BFA0' }),
  ]);
}

function mondayFocusSns(meta: TemplateMeta) {
  return buildDoc(meta, '#2146D8', [
    pic('mf', '모눈 스트립', [880, 0, 200, 1080], 'grid-paper', { fy: 0.3 }),
    S('mf_strip_edge', '스트립 경계', [872, 0, 8, 1080], '#16359E'),
    T('mf_eyebrow', '아이브로우', 'MONDAY FOCUS · 01', [72, 84, 620, 28], 22, { f: 'Space Grotesk', w: 700, c: '#FFE14D', ls: 5 }),
    T('mf_quote', '따옴표', '“', [56, 130, 180, 180], 190, { f: 'Playfair Display', w: 700, c: '#FFE14D', lh: 1 }),
    T('mf_title', '제목', '이번 주,\n한 가지만\n제대로', [68, 300, 780, 380], 112, { f: 'Black Han Sans', w: 400, c: '#FFFFFF', lh: 1.12 }),
    S('mf_card', '체크 카드', [68, 740, 760, 262], '#F8F6EF', { r: 18 }),
    ...['월요일 아침 30분, 가장 어려운 일 먼저', '알림은 두 번만 확인하기', '금요일에 10분 돌아보기'].flatMap((txt, i) => {
      const y = 778 + i * 62;
      return [
        E(`mf_check${i + 1}`, `체크 ${i + 1} 원`, [100, y + 4, 34, 34], i === 0 ? '#E2573A' : '#2146D8'),
        T(`mf_item${i + 1}`, `항목 ${i + 1}`, txt, [152, y - 2, 640, 36], 27, { f: 'Pretendard', w: 600, c: '#1B1E2E' }),
      ];
    }),
    T('mf_foot', '푸터', '한 주의 첫 장면을 가볍게', [72, 1020, 620, 28], 20, { f: 'Space Grotesk', w: 600, c: '#C4D2FF', ls: 2 }),
  ]);
}

/* ------------------------------ product ------------------------------ */

function koriDetailAd(meta: TemplateMeta) {
  const t = ty('Gowun Batang', 700, 'Pretendard', 500);
  return buildDoc(meta, '#EFE4D4', [
    pic('kd', '캔들 사진', [72, 72, 480, 1206], 'candle', { fx: 0.5, fy: 0.42 }),
    S('kd_photo_line', '사진 라인', [72, 72, 480, 1206], 'transparent', { stroke: '#B8863B', sw: 2 }),
    pic('kd', '크래프트 패널', [780, 1010, 228, 268], 'kraft-menu'),
    T('kd_brand', '브랜드', 'KŌRI', [600, 90, 420, 80], 74, { f: 'Playfair Display', w: 700, c: '#2A1B14', ls: 3 }),
    T('kd_eyebrow', '아이브로우', 'CAMPAIGN 03 · SOY WAX CANDLE', [602, 180, 420, 26], 18, { f: 'Marcellus', w: 600, c: '#8C3A28', ls: 3 }),
    H('kd', '제목', '하루의 끝에\n남는 고요', [598, 236, 440, 180], 56, '#2A1B14', t, { w: 700, lh: 1.22 }),
    Bd('kd', '리드', '강한 향이 아니라, 오래 남는 잔향을\n만들었습니다.', [602, 438, 420, 76], 24, '#6B4A33', t, { lh: 1.55 }),
    T('kd_note_h', '노트 라벨', 'FRAGRANCE NOTES', [602, 556, 400, 24], 18, { f: 'Space Grotesk', w: 700, c: '#8C3A28', ls: 4 }),
    T('kd_top', '탑 노트', 'TOP   오렌지 블로섬 · 베르가못', [602, 598, 420, 32], 21, { f: 'Pretendard', w: 600, c: '#2A1B14' }),
    S('kd_l1', '구분선', [602, 644, 410, 1], '#C9B8A2'),
    T('kd_mid', '미들 노트', 'MID   시더우드 · 아이리스', [602, 662, 420, 32], 21, { f: 'Pretendard', w: 600, c: '#2A1B14' }),
    S('kd_l2', '구분선', [602, 708, 410, 1], '#C9B8A2'),
    T('kd_base', '베이스 노트', 'BASE  앰버 · 화이트 머스크', [602, 726, 420, 32], 21, { f: 'Pretendard', w: 600, c: '#2A1B14' }),
    S('kd_l3', '구분선', [602, 772, 410, 1], '#C9B8A2'),
    Bd('kd', '용량 설명', '220g / 45시간 연소 · 앰버 유리 용기\n첫 연소 2시간 · 심지 5mm 유지', [602, 794, 420, 60], 20, '#6B4A33', t, { lh: 1.35 }),
    T('kd_price', '가격', '₩58,000', [598, 870, 320, 50], 40, { f: 'Playfair Display', w: 700, c: '#2A1B14' }),
    ...stamp('kd_cta', '구매하기', [602, 934, 196, 58], '#2A1B14', t, { size: 22, r: 3 }),
    T('kd_place', '매장', 'MAISON KŌRI · 서울시 강남구', [602, 1274, 420, 26], 18, { f: 'Pretendard', w: 500, c: '#6B4A33' }),
  ]);
}

function noirSoundbarAd(meta: TemplateMeta) {
  const t = ty('Space Grotesk', 700, 'Pretendard', 500);
  return buildDoc(meta, '#0E0E14', [
    pic('ns', '사운드바 사진', [0, 0, 1080, 700], 'rev07-soundbar', { fx: 0.5, fy: 0.55 }),
    S('ns_fade', '하단 페이드', [0, 560, 1080, 140], '#0E0E14', { o: 0.55 }),
    S('ns_badge', '배지 원', [836, 92, 152, 152], 'transparent', { stroke: '#8B7CFF', sw: 3, kind: 'ellipse' }),
    T('ns_badge_tx', '배지 문구', '360°', [836, 140, 152, 44], 36, { f: 'Space Grotesk', w: 700, c: '#D9D4FF', align: 'center' }),
    T('ns_eyebrow', '아이브로우', 'NOIR AUDIO · SOUNDBAR', [72, 730, 600, 28], 20, { f: 'Space Grotesk', w: 600, c: '#B9A8FF', ls: 5 }),
    T('ns_title', '제목', 'NOIR BAR', [66, 772, 760, 124], 118, { f: 'Space Grotesk', w: 700, c: '#F7F7FF', ls: 2, lh: 1 }),
    H('ns', '부제', '방 한쪽을 채우는\n깊고 단단한 소리', [72, 912, 640, 104], 38, '#D9D4FF', t, { w: 600, lh: 1.32, f: 'Noto Sans KR' }),
    ...['돌비 애트모스', '240W 출력', '8.1 채널'].flatMap((txt, i) => [
      S(`ns_spec${i + 1}_bg`, `${txt} 칩`, [72 + i * 214, 1052, 196, 58], '#1A1A2A', { r: 6, stroke: '#3A3A60', sw: 1.5 }),
      T(`ns_spec${i + 1}`, `${txt}`, txt, [72 + i * 214, 1066, 196, 30], 21, { f: 'Noto Sans KR', w: 600, c: '#E8E6FF', align: 'center' }),
    ]),
    S('ns_price_line', '구분선', [72, 1150, 936, 1], '#2C2C45'),
    T('ns_price', '가격', '₩690,000', [72, 1178, 420, 44], 34, { f: 'Space Grotesk', w: 700, c: '#F7F7FF' }),
    ...pill('ns_cta', '출시 알림 받기', [704, 1170, 304, 68], '#8B7CFF', '#0E0E14', t, { size: 24 }),
    T('ns_place', '안내', 'NOIR AUDIO · 서울시 강남구', [72, 1268, 600, 26], 18, { f: 'Pretendard', w: 500, c: '#8E8EAE' }),
  ]);
}

/* ------------------------------- detail ------------------------------- */

function flowerKitDetail(meta: TemplateMeta) {
  const t = ty('Gowun Batang', 700, 'Pretendard', 500);
  const rows: Array<[string, string, string]> = [
    ['01', '플라워 세트', '제철 생화 12송이 · 리시안셔스·장미·유칼립투스'],
    ['02', '포장지 & 리본', '크림 톤포장지 2장 · 새틴 리본 3색'],
    ['03', '영상 가이드', 'QR로 보는 18분 조립 영상 (자막 포함)'],
    ['04', '손편지 엽서', '메시지를 적어 바로 보낼 수 있는 엽서 2장'],
  ];
  return buildDoc(meta, '#FBF1EC', [
    pic('fk', '꽃다발 사진', [0, 0, 1080, 500], 'bloom', { fx: 0.5, fy: 0.45 }),
    T('fk_eyebrow', '아이브로우', 'FLEUR FLOWER KIT · ONE DAY', [72, 540, 620, 28], 22, { f: 'Space Grotesk', w: 700, c: '#C4563A', ls: 4 }),
    H('fk', '제목', '집에서 만드는\n나만의 꽃다발 키트', [68, 580, 930, 160], 62, '#2B1A16', t, { w: 700, lh: 1.22 }),
    ...rows.flatMap(([num, title, desc], i) => {
      const y = 768 + i * 88;
      return [
        E(`fk_num_bg${i + 1}`, `${title} 번호 원`, [72, y, 48, 48], i % 2 ? '#264A3A' : '#C4563A'),
        T(`fk_num${i + 1}`, `${title} 번호`, num, [72, y + 10, 48, 28], 19, { f: 'Space Grotesk', w: 700, c: '#FFF7F0', align: 'center' }),
        T(`fk_title${i + 1}`, `${title} 제목`, title, [140, y - 2, 320, 36], 27, { f: 'Noto Sans KR', w: 700, c: '#2B1A16' }),
        T(`fk_desc${i + 1}`, `${title} 설명`, desc, [140, y + 36, 720, 30], 20, { f: 'Pretendard', w: 500, c: '#7A5348' }),
      ];
    }),
    S('fk_buy', '구매 패널', [72, 1146, 936, 126], '#2B1A16', { r: 16 }),
    T('fk_price_label', '가격 라벨', '키트 구성 가격', [108, 1168, 260, 24], 18, { f: 'Pretendard', w: 600, c: '#F3DCD0' }),
    T('fk_price', '가격', '₩42,000', [106, 1198, 320, 50], 42, { f: 'Playfair Display', w: 700, c: '#FFF7F0' }),
    ...pill('fk_cta', '키트 주문하기', [748, 1176, 236, 64], '#F4A6B8', '#2B1A16', t, { size: 23 }),
    T('fk_place', '배송 안내', '서울시 강남구 당일 배송 · 루나 가든', [72, 1296, 700, 26], 19, { f: 'Pretendard', w: 500, c: '#7A5348' }),
  ]);
}

function speakerSpecDetail(meta: TemplateMeta) {
  const t = ty('Space Grotesk', 700, 'Pretendard', 500);
  const specs: Array<[string, string]> = [
    ['출력', '240W'],
    ['재생 시간', '42시간'],
    ['무게', '1.2kg'],
    ['연결', 'BT 5.4'],
    ['방수', 'IPX5'],
    ['충전', 'USB-C'],
  ];
  return buildDoc(meta, '#082B3C', [
    pic('sp', '스피어 스피커 사진', [0, 0, 1080, 560], 'rev07-speaker-sphere', { fx: 0.5, fy: 0.5 }),
    S('sp_fade', '하단 페이드', [0, 420, 1080, 140], '#082B3C', { o: 0.6 }),
    T('sp_eyebrow', '아이브로우', 'NOVA AUDIO · SPEC DETAIL', [72, 68, 620, 28], 21, { f: 'Space Grotesk', w: 600, c: '#4FD1C5', ls: 5 }),
    T('sp_title', '제목', 'PULSE SPHERE', [66, 586, 760, 100], 86, { f: 'Space Grotesk', w: 700, c: '#EAF6F8', ls: 1, lh: 1 }),
    H('sp', '부제', '작은 몸체, 방을 채우는 사운드', [72, 696, 900, 48], 34, '#8FB7C4', t, { w: 600, f: 'Noto Sans KR' }),
    ...specs.flatMap(([label, value], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 72 + col * 476;
      const y = 776 + row * 104;
      return [
        S(`sp_box${i + 1}`, `${label} 박스`, [x, y, 452, 88], '#0F3D52', { r: 12 }),
        T(`sp_label${i + 1}`, `${label} 라벨`, label, [x + 24, y + 16, 220, 24], 18, { f: 'Pretendard', w: 600, c: '#8FB7C4' }),
        T(`sp_val${i + 1}`, `${label} 값`, value, [x + 24, y + 44, 300, 34], 28, { f: 'Space Grotesk', w: 700, c: '#EAF6F8' }),
      ];
    }),
    ...pill('sp_cta', '사전 예약하기', [72, 1120, 332, 72], '#4FD1C5', '#082B3C', t, { size: 26 }),
    T('sp_price', '가격', '₩189,000', [436, 1136, 420, 44], 34, { f: 'Space Grotesk', w: 700, c: '#EAF6F8' }),
    T('sp_place', '안내', 'NOVA AUDIO · 서울시 강남구', [72, 1268, 600, 26], 18, { f: 'Pretendard', w: 500, c: '#8FB7C4' }),
  ]);
}

function brewingGuideDetail(meta: TemplateMeta) {
  const t = ty('Noto Serif KR', 700, 'Pretendard', 500);
  const steps: Array<[string, string, string]> = [
    ['01', '원두 18g', '중간 굵기로 갈아 두 잔 분량을 컵에 담습니다.'],
    ['02', '물 300ml', '92°C · 30초 뜸 들인 뒤 세 번에 나눠 붓습니다.'],
    ['03', '2분 30초', '총 추출 시간이 끝나면 가볍게 흔들어 마십니다.'],
  ];
  return buildDoc(meta, '#F4EBDD', [
    T('bg_eyebrow', '아이브로우', 'MORNING BREW · BREWING GUIDE', [72, 66, 720, 28], 21, { f: 'Space Grotesk', w: 700, c: '#A8652C', ls: 4 }),
    pic('bg', '커피 사진', [72, 118, 936, 402], 'brew', { fx: 0.5, fy: 0.5 }),
    H('bg', '제목', '집에서도 카페처럼\n핸드드립 가이드', [68, 552, 860, 150], 56, '#2B1D14', t, { w: 700, lh: 1.22 }),
    Bd('bg', '리드', '기본 도구 세 가지만 있으면 충분합니다.', [72, 710, 800, 36], 25, '#7C5E49', t),
    ...steps.flatMap(([num, title, desc], i) => {
      const x = 72 + i * 316;
      return [
        S(`bg_step${i + 1}`, `${title} 카드`, [x, 778, 300, 300], i === 1 ? '#2B1D14' : '#FFF9EF', { r: 14 }),
        T(`bg_num${i + 1}`, `${title} 번호`, num, [x + 24, 802, 80, 34], 24, { f: 'Space Grotesk', w: 700, c: i === 1 ? '#E2B04A' : '#C8553D' }),
        T(`bg_step_title${i + 1}`, `${title} 제목`, title, [x + 24, 850, 252, 44], 34, { f: 'Noto Serif KR', w: 700, c: i === 1 ? '#F8EADB' : '#2B1D14' }),
        T(`bg_step_desc${i + 1}`, `${title} 설명`, desc, [x + 24, 912, 252, 130], 20, { f: 'Pretendard', w: 500, c: i === 1 ? '#C9AE95' : '#7C5E49', lh: 1.55 }),
      ];
    }),
    ...pill('bg_cta', '원두 구독하기', [72, 1136, 320, 72], '#A8652C', '#FFF8EE', t, { size: 25 }),
    T('bg_note', '안내', '매주 금요일 로스팅 · 전국 배송', [420, 1154, 560, 34], 22, { f: 'Noto Sans KR', w: 600, c: '#7C5E49' }),
    T('bg_place', '매장', 'MORNING BREW · 서울시 강남구', [72, 1268, 700, 26], 18, { f: 'Pretendard', w: 500, c: '#7C5E49' }),
  ]);
}

/* -------------------------------- brand ------------------------------- */

function brandGuidelineSheet(meta: TemplateMeta) {
  const colors: Array<[string, string]> = [
    ['#1F3A5F', 'Navy'],
    ['#E2B04A', 'Gold'],
    ['#F6F1E6', 'Ivory'],
    ['#E76F51', 'Coral'],
    ['#2E4A34', 'Forest'],
  ];
  return buildDoc(meta, '#F7F3EA', [
    pic('bd', '모눈 패널', [0, 0, 1080, 250], 'grid-paper', { fy: 0.25 }),
    T('bd_eyebrow', '아이브로우', 'BRAND GUIDELINE · v1.0', [72, 58, 620, 28], 20, { f: 'Space Grotesk', w: 700, c: '#1F3A5F', ls: 4 }),
    T('bd_logo', '로고 워드마크', 'MORU', [64, 96, 520, 130], 118, { f: 'Marcellus', w: 700, c: '#1F3A5F', ls: 8, lh: 1 }),
    T('bd_logo_desc', '로고 설명', '작업실의 태도를 담은 워드마크 · 자간 8% · 단색 사용', [72, 214, 900, 28], 19, { f: 'Pretendard', w: 500, c: '#4B5A6E' }),
    S('bd_color_card', '컬러 카드', [72, 300, 936, 268], '#FFFDF8', { r: 14 }),
    T('bd_color_title', '컬러 제목', 'COLOR', [100, 324, 300, 24], 18, { f: 'Space Grotesk', w: 700, c: '#1F3A5F', ls: 4 }),
    ...colors.flatMap(([hex, label], i) => {
      const x = 100 + i * 178;
      return [
        S(`bd_sw${i + 1}`, `${label} 스와치`, [x, 364, 152, 120], hex, { r: 10, stroke: hex === '#F6F1E6' ? '#D9D1C2' : 'transparent', sw: hex === '#F6F1E6' ? 1.5 : 0 }),
        T(`bd_sw_name${i + 1}`, `${label} 이름`, label, [x, 496, 152, 28], 20, { f: 'Space Grotesk', w: 700, c: '#1B1E2E' }),
        T(`bd_sw_hex${i + 1}`, `${label} 코드`, hex, [x, 526, 152, 24], 16, { f: 'Space Grotesk', w: 500, c: '#6C7686' }),
      ];
    }),
    S('bd_type_card', '활자 카드', [72, 600, 456, 400], '#1F3A5F', { r: 14 }),
    T('bd_type_title', '활자 제목', 'TYPOGRAPHY', [100, 624, 300, 24], 18, { f: 'Space Grotesk', w: 700, c: '#E2B04A', ls: 4 }),
    T('bd_type_h', '제목 활자', 'Mar\ncellus', [94, 664, 380, 170], 76, { f: 'Marcellus', w: 700, c: '#F6F1E6', lh: 1.05 }),
    T('bd_type_b', '본문 활자', '본문은 Pretendard 400–600,\n캡션은 18px 이상 사용합니다.', [100, 868, 400, 90], 22, { f: 'Pretendard', w: 500, c: '#C9D6E8', lh: 1.55 }),
    S('bd_space_card', '규칙 카드', [552, 600, 456, 400], '#FFFDF8', { r: 14 }),
    T('bd_space_title', '규칙 제목', 'USAGE', [580, 624, 300, 24], 18, { f: 'Space Grotesk', w: 700, c: '#1F3A5F', ls: 4 }),
    ...['여백은 짧은 변의 6% 이상', '로고 최소 폭 120px', '사진 위 글자는 대비 4.5:1 이상', '장식은 한 화면에 한 가지만'].flatMap((txt, i) => [
      E(`bd_rule_dot${i + 1}`, `규칙 ${i + 1} 점`, [584, 680 + i * 72, 14, 14], i % 2 ? '#E2B04A' : '#E76F51'),
      T(`bd_rule${i + 1}`, `규칙 ${i + 1}`, txt, [616, 668 + i * 72, 370, 34], 23, { f: 'Noto Sans KR', w: 600, c: '#1B1E2E' }),
    ]),
    T('bd_foot', '푸터', 'STUDIO MORU · 서울시 강남구', [72, 1032, 700, 24], 17, { f: 'Pretendard', w: 500, c: '#6C7686' }),
  ]);
}

function studioServicesCard(meta: TemplateMeta) {
  const services: Array<[string, string, string]> = [
    ['01', '공간 설계', '주거·리테일 설계와 현장 감리 · 시작 480만 원~'],
    ['02', '리노베이션', '오래된 공간의 동선과 채광을 다시 짜는 작업 · 320만 원~'],
    ['03', '브랜드 스페이스', '쇼룸·팝업 구성과 사인물 디자인 · 260만 원~'],
  ];
  return buildDoc(meta, '#F4EDE1', [
    pic('ss', '아치 그래픽', [72, 72, 360, 420], 'arch-rose'),
    S('ss_bar', '테라코타 바', [72, 560, 10, 150], '#C4563A'),
    T('ss_eyebrow', '아이브로우', 'STUDIO MORU · SERVICES', [110, 558, 480, 26], 20, { f: 'Marcellus', w: 600, c: '#C4563A', ls: 4 }),
    T('ss_title', '제목', '공간의 시작을\n함께합니다', [104, 594, 520, 150], 54, { f: 'Noto Serif KR', w: 700, c: '#2B1D14', lh: 1.24 }),
    T('ss_lead', '리드', '작은 상담에서 현장 방문까지,\n필요한 만큼만 함께합니다.', [474, 120, 534, 90], 25, { f: 'Pretendard', w: 500, c: '#6B5342', lh: 1.55 }),
    ...services.flatMap(([num, title, desc], i) => {
      const y = 232 + i * 178;
      return [
        S(`ss_card${i + 1}`, `${title} 카드`, [474, y, 534, 152], '#FFF9F0', { r: 12 }),
        T(`ss_num${i + 1}`, `${title} 번호`, num, [498, y + 22, 60, 28], 20, { f: 'Marcellus', w: 600, c: '#C4563A' }),
        T(`ss_svc_title${i + 1}`, `${title} 제목`, title, [566, y + 16, 400, 38], 30, { f: 'Noto Sans KR', w: 700, c: '#2B1D14' }),
        T(`ss_svc_desc${i + 1}`, `${title} 설명`, desc, [498, y + 74, 486, 60], 20, { f: 'Pretendard', w: 500, c: '#6B5342', lh: 1.45 }),
      ];
    }),
    S('ss_foot_bg', '문의 바', [72, 760, 936, 68], '#2B1D14', { r: 8 }),
    T('ss_foot_tx', '문의 문구', '상담 문의 · 스튜디오 모루 · 서울시 강남구', [104, 780, 800, 30], 24, { f: 'Noto Sans KR', w: 600, c: '#FFF6EE' }),
    T('ss_place', '안내', '평일 10:00 – 18:00 · 예약제', [72, 852, 600, 24], 18, { f: 'Pretendard', w: 500, c: '#7C6250' }),
  ]);
}

/* ------------------------------- invite ------------------------------- */

function yearEndDinnerInvite(meta: TemplateMeta) {
  const t = ty('Noto Serif KR', 700, 'Pretendard', 500);
  const layers: Layer[] = [
    frame('yd', '외곽 골드 프레임', [52, 52, 976, 1246], '#C9A227', 2),
    frame('yd', '내곽 라인', [72, 72, 936, 1206], '#735F2C', 1),
    T('yd_eyebrow', '아이브로우', 'YEAR-END DINNER · 2027', [80, 132, 920, 30], 22, { f: 'Marcellus', w: 600, c: '#C9A227', ls: 6, align: 'center' }),
    H('yd', '제목', '한 해의 마지막\n저녁에 초대합니다', [84, 204, 912, 180], 62, '#F6EBD8', t, { w: 700, lh: 1.28, align: 'center' }),
    rule('yd', '구분선', [500, 430, 80, 3], '#C9A227'),
    Bd('yd', '초대 문구', '고마웠던 사람들과 조용히 한 해를 마무리하는 자리입니다.', [110, 462, 860, 36], 23, '#C9B8A0', t, { align: 'center' }),
    T('yd_date', '일시', '2027. 12. 23 (목) 19:00', [80, 540, 920, 44], 34, { f: 'Playfair Display', w: 700, c: '#F6EBD8', align: 'center' }),
    T('yd_place', '장소', '비스트로 세라 · 서울시 강남구', [80, 594, 920, 32], 23, { f: 'Pretendard', w: 500, c: '#C9B8A0', align: 'center' }),
    pic('yd', '캔들 사진', [390, 680, 300, 300], 'candle', { fx: 0.5, fy: 0.45 }),
    S('yd_photo_frame', '사진 프레임', [382, 672, 316, 316], 'transparent', { stroke: '#C9A227', sw: 2 }),
    T('yd_rsvp_label', '회신 라벨', 'RSVP', [80, 1032, 920, 26], 19, { f: 'Marcellus', w: 600, c: '#C9A227', ls: 5, align: 'center' }),
    T('yd_rsvp', '회신 안내', '12월 16일까지 회신 · 다카하시 유키 · 하루', [80, 1068, 920, 32], 23, { f: 'Pretendard', w: 500, c: '#F6EBD8', align: 'center' }),
    T('yd_note', '드레스 코드', '복장 · 편하게, 저녁은 캔들 조명 아래에서', [84, 1196, 912, 28], 19, { f: 'Pretendard', w: 500, c: '#A8947A', align: 'center' }),
  ];
  return buildDoc(meta, '#0F1E29', layers);
}

export const BUILDERS: Record<string, TemplateBuilder> = {
  'kori-fragrance-poster': koriPoster,
  'winter-bookmarket-poster': bookmarketPoster,
  'sunrise-yoga-retreat-poster': yogaPoster,
  'kori-fragrance-sns': koriSns,
  'monday-focus-sns': mondayFocusSns,
  'kori-fragrance-detail-ad': koriDetailAd,
  'noir-soundbar-ad': noirSoundbarAd,
  'flower-kit-detail': flowerKitDetail,
  'speaker-spec-detail': speakerSpecDetail,
  'brewing-guide-detail': brewingGuideDetail,
  'brand-guideline-sheet': brandGuidelineSheet,
  'studio-services-card': studioServicesCard,
  'year-end-dinner-invite': yearEndDinnerInvite,
};


