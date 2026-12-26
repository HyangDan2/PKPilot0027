import { E, F, IMG, S, T, templateDoc } from '../kit';
import type { TemplateDesign } from '../types';

/**
 * Shelf 5 — 프레젠테이션 표지 (1600×900, 16:9 single-canvas cover).
 * Minimal corporate pitch · editorial research annual cover · architectural
 * black portfolio cover · acid-lime colour-block strategy cover.
 */

const outlookArt = {
  id: 'as_t18_outlook',
  name: 'outlook-cover-art.jpg',
  file: 'templates/art/outlook.jpg',
  width: 1600,
  height: 900,
  bytes: 178215,
};
const archArt = {
  id: 'as_t19_arch',
  name: 'architecture-cover-art.jpg',
  file: 'templates/art/arch.jpg',
  width: 1600,
  height: 900,
  bytes: 205084,
};

export const COVER_TEMPLATES: TemplateDesign[] = [
  {
    id: 'pitch-cover',
    title: 'LOOP 피치덱 표지',
    category: 'cover',
    style: '미니멀 코퍼레이트',
    ratio: '16:9',
    width: 1600,
    height: 900,
    prompt: '아이보리 바탕에 딥 네이비 타이틀과 라임 포인트 링 그래픽이 있는 스타트업 투자 제안서 표지.',
    keywords: ['피치덱', '제안서', '스타트업', '투자', '표지', '프레젠테이션', '미니멀', '네이비'],
    assets: [],
    doc: templateDoc('tpl_pitch_cover', 'LOOP 피치덱 표지', 1600, 900, '#F4F2EC', [
      S('t17_bg', '배경', [0, 0, 1600, 900], '#F4F2EC'),
      S('t17_logo_sq', '로고 마크', [84, 74, 30, 30], '#14213D'),
      T('t17_logo', '로고명', 'LOOP', [128, 66, 180, 42], 34, { f: F.grotesk, w: 700, c: '#14213D', ls: 2 }),
      T('t17_meta', '덱 구분', 'Series A · 2027', [1100, 76, 416, 30], 24, { f: F.grotesk, w: 500, c: '#6B7280', align: 'right' }),
      T('t17_title', '제목', '다시 돌아오는\n포장', [76, 248, 1000, 300], 130, { w: 800, c: '#14213D', lh: 1.12 }),
      T('t17_sub', '부제', '순환형 배달 용기 구독 서비스 — 시리즈 A 투자 제안서', [84, 574, 940, 42], 32, { w: 500, c: '#4B5563' }),
      E('t17_ring', '링 그래픽', [1180, 318, 280, 280], 'transparent', { stroke: '#14213D', sw: 26 }),
      E('t17_dot', '포인트 점', [1340, 506, 72, 72], '#C7F464'),
      S('t17_rule', '하단 구분선', [84, 762, 1432, 2], '#D6D2C6'),
      T('t17_bottom', '팀 · 날짜', 'LOOP 팀 · 2027. 02. 05', [84, 790, 600, 30], 24, { w: 500, c: '#6B7280' }),
      T('t17_page', '페이지 라벨', '01 — COMPANY DECK', [1100, 788, 416, 30], 24, { f: F.grotesk, w: 600, c: '#6B7280', align: 'right', ls: 2 }),
    ]),
  },
  {
    id: 'outlook-cover',
    title: 'Design Outlook 2027 표지',
    category: 'cover',
    style: '에디토리얼 리서치',
    ratio: '16:9',
    width: 1600,
    height: 900,
    prompt: '크림 바탕 왼쪽 세리프 타이틀과 오른쪽 추상 리소그래프 아트웍이 있는 연간 리포트 표지.',
    keywords: ['리포트', '연간', '리서치', '트렌드', '표지', '에디토리얼', '세리프', '아웃룩'],
    assets: [outlookArt],
    doc: templateDoc('tpl_outlook_cover', 'Design Outlook 2027 표지', 1600, 900, '#F3EDE3', [
      S('t18_bg', '배경', [0, 0, 1600, 900], '#F3EDE3'),
      IMG('t18_art', '추상 아트웍', [600, 0, 1000, 900], outlookArt.id, { crop: [0.25, 0, 0.625, 1] }),
      T('t18_eyebrow', '아이브로우', 'ANNUAL REPORT · 2027', [72, 96, 480, 28], 22, { f: F.grotesk, w: 600, c: '#B05A3C', ls: 5 }),
      T('t18_title', '제목', 'Design\nOutlook\n2027', [66, 176, 500, 360], 118, { f: F.playfair, w: 700, c: '#221E1B', lh: 0.98 }),
      S('t18_line', '구분선', [72, 566, 64, 3], '#B05A3C'),
      T('t18_sub', '부제', '디자인과 기술,\n소비의 다음 장면', [72, 594, 460, 100], 32, { f: F.nserif, w: 500, c: '#3A322C', lh: 1.5 }),
      T('t18_bottom', '발간 정보', '리서치센터 발간 · VOL. 09', [72, 792, 460, 30], 24, { w: 500, c: '#7A6E64' }),
    ]),
  },
  {
    id: 'architecture-cover',
    title: 'FORM & VOID 건축 포트폴리오 표지',
    category: 'cover',
    style: '아키텍처 에디토리얼',
    ratio: '16:9',
    width: 1600,
    height: 900,
    prompt: '웜 아이보리 바탕에 검은 대형 타이포그래피와 오른쪽 건축 파사드 사진을 나란히 놓은 건축 포트폴리오 표지.',
    keywords: ['건축', '포트폴리오', '표지', '아키텍처', '모노', '블랙', '프레젠테이션', '건축사'],
    assets: [archArt],
    doc: templateDoc('tpl_architecture_cover', 'FORM & VOID 건축 포트폴리오 표지', 1600, 900, '#F3EEE5', [
      S('t19_bg', '배경', [0, 0, 1600, 900], '#F3EEE5'),
      IMG('t19_photo', '건축 사진', [900, 60, 640, 780], archArt.id, { crop: [0.27, 0, 0.4615, 1] }),
      S('t19_accent_bar', '테라코타 바', [860, 60, 14, 780], '#C4563A'),
      T('t19_eyebrow', '아이브로우', 'ARCHITECTURE PORTFOLIO — 2027', [72, 84, 660, 26], 20, { f: F.grotesk, w: 600, c: '#8A857C', ls: 5 }),
      T('t19_title', '제목', 'FORM\n&\nVOID', [56, 130, 760, 420], 144, { f: F.grotesk, w: 700, c: '#17181A', lh: 0.98 }),
      T('t19_sub', '부제', '형태와 여백의 건축', [64, 636, 640, 48], 36, { f: F.nserif, w: 500, c: '#3A3833' }),
      S('t19_line', '구분선', [64, 706, 64, 4], '#C4563A'),
      T('t19_desc', '설명', '빛과 콘크리트, 그리고 비움의 비례를 기록한 선집.', [64, 730, 680, 36], 24, { w: 500, c: '#6B665D' }),
      T('t19_bottom', '연도 · 선집', '2027 SELECTED WORKS', [64, 804, 560, 28], 22, { f: F.grotesk, w: 500, c: '#8A857C', ls: 4 }),
      T('t19_office', '사무소 · 대표', '건축사사무소 소라 · 하야시 렌', [64, 842, 560, 30], 24, { w: 500, c: '#3A3833' }),
    ]),
  },
  {
    id: 'strategy-cover',
    title: 'BRAND STRATEGY PLAYBOOK 표지',
    category: 'cover',
    style: '컬러블록 볼드',
    ratio: '16:9',
    width: 1600,
    height: 900,
    prompt: '애시드 라임 바탕에 검정 그로테스크 대형 타이틀과 바이올렛 컬러블록이 대비되는 브랜드 전략 제안서 표지.',
    keywords: ['브랜드', '전략', '제안서', '표지', '플레이북', '컬러블록', '볼드', '라임', '바이올렛'],
    assets: [],
    doc: templateDoc('tpl_strategy_cover', 'BRAND STRATEGY PLAYBOOK 표지', 1600, 900, '#D8FF3E', [
      S('t20_bg', '배경', [0, 0, 1600, 900], '#D8FF3E'),
      S('t20_panel', '바이올렛 패널', [1080, 0, 520, 900], '#3B1E8C'),
      T('t20_eyebrow', '아이브로우', 'PROPOSAL · VOL. 02', [68, 66, 520, 30], 24, { f: F.grotesk, w: 600, c: '#111111', ls: 8 }),
      T('t20_title', '제목', 'BRAND\nSTRATEGY\nPLAYBOOK', [62, 124, 960, 370], 118, { f: F.grotesk, w: 700, c: '#111111', lh: 1.0 }),
      T('t20_sub', '부제', '브랜드의 다음 10년을 설계하다', [68, 524, 900, 56], 44, { w: 800, c: '#111111' }),
      T('t20_desc', '구성', '시장 분석 · 포지셔닝 · 아이덴티티 · 보이스', [68, 596, 800, 36], 28, { w: 500, c: '#2B2B2B' }),
      T('t20_bottom', '발행', 'HD2Lab BRAND CONSULTING', [68, 800, 620, 28], 22, { f: F.grotesk, w: 600, c: '#111111', ls: 4 }),
      T('t20_year', '연도', '2027', [1124, 72, 300, 40], 30, { f: F.grotesk, w: 600, c: '#D8FF3E', ls: 4 }),
      T('t20_num', '챕터 번호', '01', [1104, 496, 470, 300], 300, { f: F.grotesk, w: 700, c: '#FFFFFF', lh: 0.9 }),
      T('t20_deck', '챕터 라벨', 'STRATEGY DECK', [1128, 822, 400, 28], 22, { f: F.grotesk, w: 500, c: '#D8FF3E', ls: 5 }),
    ]),
  },
];
