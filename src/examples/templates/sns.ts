import { F, IMG, S, T, templateDoc } from '../kit';
import type { TemplateDesign } from '../types';

/**
 * Shelf 1 — SNS/홍보 카드 (1080×1080, 1:1).
 * Four deliberately different design languages: warm lifestyle, editorial
 * minimal, bold neo-brutal, monochrome fine-art editorial.
 */

const brewArt = {
  id: 'as_t01_brew',
  name: 'morning-brew-art.jpg',
  file: 'templates/art/brew.jpg',
  width: 1080,
  height: 1080,
  bytes: 201431,
};

const bloomArt = {
  id: 'as_t02_bloom',
  name: 'bloom-class-art.jpg',
  file: 'templates/art/bloom.jpg',
  width: 1080,
  height: 1080,
  bytes: 153847,
};

const runArt = {
  id: 'as_t03_run',
  name: 'run-club-art.jpg',
  file: 'templates/art/run.jpg',
  width: 1080,
  height: 1080,
  bytes: 222171,
};

const layerArt = {
  id: 'as_t04_layer',
  name: 'layer-exhibition-art.jpg',
  file: 'templates/art/layer-bw.jpg',
  width: 1080,
  height: 1080,
  bytes: 278167,
};

export const SNS_TEMPLATES: TemplateDesign[] = [
  {
    id: 'morning-brew-sns',
    title: 'MORNING BREW 카페 광고',
    category: 'sns',
    style: '감성 라이프스타일',
    ratio: '1:1',
    width: 1080,
    height: 1080,
    prompt: '따뜻한 크림톤의 카페 신메뉴 인스타그램 광고. 라떼 사진과 부드러운 타이포그래피로.',
    keywords: ['카페', '커피', '라떼', '신메뉴', '인스타', '피드', '감성', '브런치'],
    featured: true,
    assets: [brewArt],
    doc: templateDoc('tpl_morning_brew_sns', 'MORNING BREW 카페 광고', 1080, 1080, '#F6EADB', [
      IMG('t01_bg', '배경 아트', [0, 0, 1080, 1080], brewArt.id),
      T('t01_brand', '브랜드명', 'MORNING BREW', [72, 76, 460, 32], 24, { w: 700, c: '#5A3A22', ls: 5 }),
      T('t01_title', '제목', '오늘의 첫 커피', [68, 126, 760, 112], 92, { w: 800, c: '#2A1A10', lh: 1.15 }),
      T('t01_sub', '부제', '손수 내린 싱글 오리진,\n따뜻한 한 잔으로 시작하는 하루', [72, 256, 640, 104], 31, {
        w: 500,
        c: '#6B4B35',
        lh: 1.5,
      }),
      S('t01_rule', '구분선', [72, 392, 44, 4], '#8A5A38', { r: 2 }),
      S('t01_cta_bg', 'CTA 버튼', [72, 892, 336, 86], '#3E2415', { r: 43 }),
      T('t01_cta', 'CTA 문구', '매장에서 만나기', [72, 914, 336, 42], 28, { w: 700, c: '#FFFFFF', align: 'center' }),
      T('t01_price', '가격', '아메리카노 · ₩4,500', [72, 1000, 320, 34], 25, { w: 600, c: '#694731' }),
    ]),
  },
  {
    id: 'bloom-class',
    title: 'BLOOM 플라워 클래스',
    category: 'sns',
    style: '에디토리얼 미니멀',
    ratio: '1:1',
    width: 1080,
    height: 1080,
    prompt: '아이보리 벽 앞 계절 꽃다발 사진과 고운 명조체로 만든 원데이 플라워 클래스 홍보 카드.',
    keywords: ['꽃', '플라워', '클래스', '원데이', '공방', '모집', '에디토리얼', '아이보리', '감성'],
    assets: [bloomArt],
    doc: templateDoc('tpl_bloom_class', 'BLOOM 플라워 클래스', 1080, 1080, '#F5EFE3', [
      IMG('t02_bg', '배경 아트', [0, 0, 1080, 1080], bloomArt.id),
      T('t02_eyebrow', '아이브로우', 'ONE-DAY FLOWER CLASS', [84, 92, 600, 30], 22, {
        f: F.grotesk,
        w: 600,
        c: '#5F6B52',
        ls: 5,
      }),
      T('t02_title', '제목', '꽃을\n다루는 법', [78, 130, 640, 210], 90, {
        f: F.gowun,
        w: 700,
        c: '#26261F',
        lh: 1.14,
      }),
      T('t02_sub', '부제', '계절의 꽃을 오래 곁에 두는\n원데이 플라워 클래스', [84, 352, 420, 96], 30, {
        f: F.gowun,
        w: 400,
        c: '#4A4A3E',
        lh: 1.55,
      }),
      S('t02_band', '하단 정보 띠', [0, 900, 1080, 180], '#FBF7EE', { o: 0.94 }),
      T('t02_date', '일시', '12. 28 SAT · 오후 2시', [84, 926, 520, 34], 26, { w: 700, c: '#2B2B26', ls: 1 }),
      T('t02_place', '장소 · 정원', '서울시 강남구 블룸 스튜디오 · 4인 소수 정원', [84, 972, 640, 36], 25, {
        f: F.gowun,
        w: 500,
        c: '#4A4A3E',
      }),
      S('t02_cta_bg', 'CTA 버튼', [760, 942, 240, 64], '#2F3A2A', { r: 32 }),
      T('t02_cta', 'CTA 문구', '신청하기 · 8만 원', [760, 960, 240, 32], 23, { w: 700, c: '#FFFFFF', align: 'center' }),
    ]),
  },
  {
    id: 'run-club-30',
    title: 'RUN CLUB 30 러닝 챌린지',
    category: 'sns',
    style: '볼드 네오',
    ratio: '1:1',
    width: 1080,
    height: 1080,
    prompt: '검정과 라임 컬러의 대담한 타이포그래피로 만든 30일 러닝 챌린지 모집 카드. 트랙 위 러너 사진.',
    keywords: ['러닝', '운동', '챌린지', '모집', '스포츠', '볼드', '네오', '라임', '클럽'],
    assets: [runArt],
    doc: templateDoc('tpl_run_club_30', 'RUN CLUB 30 러닝 챌린지', 1080, 1080, '#0F0F0F', [
      S('t03_bg', '배경', [0, 0, 1080, 1080], '#0F0F0F'),
      IMG('t03_photo', '러너 사진', [540, 0, 540, 1080], runArt.id, { crop: [0.23, 0, 0.5, 1] }),
      T('t03_eyebrow', '아이브로우', '2027 WINTER SEASON', [72, 72, 420, 38], 32, { f: F.bebas, w: 400, c: '#D7FF3F', ls: 4 }),
      T('t03_num', '숫자 30', '30', [56, 104, 480, 360], 390, { f: F.bebas, w: 400, c: '#D7FF3F', lh: 0.92 }),
      T('t03_days', 'DAYS', 'DAYS', [64, 462, 460, 92], 92, { f: F.bebas, w: 400, c: '#FFFFFF', lh: 1, ls: 2 }),
      T('t03_title', '제목', '겨울 러닝\n챌린지', [68, 588, 460, 200], 92, { f: F.black, w: 400, c: '#FFFFFF', lh: 1.1 }),
      T('t03_desc', '설명', '매일 3km, 30일 동안.\n완주하면 한정 메달 증정', [72, 806, 450, 84], 27, { w: 500, c: '#B8B8B8', lh: 1.55 }),
      S('t03_cta_bg', 'CTA 버튼', [72, 930, 310, 72], '#D7FF3F'),
      T('t03_cta', 'CTA 문구', '지금 신청하기', [72, 950, 310, 34], 27, { w: 800, c: '#0F0F0F', align: 'center' }),
      T('t03_small', '하단 라벨', 'RUN CLUB · GANGNAM', [72, 1026, 420, 28], 20, { f: F.bebas, w: 400, c: '#7A7A7A', ls: 4 }),
    ]),
  },
  {
    id: 'layer-exhibition',
    title: '빛의 층위 사진 에세이전',
    category: 'sns',
    style: '모노크롬 에디토리얼',
    ratio: '1:1',
    width: 1080,
    height: 1080,
    prompt: '흑백 건축 사진 위에 명조체 제목과 가는 프레임을 얹은 사진 에세이 전시 안내 카드.',
    keywords: ['전시', '사진', '에세이', '갤러리', '흑백', '모노크롬', '건축', '안내'],
    assets: [layerArt],
    doc: templateDoc('tpl_layer_exhibition', '빛의 층위 사진 에세이전', 1080, 1080, '#111111', [
      IMG('t04_bg', '배경 사진', [0, 0, 1080, 1080], layerArt.id),
      S('t04_band', '하단 어두운 띠', [0, 640, 1080, 440], '#0B0B0B', { o: 0.66 }),
      S('t04_frame', '가는 프레임', [36, 36, 1008, 1008], 'transparent', { stroke: '#F2F2F0', sw: 2 }),
      T('t04_eyebrow', '아이브로우', 'PHOTO ESSAY · 2027 WINTER', [76, 690, 600, 28], 22, {
        f: F.grotesk,
        w: 500,
        c: '#CFCFCB',
        ls: 5,
      }),
      T('t04_title', '제목', '빛의 층위', [68, 730, 680, 130], 112, { f: F.nserif, w: 700, c: '#FFFFFF', lh: 1.1 }),
      S('t04_line', '구분선', [76, 892, 56, 3], '#FFFFFF'),
      T('t04_latin', '영문 부제', 'LAYERS OF LIGHT', [152, 874, 420, 32], 24, { f: F.grotesk, w: 500, c: '#E4E4E0', ls: 7 }),
      T('t04_meta', '기간 · 장소', '2027. 1. 9 — 2. 28 · 갤러리 모루, 서울시 강남구', [76, 932, 760, 40], 28, {
        f: F.nserif,
        w: 400,
        c: '#E8E8E8',
      }),
      T('t04_credit', '크레딧', '사진 사토 아오이 · 기획 갤러리 모루', [76, 992, 420, 30], 21, {
        f: F.nserif,
        w: 400,
        c: '#B8B8B3',
      }),
    ]),
  },
];
