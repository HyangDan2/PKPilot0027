#!/usr/bin/env node
/**
 * HD2Lab REV06 — reusable asset library expansion (240 new original assets).
 *
 * Every item is an HD2Lab original drawn procedurally with the Canvas 2D API in
 * headless Chromium — no third-party photos, stock art, logos, faces or text
 * baked into images. Outputs:
 *   public/assets/library/<key>.webp  (1200×1200, q0.84) — backgrounds / textures / patterns / illustrations
 *   public/assets/library/<key>.png   (800×800, transparent) — icons / frames / badges / decor
 *   public/assets/library/thumbs/<key>.webp (320px thumbnails)
 *   src/library/generated.json        (metadata: name, category, tags, bytes, sha256, license)
 *
 *   node tools/assets/gen-rev06-library.mjs [--only bg,tex]
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const OUT = path.join(REPO, 'public/assets/library');
const THUMBS = path.join(OUT, 'thumbs');
const MANIFEST = path.join(REPO, 'src/library/generated.json');
const CHROME = process.env.PW_CHROMIUM || '/workspace/.pw-browsers/chromium-1259/chrome-linux64/chrome';
const FULL = 1200;
const ICON = 800;

/* ------------------------------------------------------------------ */
/* Catalog data (key, Korean name, category, tags, drawing spec)       */
/* ------------------------------------------------------------------ */

const CATS = {
  background: '배경',
  texture: '텍스처',
  pattern: '패턴',
  illustration: '일러스트',
  icon: '아이콘',
  frame: '프레임',
  badge: '배지',
  decor: '편집 요소',
};

const items = [];
const add = (key, name, category, tags, family, params = {}, opts = {}) =>
  items.push({ key, name, category, tags, family, params, transparent: Boolean(opts.transparent), size: opts.size || (opts.transparent ? ICON : FULL) });

/* ---------------- A. Backgrounds (32) ---------------- */
const MESHES = [
  ['bg-aurora-mist', '오로라 미스트 메시', ['#071A2B', '#0F3B4C'], ['#2DD4BF', '#7C3AED', '#2563EB', '#38BDF8'], ['오로라', '미스트', '청록', '밤', '신비', '배경']],
  ['bg-sunset-ember', '선셋 엠버 메시', ['#2A0E1A', '#6B1E2B'], ['#FF7A45', '#FFB86B', '#C2185B', '#F97316'], ['노을', '엠버', '주황', '따뜻', '배경']],
  ['bg-peach-sorbet', '피치 소르베 메시', ['#FFE7D6', '#FFD1C2'], ['#FFB38A', '#FF8FA3', '#FFF2B2', '#FFD9C9'], ['피치', '파스텔', '복숭아', '부드러운', '배경']],
  ['bg-ocean-tide', '오션 타이드 메시', ['#032B3A', '#0B4F6C'], ['#22D3EE', '#0EA5E9', '#A5F3FC', '#155E75'], ['바다', '물결', '청록', '딥블루', '배경']],
  ['bg-lavender-haze', '라벤더 헤이즈 메시', ['#2A1B4A', '#4C2A78'], ['#C4B5FD', '#F0ABFC', '#818CF8', '#A78BFA'], ['라벤더', '보라', '퍼플', '몽환', '배경']],
  ['bg-forest-mist', '포레스트 미스트 메시', ['#0C1F17', '#1B3A2A'], ['#4ADE80', '#A3E635', '#0D9488', '#34D399'], ['숲', '포레스트', '그린', '자연', '배경']],
  ['bg-sand-dune', '샌드 듄 메시', ['#E8D5B5', '#D9B98C'], ['#F6E7C8', '#C99A6A', '#FEF3C7', '#E7C9A0'], ['모래', '샌드', '베이지', '웜톤', '배경']],
  ['bg-rose-quartz', '로즈 쿼츠 메시', ['#FDE7EC', '#F7C6D2'], ['#F9A8D4', '#FECDD3', '#FFF1F2', '#F472B6'], ['로즈', '핑크', '쿼츠', '러블리', '배경']],
  ['bg-midnight-neon', '미드나이트 네온 메시', ['#050510', '#0E0B2A'], ['#22D3EE', '#F472B6', '#A78BFA', '#60A5FA'], ['네온', '미드나이트', '사이버', '밤', '배경']],
  ['bg-sage-morning', '세이지 모닝 메시', ['#DDE7DB', '#C4D3C0'], ['#F0F4E8', '#A7C4A0', '#E9DCC9', '#D4E0CF'], ['세이지', '아침', '그린', '차분', '배경']],
  ['bg-amber-glow', '앰버 글로우 메시', ['#2A160A', '#4A2410'], ['#F59E0B', '#FBBF24', '#FB923C', '#B45309'], ['앰버', '골드', '글로우', '따뜻', '배경']],
  ['bg-ice-blue', '아이스 블루 메시', ['#E6F1F8', '#C7DEEF'], ['#FFFFFF', '#93C5FD', '#BAE6FD', '#60A5FA'], ['아이스', '블루', '시원', '맑은', '배경']],
];
for (const [key, name, base, blobs, tags] of MESHES) add(key, name, 'background', [...tags, '메시', '그라디언트'], 'mesh', { base, blobs });

const BANDS = [
  ['bg-dusk-horizontal', '더스크 수평 그라디언트', ['#0B132B', '#3A2C5A', '#E07A5F'], 0, ['더스크', '수평', '노을', '배경']],
  ['bg-citrus-twist', '시트러스 트위스트', ['#FFD166', '#FF8C42', '#FF595E'], 0.5, ['시트러스', '오렌지', '활기', '배경']],
  ['bg-emerald-depth', '에메랄드 딥 그라디언트', ['#022C22', '#065F46', '#34D399'], 0.25, ['에메랄드', '딥그린', '고급', '배경']],
  ['bg-coral-flare', '코랄 플레어', ['#FFF1E6', '#FFB4A2', '#FF6B6B'], 0.75, ['코랄', '플레어', '따뜻', '배경']],
  ['bg-steel-sky', '스틸 스카이', ['#E2E8F0', '#94A3B8', '#475569'], 0.6, ['스틸', '하늘', '쿨톤', '배경']],
  ['bg-plum-velvet', '플럼 벨벳', ['#1A0B2E', '#5B1F6E', '#C084FC'], 0.35, ['플럼', '벨벳', '보라', '배경']],
  ['bg-mint-cream', '민트 크림', ['#F0FDF4', '#BBF7D0', '#6EE7B7'], 0.45, ['민트', '크림', '청량', '배경']],
  ['bg-copper-dusk', '카퍼 더스크', ['#1C1008', '#7C3E1D', '#F0A868'], 0.3, ['카퍼', '구리', '브라운', '배경']],
];
for (const [key, name, stops, angle, tags] of BANDS) add(key, name, 'background', [...tags, '그라디언트'], 'gradBand', { stops, angle });

const AMBIENTS = [
  ['bg-sun-rays', '햇살 광선', 'sunRays', { bg: '#FFF4DC', ray: '#FFD27A', cx: 0.12, cy: 0.08 }, ['햇살', '광선', '아침', '웜', '배경']],
  ['bg-bokeh-gold', '골드 보케', 'bokeh', { bg: ['#1B1308', '#3A2A12'], colors: ['#FFD166', '#FFB347', '#FFF3C4'], seed: 21 }, ['보케', '골드', '축제', '밤', '배경']],
  ['bg-bokeh-blush', '블러시 보케', 'bokeh', { bg: ['#FFF1F2', '#FFE0E6'], colors: ['#F9A8D4', '#FDBA74', '#FFFFFF', '#FECDD3'], seed: 22 }, ['보케', '블러시', '핑크', '로맨틱', '배경']],
  ['bg-soft-arches', '소프트 아치', 'arches', { bg: '#F6EFE6', colors: ['#E8B4A0', '#C97B63', '#7C4A3A', '#EBC9B8'], seed: 23 }, ['아치', '건축', '테라코타', '배경']],
  ['bg-layered-waves', '레이어드 웨이브', 'waves', { bg: '#EAF4F6', colors: ['#BDE0E6', '#7FC8D4', '#3E9DB0', '#1F6F8B'], seed: 24 }, ['물결', '웨이브', '바다', '배경']],
  ['bg-glass-panes', '글래스 팬', 'glass', { bg: ['#1E293B', '#334155'], colors: ['rgba(255,255,255,0.16)', 'rgba(147,197,253,0.18)', 'rgba(244,114,182,0.14)'], seed: 25 }, ['유리', '글래스', '프로스티드', '모던', '배경']],
  ['bg-horizon-lines', '호라이즌 라인', 'horizon', { bg: ['#1F1B3A', '#F97316'], sun: '#FDE68A', seed: 26 }, ['지평선', '노을', '라인', '배경']],
  ['bg-orb-focus', '오브 포커스', 'orb', { bg: ['#0B1120', '#1E1B4B'], orb: ['#A78BFA', '#F472B6', '#38BDF8'], seed: 27 }, ['오브', '구체', '글로우', '미래', '배경']],
  ['bg-confetti-soft', '컨페티 소프트', 'confetti', { bg: '#FFF8EE', colors: ['#F4A261', '#E76F51', '#2A9D8F', '#E9C46A', '#A8DADC'], seed: 28 }, ['컨페티', '축하', '파스텔', '배경']],
  ['bg-topo-lines', '토포 컨투어', 'topo', { bg: '#0F2A22', line: '#7DD3A8', seed: 29 }, ['등고선', '토포', '지형', '숲', '배경']],
  ['bg-halftone-grad', '하프톤 그라디언트', 'halftoneGrad', { bg: '#F6F1E7', dot: '#1E3A5F', seed: 30 }, ['하프톤', '도트', '레트로', '배경']],
  ['bg-studio-purple', '스튜디오 퍼플 빔', 'studio', { bg: '#140D24', spot: ['#7C3AED', '#C4B5FD'], seed: 31 }, ['스튜디오', '퍼플', '스포트라이트', '배경']],
];
for (const [key, name, family, params, tags] of AMBIENTS) add(key, name, 'background', [...tags, '배경'], family, params);

/* ---------------- B. Textures (26) ---------------- */
const TEXTURES = [
  ['tex-paper-fine', '파인 페이퍼', 'paper', { base: '#F7F2E8', fiber: 'rgba(120,90,52,0.09)', seed: 101 }, ['종이', '페이퍼', '아이보리', '텍스처']],
  ['tex-paper-recycled', '리사이클드 페이퍼', 'paper', { base: '#E8E2D4', fiber: 'rgba(80,70,55,0.16)', seed: 102, specks: true }, ['재생지', '종이', '빈티지', '텍스처']],
  ['tex-linen-weave', '리넨 위브', 'weave', { base: '#EFE6D6', line: 'rgba(120,95,65,0.16)', step: 7, seed: 103 }, ['리넨', '패브릭', '직물', '텍스처']],
  ['tex-canvas-raw', '캔버스 로우', 'weave', { base: '#D8C9A8', line: 'rgba(95,75,45,0.22)', step: 11, seed: 104 }, ['캔버스', '화방', '텍스처']],
  ['tex-denim-indigo', '데님 인디고', 'weave', { base: '#1E3A5F', line: 'rgba(180,205,235,0.16)', step: 5, seed: 105 }, ['데님', '인디고', '청바지', '텍스처']],
  ['tex-kraft-fiber', '크래프트 파이버', 'paper', { base: '#C69C6D', fiber: 'rgba(70,45,20,0.2)', seed: 106, specks: true }, ['크래프트', '종이', '빈티지', '텍스처']],
  ['tex-concrete-grey', '콘크리트 그레이', 'concrete', { base: '#A9A9A5', seed: 107 }, ['콘크리트', '회색', '미니멀', '텍스처']],
  ['tex-plaster-white', '플라스터 화이트', 'concrete', { base: '#EDEAE4', seed: 108, soft: true }, ['회벽', '플라스터', '화이트', '텍스처']],
  ['tex-marble-veins', '마블 베인', 'marble', { base: '#F4F1EA', vein: 'rgba(110,105,120,0.35)', accent: 'rgba(190,160,120,0.25)', seed: 109 }, ['대리석', '마블', '고급', '텍스처']],
  ['tex-marble-green', '그린 마블', 'marble', { base: '#123B2E', vein: 'rgba(210,235,215,0.28)', accent: 'rgba(232,200,130,0.25)', seed: 110 }, ['대리석', '그린', '럭셔리', '텍스처']],
  ['tex-terrazzo-sand', '테라조 샌드', 'terrazzo', { base: '#EFE5D2', colors: ['#C97B63', '#7D9B5A', '#E2B04A', '#3F3A36', '#8FB7C4'], seed: 111 }, ['테라조', '샌드', '인테리어', '텍스처']],
  ['tex-watercolor-rose', '워터컬러 로즈', 'watercolor', { base: '#FFF4F1', colors: ['#F4A6A6', '#E76F8A', '#FFD3B6', '#C084B8'], seed: 112 }, ['수채화', '로즈', '핑크', '텍스처']],
  ['tex-watercolor-sage', '워터컬러 세이지', 'watercolor', { base: '#F4F7EE', colors: ['#A7C4A0', '#6B8F71', '#DDE7C7', '#B8D4B0'], seed: 113 }, ['수채화', '세이지', '그린', '텍스처']],
  ['tex-watercolor-sky', '워터컬러 스카이', 'watercolor', { base: '#F2F7FB', colors: ['#9CC9E3', '#5B9BD5', '#CBDDF0', '#8AA8C7'], seed: 114 }, ['수채화', '스카이', '블루', '텍스처']],
  ['tex-riso-grain', '리소 그레인', 'grain', { colors: ['#FF5C5C', '#2D6CDF', '#FFD23F'], bg: '#F5F0E4', seed: 115 }, ['리소', '그레인', '프린트', '텍스처']],
  ['tex-halftone-ink', '하프톤 잉크', 'halftoneTex', { bg: '#F1ECE1', dot: '#1B1B1B', seed: 116 }, ['하프톤', '신문', '잉크', '텍스처']],
  ['tex-gold-foil', '골드 포일', 'foil', { base: ['#3A2410', '#7A4A17', '#C98A3D'], light: 'rgba(255,225,150,0.35)', seed: 117 }, ['금박', '골드', '포일', '텍스처']],
  ['tex-silver-brushed', '실버 브러시드', 'foil', { base: ['#B8BDC4', '#7C8490', '#D9DEE3'], light: 'rgba(255,255,255,0.4)', seed: 118, horizontal: true }, ['실버', '메탈', '브러시', '텍스처']],
  ['tex-frosted-glass', '프로스티드 글래스', 'frosted', { base: ['#DCE8F0', '#B8CEE0'], seed: 119 }, ['프로스티드', '유리', '쿨', '텍스처']],
  ['tex-chalkboard', '칠판 텍스처', 'chalk', { base: '#1F2A28', seed: 120 }, ['칠판', '분필', '교실', '텍스처']],
  ['tex-cork-board', '코르크 보드', 'cork', { base: '#B98A55', seed: 121 }, ['코르크', '보드', '따뜻', '텍스처']],
  ['tex-brick-wall', '브릭 월', 'brick', { brick: ['#A9553F', '#8E4634', '#B9684D'], mortar: '#E6DACB', seed: 122 }, ['벽돌', '브릭', '도시', '텍스처']],
  ['tex-wood-oak', '오크 우드', 'wood', { base: ['#C89B6A', '#A87A4B'], line: 'rgba(90,55,25,0.3)', seed: 123 }, ['나무', '오크', '우드', '텍스처']],
  ['tex-wood-walnut', '월넛 우드', 'wood', { base: ['#5A3B24', '#3A2416'], line: 'rgba(20,10,5,0.4)', seed: 124 }, ['나무', '월넛', '다크우드', '텍스처']],
  ['tex-corrugated', '코러게이티드', 'corrugated', { base: ['#D9D9D2', '#A9ADA9'], seed: 125 }, ['골판지', '줄무늬', '산업', '텍스처']],
  ['tex-sand-ripples', '샌드 리플', 'ripples', { base: ['#E9D8B8', '#D6BE92'], line: 'rgba(120,90,50,0.22)', seed: 126 }, ['모래', '물결', '사막', '텍스처']],
];
const texTags = { paper: '종이', weave: '직물', concrete: '콘크리트', marble: '대리석', terrazzo: '테라조', watercolor: '수채화', grain: '프린트', halftoneTex: '하프톤', foil: '메탈', frosted: '유리', chalk: '분필', cork: '코르크', brick: '벽돌', wood: '우드', corrugated: '골판', ripples: '모래' };
for (const [key, name, family, params, tags] of TEXTURES) add(key, name, 'texture', [...tags, '질감'], family, params);

/* ---------------- C. Patterns (30) ---------------- */
const PATTERNS = [
  ['pat-stripes-vertical', '버티컬 스트라이프', 'stripes', { bg: '#F7F1E6', colors: ['#1F3A5F', '#E0B25B'], mode: 'vertical', n: 16 }, ['스트라이프', '세로줄', '패턴']],
  ['pat-stripes-diagonal', '다이애고널 스트라이프', 'stripes', { bg: '#FBEDE4', colors: ['#E76F51', '#2A9D8F'], mode: 'diagonal', n: 14 }, ['스트라이프', '대각선', '패턴']],
  ['pat-stripes-thin-pinstripe', '핀스트라이프', 'stripes', { bg: '#14213D', colors: ['#F5F5F5'], mode: 'vertical', n: 60, thin: true }, ['핀스트라이프', '정장', '패턴']],
  ['pat-awning-red', '레드 어닝', 'stripes', { bg: '#FFF8F0', colors: ['#D9483B', '#FFFFFF'], mode: 'vertical', n: 10, thick: true }, ['어닝', '빨강', '상점', '패턴']],
  ['pat-awning-teal', '틸 어닝', 'stripes', { bg: '#F2FAF8', colors: ['#1F8A8A', '#FFFFFF'], mode: 'vertical', n: 12, thick: true }, ['어닝', '청록', '카페', '패턴']],
  ['pat-stripes-bauhaus', '바우하우스 스트라이프 블록', 'stripes', { bg: '#F5EFE3', colors: ['#E2B04A', '#1E3A5F', '#C8553D', '#2E4A34'], mode: 'blocks' }, ['바우하우스', '블록', '패턴']],
  ['pat-dots-grid', '도트 그리드', 'dots', { bg: '#FFFBF4', dot: '#E76F51', step: 70, r: 14 }, ['도트', '그리드', '패턴']],
  ['pat-dots-offset', '오프셋 도트', 'dots', { bg: '#1F3A5F', dot: '#F2D28B', step: 68, r: 12, offset: true }, ['도트', '오프셋', '패턴']],
  ['pat-dots-fade', '페이드 도트', 'dots', { bg: '#0E1B2E', dot: '#7DD3FC', step: 54, r: 16, fade: true }, ['도트', '페이드', '그라디언트', '패턴']],
  ['pat-confetti-pop', '컨페티 팝', 'dots', { bg: '#FFF4D6', dot: 'multi', step: 90, r: 16, confetti: true, seed: 210 }, ['컨페티', '컬러', '축하', '패턴']],
  ['pat-polka-rose', '폴카 도트 로즈', 'dots', { bg: '#FBE4EA', dot: '#D96C8A', step: 100, r: 26 }, ['폴카', '핑크', '패턴']],
  ['pat-gingham-navy', '깅엄 네이비', 'gingham', { bg: '#FFFFFF', line: 'rgba(30,58,95,0.55)', step: 90 }, ['깅엄', '체크', '네이비', '패턴']],
  ['pat-gingham-sage', '깅엄 세이지', 'gingham', { bg: '#F6F7F0', line: 'rgba(107,143,113,0.55)', step: 80 }, ['깅엄', '세이지', '체크', '패턴']],
  ['pat-checker-black', '체커 블랙', 'checker', { bg: '#F2EFE8', dark: '#151515', step: 120 }, ['체커', '흑백', '패턴']],
  ['pat-checker-pastel', '체커 파스텔', 'checker', { bg: '#FFE9D6', dark: '#F7B8C4', step: 120 }, ['체커', '파스텔', '패턴']],
  ['pat-houndstooth', '하운드투스', 'houndstooth', { bg: '#F2EDE4', ink: '#1E1E1E', step: 110 }, ['하운드투스', '트위드', '패턴']],
  ['pat-argyle-knit', '아가일 니트', 'argyle', { bg: '#F4EFE6', colors: ['#1F3A5F', '#C8553D', '#E2B04A'], step: 160 }, ['아가일', '니트', '패턴']],
  ['pat-herringbone', '헤링본', 'herringbone', { bg: '#E9E2D4', ink: '#2B2B2B', step: 70 }, ['헤링본', '우드', '패턴']],
  ['pat-tartan-camel', '타탄 카멜', 'tartan', { base: '#D9B98C', colors: ['#7C2D12', '#1F2937', '#F5F5F5'], step: 150 }, ['타탄', '카멜', '패턴']],
  ['pat-plaid-mono', '플레이드 모노', 'tartan', { base: '#EDEDED', colors: ['#111111', '#777777', '#FFFFFF'], step: 120 }, ['플레이드', '체크', '모노', '패턴']],
  ['pat-chevron-sand', '셰브런 샌드', 'chevron', { bg: '#F3E7D3', colors: ['#C97B63', '#2E4A34'], step: 90 }, ['셰브런', '지그재그', '패턴']],
  ['pat-scallop-aqua', '스캘럽 아쿠아', 'scallop', { bg: '#E6F6F5', ink: '#2A9D8F', step: 100 }, ['스캘럽', '물결', '청록', '패턴']],
  ['pat-scallop-cream', '스캘럽 크림', 'scallop', { bg: '#FFF8EC', ink: '#D9A86C', step: 90 }, ['스캘럽', '크림', '패턴']],
  ['pat-moroccan-floral', '모로칸 플로럴', 'moroccan', { bg: '#F5EFE3', ink: '#1F6F8B', accent: '#E2B04A', step: 150 }, ['모로칸', '타일', '패턴']],
  ['pat-lattice-brass', '래티스 브라스', 'lattice', { bg: '#10241E', ink: '#E2B04A', step: 120 }, ['격자', '브라스', '아르데코', '패턴']],
  ['pat-waves-retro', '웨이브 레트로', 'wavesPat', { bg: '#FDF0D5', colors: ['#C8553D', '#2E4A34', '#E2B04A'], step: 70 }, ['웨이브', '레트로', '패턴']],
  ['pat-hex-navy', '헥사곤 네이비', 'hex', { bg: '#0E1A33', ink: '#4F79FF', accent: '#F2B33D', step: 100 }, ['헥사곤', '패턴', '테크']],
  ['pat-arc-deco', '아르데코 아치', 'arcDeco', { bg: '#0E1A26', inks: ['#D4AF37', '#F5E6C8', '#8FB7C4'], step: 140 }, ['아르데코', '아치', '패턴']],
  ['pat-sunburst-cream', '선버스트 크림', 'sunburstPat', { bg: '#FBF2DF', ink: '#D9A05B', cx: 0.5, cy: 0.5 }, ['선버스트', '복고', '패턴']],
  ['pat-palm-leaf', '팜 리프 패턴', 'palmPat', { bg: '#F6F1E3', ink: '#2E6B55', accent: '#C9A227', seed: 230 }, ['팜', '열대', '패턴']],
];
for (const [key, name, family, params, tags] of PATTERNS) add(key, name, 'pattern', [...tags, '패턴'], family, params.constructor === Object ? params : {});

/* ---------------- D. Illustrations (40) ---------------- */
const ILLS = [
  ['ill-bauhaus-primary', '바우하우스 프라이머리', 'bauhaus', { bg: '#F4EDE1', colors: ['#D62828', '#F7B32B', '#1D3557', '#2A9D8F'], seed: 301 }, ['바우하우스', '기하', '빨강', '파랑', '일러스트']],
  ['ill-bauhaus-pastel', '바우하우스 파스텔', 'bauhaus', { bg: '#FBF3F0', colors: ['#F6A6B2', '#FFD6A5', '#A0C4FF', '#BDB2FF'], seed: 302 }, ['바우하우스', '파스텔', '기하', '일러스트']],
  ['ill-bauhaus-rust', '바우하우스 러스트', 'bauhaus', { bg: '#EFE4D2', colors: ['#C8553D', '#E2B04A', '#2E4A34', '#1C1C1C'], seed: 303 }, ['바우하우스', '러스트', '기하', '일러스트']],
  ['ill-bauhaus-mono', '바우하우스 모노', 'bauhaus', { bg: '#EFEFEC', colors: ['#151515', '#555555', '#9A9A9A', '#151515'], seed: 304 }, ['바우하우스', '흑백', '모노', '일러스트']],
  ['ill-bauhaus-arc', '바우하우스 아크', 'bauhaus', { bg: '#F5EFE3', colors: ['#1F3A5F', '#E2B04A', '#E76F51', '#2A9D8F'], seed: 305, arcs: true }, ['바우하우스', '아치', '기하', '일러스트']],
  ['ill-bauhaus-grid', '바우하우스 그리드', 'bauhaus', { bg: '#F7F2E8', colors: ['#151515', '#D62828', '#1D3557', '#F7B32B'], seed: 306, grid: true }, ['바우하우스', '그리드', '기하', '일러스트']],
  ['ill-sunrise-arch', '선라이즈 아치', 'sunrise', { bg: '#FDEBD3', colors: ['#FFB07A', '#FF8A5B', '#E2573A', '#7A2E1F'], seed: 307 }, ['일출', '아치', '노을', '일러스트']],
  ['ill-moon-phases', '문 페이즈', 'moon', { bg: '#0E1230', moon: '#F5E6C8', halo: '#4C5B9E', seed: 308 }, ['달', '위상', '밤', '일러스트']],
  ['ill-starry-hills', '스타리 힐스', 'hills', { bg: ['#0B132B', '#3A2C5A'], colors: ['#1F2A4A', '#2E3B66', '#4B5C8C'], star: '#FFE9A8', seed: 309 }, ['별', '언덕', '밤', '일러스트']],
  ['ill-clouds-dream', '클라우드 드림', 'clouds', { bg: '#DDEEFF', colors: ['#FFFFFF', '#C7DDF7', '#A9C8F0'], sun: '#FFE08A', seed: 310 }, ['구름', '하늘', '몽환', '일러스트']],
  ['ill-mountains-layer', '마운틴 레이어', 'mountains', { bg: '#F3E9DA', colors: ['#B7C4B1', '#7D9B8A', '#3E5C4B', '#1F2E22'], sun: '#E9B872', seed: 311 }, ['산', '레이어', '자연', '일러스트']],
  ['ill-city-skyline', '시티 스카이라인', 'city', { bg: '#FCE9D9', colors: ['#2B2D42', '#8D99AE', '#EF233C', '#F7B32B'], seed: 312 }, ['도시', '스카이라인', '빌딩', '일러스트']],
  ['ill-rainbow-arch', '레인보우 아치', 'rainbow', { bg: '#FFF8EE', colors: ['#E76F51', '#F4A261', '#E9C46A', '#2A9D8F', '#264653'], seed: 313 }, ['무지개', '아치', '파스텔', '일러스트']],
  ['ill-stars-burst', '스타 버스트', 'starburst', { bg: '#1B1440', colors: ['#FDE68A', '#F472B6', '#60A5FA', '#FFFFFF'], seed: 314 }, ['별', '버스트', '축하', '일러스트']],
  // botanical (10)
  ['ill-botanical-eucalyptus', '유칼립투스 가지', 'botanical', { bg: '#F3F6EE', palette: ['#7FA88A', '#A8C3A0', '#5C7F6B'], kind: 'eucalyptus', seed: 320 }, ['유칼립투스', '식물', '보태니컬', '일러스트']],
  ['ill-botanical-olive', '올리브 가지', 'botanical', { bg: '#F7F3E7', palette: ['#6B7F4E', '#A3B18A', '#3F4A2D'], kind: 'olive', seed: 321 }, ['올리브', '가지', '보태니컬', '일러스트']],
  ['ill-botanical-monstera', '몬스테라 잎', 'botanical', { bg: '#EEF4EC', palette: ['#2F6B4F', '#3E8C68', '#1E4A38'], kind: 'monstera', seed: 322 }, ['몬스테라', '열대', '잎', '일러스트']],
  ['ill-botanical-palm', '팜 리프', 'botanical', { bg: '#F8F2E4', palette: ['#3F7D5E', '#82B08D', '#245440'], kind: 'palm', seed: 323 }, ['팜', '야자', '열대', '일러스트']],
  ['ill-botanical-fern', '고사리 잎', 'botanical', { bg: '#F2F6EF', palette: ['#4E7A52', '#84A98C', '#2F4F3A'], kind: 'fern', seed: 324 }, ['고사리', '양치', '식물', '일러스트']],
  ['ill-botanical-cherry', '벚꽃 가지', 'botanical', { bg: '#FDF1F1', palette: ['#F4A6B8', '#F7C4CF', '#8A5A44'], kind: 'cherry', seed: 325 }, ['벚꽃', '봄', '보태니컬', '일러스트']],
  ['ill-botanical-wildflower', '들꽃 다발', 'botanical', { bg: '#FBF6E9', palette: ['#E76F51', '#F4A261', '#E9C46A', '#2A9D8F', '#6B8F71'], kind: 'wildflower', seed: 326 }, ['들꽃', '야생화', '다발', '일러스트']],
  ['ill-botanical-potted', '화분 식물', 'botanical', { bg: '#F4EFE6', palette: ['#3E7C59', '#76A987', '#C97B63', '#E9D6BC'], kind: 'potted', seed: 327 }, ['화분', '인테리어', '식물', '일러스트']],
  ['ill-botanical-wreath', '보태니컬 리스', 'botanical', { bg: '#FAF6EE', palette: ['#6B8F71', '#A7C4A0', '#C97B63', '#E2B04A'], kind: 'wreath', seed: 328 }, ['리스', '화환', '보태니컬', '일러스트']],
  ['ill-botanical-branch', '잎사귀 가지', 'botanical', { bg: '#F5F2E8', palette: ['#5F7A5A', '#9DB58F', '#3A4F36'], kind: 'branch', seed: 329 }, ['가지', '잎', '미니멀', '일러스트']],
  // lifestyle objects (12)
  ['ill-coffee-cup', '커피 컵', 'object', { bg: '#F7EDE0', ink: '#3B2416', accent: '#C97B3C', kind: 'coffee', seed: 330 }, ['커피', '컵', '카페', '일러스트']],
  ['ill-tea-pot', '티 포트', 'object', { bg: '#EEF3EC', ink: '#1F3A2E', accent: '#7D9B5A', kind: 'teapot', seed: 331 }, ['차', '티팟', '티타임', '일러스트']],
  ['ill-croissant', '크루아상', 'object', { bg: '#FBF0DC', ink: '#7A4A17', accent: '#E2B04A', kind: 'croissant', seed: 332 }, ['빵', '크루아상', '베이커리', '일러스트']],
  ['ill-cocktail', '칵테일 잔', 'object', { bg: '#FDE9EE', ink: '#5B1F3A', accent: '#F472B6', kind: 'cocktail', seed: 333 }, ['칵테일', '바', '파티', '일러스트']],
  ['ill-wine-glass', '와인 글라스', 'object', { bg: '#F3EAF4', ink: '#3B1D4A', accent: '#9D4EDD', kind: 'wine', seed: 334 }, ['와인', '잔', '다이닝', '일러스트']],
  ['ill-candle-jar', '캔들 자', 'object', { bg: '#FBF1E3', ink: '#4A2C17', accent: '#F2B33D', kind: 'candle', seed: 335 }, ['캔들', '양초', '홈프래그런스', '일러스트']],
  ['ill-camera', '카메라', 'object', { bg: '#EDF1F7', ink: '#1E293B', accent: '#EF476F', kind: 'camera', seed: 336 }, ['카메라', '사진', '레트로', '일러스트']],
  ['ill-headphones', '헤드폰', 'object', { bg: '#EEF0FA', ink: '#1E1B4B', accent: '#7C3AED', kind: 'headphones', seed: 337 }, ['헤드폰', '음악', '테크', '일러스트']],
  ['ill-book-stack', '책 더미', 'object', { bg: '#F6EFE2', ink: '#2B1D14', accent: '#C8553D', kind: 'books', seed: 338 }, ['책', '독서', '북클럽', '일러스트']],
  ['ill-gift-box', '선물 상자', 'object', { bg: '#FDEFF0', ink: '#7A1F3D', accent: '#E76F8A', kind: 'gift', seed: 339 }, ['선물', '상자', '기념일', '일러스트']],
  ['ill-shopping-bag', '쇼핑백', 'object', { bg: '#F4F1E8', ink: '#22261F', accent: '#E2B04A', kind: 'bag', seed: 340 }, ['쇼핑', '가방', '세일', '일러스트']],
  ['ill-paper-plane', '종이비행기', 'object', { bg: '#EAF4FA', ink: '#1F3A5F', accent: '#5B9BD5', kind: 'plane', seed: 341 }, ['종이비행기', '여행', '메시지', '일러스트']],
  // abstract decorative (4)
  ['ill-ribbon-swirl', '리본 스월', 'ribbons', { bg: '#F6F0E4', colors: ['#C8553D', '#1F3A5F', '#E2B04A'], seed: 350 }, ['리본', '곡선', '추상', '일러스트']],
  ['ill-blob-composition', '블롭 컴포지션', 'blobs', { bg: '#FBF3EC', colors: ['#F4A6A6', '#A0C4FF', '#FFD6A5', '#BDB2FF'], seed: 351 }, ['블롭', '추상', '파스텔', '일러스트']],
  ['ill-sphere-stack', '스피어 스택', 'spheres', { bg: '#141225', colors: ['#7C3AED', '#EC4899', '#38BDF8', '#FDE68A'], seed: 352 }, ['구', '스택', '3D', '일러스트']],
  ['ill-waves-abstract', '웨이브 추상', 'waves', { bg: '#F7F1E3', colors: ['#1F6F8B', '#4FA3B8', '#9FD3DE', '#E2B04A'], seed: 353 }, ['물결', '추상', '곡선', '일러스트']],
];
for (const [key, name, family, params, tags] of ILLS) add(key, name, 'illustration', [...tags, '일러스트'], family, params);

/* ---------------- E. Icons (50, transparent) ---------------- */
const ICONS = [
  ['ic-coffee', '커피', 'coffee', ['커피', '카페', '음료']],
  ['ic-cup', '컵', 'cup', ['컵', '음료', '주스']],
  ['ic-star', '별', 'star', ['별', '즐겨찾기', '별점']],
  ['ic-heart', '하트', 'heart', ['하트', '사랑', '좋아요']],
  ['ic-sun', '해', 'sun', ['해', '여름', '맑음']],
  ['ic-moon', '달', 'moon', ['달', '밤', '취침']],
  ['ic-cloud', '구름', 'cloud', ['구름', '날씨']],
  ['ic-leaf', '잎', 'leaf', ['잎', '자연', '그린']],
  ['ic-flower', '꽃', 'flower', ['꽃', '봄', '플라워']],
  ['ic-tree', '나무', 'tree', ['나무', '숲', '자연']],
  ['ic-camera', '카메라', 'camera', ['카메라', '사진']],
  ['ic-image', '이미지', 'image', ['이미지', '사진', '갤러리']],
  ['ic-music', '음표', 'music', ['음악', '멜로디']],
  ['ic-headphones', '헤드폰', 'headphones', ['헤드폰', '음악', '듣기']],
  ['ic-mic', '마이크', 'mic', ['마이크', '팟캐스트', '녹음']],
  ['ic-book', '책', 'book', ['책', '독서', '도서']],
  ['ic-bookmark', '북마크', 'bookmark', ['북마크', '저장', '책갈피']],
  ['ic-gift', '선물', 'gift', ['선물', '기념일']],
  ['ic-bag', '쇼핑백', 'bag', ['가방', '쇼핑']],
  ['ic-cart', '장바구니', 'cart', ['장바구니', '구매', '쇼핑']],
  ['ic-tag', '태그', 'tag', ['태그', '가격', '할인']],
  ['ic-ticket', '티켓', 'ticket', ['티켓', '공연', '예매']],
  ['ic-calendar', '캘린더', 'calendar', ['캘린더', '일정', '날짜']],
  ['ic-clock', '시계', 'clock', ['시계', '시간']],
  ['ic-pin', '위치 핀', 'pin', ['위치', '장소', '지도']],
  ['ic-compass', '나침반', 'compass', ['나침반', '여행', '탐험']],
  ['ic-plane', '비행기', 'plane', ['비행기', '여행', '항공']],
  ['ic-car', '자동차', 'car', ['자동차', '드라이브']],
  ['ic-home', '집', 'home', ['집', '홈', '주거']],
  ['ic-store', '가게', 'store', ['가게', '상점', '매장']],
  ['ic-mail', '메일', 'mail', ['메일', '이메일', '연락']],
  ['ic-phone', '전화', 'phone', ['전화', '연락처']],
  ['ic-chat', '채팅', 'chat', ['채팅', '메시지', '대화']],
  ['ic-search', '검색', 'search', ['검색', '돋보기']],
  ['ic-settings', '설정', 'settings', ['설정', '톱니']],
  ['ic-user', '사용자', 'user', ['사용자', '사람', '프로필']],
  ['ic-users', '팀', 'users', ['팀', '그룹', '사람들']],
  ['ic-check', '체크', 'check', ['체크', '완료', '확인']],
  ['ic-plus', '플러스', 'plus', ['플러스', '추가']],
  ['ic-arrow-right', '화살표', 'arrow', ['화살표', '다음', '이동']],
  ['ic-download', '다운로드', 'download', ['다운로드', '저장']],
  ['ic-upload', '업로드', 'upload', ['업로드', '공유']],
  ['ic-share', '공유', 'share', ['공유', '전달']],
  ['ic-lock', '자물쇠', 'lock', ['자물쇠', '보안', '잠금']],
  ['ic-key', '열쇠', 'key', ['열쇠', '키', '비밀번호']],
  ['ic-bell', '알림', 'bell', ['알림', '종']],
  ['ic-fire', '불꽃', 'fire', ['불꽃', '인기', '핫']],
  ['ic-sparkle', '반짝임', 'sparkle', ['반짝', '스파클', '신규']],
  ['ic-crown', '왕관', 'crown', ['왕관', '프리미엄', '베스트']],
  ['ic-diamond', '다이아몬드', 'diamond', ['다이아', '보석', '럭셔리']],
];
for (const [key, name, kind, tags] of ICONS) add(key, name, 'icon', [...tags, '아이콘'], 'icon', { kind, ink: '#1E1B2E' }, { transparent: true, size: ICON });

/* ---------------- F. Frames (16, transparent) ---------------- */
const FRAMES = [
  ['frame-deco-corner', '아르데코 코너', { ink: '#C9A227', ink2: '#0E1A26' }, ['아르데코', '코너', '테두리']],
  ['frame-double-line', '더블 라인 프레임', { ink: '#1E3A5F', ink2: '#C9A227' }, ['라인', '테두리', '미니멀']],
  ['frame-arch-gold', '아치 골드 프레임', { ink: '#C9A227', ink2: '#F5E6C8' }, ['아치', '골드', '프레임']],
  ['frame-ticket-stub', '티켓 스텁 프레임', { ink: '#2B1D14', ink2: '#C8553D' }, ['티켓', '쿠폰', '프레임']],
  ['frame-postage', '우표 프레임', { ink: '#1F3A5F', ink2: '#C8553D' }, ['우표', '빈티지', '프레임']],
  ['frame-polaroid', '폴라로이드 프레임', { ink: '#FFFFFF', ink2: '#D9D2C5' }, ['폴라로이드', '사진', '프레임']],
  ['frame-scallop-circle', '스캘럽 원형 프레임', { ink: '#2A9D8F', ink2: '#E9C46A' }, ['스캘럽', '원형', '프레임']],
  ['frame-torn-paper', '찢긴 종이 프레임', { ink: '#F7F1E6', ink2: '#B8A88E' }, ['찢김', '종이', '프레임']],
  ['frame-film-strip', '필름 스트립 프레임', { ink: '#111111', ink2: '#F5F5F5' }, ['필름', '영화', '프레임']],
  ['frame-washi-corners', '와시 테이프 코너', { ink: '#E9C46A', ink2: '#F4A6A6' }, ['테이프', '코너', '프레임']],
  ['frame-ribbon-banner', '리본 배너 프레임', { ink: '#C8553D', ink2: '#F5E6C8' }, ['리본', '배너', '프레임']],
  ['frame-label-tag', '라벨 태그 프레임', { ink: '#1F3A5F', ink2: '#E2B04A' }, ['라벨', '태그', '프레임']],
  ['frame-round-photo', '라운드 포토 프레임', { ink: '#FFFFFF', ink2: '#E2B04A' }, ['원형', '사진', '프레임']],
  ['frame-botanical-corner', '보태니컬 코너', { ink: '#4E7A52', ink2: '#84A98C' }, ['식물', '코너', '프레임']],
  ['frame-geometric-border', '기하 테두리', { ink: '#1E3A5F', ink2: '#E76F51' }, ['기하', '테두리', '프레임']],
  ['frame-dashed-coupon', '점선 쿠폰 프레임', { ink: '#C8553D', ink2: '#2E4A34' }, ['점선', '쿠폰', '프레임']],
];
for (const [key, name, params, tags] of FRAMES) add(key, name, 'frame', [...tags, '프레임'], 'frame', params, { transparent: true, size: ICON });

/* ---------------- G. Badges (16, transparent) ---------------- */
const BADGES = [
  ['badge-seal-round', '원형 씰', { kind: 'seal', main: '#C8553D', alt: '#FFF3E2' }, ['씰', '원형', '인증']],
  ['badge-starburst', '스타버스트 배지', { kind: 'starburst', main: '#F2B33D', alt: '#1E1A2B' }, ['스타버스트', '세일', '강조']],
  ['badge-rosette', '로제트 배지', { kind: 'rosette', main: '#1F6F8B', alt: '#F2D28B' }, ['로제트', '수상', '배지']],
  ['badge-scallop-circle', '스캘럽 씰', { kind: 'scallop', main: '#2A9D8F', alt: '#FFF8EC' }, ['스캘럽', '원형', '배지']],
  ['badge-wax-seal', '왁스 씰', { kind: 'wax', main: '#7A1F3D', alt: '#E76F8A' }, ['왁스', '씰', '고급']],
  ['badge-postmark', '우체국 소인', { kind: 'postmark', main: '#1F3A5F', alt: '#C8553D' }, ['소인', '우표', '빈티지']],
  ['badge-price-tag', '가격 태그', { kind: 'pricetag', main: '#E2B04A', alt: '#2B1D14' }, ['가격', '태그', '세일']],
  ['badge-new-burst', 'NEW 버스트', { kind: 'burst2', main: '#D62828', alt: '#FFF3C4' }, ['신규', '버스트', '강조']],
  ['badge-ribbon-star', '리본 스타', { kind: 'ribbonstar', main: '#C9A227', alt: '#0E1A26' }, ['리본', '별', '배지']],
  ['badge-shield', '쉴드 배지', { kind: 'shield', main: '#1E3A5F', alt: '#E2B04A' }, ['방패', '인증', '보안']],
  ['badge-arch-label', '아치 라벨', { kind: 'arch', main: '#C97B63', alt: '#FFF1E6' }, ['아치', '라벨', '배지']],
  ['badge-circle-rings', '링 배지', { kind: 'rings', main: '#241B3A', alt: '#C9A7FF' }, ['링', '원형', '미니멀']],
  ['badge-ticket', '티켓 배지', { kind: 'ticket', main: '#E76F51', alt: '#FFF6EE' }, ['티켓', '배지', '이벤트']],
  ['badge-flower', '플라워 배지', { kind: 'flower', main: '#F4A6B8', alt: '#E9C46A' }, ['꽃', '배지', '봄']],
  ['badge-diamond', '다이아 배지', { kind: 'diamond', main: '#1B1440', alt: '#7DD3FC' }, ['다이아', '프리미엄', '배지']],
  ['badge-double-ring', '더블 링 배지', { kind: 'doubleRing', main: '#2E4A34', alt: '#E9D98C' }, ['링', '원형', '배지']],
];
for (const [key, name, params, tags] of BADGES) add(key, name, 'badge', [...tags, '배지'], 'badge', params, { transparent: true, size: ICON });

/* ---------------- H. Decor elements (30, transparent) ---------------- */
const DECORS = [
  ['deco-arrow-curved', '곡선 화살표', { kind: 'arrowCurve', ink: '#1E1B2E' }, ['화살표', '곡선', '요소']],
  ['deco-arrow-straight', '직선 화살표', { kind: 'arrowStraight', ink: '#1E1B2E' }, ['화살표', '직선', '요소']],
  ['deco-arrow-sketch', '스케치 화살표', { kind: 'arrowSketch', ink: '#C8553D' }, ['화살표', '손그림', '요소']],
  ['deco-underline-brush', '브러시 밑줄', { kind: 'brushUnderline', ink: '#F2B33D' }, ['밑줄', '브러시', '강조']],
  ['deco-underline-double', '더블 밑줄', { kind: 'doubleUnderline', ink: '#1F6F8B' }, ['밑줄', '라인', '요소']],
  ['deco-squiggle', '물결 밑줄', { kind: 'squiggle', ink: '#E76F51' }, ['물결', '밑줄', '손그림']],
  ['deco-highlight-yellow', '옐로 하이라이트', { kind: 'highlight', ink: '#FFE45C' }, ['하이라이트', '노랑', '강조']],
  ['deco-highlight-pink', '핑크 하이라이트', { kind: 'highlight', ink: '#FFB3C7' }, ['하이라이트', '핑크', '강조']],
  ['deco-tape-strip', '테이프 스트립', { kind: 'tape', ink: '#E9C46A', alt: '#F4E2B8' }, ['테이프', '마스킹', '요소']],
  ['deco-tape-dots', '도트 테이프', { kind: 'tapeDots', ink: '#9FD3DE', alt: '#FFFFFF' }, ['테이프', '도트', '요소']],
  ['deco-torn-paper', '찢긴 종이 조각', { kind: 'tornPaper', ink: '#F7F1E6', alt: '#CBBBA0' }, ['종이', '찢김', '요소']],
  ['deco-paper-clip', '클립', { kind: 'clip', ink: '#7C8490' }, ['클립', '문구', '요소']],
  ['deco-pushpin', '압정', { kind: 'pushpin', ink: '#D62828', alt: '#F5F5F5' }, ['압정', '핀', '요소']],
  ['deco-photo-corner', '포토 코너', { kind: 'photoCorner', ink: '#2B1D14' }, ['모서리', '사진', '요소']],
  ['deco-confetti-burst', '컨페티 버스트', { kind: 'confetti', colors: ['#F4A261', '#E76F51', '#2A9D8F', '#E9C46A', '#7C3AED'] }, ['컨페티', '축하', '요소']],
  ['deco-sparkle-set', '스파클 세트', { kind: 'sparkle', ink: '#C9A227' }, ['스파클', '반짝', '요소']],
  ['deco-star-set', '별 세트', { kind: 'stars', ink: '#1E3A5F', alt: '#E2B04A' }, ['별', '장식', '요소']],
  ['deco-bubble-round', '둥근 말풍선', { kind: 'bubble', ink: '#FFFFFF', alt: '#1E3A5F' }, ['말풍선', '버블', '요소']],
  ['deco-bubble-cloud', '구름 말풍선', { kind: 'cloudBubble', ink: '#FFFFFF', alt: '#1F6F8B' }, ['말풍선', '구름', '요소']],
  ['deco-divider-wave', '웨이브 구분선', { kind: 'waveDivider', ink: '#1E3A5F' }, ['구분선', '물결', '요소']],
  ['deco-divider-dots', '도트 구분선', { kind: 'dotDivider', ink: '#C9A227' }, ['구분선', '도트', '요소']],
  ['deco-ring-circle', '원형 링', { kind: 'ring', ink: '#E76F51' }, ['원', '링', '요소']],
  ['deco-ring-double', '더블 링', { kind: 'doubleRing', ink: '#2A9D8F' }, ['원', '링', '요소']],
  ['deco-blob-peach', '피치 블롭', { kind: 'blob', ink: '#FFD6C2' }, ['블롭', '도형', '요소']],
  ['deco-blob-sage', '세이지 블롭', { kind: 'blob', ink: '#C9DFC5' }, ['블롭', '도형', '요소']],
  ['deco-brush-sweep', '브러시 스윕', { kind: 'brushSweep', ink: '#1F3A5F' }, ['브러시', '붓결', '요소']],
  ['deco-stitch-line', '스티치 라인', { kind: 'stitch', ink: '#2B1D14' }, ['꿰매기', '점선', '요소']],
  ['deco-washi-check', '체크 와시', { kind: 'washiCheck', ink: '#F4A6A6', alt: '#FFFFFF' }, ['테이프', '체크', '요소']],
  ['deco-corner-ornament', '코너 장식', { kind: 'corner', ink: '#C9A227' }, ['장식', '코너', '요소']],
  ['deco-ribbon-curl', '리본 컬', { kind: 'ribbonCurl', ink: '#C8553D', alt: '#F5E6C8' }, ['리본', '곡선', '요소']],
];
for (const [key, name, params, tags] of DECORS) add(key, name, 'decor', [...tags, '편집 요소'], 'decor', params, { transparent: true, size: ICON });

/* ------------------------------------------------------------------ */
/* Renderer (runs inside the browser page)                             */
/* ------------------------------------------------------------------ */

function renderInPage(spec) {
  const { family, params: P, size: S } = spec;
  const FULL = 1200;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (spec.transparent) ctx.clearRect(0, 0, S, S);
  const rnd = (seed) => {
    let s = (seed >>> 0) || 1;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };
  const rgba = (hex, a) => {
    if (hex.startsWith('rgba')) return hex;
    if (hex.startsWith('rgb')) return hex;
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const rr = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const circle = (cx, cy, r) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); };
  const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const noise = (r, n, colors, maxS = 3) => {
    for (let i = 0; i < n; i += 1) {
      ctx.fillStyle = colors[Math.floor(r() * colors.length)];
      const s = 1 + r() * maxS;
      ctx.fillRect(r() * S, r() * S, s, s);
    }
  };
  const leaf = (cx, cy, len, wid, ang, col, vein) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.28, -wid, len * 0.78, -wid * 0.62, len, 0);
    ctx.bezierCurveTo(len * 0.78, wid * 0.62, len * 0.28, wid, 0, 0);
    ctx.fill();
    if (vein) {
      ctx.strokeStyle = vein;
      ctx.lineWidth = Math.max(1.5, len * 0.014);
      ctx.beginPath(); ctx.moveTo(len * 0.04, 0); ctx.lineTo(len * 0.92, 0); ctx.stroke();
    }
    ctx.restore();
  };
  const flower = (cx, cy, r, petals, col, centerCol, rot = 0) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    for (let i = 0; i < petals; i += 1) {
      ctx.rotate((Math.PI * 2) / petals);
      ctx.beginPath(); ctx.ellipse(r * 0.55, 0, r * 0.5, r * 0.27, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (centerCol) { ctx.fillStyle = centerCol; circle(cx, cy, r * 0.24); ctx.fill(); }
  };
  const star = (cx, cy, points, r1, r2, col) => {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i += 1) {
      const rr2 = i % 2 ? r2 : r1;
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * rr2, py = cy + Math.sin(a) * rr2;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };

  /* ---------- BACKGROUNDS ---------- */
  if (family === 'mesh') {
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, P.base[0]); g.addColorStop(1, P.base[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.base.join('').length * 131 + 7);
    const spots = [[0.18, 0.22, 0.58], [0.82, 0.18, 0.52], [0.72, 0.78, 0.62], [0.2, 0.8, 0.5], [0.5, 0.48, 0.4]];
    P.blobs.forEach((c, i) => {
      const [x, y, rad] = spots[i % spots.length];
      const cx = S * (x + (r() - 0.5) * 0.08), cy = S * (y + (r() - 0.5) * 0.08);
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * rad);
      rg.addColorStop(0, rgba(c, 0.78)); rg.addColorStop(0.45, rgba(c, 0.32)); rg.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = rg; ctx.fillRect(0, 0, S, S);
    });
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    const rg2 = ctx.createLinearGradient(0, 0, S, 0); rg2.addColorStop(0, 'rgba(255,255,255,0.14)'); rg2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg2; ctx.fillRect(0, 0, S, S * 0.5);
    noise(rnd(77), 1600, ['rgba(255,255,255,0.05)', 'rgba(0,0,0,0.04)'], 2);
  }
  if (family === 'gradBand') {
    const a = P.angle * Math.PI;
    const x0 = S / 2 - Math.cos(a) * S * 0.7, y0 = S / 2 - Math.sin(a) * S * 0.7;
    const x1 = S / 2 + Math.cos(a) * S * 0.7, y1 = S / 2 + Math.sin(a) * S * 0.7;
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    P.stops.forEach((c, i) => g.addColorStop(i / (P.stops.length - 1), c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const gl = ctx.createRadialGradient(S * 0.75, S * 0.2, 0, S * 0.75, S * 0.2, S * 0.7);
    gl.addColorStop(0, 'rgba(255,255,255,0.28)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, S, S);
    noise(rnd(P.stops[0].length * 97), 1000, ['rgba(255,255,255,0.05)', 'rgba(0,0,0,0.04)'], 2);
  }
  if (family === 'sunRays') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const cx = S * P.cx, cy = S * P.cy;
    for (let i = 0; i < 28; i += 1) {
      const a = (i / 28) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? rgba(P.ray, 0.42) : rgba('#FFFFFF', 0.35);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * S * 1.7, cy + Math.sin(a) * S * 1.7); ctx.lineTo(cx + Math.cos(a + 0.12) * S * 1.7, cy + Math.sin(a + 0.12) * S * 1.7); ctx.closePath(); ctx.fill();
    }
    const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 0.7);
    rg.addColorStop(0, 'rgba(255,255,255,0.85)'); rg.addColorStop(0.3, rgba(P.ray, 0.4)); rg.addColorStop(1, 'rgba(255,244,220,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, S, S);
  }
  if (family === 'bokeh') {
    const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, P.bg[0]); g.addColorStop(1, P.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 46; i += 1) {
      const x = r() * S, y = r() * S, rad = S * (0.03 + r() * 0.11), c = P.colors[Math.floor(r() * P.colors.length)];
      const rg = ctx.createRadialGradient(x, y, 0, x, y, rad);
      rg.addColorStop(0, rgba(c, 0.55)); rg.addColorStop(0.7, rgba(c, 0.22)); rg.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = rg; circle(x, y, rad); ctx.fill();
    }
  }
  if (family === 'arches') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    P.colors.forEach((c, i) => {
      const w = S * (0.62 - i * 0.12), h = S * (0.8 - i * 0.12), x = S * 0.5 - w / 2 + (r() - 0.5) * S * 0.1, y = S * 0.88 - h;
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, S * 0.88, S, S * 0.02);
  }
  if (family === 'waves') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    P.colors.forEach((c, i) => {
      const y0 = S * (0.38 + i * 0.13);
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(0, S); ctx.lineTo(0, y0);
      for (let x = 0; x <= S; x += 12) {
        const y = y0 + Math.sin((x / S) * Math.PI * 2.4 + i * 1.3 + P.seed) * S * 0.055 + Math.sin((x / S) * Math.PI * 5 + i) * S * 0.018;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(S, S); ctx.closePath(); ctx.fill();
    });
  }
  if (family === 'glass') {
    const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, P.bg[0]); g.addColorStop(1, P.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 14; i += 1) {
      ctx.save();
      ctx.translate(r() * S, r() * S);
      ctx.rotate(-0.55 + (r() - 0.5) * 0.2);
      ctx.fillStyle = P.colors[Math.floor(r() * P.colors.length)];
      rr(-S * 0.15, -S * 0.12, S * (0.3 + r() * 0.35), S * (0.18 + r() * 0.28), 24);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
    const rg = ctx.createRadialGradient(S * 0.7, S * 0.2, 0, S * 0.7, S * 0.2, S * 0.9);
    rg.addColorStop(0, 'rgba(255,255,255,0.22)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, S, S);
  }
  if (family === 'horizon') {
    const g = ctx.createLinearGradient(0, S * 0.1, 0, S * 0.8); g.addColorStop(0, P.bg[0]); g.addColorStop(0.55, '#B4536A'); g.addColorStop(1, P.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = P.sun; circle(S * 0.5, S * 0.56, S * 0.19); ctx.fill();
    ctx.fillStyle = '#0D0B1F'; ctx.fillRect(0, S * 0.64, S, S * 0.36);
    ctx.strokeStyle = P.sun; ctx.lineWidth = 8;
    for (let i = 0; i < 9; i += 1) { const y = S * (0.66 + i * 0.04); line(S * (0.18 + i * 0.02), y, S * (0.82 - i * 0.02), y); }
    ctx.fillStyle = '#0D0B1F'; ctx.fillRect(0, S * 0.62, S, S * 0.02);
  }
  if (family === 'orb') {
    const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, P.bg[0]); g.addColorStop(1, P.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const cx = S * 0.5, cy = S * 0.52, rad = S * 0.24;
    const rg = ctx.createRadialGradient(cx - rad * 0.3, cy - rad * 0.35, rad * 0.05, cx, cy, rad);
    rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(0.18, P.orb[0]); rg.addColorStop(0.65, P.orb[2]); rg.addColorStop(1, P.orb[1]);
    ctx.fillStyle = rg; circle(cx, cy, rad); ctx.fill();
    const halo = ctx.createRadialGradient(cx, cy, rad * 0.7, cx, cy, rad * 2.2);
    halo.addColorStop(0, rgba(P.orb[0], 0.4)); halo.addColorStop(1, rgba(P.orb[0], 0));
    ctx.fillStyle = halo; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = rgba(P.orb[0], 0.4); ctx.lineWidth = 4;
    for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.ellipse(cx, cy, rad * (1.35 + i * 0.22), rad * (0.45 + i * 0.06), -0.35 + i * 0.12, 0, Math.PI * 2); ctx.stroke(); }
    noise(rnd(P.seed), 700, ['rgba(255,255,255,0.12)'], 2);
  }
  if (family === 'confetti') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 190; i += 1) {
      const x = r() * S, y = r() * S, c = P.colors[Math.floor(r() * P.colors.length)];
      ctx.save(); ctx.translate(x, y); ctx.rotate(r() * Math.PI);
      ctx.fillStyle = c;
      if (r() > 0.45) ctx.fillRect(-S * 0.012, -S * 0.035, S * 0.024, S * 0.07);
      else { circle(0, 0, S * 0.012 + r() * S * 0.01); ctx.fill(); }
      ctx.restore();
    }
  }
  if (family === 'topo') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 22; i += 1) {
      ctx.strokeStyle = rgba(P.line, 0.14 + (i % 4) * 0.06); ctx.lineWidth = i % 4 === 0 ? 4 : 2;
      ctx.beginPath();
      const baseR = S * (0.08 + i * 0.045);
      for (let a = 0; a <= 64; a += 1) {
        const t = (a / 64) * Math.PI * 2;
        const wobble = 1 + Math.sin(t * 3 + i * 0.5) * 0.08 + Math.sin(t * 5 + i) * 0.05;
        const x = S * 0.52 + Math.cos(t) * baseR * wobble * 1.1, y = S * 0.5 + Math.sin(t) * baseR * wobble * 0.82;
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.stroke();
    }
    void r;
  }
  if (family === 'halftoneGrad') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = S / 34;
    for (let gy = 0; gy < 34; gy += 1) for (let gx = 0; gx < 34; gx += 1) {
      const t = 1 - (gx + gy) / 66;
      const rad = step * 0.5 * Math.pow(t, 1.7);
      if (rad < 1) continue;
      ctx.fillStyle = rgba(P.dot, 0.82);
      circle(gx * step + step / 2, gy * step + step / 2, rad); ctx.fill();
    }
  }
  if (family === 'studio') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i += 1) {
      const g = ctx.createLinearGradient(S * 0.5, 0, S * (0.1 + i * 0.26), S);
      g.addColorStop(0, rgba(P.spot[i % 2], 0.55)); g.addColorStop(1, rgba(P.spot[i % 2], 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(S * (0.2 + i * 0.2), 0); ctx.lineTo(S * (0.36 + i * 0.2), 0); ctx.lineTo(S * (0.64 + i * 0.08), S); ctx.lineTo(S * (0.44 + i * 0.08), S); ctx.closePath(); ctx.fill();
    }
    const fl = ctx.createLinearGradient(0, S * 0.78, 0, S); fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = fl; ctx.fillRect(0, S * 0.78, S, S * 0.22);
  }

  /* ---------- TEXTURES ---------- */
  if (family === 'paper') {
    ctx.fillStyle = P.base; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    noise(r, 24000, [P.fiber, 'rgba(255,255,255,0.06)'], 3);
    for (let i = 0; i < 260; i += 1) {
      ctx.strokeStyle = P.fiber; ctx.lineWidth = 1.2;
      const x = r() * S, y = r() * S, a = r() * Math.PI;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (8 + r() * 26), y + Math.sin(a) * (8 + r() * 26)); ctx.stroke();
    }
    if (P.specks) for (let i = 0; i < 520; i += 1) { ctx.fillStyle = 'rgba(70,55,35,0.22)'; circle(r() * S, r() * S, 1 + r() * 2.2); ctx.fill(); }
    const vg = ctx.createLinearGradient(0, 0, S, S); vg.addColorStop(0, 'rgba(255,255,255,0.12)'); vg.addColorStop(0.55, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, S, S);
  }
  if (family === 'weave') {
    ctx.fillStyle = P.base; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < S; i += P.step) {
      ctx.strokeStyle = P.line; ctx.lineWidth = Math.max(1, P.step * 0.35);
      line(i, 0, i, S); line(0, i, S, i);
    }
    noise(r, 9000, ['rgba(255,255,255,0.05)', 'rgba(0,0,0,0.06)'], 2.4);
    const vg = ctx.createLinearGradient(0, 0, S, S); vg.addColorStop(0, 'rgba(255,255,255,0.1)'); vg.addColorStop(1, 'rgba(0,0,0,0.1)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, S, S);
  }
  if (family === 'concrete') {
    ctx.fillStyle = P.base; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 70; i += 1) {
      const x = r() * S, y = r() * S, rad = S * (0.04 + r() * 0.18);
      const rg = ctx.createRadialGradient(x, y, 0, x, y, rad);
      const c = r() > 0.5 ? 'rgba(255,255,255,' : 'rgba(0,0,0,';
      rg.addColorStop(0, c + (P.soft ? '0.14' : '0.1') + ')'); rg.addColorStop(1, c + '0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, S, S);
    }
    noise(r, P.soft ? 14000 : 22000, ['rgba(255,255,255,0.07)', 'rgba(0,0,0,0.07)', 'rgba(90,90,90,0.08)'], P.soft ? 3 : 5);
    if (!P.soft) { for (let i = 0; i < 26; i += 1) { ctx.strokeStyle = 'rgba(60,60,60,0.12)'; ctx.lineWidth = 1.4; const x = r() * S, y = r() * S; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 160, y + (r() - 0.5) * 160); ctx.stroke(); } }
  }
  if (family === 'marble') {
    ctx.fillStyle = P.base; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let k = 0; k < 16; k += 1) {
      ctx.strokeStyle = k % 4 === 0 ? P.accent : P.vein; ctx.lineWidth = 2 + r() * 12; ctx.lineCap = 'round';
      let x = r() * S, y = r() * S; ctx.beginPath(); ctx.moveTo(x, y);
      for (let i = 0; i < 14; i += 1) { x += (r() - 0.35) * S * 0.16; y += (r() - 0.5) * S * 0.12 + S * 0.03; ctx.lineTo(x, y); }
      ctx.stroke();
      if (k % 3 === 0) ctx.stroke();
    }
    for (let k = 0; k < 8; k += 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1 + r() * 2;
      let x = r() * S, y = r() * S; ctx.beginPath(); ctx.moveTo(x, y);
      for (let i = 0; i < 10; i += 1) { x += (r() - 0.3) * S * 0.14; y += (r() - 0.5) * S * 0.1; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    const vg = ctx.createLinearGradient(0, 0, S, S); vg.addColorStop(0, 'rgba(255,255,255,0.14)'); vg.addColorStop(1, 'rgba(0,0,0,0.1)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, S, S);
  }
  if (family === 'terrazzo') {
    ctx.fillStyle = P.base; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 210; i += 1) {
      const x = r() * S, y = r() * S, rad = 14 + r() * 46, n = 4 + Math.floor(r() * 4);
      ctx.fillStyle = P.colors[Math.floor(r() * P.colors.length)]; ctx.globalAlpha = 0.86;
      ctx.beginPath();
      for (let k = 0; k < n; k += 1) {
        const a = (k / n) * Math.PI * 2 + r() * 0.5, rv = rad * (0.55 + r() * 0.6);
        const px = x + Math.cos(a) * rv, py = y + Math.sin(a) * rv * 0.8;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    noise(r, 7000, ['rgba(255,255,255,0.08)', 'rgba(0,0,0,0.05)'], 2.5);
  }
  if (family === 'watercolor') {
    ctx.fillStyle = P.base; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 28; i += 1) {
      const x = r() * S, y = r() * S, rad = S * (0.12 + r() * 0.28), c = P.colors[Math.floor(r() * P.colors.length)];
      for (let k = 0; k < 3; k += 1) {
        const rg = ctx.createRadialGradient(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60, rad * 0.1, x, y, rad * (0.8 + k * 0.15));
        rg.addColorStop(0, rgba(c, 0.3 / (k + 1))); rg.addColorStop(0.75, rgba(c, 0.1 / (k + 1))); rg.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = rg; circle(x, y, rad); ctx.fill();
      }
    }
    noise(r, 8000, ['rgba(255,255,255,0.08)', 'rgba(0,0,0,0.03)'], 3);
  }
  if (family === 'grain') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 26; i += 1) {
      const c = P.colors[Math.floor(r() * P.colors.length)];
      ctx.fillStyle = rgba(c, 0.55);
      const x = r() * S, y = r() * S, w = S * (0.08 + r() * 0.3), h = S * (0.08 + r() * 0.3);
      circle(x, y, Math.min(w, h) / 2); ctx.fill();
    }
    for (let i = 0; i < 26000; i += 1) {
      const c = P.colors[Math.floor(r() * P.colors.length)];
      ctx.fillStyle = rgba(c, 0.18); ctx.fillRect(r() * S, r() * S, 2 + r() * 3, 2 + r() * 3);
    }
  }
  if (family === 'halftoneTex') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = S / 46;
    for (let gy = 0; gy < 46; gy += 1) for (let gx = 0; gx < 46; gx += 1) {
      const t = 0.5 + 0.5 * Math.sin(gx * 0.35) * Math.cos(gy * 0.28);
      ctx.fillStyle = rgba(P.dot, 0.75); circle(gx * step + (gy % 2 ? step / 2 : 0), gy * step, step * 0.5 * t); ctx.fill();
    }
  }
  if (family === 'foil') {
    const g = ctx.createLinearGradient(0, 0, P.horizontal ? S : S * 0.6, P.horizontal ? 0 : S);
    g.addColorStop(0, P.base[0]); g.addColorStop(0.45, P.base[2]); g.addColorStop(0.6, P.base[1]); g.addColorStop(1, P.base[0]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 160; i += 1) {
      ctx.strokeStyle = r() > 0.5 ? P.light : 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1 + r() * 2.5;
      const y = r() * S;
      if (P.horizontal) { const y2 = y; line(0, y, S, y + (r() - 0.5) * 20); void y2; }
      else line(y, 0, y + (r() - 0.5) * 18, S);
    }
    noise(r, 9000, ['rgba(255,255,255,0.1)', 'rgba(0,0,0,0.08)'], 2);
  }
  if (family === 'frosted') {
    const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, P.base[0]); g.addColorStop(1, P.base[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 30; i += 1) {
      const x = r() * S, y = r() * S, rad = S * (0.08 + r() * 0.3);
      const rg = ctx.createRadialGradient(x, y, 0, x, y, rad);
      rg.addColorStop(0, 'rgba(255,255,255,0.4)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; circle(x, y, rad); ctx.fill();
    }
    noise(r, 18000, ['rgba(255,255,255,0.1)', 'rgba(120,150,180,0.08)'], 2.5);
  }
  if (family === 'chalk') {
    ctx.fillStyle = P.base; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 30; i += 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 10 + r() * 40;
      ctx.beginPath(); const x = r() * S; ctx.moveTo(x, 0); ctx.lineTo(x + (r() - 0.5) * 120, S); ctx.stroke();
    }
    noise(r, 30000, ['rgba(255,255,255,0.09)', 'rgba(255,255,255,0.04)'], 3.4);
  }
  if (family === 'cork') {
    ctx.fillStyle = P.base; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 5200; i += 1) {
      const x = r() * S, y = r() * S, w = 4 + r() * 14, h = 3 + r() * 9;
      ctx.fillStyle = r() > 0.5 ? 'rgba(120,80,40,0.35)' : 'rgba(230,190,130,0.3)';
      ctx.save(); ctx.translate(x, y); ctx.rotate(r() * Math.PI); rr(-w / 2, -h / 2, w, h, 2); ctx.fill(); ctx.restore();
    }
  }
  if (family === 'brick') {
    ctx.fillStyle = P.mortar; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    const bh = S / 14, bw = S / 6.5;
    for (let row = 0; row < 14; row += 1) {
      const off = row % 2 ? bw / 2 : 0;
      for (let col = -1; col < 8; col += 1) {
        const x = col * bw + off + 5, y = row * bh + 5, w = bw - 10, h = bh - 10;
        ctx.fillStyle = P.brick[Math.floor(r() * P.brick.length)];
        rr(x, y, w, h, 4); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(x, y, w, 4);
      }
    }
    noise(r, 13000, ['rgba(255,255,255,0.06)', 'rgba(0,0,0,0.08)'], 3);
  }
  if (family === 'wood') {
    const g = ctx.createLinearGradient(0, 0, S, 0); g.addColorStop(0, P.base[0]); g.addColorStop(1, P.base[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 90; i += 1) {
      ctx.strokeStyle = P.line; ctx.lineWidth = 1 + r() * 4;
      const y = r() * S; ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= S; x += 20) ctx.lineTo(x, y + Math.sin(x / S * Math.PI * 2 + i) * 9 + Math.sin(x / S * Math.PI * 6.3 + i * 1.7) * 3);
      ctx.stroke();
    }
    for (let k = 0; k < 4; k += 1) {
      const x = S * (0.2 + k * 0.2), y = S * (0.25 + (k % 2) * 0.4);
      ctx.strokeStyle = P.line; ctx.lineWidth = 4;
      for (let j = 0; j < 4; j += 1) { ctx.beginPath(); ctx.ellipse(x, y, 30 + j * 16, 16 + j * 7, 0.2, 0, Math.PI * 2); ctx.stroke(); }
    }
    noise(r, 7000, ['rgba(255,255,255,0.04)', 'rgba(0,0,0,0.07)'], 2.5);
  }
  if (family === 'corrugated') {
    const g = ctx.createLinearGradient(0, 0, S, 0);
    const n = 18;
    for (let i = 0; i <= n * 2; i += 1) g.addColorStop(i / (n * 2), i % 2 ? P.base[0] : P.base[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const vg = ctx.createLinearGradient(0, 0, 0, S); vg.addColorStop(0, 'rgba(255,255,255,0.1)'); vg.addColorStop(0.5, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, S, S);
    noise(rnd(P.seed), 8000, ['rgba(255,255,255,0.06)', 'rgba(0,0,0,0.05)'], 2.4);
  }
  if (family === 'ripples') {
    const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, P.base[0]); g.addColorStop(1, P.base[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 34; i += 1) {
      ctx.strokeStyle = P.line; ctx.lineWidth = 2 + r() * 8;
      ctx.beginPath();
      const y0 = S * 0.08 + i * S * 0.027;
      ctx.moveTo(0, y0);
      for (let x = 0; x <= S; x += 16) ctx.lineTo(x, y0 + Math.sin(x / S * Math.PI * 2 + i * 0.5) * S * 0.035 + Math.sin(x / S * Math.PI * 5 + i) * S * 0.01);
      ctx.stroke();
    }
    const g2 = ctx.createRadialGradient(S * 0.74, S * 0.24, 0, S * 0.74, S * 0.24, S * 0.7);
    g2.addColorStop(0, 'rgba(255,246,220,0.3)'); g2.addColorStop(1, 'rgba(255,246,220,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, S, S);
    noise(r, 6000, ['rgba(255,255,255,0.05)', 'rgba(90,60,25,0.08)'], 3);
  }

  /* ---------- PATTERNS ---------- */
  if (family === 'stripes') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    if (P.mode === 'blocks') {
      const cols = P.colors; const bands = [[0, 0.34, 'v'], [0.34, 0.78, 'v'], [0.78, 1, 'h']];
      bands.forEach((b, bi) => {
        ctx.fillStyle = cols[bi % cols.length];
        if (b[2] === 'v') {
          for (let i = 0; i < 7; i += 1) { ctx.fillStyle = cols[(bi + i) % cols.length]; ctx.fillRect(i * S / 7, S * b[0], S / 7 + 1, S * (b[1] - b[0])); }
        }
      });
      ctx.fillStyle = cols[0]; circle(S * 0.24, S * 0.7, S * 0.12); ctx.fill();
      ctx.fillStyle = cols[1]; ctx.fillRect(S * 0.42, S * 0.56, S * 0.42, S * 0.3);
      ctx.fillStyle = cols[2]; ctx.beginPath(); ctx.moveTo(S * 0.48, S * 0.92); ctx.lineTo(S * 0.7, S * 0.56); ctx.lineTo(S * 0.92, S * 0.92); ctx.closePath(); ctx.fill();
      return canvas;
    }
    const n = P.n;
    if (P.mode === 'vertical') {
      const w = S / (n * 2);
      for (let i = 0; i < n * 2; i += 1) {
        if (P.thin && i % 2 === 1) continue;
        ctx.fillStyle = P.colors[Math.floor(i / 2) % P.colors.length];
        ctx.fillRect(i * w, 0, (P.thin ? w * 0.35 : w) + 0.5, S);
      }
    } else {
      ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(Math.PI / 4); ctx.translate(-S, -S);
      const w = (S * 2) / (n * 2);
      for (let i = 0; i < n * 2; i += 1) { ctx.fillStyle = P.colors[i % P.colors.length]; ctx.fillRect(i * w, 0, w + 0.5, S * 2); }
      ctx.restore();
    }
  }
  if (family === 'dots') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed || 7);
    const step = P.step * (S / FULL);
    for (let gy = 0; gy * step < S + step; gy += 1) for (let gx = 0; gx * step < S + step; gx += 1) {
      const x = gx * step + (P.offset && gy % 2 ? step / 2 : 0) + step / 2, y = gy * step + step / 2;
      const fade = P.fade ? 1 - Math.hypot(x - S * 0.3, y - S * 0.3) / (S * 1.25) : 1;
      const rad = P.r * (S / FULL) * Math.max(0.08, Math.min(1, fade));
      let c;
      if (P.dot === 'multi') c = P.confetti ? ['#F4A261', '#E76F51', '#2A9D8F', '#E9C46A', '#7C3AED', '#3B82F6'][Math.floor(r() * 6)] : '#000';
      else c = P.dot;
      ctx.fillStyle = c;
      if (P.confetti) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(r() * Math.PI);
        if (r() > 0.5) ctx.fillRect(-rad, -rad / 2, rad * 2, rad); else { circle(0, 0, rad * 0.7); ctx.fill(); }
        ctx.restore();
      } else { circle(x, y, rad); ctx.fill(); }
    }
  }
  if (family === 'gingham') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    for (let y = 0; y < S; y += step) for (let x = 0; x < S; x += step) {
      ctx.fillStyle = P.line; ctx.globalAlpha = 0.55; ctx.fillRect(x, 0, step / 2, S); ctx.fillRect(0, y, S, step / 2);
    }
    ctx.globalAlpha = 1;
  }
  if (family === 'checker') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    for (let y = 0; y < S / step; y += 1) for (let x = 0; x < S / step; x += 1) {
      if ((x + y) % 2 === 0) { ctx.fillStyle = P.dark; ctx.fillRect(x * step, y * step, step, step); }
    }
  }
  if (family === 'houndstooth') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    ctx.fillStyle = P.ink;
    for (let y = 0; y < S / step; y += 1) for (let x = 0; x < S / step; x += 1) {
      const ox = x * step, oy = y * step;
      ctx.beginPath();
      ctx.moveTo(ox, oy); ctx.lineTo(ox + step * 0.55, oy); ctx.lineTo(ox + step * 0.55, oy + step * 0.2);
      ctx.lineTo(ox + step * 0.35, oy + step * 0.2); ctx.lineTo(ox + step * 0.35, oy + step * 0.55);
      ctx.lineTo(ox + step * 0.8, oy + step * 0.55); ctx.lineTo(ox + step * 0.8, oy + step);
      ctx.lineTo(ox + step * 0.55, oy + step); ctx.lineTo(ox + step * 0.55, oy + step * 0.8);
      ctx.lineTo(ox + step, oy + step * 0.8); ctx.lineTo(ox + step, oy);
      ctx.closePath(); ctx.fill();
    }
  }
  if (family === 'argyle') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    for (let row = -1; row < S / step + 2; row += 1) {
      const cy = row * step, cx = ((row % 2) ? step : 0);
      for (let col = -1; col < S / step + 2; col += 1) {
        const x = col * step * 2 + cx;
        ctx.fillStyle = P.colors[(row + col + 100) % P.colors.length];
        ctx.beginPath(); ctx.moveTo(x, cy - step * 0.5); ctx.lineTo(x + step, cy); ctx.lineTo(x, cy + step * 0.5); ctx.lineTo(x - step, cy); ctx.closePath(); ctx.fill();
        ctx.stroke();
      }
    }
  }
  if (family === 'herringbone') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    ctx.fillStyle = P.ink;
    for (let y = 0; y < S; y += step) {
      for (let x = -step; x < S + step; x += step * 2) {
        const flip = (Math.floor(y / step) % 2) === 0;
        ctx.save(); ctx.translate(x, y);
        if (!flip) { ctx.transform(1, -0.6, 0, 1, 0, step * 0.6); ctx.fillRect(0, 0, step * 0.92, step * 0.5); }
        else { ctx.transform(1, 0.6, 0, 1, 0, 0); ctx.fillRect(0, 0, step * 0.92, step * 0.5); }
        ctx.restore();
      }
    }
  }
  if (family === 'tartan') {
    ctx.fillStyle = P.base; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    P.colors.forEach((c, i) => {
      const w = step * (i === 0 ? 0.7 : 0.35);
      ctx.fillStyle = rgba(c, 0.42);
      for (let x = i * step * 0.5; x < S; x += step) ctx.fillRect(x, 0, w, S);
      ctx.fillStyle = rgba(c, 0.42);
      for (let y = i * step * 0.5; y < S; y += step) ctx.fillRect(0, y, S, w);
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let x = 0; x < S; x += step) { line(x + step * 0.5, 0, x + step * 0.5, S); line(0, x + step * 0.5, S, x + step * 0.5); }
  }
  if (family === 'chevron') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    P.colors.forEach((c, ci) => {
      ctx.strokeStyle = c; ctx.lineWidth = step * 0.34; ctx.lineJoin = 'miter';
      for (let y = -S; y < S * 2; y += step * 1.4) {
        ctx.beginPath();
        for (let x = -step; x <= S + step; x += step) {
          const py = y + (ci * step * 0.5) + ((Math.floor(x / step) % 2 === 0) ? 0 : -step * 0.6);
          if (x === -step) ctx.moveTo(x, py); else ctx.lineTo(x, py);
        }
        ctx.stroke();
      }
    });
  }
  if (family === 'scallop') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 8;
    for (let row = 0; row * step * 0.6 < S + step; row += 1) {
      const y = row * step * 0.6, off = row % 2 ? step / 2 : 0;
      for (let x = -step; x < S + step; x += step) {
        ctx.beginPath(); ctx.arc(x + off + step / 2, y, step / 2, 0, Math.PI); ctx.stroke();
      }
    }
  }
  if (family === 'moroccan') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 6; ctx.fillStyle = rgba(P.accent, 0.7);
    for (let y = -step; y < S + step; y += step) for (let x = -step; x < S + step; x += step) {
      const cx = x + ((Math.round(y / step) % 2) ? step / 2 : 0) + step / 2, cy = y + step / 2;
      ctx.beginPath();
      for (let k = 0; k < 8; k += 1) { const a = k * Math.PI / 4, rr2 = k % 2 ? step * 0.24 : step * 0.42; const px = cx + Math.cos(a) * rr2, py = cy + Math.sin(a) * rr2; if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.closePath(); ctx.stroke();
      circle(cx, cy, step * 0.12); ctx.fill();
    }
  }
  if (family === 'lattice') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 6;
    for (let x = -S; x < S * 2; x += step) { line(x, 0, x + S, S); line(x + S, 0, x, S); }
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
    for (let x = -S; x < S * 2; x += step) { line(x, 0, x + S, S); }
  }
  if (family === 'wavesPat') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    P.colors.forEach((c, ci) => {
      ctx.strokeStyle = c; ctx.lineWidth = step * 0.32;
      for (let y = -step; y < S + step * 2; y += step * 1.5) {
        ctx.beginPath();
        for (let x = 0; x <= S; x += 14) { const py = y + ci * step * 0.5 + Math.sin(x / S * Math.PI * 6 + ci) * step * 0.35; if (x === 0) ctx.moveTo(x, py); else ctx.lineTo(x, py); }
        ctx.stroke();
      }
    });
  }
  if (family === 'hex') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 5;
    for (let row = -1; row < S / (step * 0.86) + 2; row += 1) for (let col = -1; col < S / (step * 1.5) + 2; col += 1) {
      const cx = col * step * 1.5 + (row % 2 ? step * 0.75 : 0), cy = row * step * 0.86;
      ctx.beginPath();
      for (let k = 0; k < 6; k += 1) { const a = k * Math.PI / 3 + Math.PI / 6; const px = cx + Math.cos(a) * step * 0.5, py = cy + Math.sin(a) * step * 0.5; if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.closePath(); ctx.stroke();
      if ((row + col) % 3 === 0) { ctx.fillStyle = rgba(P.accent, 0.6); circle(cx, cy, step * 0.09); ctx.fill(); }
    }
  }
  if (family === 'arcDeco') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const step = P.step * (S / FULL);
    P.inks.forEach((c, ci) => {
      ctx.strokeStyle = c; ctx.lineWidth = 10;
      for (let y = S + step; y > -step * 2; y -= step) {
        ctx.beginPath(); ctx.arc(S / 2, y, S * 0.46, Math.PI, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(S * 0.08, y, S * 0.3, Math.PI, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(S * 0.92, y, S * 0.3, Math.PI, 0); ctx.stroke();
      }
      void ci;
    });
  }
  if (family === 'sunburstPat') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const cx = S * P.cx, cy = S * P.cy;
    for (let i = 0; i < 48; i += 1) {
      const a = (i / 48) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? rgba(P.ink, 0.5) : rgba(P.ink, 0.16);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * S * 1.5, cy + Math.sin(a) * S * 1.5); ctx.lineTo(cx + Math.cos(a + 0.06) * S * 1.5, cy + Math.sin(a + 0.06) * S * 1.5); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = P.bg; circle(cx, cy, S * 0.2); ctx.fill();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 6; circle(cx, cy, S * 0.2); ctx.stroke();
  }
  if (family === 'palmPat') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 30; i += 1) {
      const x = r() * S, y = r() * S, ang = r() * Math.PI * 2;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      leaf(0, 0, S * 0.17, S * 0.04, 0, i % 5 === 0 ? P.accent : P.ink, 'rgba(255,255,255,0.25)');
      ctx.restore();
    }
    noise(r, 2500, ['rgba(0,0,0,0.04)'], 2);
  }

  /* ---------- ILLUSTRATIONS ---------- */
  if (family === 'bauhaus') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    const C = P.colors;
    if (P.grid) {
      ctx.lineWidth = 6; ctx.strokeStyle = C[0];
      for (let i = 0; i <= 4; i += 1) { line(i * S / 4, 0, i * S / 4, S); line(0, i * S / 4, S, i * S / 4); }
    }
    // composition: 5-7 geometric shapes driven by seed
    ctx.fillStyle = C[0]; ctx.beginPath(); ctx.arc(S * (0.22 + r() * 0.1), S * (0.24 + r() * 0.1), S * (0.13 + r() * 0.05), Math.PI, 0); ctx.fill();
    ctx.fillStyle = C[1]; ctx.fillRect(S * (0.5 + r() * 0.08), S * 0.12, S * 0.1, S * 0.46);
    ctx.fillStyle = C[2]; circle(S * (0.24 + r() * 0.1), S * (0.62 + r() * 0.1), S * (0.1 + r() * 0.04)); ctx.fill();
    ctx.fillStyle = C[3]; ctx.beginPath(); ctx.moveTo(S * 0.5, S * 0.92); ctx.lineTo(S * (0.68 + r() * 0.06), S * (0.52 + r() * 0.06)); ctx.lineTo(S * (0.88 + r() * 0.04), S * 0.92); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C[0]; ctx.fillRect(S * 0.6, S * 0.66, S * 0.24, S * 0.03);
    if (P.arcs) {
      ctx.strokeStyle = C[1]; ctx.lineWidth = 24;
      for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.arc(S * 0.85, S * 0.9, S * (0.2 + i * 0.1), Math.PI, Math.PI * 1.5); ctx.stroke(); }
    } else {
      ctx.strokeStyle = C[3]; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(S * 0.74, S * 0.72, S * 0.1, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(0, S * 0.9, S, S * 0.1);
  }
  if (family === 'sunrise') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    P.colors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(0, S); ctx.lineTo(0, S * (0.86 - i * 0.04));
      ctx.arc(S / 2, S * (0.86 - i * 0.04), S * (0.42 - i * 0.085), Math.PI, 0); ctx.lineTo(S, S); ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = P.colors[3]; ctx.fillRect(0, S * 0.86, S, S * 0.14);
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(S * 0.46, 0, S * 0.08, S * 0.5);
  }
  if (family === 'moon') {
    const g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, P.bg); g.addColorStop(1, '#1E2450');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 160; i += 1) { ctx.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`; circle(r() * S, r() * S, 1 + r() * 2.4); ctx.fill(); }
    for (let i = 0; i < 5; i += 1) {
      const cx = S * (0.16 + i * 0.17), cy = S * 0.28, rad = S * 0.055;
      const rg = ctx.createRadialGradient(cx, cy, rad * 0.5, cx, cy, rad * 2.2);
      rg.addColorStop(0, rgba(P.halo, 0.45)); rg.addColorStop(1, rgba(P.halo, 0));
      ctx.fillStyle = rg; circle(cx, cy, rad * 2.2); ctx.fill();
      ctx.fillStyle = P.moon; circle(cx, cy, rad); ctx.fill();
      ctx.fillStyle = P.bg;
      circle(cx + rad * (1.1 - i * 0.55), cy - rad * 0.2, rad * 0.95); ctx.fill();
    }
    ctx.fillStyle = '#0A0E24'; ctx.fillRect(0, S * 0.86, S, S * 0.14);
  }
  if (family === 'hills') {
    const g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, P.bg[0]); g.addColorStop(1, P.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 120; i += 1) { ctx.fillStyle = `rgba(255,233,168,${0.25 + r() * 0.7})`; circle(r() * S, r() * S * 0.6, 1 + r() * 2.2); ctx.fill(); }
    ctx.fillStyle = P.star; circle(S * 0.76, S * 0.2, S * 0.075); ctx.fill();
    P.colors.forEach((c, i) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, S);
      const y0 = S * (0.62 + i * 0.12);
      ctx.lineTo(0, y0);
      for (let x = 0; x <= S; x += 20) ctx.lineTo(x, y0 - Math.sin((x / S) * Math.PI * (1.2 + i * 0.35) + i) * S * 0.09 * (1 - i * 0.15));
      ctx.lineTo(S, S); ctx.closePath(); ctx.fill();
    });
  }
  if (family === 'clouds') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    ctx.fillStyle = P.sun; circle(S * 0.78, S * 0.22, S * 0.09); ctx.fill();
    for (let i = 0; i < 10; i += 1) {
      const cx = r() * S, cy = S * (0.18 + r() * 0.56), s = S * (0.07 + r() * 0.07), c = P.colors[Math.floor(r() * P.colors.length)];
      ctx.fillStyle = c;
      for (let k = 0; k < 5; k += 1) { circle(cx + (k - 2) * s * 0.7, cy + Math.sin(k * 1.4 + i) * s * 0.22, s * (0.65 + (k % 2) * 0.25)); ctx.fill(); }
      rr(cx - s * 1.6, cy, s * 3.2, s * 0.65, s * 0.3); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, S * 0.88, S, S * 0.04);
  }
  if (family === 'mountains') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = P.sun; circle(S * 0.7, S * 0.26, S * 0.1); ctx.fill();
    P.colors.forEach((c, i) => {
      const base = S * (0.62 + i * 0.09);
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, S); ctx.lineTo(0, base);
      const peaks = 3 + i;
      for (let k = 0; k <= peaks; k += 1) ctx.lineTo((S * k) / peaks, base - (k % 2 ? S * (0.2 - i * 0.03) : S * 0.06));
      ctx.lineTo(S, S); ctx.closePath(); ctx.fill();
    });
  }
  if (family === 'city') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; circle(S * 0.26, S * 0.24, S * 0.1); ctx.fill();
    const r = rnd(P.seed);
    const cols = P.colors;
    let x = 0;
    while (x < S) {
      const w = S * (0.06 + r() * 0.08), h = S * (0.2 + r() * 0.42), c = cols[Math.floor(r() * cols.length)];
      ctx.fillStyle = c; ctx.fillRect(x, S - h, w - 6, h);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let wy = S - h + 18; wy < S - 22; wy += 26) for (let wx = x + 10; wx < x + w - 18; wx += 20) if (r() > 0.35) ctx.fillRect(wx, wy, 8, 12);
      x += w;
    }
    ctx.fillStyle = '#1F2233'; ctx.fillRect(0, S * 0.92, S, S * 0.08);
  }
  if (family === 'rainbow') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    P.colors.forEach((c, i) => {
      ctx.strokeStyle = c; ctx.lineWidth = S * 0.04;
      ctx.beginPath(); ctx.arc(S * 0.5, S * 0.82, S * (0.42 - i * 0.042), Math.PI, 0); ctx.stroke();
    });
    ctx.fillStyle = '#FFFFFF'; circle(S * 0.2, S * 0.82, S * 0.07); ctx.fill(); circle(S * 0.8, S * 0.82, S * 0.07); ctx.fill();
    ctx.fillStyle = '#F5E6C8'; circle(S * 0.5, S * 0.82, S * 0.06); ctx.fill(); circle(S * 0.36, S * 0.8, S * 0.05); ctx.fill(); circle(S * 0.64, S * 0.8, S * 0.05); ctx.fill();
  }
  if (family === 'starburst') {
    const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, P.bg); g.addColorStop(1, '#3A1D5C');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    for (let i = 0; i < 22; i += 1) {
      const x = r() * S, y = r() * S, rad = S * (0.02 + r() * 0.06);
      star(x, y, 4 + Math.floor(r() * 4), rad, rad * 0.42, P.colors[Math.floor(r() * P.colors.length)]);
    }
    for (let i = 0; i < 80; i += 1) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; circle(r() * S, r() * S, 1 + r() * 2); ctx.fill(); }
  }
  if (family === 'botanical') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const c = P.palette;
    const r = rnd(P.seed);
    if (P.kind === 'eucalyptus') {
      ctx.strokeStyle = c[2]; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(S * 0.12, S * 0.92); ctx.bezierCurveTo(S * 0.3, S * 0.6, S * 0.58, S * 0.36, S * 0.88, S * 0.12); ctx.stroke();
      for (let i = 0; i < 11; i += 1) {
        const t = 0.12 + i * 0.075, x = S * (0.12 + t * 0.76), y = S * (0.92 - t * 0.8);
        const side = i % 2 ? 1 : -1;
        leaf(x, y, S * 0.13, S * 0.085, (side > 0 ? -0.55 : -2.15) + 0.4, i % 3 === 0 ? c[1] : c[0], 'rgba(255,255,255,0.25)');
      }
    } else if (P.kind === 'olive') {
      ctx.strokeStyle = c[2]; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(S * 0.1, S * 0.9); ctx.quadraticCurveTo(S * 0.45, S * 0.5, S * 0.9, S * 0.14); ctx.stroke();
      for (let i = 0; i < 14; i += 1) {
        const t = 0.1 + i * 0.06, x = S * (0.1 + t * 0.8), y = S * (0.9 - t * 0.76), side = i % 2 ? 1 : -1;
        leaf(x, y, S * 0.11, S * 0.026, side > 0 ? -0.8 : -2.3, i % 3 === 0 ? c[1] : c[0], 'rgba(255,255,255,0.2)');
        if (i % 4 === 1) { ctx.fillStyle = c[2]; circle(x, y + 14 * side, S * 0.02); ctx.fill(); }
      }
    } else if (P.kind === 'monstera') {
      for (let i = 0; i < 3; i += 1) {
        const cx = S * (0.34 + i * 0.18), cy = S * (0.56 - i * 0.08), rad = S * (0.26 - i * 0.03);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.5 + i * 0.5);
        ctx.fillStyle = i === 1 ? c[1] : c[0]; ctx.beginPath(); ctx.ellipse(0, 0, rad * 0.72, rad, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = P.bg;
        for (let k = 0; k < 5; k += 1) { ctx.beginPath(); ctx.ellipse(rad * 0.7, -rad * 0.55 + k * rad * 0.28, rad * 0.34, rad * 0.1, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = i === 1 ? c[1] : c[0];
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, rad * 0.9); ctx.lineTo(0, -rad * 0.85); ctx.stroke();
        ctx.restore();
      }
    } else if (P.kind === 'palm') {
      ctx.strokeStyle = c[2]; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(S * 0.5, S * 0.96); ctx.quadraticCurveTo(S * 0.42, S * 0.55, S * 0.52, S * 0.28); ctx.stroke();
      for (let i = 0; i < 10; i += 1) {
        const a = -Math.PI * 0.95 + i * (Math.PI * 0.95 / 9);
        ctx.save(); ctx.translate(S * 0.52, S * 0.28); ctx.rotate(a);
        for (let k = 0; k < 9; k += 1) {
          const t = k / 9, len = S * 0.42 * (0.65 + 0.35 * Math.sin(t * Math.PI));
          ctx.strokeStyle = k % 2 ? c[1] : c[0]; ctx.lineWidth = 12 - t * 6;
          ctx.beginPath(); ctx.moveTo(t * len, 0); ctx.lineTo(t * len + len * 0.12, (k % 2 ? 1 : -1) * len * 0.22); ctx.stroke();
        }
        ctx.restore();
      }
    } else if (P.kind === 'fern') {
      ctx.strokeStyle = c[2]; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(S * 0.18, S * 0.9); ctx.bezierCurveTo(S * 0.36, S * 0.62, S * 0.6, S * 0.34, S * 0.84, S * 0.1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(S * 0.26, S * 0.92); ctx.bezierCurveTo(S * 0.5, S * 0.76, S * 0.74, S * 0.56, S * 0.9, S * 0.36); ctx.stroke();
      for (let i = 0; i < 18; i += 1) {
        const t = i / 18, x = S * (0.18 + t * 0.68), y = S * (0.9 - t * 0.78), side = i % 2 ? 1 : -1, len = S * 0.14 * (1 - t * 0.6);
        leaf(x, y, len, S * 0.032, side > 0 ? 0.9 : 2.2, i % 3 ? c[0] : c[1], 'rgba(255,255,255,0.18)');
      }
    } else if (P.kind === 'cherry') {
      ctx.strokeStyle = c[2]; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(S * 0.1, S * 0.84); ctx.bezierCurveTo(S * 0.36, S * 0.6, S * 0.62, S * 0.4, S * 0.9, S * 0.2); ctx.stroke();
      for (let i = 0; i < 18; i += 1) {
        const t = 0.1 + (i / 18) * 0.82, x = S * (0.1 + t * 0.8) + (r() - 0.5) * S * 0.1, y = S * (0.84 - t * 0.64) + (r() - 0.5) * S * 0.1;
        flower(x, y, S * (0.035 + r() * 0.025), 5, i % 3 === 0 ? c[1] : c[0], '#FDE68A', r() * Math.PI);
      }
    } else if (P.kind === 'wildflower') {
      for (let i = 0; i < 9; i += 1) {
        const x = S * (0.14 + (i % 5) * 0.18 + (r() - 0.5) * 0.05), top = S * (0.2 + (i % 3) * 0.12), baseY = S * 0.92;
        ctx.strokeStyle = c[4]; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, baseY); ctx.quadraticCurveTo(x + (r() - 0.5) * 40, (top + baseY) / 2, x, top); ctx.stroke();
        const col = c[i % 4];
        flower(x, top, S * (0.04 + (i % 3) * 0.012), 5 + (i % 2), col, '#FFE9A8', r() * Math.PI);
        leaf(x, baseY - S * 0.12, S * 0.07, S * 0.025, i % 2 ? -0.7 : -2.4, c[4]);
      }
    } else if (P.kind === 'potted') {
      ctx.fillStyle = c[2]; ctx.beginPath(); ctx.moveTo(S * 0.34, S * 0.62); ctx.lineTo(S * 0.66, S * 0.62); ctx.lineTo(S * 0.6, S * 0.9); ctx.lineTo(S * 0.4, S * 0.9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c[3]; ctx.fillRect(S * 0.32, S * 0.58, S * 0.36, S * 0.07);
      for (let i = 0; i < 7; i += 1) {
        const a = -Math.PI * 0.9 + i * (Math.PI * 0.8 / 6);
        leaf(S * 0.5, S * 0.62, S * (0.24 + (i % 3) * 0.05), S * 0.07, a, i % 2 ? c[0] : c[1], 'rgba(255,255,255,0.2)');
      }
    } else if (P.kind === 'wreath') {
      const cx = S / 2, cy = S / 2, rad = S * 0.33;
      for (let i = 0; i < 26; i += 1) {
        const a = (i / 26) * Math.PI * 2, x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
        leaf(x, y, S * 0.09, S * 0.03, a + Math.PI / 2 + (i % 2 ? 0.5 : -0.5), i % 3 ? c[0] : c[1], 'rgba(255,255,255,0.2)');
        if (i % 4 === 0) flower(x, y, S * 0.028, 5, c[2 + (i % 2)], c[3], a);
      }
      ctx.strokeStyle = c[3]; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, rad, -0.6, 0.6); ctx.stroke();
    } else {
      ctx.strokeStyle = c[2]; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(S * 0.14, S * 0.9); ctx.quadraticCurveTo(S * 0.46, S * 0.6, S * 0.86, S * 0.12); ctx.stroke();
      for (let i = 0; i < 12; i += 1) {
        const t = 0.08 + (i / 12) * 0.8, x = S * (0.14 + t * 0.72), y = S * (0.9 - t * 0.78), side = i % 2 ? 1 : -1;
        leaf(x, y, S * (0.15 - t * 0.06), S * 0.06, side > 0 ? -0.2 : -2.9, i % 2 ? c[0] : c[1], 'rgba(255,255,255,0.2)');
      }
    }
  }
  if (family === 'object') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const ink = P.ink, acc = P.accent;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (P.kind === 'coffee') {
      ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.beginPath(); ctx.ellipse(S / 2, S * 0.82, S * 0.26, S * 0.045, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ink; rr(S * 0.3, S * 0.36, S * 0.38, S * 0.42, S * 0.06); ctx.fill();
      ctx.fillStyle = acc; ctx.beginPath(); ctx.ellipse(S * 0.49, S * 0.37, S * 0.19, S * 0.055, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(S * 0.71, S * 0.56, S * 0.11, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 10;
      for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo(S * (0.4 + i * 0.08), S * 0.28); ctx.bezierCurveTo(S * (0.42 + i * 0.08), S * 0.22, S * (0.37 + i * 0.08), S * 0.18, S * (0.4 + i * 0.08), S * 0.12); ctx.stroke(); }
    }
    if (P.kind === 'teapot') {
      ctx.fillStyle = ink; circle(S * 0.5, S * 0.56, S * 0.26); ctx.fill();
      ctx.fillStyle = P.bg; circle(S * 0.5, S * 0.56, S * 0.17); ctx.fill();
      ctx.fillStyle = ink; rr(S * 0.4, S * 0.2, S * 0.2, S * 0.1, S * 0.04); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(S * 0.78, S * 0.56, S * 0.11, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(S * 0.28, S * 0.56); ctx.quadraticCurveTo(S * 0.1, S * 0.48, S * 0.14, S * 0.34); ctx.stroke();
      ctx.fillStyle = acc; circle(S * 0.5, S * 0.26, S * 0.03); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.beginPath(); ctx.ellipse(S / 2, S * 0.84, S * 0.24, S * 0.04, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (P.kind === 'croissant') {
      ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(-0.25);
      ctx.fillStyle = acc;
      for (let i = 0; i < 5; i += 1) { ctx.save(); ctx.translate((i - 2) * S * 0.12, Math.abs(i - 2) * S * 0.035); ctx.rotate((i - 2) * 0.22); ctx.beginPath(); ctx.ellipse(0, 0, S * 0.085, S * 0.19 - Math.abs(i - 2) * S * 0.025, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      ctx.strokeStyle = ink; ctx.lineWidth = 8; ctx.globalAlpha = 0.5;
      for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo((i - 1.5) * S * 0.12, -S * 0.12); ctx.quadraticCurveTo((i - 1.5) * S * 0.14, 0, (i - 1.5) * S * 0.12, S * 0.12); ctx.stroke(); }
      ctx.restore();
    }
    if (P.kind === 'cocktail') {
      ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(S * 0.24, S * 0.28); ctx.lineTo(S * 0.76, S * 0.28); ctx.lineTo(S * 0.5, S * 0.58); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(S * 0.24, S * 0.28); ctx.lineTo(S * 0.76, S * 0.28); ctx.lineTo(S * 0.5, S * 0.58); ctx.closePath(); ctx.stroke();
      line(S * 0.5, S * 0.58, S * 0.5, S * 0.82); ctx.beginPath(); ctx.ellipse(S * 0.5, S * 0.84, S * 0.16, S * 0.035, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = ink; ctx.lineWidth = 10; line(S * 0.58, S * 0.25, S * 0.72, S * 0.08);
      ctx.fillStyle = '#2A9D8F'; circle(S * 0.66, S * 0.34, S * 0.05); ctx.fill();
    }
    if (P.kind === 'wine') {
      ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(S * 0.34, S * 0.22); ctx.quadraticCurveTo(S * 0.34, S * 0.54, S * 0.5, S * 0.56); ctx.quadraticCurveTo(S * 0.66, S * 0.54, S * 0.66, S * 0.22); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(S * 0.34, S * 0.22); ctx.lineTo(S * 0.34, S * 0.42); ctx.quadraticCurveTo(S * 0.35, S * 0.56, S * 0.5, S * 0.57); ctx.quadraticCurveTo(S * 0.65, S * 0.56, S * 0.66, S * 0.42); ctx.lineTo(S * 0.66, S * 0.22); ctx.stroke();
      line(S * 0.5, S * 0.57, S * 0.5, S * 0.82); ctx.beginPath(); ctx.moveTo(S * 0.34, S * 0.84); ctx.lineTo(S * 0.66, S * 0.84); ctx.stroke();
    }
    if (P.kind === 'candle') {
      ctx.fillStyle = ink; rr(S * 0.32, S * 0.44, S * 0.36, S * 0.4, S * 0.05); ctx.fill();
      ctx.fillStyle = P.bg; rr(S * 0.37, S * 0.5, S * 0.26, S * 0.22, S * 0.03); ctx.fill();
      ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(S * 0.5, S * 0.14); ctx.bezierCurveTo(S * 0.58, S * 0.26, S * 0.58, S * 0.36, S * 0.5, S * 0.4); ctx.bezierCurveTo(S * 0.42, S * 0.36, S * 0.42, S * 0.26, S * 0.5, S * 0.14); ctx.fill();
      line(S * 0.5, S * 0.4, S * 0.5, S * 0.44);
    }
    if (P.kind === 'camera') {
      ctx.fillStyle = ink; rr(S * 0.18, S * 0.34, S * 0.64, S * 0.4, S * 0.06); ctx.fill();
      ctx.fillStyle = acc; circle(S * 0.5, S * 0.54, S * 0.13); ctx.fill();
      ctx.fillStyle = ink; circle(S * 0.5, S * 0.54, S * 0.075); ctx.fill();
      ctx.fillStyle = ink; rr(S * 0.36, S * 0.24, S * 0.28, S * 0.1, S * 0.03); ctx.fill();
      ctx.fillStyle = P.bg; circle(S * 0.68, S * 0.43, S * 0.025); ctx.fill();
    }
    if (P.kind === 'headphones') {
      ctx.strokeStyle = ink; ctx.lineWidth = 34; ctx.beginPath(); ctx.arc(S * 0.5, S * 0.5, S * 0.26, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = acc; rr(S * 0.2, S * 0.48, S * 0.13, S * 0.24, S * 0.06); ctx.fill(); rr(S * 0.67, S * 0.48, S * 0.13, S * 0.24, S * 0.06); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 14; ctx.strokeRect(S * 0.2, S * 0.48, S * 0.13, S * 0.24); ctx.strokeRect(S * 0.67, S * 0.48, S * 0.13, S * 0.24);
    }
    if (P.kind === 'books') {
      const cols = [ink, acc, '#E2B04A', '#2A9D8F'];
      for (let i = 0; i < 4; i += 1) { ctx.fillStyle = cols[i]; rr(S * 0.2 + i * S * 0.035, S * (0.64 - i * 0.11), S * 0.64, S * 0.1, 8); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(S * 0.2 + i * S * 0.035 + 12, S * (0.64 - i * 0.11) + 12, S * 0.1, S * 0.06); }
      ctx.fillStyle = '#E9D6BC'; ctx.fillRect(S * 0.28, S * 0.76, S * 0.1, S * 0.14);
    }
    if (P.kind === 'gift') {
      ctx.fillStyle = acc; rr(S * 0.24, S * 0.42, S * 0.52, S * 0.38, S * 0.03); ctx.fill();
      ctx.fillStyle = ink; ctx.fillRect(S * 0.46, S * 0.42, S * 0.08, S * 0.38); ctx.fillRect(S * 0.24, S * 0.54, S * 0.52, S * 0.07);
      ctx.beginPath(); ctx.ellipse(S * 0.38, S * 0.34, S * 0.12, S * 0.07, -0.4, 0, Math.PI * 2); ctx.strokeStyle = ink; ctx.lineWidth = 14; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(S * 0.62, S * 0.34, S * 0.12, S * 0.07, 0.4, 0, Math.PI * 2); ctx.stroke();
    }
    if (P.kind === 'bag') {
      ctx.fillStyle = ink; ctx.beginPath(); ctx.moveTo(S * 0.26, S * 0.4); ctx.lineTo(S * 0.74, S * 0.4); ctx.lineTo(S * 0.8, S * 0.86); ctx.lineTo(S * 0.2, S * 0.86); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = acc; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(S * 0.5, S * 0.4, S * 0.15, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = acc; circle(S * 0.5, S * 0.62, S * 0.05); ctx.fill();
    }
    if (P.kind === 'plane') {
      ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(S * 0.86, S * 0.14); ctx.lineTo(S * 0.12, S * 0.46); ctx.lineTo(S * 0.4, S * 0.54); ctx.lineTo(S * 0.48, S * 0.82); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(S * 0.86, S * 0.14); ctx.lineTo(S * 0.4, S * 0.54); ctx.stroke();
      ctx.setLineDash([18, 16]); ctx.beginPath(); ctx.moveTo(S * 0.12, S * 0.8); ctx.quadraticCurveTo(S * 0.26, S * 0.62, S * 0.42, S * 0.66); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  if (family === 'ribbons') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    P.colors.forEach((c, i) => {
      ctx.strokeStyle = c; ctx.lineWidth = S * (0.06 - i * 0.012); ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = 0; x <= S; x += 16) {
        const y = S * (0.3 + i * 0.16) + Math.sin((x / S) * Math.PI * 2 + i * 1.1 + P.seed) * S * 0.12;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
  }
  if (family === 'blobs') {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S, S);
    const r = rnd(P.seed);
    P.colors.forEach((c, i) => {
      const cx = S * (0.25 + r() * 0.5), cy = S * (0.25 + r() * 0.5), rad = S * (0.14 + r() * 0.16);
      ctx.fillStyle = c; ctx.globalAlpha = 0.9;
      ctx.beginPath();
      for (let k = 0; k <= 36; k += 1) { const a = (k / 36) * Math.PI * 2; const rr2 = rad * (1 + Math.sin(a * 3 + i) * 0.18 + Math.cos(a * 2 + i * 2) * 0.12); const px = cx + Math.cos(a) * rr2, py = cy + Math.sin(a) * rr2; if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.closePath(); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  if (family === 'spheres') {
    const g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, P.bg); g.addColorStop(1, '#2A1D45');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const arr = [[0.36, 0.66, 0.23, 0], [0.64, 0.62, 0.16, 1], [0.5, 0.32, 0.12, 2], [0.76, 0.78, 0.09, 3]];
    arr.forEach(([x, y, rad, ci]) => {
      const cx = S * x, cy = S * y, rr2 = S * rad, c = P.colors[ci];
      const rg = ctx.createRadialGradient(cx - rr2 * 0.35, cy - rr2 * 0.4, rr2 * 0.05, cx, cy, rr2);
      rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(0.15, c); rg.addColorStop(0.85, rgba(c, 0.85)); rg.addColorStop(1, 'rgba(0,0,0,0.65)');
      ctx.fillStyle = rg; circle(cx, cy, rr2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(cx, cy + rr2 * 1.02, rr2 * 0.8, rr2 * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    });
  }

  /* ---------- ICONS (transparent) ---------- */
  if (family === 'icon') {
    const C = S / 2, ink = P.ink;
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const st = () => ctx.stroke();
    const fl = () => ctx.fill();
    const k = P.kind;
    if (k === 'coffee') { ctx.beginPath(); ctx.moveTo(C - 130, C - 60); ctx.lineTo(C + 130, C - 60); ctx.lineTo(C + 100, C + 130); ctx.lineTo(C - 100, C + 130); ctx.closePath(); st(); ctx.beginPath(); ctx.arc(C + 150, C + 10, 60, -Math.PI / 2, Math.PI / 2); st(); ctx.beginPath(); ctx.moveTo(C - 60, C - 110); ctx.quadraticCurveTo(C - 90, C - 160, C - 50, C - 200); st(); ctx.beginPath(); ctx.moveTo(C + 20, C - 110); ctx.quadraticCurveTo(C - 10, C - 160, C + 30, C - 200); st(); }
    if (k === 'cup') { ctx.beginPath(); ctx.moveTo(C - 110, C - 80); ctx.lineTo(C + 110, C - 80); ctx.lineTo(C + 90, C + 120); ctx.lineTo(C - 90, C + 120); ctx.closePath(); st(); ctx.beginPath(); ctx.moveTo(C - 60, C - 80); ctx.lineTo(C - 60, C - 130); st(); ctx.beginPath(); ctx.moveTo(C + 60, C - 80); ctx.lineTo(C + 60, C - 130); st(); ctx.beginPath(); ctx.moveTo(C - 140, C + 160); ctx.lineTo(C + 140, C + 160); st(); }
    if (k === 'star') { ctx.beginPath(); for (let i = 0; i < 10; i += 1) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 95 : 220; const px = C + Math.cos(a) * r, py = C + Math.sin(a) * r; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.closePath(); st(); }
    if (k === 'heart') { ctx.beginPath(); ctx.moveTo(C, C + 190); ctx.bezierCurveTo(C - 330, C - 20, C - 140, C - 260, C, C - 90); ctx.bezierCurveTo(C + 140, C - 260, C + 330, C - 20, C, C + 190); st(); }
    if (k === 'sun') { circle(C, C, 110); st(); for (let i = 0; i < 8; i += 1) { const a = i * Math.PI / 4; line(C + Math.cos(a) * 170, C + Math.sin(a) * 170, C + Math.cos(a) * 240, C + Math.sin(a) * 240); } }
    if (k === 'moon') { ctx.beginPath(); ctx.moveTo(C + 70, C - 185); ctx.bezierCurveTo(C - 150, C - 240, C - 260, C + 40, C - 150, C + 165); ctx.bezierCurveTo(C - 70, C + 255, C + 70, C + 225, C + 130, C + 150); ctx.bezierCurveTo(C - 20, C + 150, C - 115, C + 50, C - 90, C - 60); ctx.bezierCurveTo(C - 70, C - 135, C + 10, C - 175, C + 70, C - 185); ctx.closePath(); st(); }
    if (k === 'cloud') { ctx.beginPath(); ctx.moveTo(C - 200, C + 90); ctx.arc(C - 120, C + 20, 100, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(C - 10, C - 70, 120, Math.PI, 0); ctx.arc(C + 120, C + 10, 100, -Math.PI / 2, Math.PI / 2); ctx.lineTo(C - 200, C + 90); st(); }
    if (k === 'leaf') { ctx.beginPath(); ctx.moveTo(C - 190, C + 190); ctx.bezierCurveTo(C - 240, C - 40, C - 40, C - 220, C + 200, C - 200); ctx.bezierCurveTo(C + 220, C + 40, C + 40, C + 240, C - 190, C + 190); st(); ctx.beginPath(); ctx.moveTo(C - 150, C + 150); ctx.lineTo(C + 140, C - 140); st(); }
    if (k === 'flower') { for (let i = 0; i < 6; i += 1) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.ellipse(C + Math.cos(a) * 120, C + Math.sin(a) * 120, 105, 55, a, 0, Math.PI * 2); st(); } circle(C, C, 40); st(); }
    if (k === 'tree') { ctx.beginPath(); ctx.moveTo(C, C - 220); ctx.lineTo(C + 150, C - 20); ctx.lineTo(C + 70, C - 20); ctx.lineTo(C + 190, C + 130); ctx.lineTo(C - 190, C + 130); ctx.lineTo(C - 70, C - 20); ctx.lineTo(C - 150, C - 20); ctx.closePath(); st(); line(C, C + 130, C, C + 230); line(C + 40, C + 180, C + 40, C + 230); }
    if (k === 'camera') { rr(C - 220, C - 110, 440, 300, 40); st(); circle(C, C + 40, 105); st(); rr(C - 90, C - 170, 180, 60, 16); st(); circle(C + 140, C - 40, 16); fl(); }
    if (k === 'image') { rr(C - 220, C - 180, 440, 360, 30); st(); circle(C - 110, C - 70, 36); st(); ctx.beginPath(); ctx.moveTo(C - 200, C + 140); ctx.lineTo(C - 60, C - 10); ctx.lineTo(C + 40, C + 80); ctx.lineTo(C + 110, C + 10); ctx.lineTo(C + 210, C + 140); st(); }
    if (k === 'music') { ctx.beginPath(); ctx.moveTo(C + 40, C + 130); ctx.lineTo(C + 40, C - 210); ctx.lineTo(C + 200, C - 150); ctx.lineTo(C + 200, C + 80); st(); ctx.beginPath(); ctx.ellipse(C - 10, C + 140, 60, 44, -0.3, 0, Math.PI * 2); st(); ctx.beginPath(); ctx.ellipse(C + 150, C + 90, 60, 44, -0.3, 0, Math.PI * 2); st(); }
    if (k === 'headphones') { ctx.beginPath(); ctx.arc(C, C, 190, Math.PI, 0); st(); rr(C - 220, C - 10, 90, 190, 36); st(); rr(C + 130, C - 10, 90, 190, 36); st(); }
    if (k === 'mic') { rr(C - 70, C - 230, 140, 280, 70); st(); ctx.beginPath(); ctx.arc(C, C - 40, 150, 0.1, Math.PI - 0.1); st(); line(C, C + 110, C, C + 210); line(C - 80, C + 210, C + 80, C + 210); }
    if (k === 'book') { ctx.beginPath(); ctx.moveTo(C, C - 160); ctx.bezierCurveTo(C - 100, C - 210, C - 200, C - 200, C - 240, C - 160); ctx.lineTo(C - 240, C + 170); ctx.bezierCurveTo(C - 180, C + 130, C - 90, C + 130, C, C + 180); ctx.bezierCurveTo(C + 90, C + 130, C + 180, C + 130, C + 240, C + 170); ctx.lineTo(C + 240, C - 160); ctx.bezierCurveTo(C + 180, C - 200, C + 100, C - 210, C, C - 160); st(); line(C, C - 160, C, C + 180); }
    if (k === 'bookmark') { ctx.beginPath(); ctx.moveTo(C - 120, C - 220); ctx.lineTo(C + 120, C - 220); ctx.lineTo(C + 120, C + 220); ctx.lineTo(C, C + 140); ctx.lineTo(C - 120, C + 220); ctx.closePath(); st(); }
    if (k === 'gift') { rr(C - 190, C - 70, 380, 260, 24); st(); rr(C - 220, C - 140, 440, 90, 20); st(); line(C, C - 140, C, C + 190); ctx.beginPath(); ctx.moveTo(C, C - 150); ctx.bezierCurveTo(C - 160, C - 280, C - 260, C - 100, C, C - 120); st(); ctx.beginPath(); ctx.moveTo(C, C - 150); ctx.bezierCurveTo(C + 160, C - 280, C + 260, C - 100, C, C - 120); st(); }
    if (k === 'bag') { ctx.beginPath(); ctx.moveTo(C - 170, C - 80); ctx.lineTo(C + 170, C - 80); ctx.lineTo(C + 200, C + 210); ctx.lineTo(C - 200, C + 210); ctx.closePath(); st(); ctx.beginPath(); ctx.arc(C, C - 80, 110, Math.PI, 0); st(); }
    if (k === 'cart') { ctx.beginPath(); ctx.moveTo(C - 250, C - 180); ctx.lineTo(C - 170, C - 180); ctx.lineTo(C - 110, C + 100); ctx.lineTo(C + 180, C + 100); ctx.lineTo(C + 240, C - 80); ctx.lineTo(C - 150, C - 80); st(); circle(C - 70, C + 180, 34); st(); circle(C + 150, C + 180, 34); st(); }
    if (k === 'tag') { ctx.beginPath(); ctx.moveTo(C - 190, C - 140); ctx.lineTo(C + 70, C - 140); ctx.lineTo(C + 220, C + 10); ctx.lineTo(C + 10, C + 220); ctx.lineTo(C - 190, C + 20); ctx.closePath(); st(); circle(C - 90, C - 40, 34); st(); }
    if (k === 'ticket') { rr(C - 240, C - 130, 480, 260, 30); st(); line(C + 80, C - 130, C + 80, C - 60); line(C + 80, C - 20, C + 80, C + 20); line(C + 80, C + 60, C + 80, C + 130); line(C - 110, C - 40, C + 20, C - 40); line(C - 110, C + 40, C + 20, C + 40); }
    if (k === 'calendar') { rr(C - 200, C - 160, 400, 360, 30); st(); line(C - 200, C - 50, C + 200, C - 50); line(C - 100, C - 230, C - 100, C - 140); line(C + 100, C - 230, C + 100, C - 140); line(C - 100, C + 40, C - 100, C + 110); line(C, C + 40, C, C + 110); line(C + 100, C + 40, C + 100, C + 110); }
    if (k === 'clock') { circle(C, C, 210); st(); ctx.beginPath(); ctx.moveTo(C, C - 120); ctx.lineTo(C, C); ctx.lineTo(C + 100, C + 60); st(); }
    if (k === 'pin') { ctx.beginPath(); ctx.moveTo(C, C + 230); ctx.bezierCurveTo(C - 220, C + 20, C - 200, C - 230, C, C - 230); ctx.bezierCurveTo(C + 200, C - 230, C + 220, C + 20, C, C + 230); st(); circle(C, C - 80, 76); st(); }
    if (k === 'compass') { circle(C, C, 220); st(); ctx.beginPath(); ctx.moveTo(C + 120, C - 120); ctx.lineTo(C - 40, C + 40); ctx.lineTo(C - 120, C + 120); ctx.lineTo(C + 40, C - 40); ctx.closePath(); st(); }
    if (k === 'plane') { ctx.beginPath(); ctx.moveTo(C + 240, C - 240); ctx.lineTo(C - 240, C + 20); ctx.lineTo(C - 40, C + 70); ctx.lineTo(C + 10, C + 240); ctx.closePath(); st(); line(C + 240, C - 240, C - 40, C + 70); }
    if (k === 'car') { ctx.beginPath(); ctx.moveTo(C - 230, C + 60); ctx.lineTo(C - 190, C - 80); ctx.quadraticCurveTo(C - 160, C - 150, C - 70, C - 150); ctx.lineTo(C + 80, C - 150); ctx.quadraticCurveTo(C + 160, C - 150, C + 190, C - 80); ctx.lineTo(C + 230, C + 60); ctx.closePath(); st(); line(C - 230, C + 60, C + 230, C + 60); circle(C - 120, C + 110, 56); st(); circle(C + 120, C + 110, 56); st(); }
    if (k === 'home') { ctx.beginPath(); ctx.moveTo(C - 220, C - 10); ctx.lineTo(C, C - 220); ctx.lineTo(C + 220, C - 10); st(); ctx.beginPath(); ctx.moveTo(C - 170, C - 40); ctx.lineTo(C - 170, C + 210); ctx.lineTo(C + 170, C + 210); ctx.lineTo(C + 170, C - 40); st(); rr(C - 50, C + 60, 100, 150, 12); st(); }
    if (k === 'store') { ctx.beginPath(); ctx.moveTo(C - 220, C - 50); ctx.lineTo(C - 170, C - 200); ctx.lineTo(C + 170, C - 200); ctx.lineTo(C + 220, C - 50); ctx.closePath(); st(); for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.arc(C - 165 + i * 110, C - 50, 55, 0, Math.PI); st(); } ctx.beginPath(); ctx.moveTo(C - 190, C + 30); ctx.lineTo(C - 190, C + 210); ctx.lineTo(C + 190, C + 210); ctx.lineTo(C + 190, C + 30); st(); rr(C - 50, C + 90, 100, 120, 10); st(); }
    if (k === 'mail') { rr(C - 230, C - 150, 460, 300, 30); st(); ctx.beginPath(); ctx.moveTo(C - 220, C - 130); ctx.lineTo(C, C + 40); ctx.lineTo(C + 220, C - 130); st(); }
    if (k === 'phone') { ctx.beginPath(); ctx.moveTo(C + 130, C + 210); ctx.bezierCurveTo(C - 40, C + 170, C - 170, C + 40, C - 210, C - 130); ctx.lineTo(C - 120, C - 210); ctx.lineTo(C - 40, C - 130); ctx.lineTo(C - 100, C - 60); ctx.bezierCurveTo(C - 50, C + 10, C + 10, C + 60, C + 80, C + 110); ctx.lineTo(C + 140, C + 50); ctx.lineTo(C + 220, C + 130); ctx.closePath(); st(); }
    if (k === 'chat') { rr(C - 220, C - 180, 440, 300, 50); st(); ctx.beginPath(); ctx.moveTo(C - 100, C + 120); ctx.lineTo(C - 140, C + 230); ctx.lineTo(C - 10, C + 120); st(); circle(C - 100, C - 30, 22); fl(); circle(C, C - 30, 22); fl(); circle(C + 100, C - 30, 22); fl(); }
    if (k === 'search') { circle(C - 40, C - 40, 160); st(); line(C + 80, C + 80, C + 220, C + 220); }
    if (k === 'settings') { circle(C, C, 90); st(); for (let i = 0; i < 8; i += 1) { const a = i * Math.PI / 4; ctx.save(); ctx.translate(C, C); ctx.rotate(a); rr(-26, -230, 52, 80, 14); st(); ctx.restore(); } circle(C, C, 170); st(); }
    if (k === 'user') { circle(C, C - 110, 110); st(); ctx.beginPath(); ctx.arc(C, C + 260, 190, Math.PI, 0); st(); }
    if (k === 'users') { circle(C - 90, C - 100, 88); st(); ctx.beginPath(); ctx.arc(C - 90, C + 240, 160, Math.PI, 0); st(); circle(C + 130, C - 90, 70); st(); ctx.beginPath(); ctx.arc(C + 130, C + 230, 130, Math.PI, Math.PI * 1.8); st(); }
    if (k === 'check') { ctx.beginPath(); ctx.moveTo(C - 200, C); ctx.lineTo(C - 60, C + 130); ctx.lineTo(C + 210, C - 150); st(); }
    if (k === 'plus') { line(C - 200, C, C + 200, C); line(C, C - 200, C, C + 200); }
    if (k === 'arrow') { line(C - 220, C, C + 200, C); ctx.beginPath(); ctx.moveTo(C + 80, C - 130); ctx.lineTo(C + 210, C); ctx.lineTo(C + 80, C + 130); st(); }
    if (k === 'download') { line(C, C - 220, C, C + 60); ctx.beginPath(); ctx.moveTo(C - 120, C - 50); ctx.lineTo(C, C + 70); ctx.lineTo(C + 120, C - 50); st(); ctx.beginPath(); ctx.moveTo(C - 220, C + 170); ctx.lineTo(C - 220, C + 220); ctx.lineTo(C + 220, C + 220); ctx.lineTo(C + 220, C + 170); st(); }
    if (k === 'upload') { line(C, C + 80, C, C - 210); ctx.beginPath(); ctx.moveTo(C - 120, C - 90); ctx.lineTo(C, C - 220); ctx.lineTo(C + 120, C - 90); st(); ctx.beginPath(); ctx.moveTo(C - 220, C + 170); ctx.lineTo(C - 220, C + 220); ctx.lineTo(C + 220, C + 220); ctx.lineTo(C + 220, C + 170); st(); }
    if (k === 'share') { circle(C - 140, C, 64); st(); circle(C + 140, C - 140, 64); st(); circle(C + 140, C + 140, 64); st(); line(C - 84, C - 30, C + 84, C - 110); line(C - 84, C + 30, C + 84, C + 110); }
    if (k === 'lock') { rr(C - 170, C - 40, 340, 260, 36); st(); ctx.beginPath(); ctx.arc(C, C - 40, 110, Math.PI, 0); ctx.lineTo(C + 110, C + 20); ctx.moveTo(C - 110, C - 40); ctx.lineTo(C - 110, C + 20); st(); circle(C, C + 90, 30); fl(); }
    if (k === 'key') { circle(C - 110, C, 115); st(); circle(C - 110, C, 34); st(); line(C + 5, C, C + 230, C); line(C + 150, C, C + 150, C + 70); line(C + 210, C, C + 210, C + 50); }
    if (k === 'bell') { ctx.beginPath(); ctx.moveTo(C - 200, C + 110); ctx.quadraticCurveTo(C - 140, C + 40, C - 140, C - 60); ctx.arc(C, C - 60, 140, Math.PI, 0); ctx.quadraticCurveTo(C + 140, C + 40, C + 200, C + 110); ctx.closePath(); st(); ctx.beginPath(); ctx.arc(C, C + 150, 44, 0, Math.PI); st(); line(C, C - 240, C, C - 200); }
    if (k === 'fire') { ctx.beginPath(); ctx.moveTo(C, C - 240); ctx.bezierCurveTo(C + 200, C - 60, C + 220, C + 90, C + 90, C + 190); ctx.bezierCurveTo(C + 20, C + 240, C - 120, C + 220, C - 160, C + 120); ctx.bezierCurveTo(C - 220, C - 10, C - 80, C - 70, C, C - 240); st(); ctx.beginPath(); ctx.moveTo(C, C + 10); ctx.bezierCurveTo(C + 70, C + 60, C + 60, C + 150, C, C + 180); ctx.bezierCurveTo(C - 60, C + 150, C - 70, C + 60, C, C + 50); st(); }
    if (k === 'sparkle') { star(C, C, 4, 230, 70, ink); star(C + 150, C - 150, 4, 90, 30, ink); star(C - 150, C + 140, 4, 70, 22, ink); }
    if (k === 'crown') { ctx.beginPath(); ctx.moveTo(C - 220, C + 150); ctx.lineTo(C - 240, C - 110); ctx.lineTo(C - 100, C + 20); ctx.lineTo(C, C - 200); ctx.lineTo(C + 100, C + 20); ctx.lineTo(C + 240, C - 110); ctx.lineTo(C + 220, C + 150); ctx.closePath(); st(); line(C - 200, C + 90, C + 200, C + 90); circle(C, C - 200, 26); fl(); }
    if (k === 'diamond') { ctx.beginPath(); ctx.moveTo(C - 240, C - 60); ctx.lineTo(C - 110, C - 220); ctx.lineTo(C + 110, C - 220); ctx.lineTo(C + 240, C - 60); ctx.lineTo(C, C + 220); ctx.closePath(); st(); line(C - 240, C - 60, C + 240, C - 60); line(C - 110, C - 220, C - 60, C - 60); line(C + 110, C - 220, C + 60, C - 60); line(C - 60, C - 60, C, C + 220); line(C + 60, C - 60, C, C + 220); }
    return canvas;
  }

  /* ---------- FRAMES (transparent) ---------- */
  if (family === 'frame') {
    const k = spec.key.replace('frame-', '');
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const gold = P.ink, dark = P.ink2;
    if (k === 'deco-corner') {
      ctx.strokeStyle = gold; ctx.lineWidth = 16;
      for (let i = 0; i < 3; i += 1) { const o = 90 + i * 46; ctx.beginPath(); ctx.moveTo(o, S - o); ctx.lineTo(o, o); ctx.lineTo(S - o, o); ctx.stroke(); }
      for (let i = 0; i < 4; i += 1) { ctx.fillStyle = i % 2 ? dark : gold; ctx.beginPath(); ctx.moveTo(120 + i * 46, 120 + i * 46); ctx.lineTo(180 + i * 46, 120 + i * 46); ctx.lineTo(120 + i * 46, 180 + i * 46); ctx.closePath(); ctx.fill(); }
    }
    if (k === 'double-line') { ctx.strokeStyle = dark; ctx.lineWidth = 18; ctx.strokeRect(80, 80, S - 160, S - 160); ctx.strokeStyle = gold; ctx.lineWidth = 8; ctx.strokeRect(120, 120, S - 240, S - 240); }
    if (k === 'arch-gold') { ctx.strokeStyle = gold; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(150, S - 100); ctx.lineTo(150, S * 0.42); ctx.arc(S / 2, S * 0.42, S / 2 - 150, Math.PI, 0); ctx.lineTo(S - 150, S - 100); ctx.closePath(); ctx.stroke(); ctx.strokeStyle = dark; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(190, S - 130); ctx.lineTo(190, S * 0.44); ctx.arc(S / 2, S * 0.44, S / 2 - 190, Math.PI, 0); ctx.lineTo(S - 190, S - 130); ctx.stroke(); }
    if (k === 'ticket-stub') {
      ctx.fillStyle = P.ink; rr(80, 180, S - 160, S - 360, 40); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      circle(80, S / 2, 70); ctx.fill(); circle(S - 80, S / 2, 70); ctx.fill();
      for (let y = 260; y < S - 220; y += 52) { circle(S * 0.68, y, 14); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = P.ink2; ctx.lineWidth = 8; ctx.strokeRect(110, 210, S - 220, S - 420); ctx.setLineDash([26, 26]); ctx.beginPath(); ctx.moveTo(S * 0.68, 220); ctx.lineTo(S * 0.68, S - 220); ctx.stroke(); ctx.setLineDash([]);
    }
    if (k === 'postage') {
      const x = 120, y = 120, w = S - 240, h = S - 240, teeth = 12;
      ctx.fillStyle = P.ink; ctx.beginPath();
      for (let i = 0; i <= teeth; i += 1) { const px = x + (w / teeth) * i; ctx.lineTo(px, y - 26); ctx.arc(px + w / teeth / 2, y - 26, 26, Math.PI, 0, true); }
      for (let i = 0; i <= teeth; i += 1) { const py = y + (h / teeth) * i; ctx.lineTo(x + w + 26, py); ctx.arc(x + w + 26, py + h / teeth / 2, 26, -Math.PI / 2, Math.PI / 2, true); }
      for (let i = 0; i <= teeth; i += 1) { const px = x + w - (w / teeth) * i; ctx.lineTo(px, y + h + 26); ctx.arc(px - w / teeth / 2, y + h + 26, 26, 0, -Math.PI, true); }
      for (let i = 0; i <= teeth; i += 1) { const py = y + h - (h / teeth) * i; ctx.lineTo(x - 26, py); ctx.arc(x - 26, py - h / teeth / 2, 26, Math.PI / 2, -Math.PI / 2, true); }
      ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out'; ctx.fillRect(x + 30, y + 30, w - 60, h - 60); ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = P.ink2; ctx.lineWidth = 8; ctx.strokeRect(x + 30, y + 30, w - 60, h - 60);
      ctx.beginPath(); ctx.arc(S * 0.62, S * 0.36, 90, 0, Math.PI * 2); ctx.stroke();
      for (let i = -2; i <= 2; i += 1) line(S * 0.56, S * 0.54 + i * 34, S * 0.84, S * 0.54 + i * 34);
    }
    if (k === 'polaroid') {
      ctx.fillStyle = P.ink; rr(110, 90, S - 220, S - 180, 16); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out'; ctx.fillRect(160, 140, S - 320, S - 420); ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = P.ink2; ctx.lineWidth = 6; ctx.strokeRect(160, 140, S - 320, S - 420);
    }
    if (k === 'scallop-circle') {
      ctx.strokeStyle = P.ink; ctx.lineWidth = 20;
      for (let i = 0; i < 32; i += 1) { const a = (i / 32) * Math.PI * 2; ctx.beginPath(); ctx.arc(S / 2 + Math.cos(a) * 300, S / 2 + Math.sin(a) * 300, 50, 0, Math.PI * 2); ctx.stroke(); }
      ctx.strokeStyle = P.ink2; ctx.lineWidth = 10; circle(S / 2, S / 2, 230); ctx.stroke();
    }
    if (k === 'torn-paper') {
      ctx.fillStyle = P.ink2; rr(70, 70, S - 140, S - 140, 6); ctx.fill();
      ctx.fillStyle = P.ink; ctx.beginPath();
      const r = rnd(81); ctx.moveTo(70, 70);
      for (let x = 70; x <= S - 70; x += 34) ctx.lineTo(x, 70 + r() * 26);
      for (let y = 70; y <= S - 70; y += 34) ctx.lineTo(S - 70 - r() * 26, y);
      for (let x = S - 70; x >= 70; x -= 34) ctx.lineTo(x, S - 70 - r() * 26);
      for (let y = S - 70; y >= 70; y -= 34) ctx.lineTo(70 + r() * 26, y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.ink2; ctx.globalAlpha = 0.35; for (let i = 0; i < 600; i += 1) ctx.fillRect(r() * S, r() * S, 3, 3); ctx.globalAlpha = 1;
    }
    if (k === 'film-strip') {
      ctx.fillStyle = P.ink; ctx.fillRect(0, 60, S, S - 120);
      ctx.globalCompositeOperation = 'destination-out'; ctx.fillRect(40, 160, S - 80, S - 320);
      for (let x = 70; x < S - 40; x += 100) { rr(x, 84, 54, 44, 10); ctx.fill(); rr(x, S - 128, 54, 44, 10); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = P.ink2; ctx.lineWidth = 8; ctx.strokeRect(40, 160, S - 80, S - 320);
    }
    if (k === 'washi-corners') {
      const corner = (cx, cy, ang, col) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.fillStyle = col; ctx.globalAlpha = 0.92; ctx.fillRect(-150, -36, 300, 72); ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = -130; i < 140; i += 44) ctx.fillRect(i, -36, 14, 72); ctx.restore(); };
      corner(150, 150, -Math.PI / 4, P.ink); corner(S - 150, 150, Math.PI / 4, P.ink2); corner(150, S - 150, Math.PI / 4, P.ink2); corner(S - 150, S - 150, -Math.PI / 4, P.ink);
    }
    if (k === 'ribbon-banner') {
      ctx.fillStyle = P.ink; rr(120, 150, S - 240, 180, 20); ctx.fill();
      ctx.fillStyle = P.ink2; ctx.beginPath(); ctx.moveTo(90, 270); ctx.lineTo(190, 270); ctx.lineTo(190, 380); ctx.lineTo(90, 380); ctx.lineTo(140, 325); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(S - 90, 270); ctx.lineTo(S - 190, 270); ctx.lineTo(S - 190, 380); ctx.lineTo(S - 90, 380); ctx.lineTo(S - 140, 325); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(150, S - 130); ctx.lineTo(S - 150, S - 130); ctx.stroke();
    }
    if (k === 'label-tag') {
      ctx.strokeStyle = P.ink; ctx.lineWidth = 18; rr(110, 110, S - 220, S - 220, 60); ctx.stroke();
      ctx.fillStyle = P.ink2; circle(S / 2, 190, 34); ctx.fill();
      ctx.strokeStyle = P.ink2; ctx.lineWidth = 8; ctx.setLineDash([18, 18]); rr(150, 150, S - 300, S - 300, 40); ctx.stroke(); ctx.setLineDash([]);
    }
    if (k === 'round-photo') {
      ctx.fillStyle = P.ink; circle(S / 2, S / 2, 330); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out'; circle(S / 2, S / 2, 270); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = P.ink2; ctx.lineWidth = 12; circle(S / 2, S / 2, 270); ctx.stroke();
    }
    if (k === 'botanical-corner') {
      ctx.strokeStyle = P.ink; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(110, S - 110); ctx.lineTo(110, 110); ctx.lineTo(S - 110, 110); ctx.stroke();
      for (let i = 0; i < 5; i += 1) leaf(130 + i * 34, 130 + i * 34, 130, 40, -0.8 + i * 0.35, i % 2 ? P.ink : P.ink2, 'rgba(255,255,255,0.3)');
      ctx.strokeStyle = P.ink2; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(S - 110, S - 110); ctx.lineTo(S - 110, S - 260); ctx.stroke();
    }
    if (k === 'geometric-border') {
      ctx.fillStyle = P.ink; ctx.fillRect(70, 70, S - 140, 70); ctx.fillRect(70, S - 140, S - 140, 70);
      ctx.fillStyle = P.ink2; ctx.fillRect(70, 70, 70, S - 140); ctx.fillRect(S - 140, 70, 70, S - 140);
      for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo(S / 2, 170 + i * 40); ctx.lineTo(S / 2 + 60, 210 + i * 40); ctx.lineTo(S / 2, 250 + i * 40); ctx.lineTo(S / 2 - 60, 210 + i * 40); ctx.closePath(); ctx.strokeStyle = P.ink2; ctx.lineWidth = 8; ctx.stroke(); }
    }
    if (k === 'dashed-coupon') {
      ctx.strokeStyle = P.ink; ctx.lineWidth = 16; ctx.setLineDash([46, 34]); rr(90, 150, S - 180, S - 300, 40); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = P.ink2; circle(110, S / 2, 46); ctx.fill(); circle(S - 110, S / 2, 46); ctx.fill();
      ctx.strokeStyle = P.ink2; ctx.lineWidth = 8; line(S * 0.3, 240, S * 0.7, 240); line(S * 0.3, 300, S * 0.55, 300);
    }
    return canvas;
  }

  /* ---------- BADGES (transparent) ---------- */
  if (family === 'badge') {
    const k = P.kind, c = P.main, c2 = P.alt;
    const cx = S / 2, cy = S / 2;
    if (k === 'seal') { ctx.fillStyle = c; circle(cx, cy, 250); ctx.fill(); ctx.strokeStyle = c2; ctx.lineWidth = 14; circle(cx, cy, 210); ctx.stroke(); circle(cx, cy, 130); ctx.stroke(); star(cx, cy, 5, 74, 30, c2); }
    if (k === 'starburst') { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 32; i += 1) { const a = (i / 32) * Math.PI * 2, r = i % 2 ? 220 : 310; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.closePath(); ctx.fill(); ctx.fillStyle = c2; circle(cx, cy, 170); ctx.fill(); star(cx, cy, 5, 90, 38, c); }
    if (k === 'rosette') { ctx.fillStyle = c; for (let i = 0; i < 16; i += 1) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(i * Math.PI / 8); ctx.beginPath(); ctx.ellipse(0, -230, 62, 100, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } ctx.fillStyle = c2; circle(cx, cy, 170); ctx.fill(); ctx.fillStyle = c; circle(cx, cy, 120); ctx.fill(); star(cx, cy, 5, 64, 26, c2); }
    if (k === 'scallop') { ctx.fillStyle = c; for (let i = 0; i < 20; i += 1) { const a = (i / 20) * Math.PI * 2; circle(cx + Math.cos(a) * 235, cy + Math.sin(a) * 235, 74); ctx.fill(); } circle(cx, cy, 245); ctx.fill(); ctx.fillStyle = c2; circle(cx, cy, 185); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 10; circle(cx, cy, 140); ctx.stroke(); }
    if (k === 'wax') { const r = rnd(71); ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i <= 40; i += 1) { const a = (i / 40) * Math.PI * 2, rad = 250 + (r() - 0.5) * 34; const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = c2; ctx.lineWidth = 10; circle(cx, cy, 180); ctx.stroke(); star(cx, cy, 6, 100, 46, c2); }
    if (k === 'postmark') { ctx.strokeStyle = c; ctx.lineWidth = 12; for (let i = 0; i < 3; i += 1) circle(cx - 40, cy, 190 - i * 34); ctx.beginPath(); ctx.arc(cx - 40, cy, 230, -0.5, 0.5); ctx.stroke(); for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(cx + 180, cy - 130 + i * 80); ctx.bezierCurveTo(cx + 230, cy - 160 + i * 80, cx + 270, cy - 90 + i * 80, cx + 330, cy - 130 + i * 80); ctx.stroke(); } ctx.strokeStyle = c2; ctx.lineWidth = 6; circle(cx - 40, cy, 110); ctx.stroke(); }
    if (k === 'pricetag') { ctx.fillStyle = c; ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.5); ctx.beginPath(); ctx.moveTo(-300, -130); ctx.lineTo(120, -130); ctx.lineTo(300, 0); ctx.lineTo(120, 130); ctx.lineTo(-300, 130); ctx.closePath(); ctx.fill(); ctx.fillStyle = c2; circle(-220, 0, 34); ctx.fill(); ctx.fillRect(-150, -44, 220, 30); ctx.fillRect(-150, 14, 140, 30); ctx.restore(); }
    if (k === 'burst2') { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 24; i += 1) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 230 : 300; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.closePath(); ctx.fill(); ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(cx, cy - 110); ctx.lineTo(cx + 40, cy - 30); ctx.lineTo(cx + 130, cy - 20); ctx.lineTo(cx + 60, cy + 40); ctx.lineTo(cx + 80, cy + 130); ctx.lineTo(cx, cy + 80); ctx.lineTo(cx - 80, cy + 130); ctx.lineTo(cx - 60, cy + 40); ctx.lineTo(cx - 130, cy - 20); ctx.lineTo(cx - 40, cy - 30); ctx.closePath(); ctx.fill(); }
    if (k === 'ribbonstar') { ctx.fillStyle = c; circle(cx, cy - 40, 210); ctx.fill(); ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(cx - 160, cy + 100); ctx.lineTo(cx - 240, cy + 320); ctx.lineTo(cx - 80, cy + 240); ctx.lineTo(cx - 20, cy + 340); ctx.lineTo(cx + 10, cy + 140); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx + 160, cy + 100); ctx.lineTo(cx + 240, cy + 320); ctx.lineTo(cx + 80, cy + 240); ctx.lineTo(cx + 20, cy + 340); ctx.lineTo(cx - 10, cy + 140); ctx.closePath(); ctx.fill(); star(cx, cy - 40, 5, 100, 42, c2); }
    if (k === 'shield') { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(cx, cy - 300); ctx.lineTo(cx + 230, cy - 210); ctx.lineTo(cx + 210, cy + 60); ctx.quadraticCurveTo(cx + 180, cy + 240, cx, cy + 320); ctx.quadraticCurveTo(cx - 180, cy + 240, cx - 210, cy + 60); ctx.lineTo(cx - 230, cy - 210); ctx.closePath(); ctx.fill(); ctx.strokeStyle = c2; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(cx - 90, cy); ctx.lineTo(cx - 20, cy + 70); ctx.lineTo(cx + 110, cy - 70); ctx.stroke(); }
    if (k === 'arch') { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(cx - 220, cy + 240); ctx.lineTo(cx - 220, cy - 20); ctx.arc(cx, cy - 20, 220, Math.PI, 0); ctx.lineTo(cx + 220, cy + 240); ctx.closePath(); ctx.fill(); ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(cx - 160, cy + 180); ctx.lineTo(cx - 160, cy - 20); ctx.arc(cx, cy - 20, 160, Math.PI, 0); ctx.lineTo(cx + 160, cy + 180); ctx.closePath(); ctx.fill(); ctx.fillStyle = c; circle(cx, cy + 40, 40); ctx.fill(); }
    if (k === 'rings') { ctx.strokeStyle = c; ctx.lineWidth = 30; circle(cx, cy, 250); ctx.stroke(); ctx.strokeStyle = c2; ctx.lineWidth = 12; circle(cx, cy, 170); ctx.stroke(); circle(cx, cy, 80); ctx.stroke(); }
    if (k === 'ticket') { ctx.fillStyle = c; rr(cx - 300, cy - 160, 600, 320, 36); ctx.fill(); ctx.fillStyle = c2; circle(cx - 300, cy, 60); ctx.fill(); circle(cx + 300, cy, 60); ctx.fill(); ctx.globalCompositeOperation = 'destination-out'; circle(cx - 300, cy, 60); ctx.fill(); circle(cx + 300, cy, 60); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.setLineDash([22, 20]); ctx.strokeStyle = c2; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(cx + 140, cy - 160); ctx.lineTo(cx + 140, cy + 160); ctx.stroke(); ctx.setLineDash([]); star(cx - 60, cy, 5, 70, 30, c2); }
    if (k === 'flower') { for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; ctx.fillStyle = i % 2 ? c : '#F7C4CF'; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 160, cy + Math.sin(a) * 160, 140, 86, a, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = c2; circle(cx, cy, 92); ctx.fill(); }
    if (k === 'diamond') { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(cx, cy - 300); ctx.lineTo(cx + 250, cy - 40); ctx.lineTo(cx, cy + 300); ctx.lineTo(cx - 250, cy - 40); ctx.closePath(); ctx.fill(); ctx.strokeStyle = c2; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(cx - 250, cy - 40); ctx.lineTo(cx + 250, cy - 40); ctx.moveTo(cx, cy - 300); ctx.lineTo(cx - 80, cy - 40); ctx.lineTo(cx, cy + 300); ctx.lineTo(cx + 80, cy - 40); ctx.closePath(); ctx.stroke(); }
    if (k === 'doubleRing') { ctx.strokeStyle = c; ctx.lineWidth = 36; circle(cx, cy, 260); ctx.stroke(); ctx.strokeStyle = c2; ctx.lineWidth = 14; circle(cx, cy, 190); ctx.stroke(); ctx.fillStyle = c; star(cx, cy, 8, 110, 46, c); }
    return canvas;
  }

  /* ---------- DECOR (transparent) ---------- */
  if (family === 'decor') {
    const k = P.kind, c = P.ink;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const cx = S / 2, cy = S / 2;
    if (k === 'arrowCurve') { ctx.strokeStyle = c; ctx.lineWidth = 36; ctx.beginPath(); ctx.moveTo(200, 600); ctx.bezierCurveTo(220, 260, 520, 160, 640, 300); ctx.stroke(); ctx.beginPath(); ctx.moveTo(560, 210); ctx.lineTo(650, 305); ctx.lineTo(530, 350); ctx.stroke(); }
    if (k === 'arrowStraight') { ctx.strokeStyle = c; ctx.lineWidth = 36; ctx.beginPath(); ctx.moveTo(140, 560); ctx.lineTo(640, 250); ctx.stroke(); ctx.beginPath(); ctx.moveTo(520, 210); ctx.lineTo(650, 245); ctx.lineTo(590, 370); ctx.stroke(); }
    if (k === 'arrowSketch') { ctx.strokeStyle = c; ctx.lineWidth = 26; for (let d = 0; d < 2; d += 1) { ctx.beginPath(); ctx.moveTo(170 + d * 16, 610 - d * 12); ctx.quadraticCurveTo(360, 330, 620 + d * 10, 250); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(520, 200); ctx.lineTo(650, 250); ctx.lineTo(580, 360); ctx.stroke(); }
    if (k === 'brushUnderline') { ctx.strokeStyle = c; ctx.lineWidth = 74; ctx.beginPath(); ctx.moveTo(150, 430); ctx.quadraticCurveTo(380, 330, 650, 420); ctx.stroke(); ctx.globalAlpha = 0.55; ctx.lineWidth = 44; ctx.beginPath(); ctx.moveTo(190, 470); ctx.quadraticCurveTo(400, 390, 610, 460); ctx.stroke(); ctx.globalAlpha = 1; }
    if (k === 'doubleUnderline') { ctx.strokeStyle = c; ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(140, 360); ctx.lineTo(660, 340); ctx.stroke(); ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(160, 450); ctx.lineTo(640, 430); ctx.stroke(); }
    if (k === 'squiggle') { ctx.strokeStyle = c; ctx.lineWidth = 30; ctx.beginPath(); for (let x = 120; x <= 680; x += 10) { const y = 420 + Math.sin((x - 120) / 46) * 54; if (x === 120) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); }
    if (k === 'highlight') { ctx.fillStyle = c; rr(110, 330, 580, 150, 36); ctx.fill(); ctx.globalAlpha = 0.7; rr(150, 380, 500, 60, 24); ctx.fill(); ctx.globalAlpha = 1; }
    if (k === 'tape') { ctx.fillStyle = c; ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.16); ctx.fillRect(-300, -60, 600, 120); ctx.fillStyle = P.alt; ctx.globalAlpha = 0.5; for (let i = -280; i < 300; i += 60) ctx.fillRect(i, -60, 22, 120); ctx.restore(); }
    if (k === 'tapeDots') { ctx.fillStyle = c; ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.12); ctx.fillRect(-300, -70, 600, 140); ctx.fillStyle = P.alt; for (let i = -260; i < 300; i += 80) for (let j = -30; j <= 30; j += 60) { circle(i + (j ? 40 : 0), j, 16); ctx.fill(); } ctx.restore(); }
    if (k === 'tornPaper') { const r = rnd(93); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(120, 200); for (let x = 120; x <= 680; x += 30) ctx.lineTo(x, 200 + r() * 40); for (let y = 200; y <= 600; y += 30) ctx.lineTo(680 - r() * 40, y); for (let x = 680; x >= 120; x -= 30) ctx.lineTo(x, 600 - r() * 40); for (let y = 600; y >= 200; y -= 30) ctx.lineTo(120 + r() * 40, y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = P.alt; ctx.lineWidth = 8; ctx.stroke(); }
    if (k === 'clip') { ctx.strokeStyle = c; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(330, 260); ctx.lineTo(330, 520); ctx.arc(400, 520, 70, Math.PI, 0, true); ctx.lineTo(470, 260); ctx.arc(430, 240, 40, 0, Math.PI * 1.4); ctx.lineTo(380, 150); ctx.stroke(); }
    if (k === 'pushpin') { ctx.fillStyle = c; circle(400, 300, 110); ctx.fill(); ctx.fillStyle = P.alt; circle(370, 270, 34); ctx.fill(); ctx.strokeStyle = '#5C6470'; ctx.lineWidth = 22; line(400, 410, 400, 680); }
    if (k === 'photoCorner') { ctx.fillStyle = c; for (const [x, y, sx, sy] of [[100, 100, 1, 1], [700, 100, -1, 1], [100, 700, 1, -1], [700, 700, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x + sx * 160, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * 160); ctx.closePath(); ctx.fill(); } }
    if (k === 'confetti') { const r = rnd(95); for (let i = 0; i < 70; i += 1) { const x = r() * S, y = r() * S, col = P.colors[Math.floor(r() * P.colors.length)]; ctx.save(); ctx.translate(x, y); ctx.rotate(r() * Math.PI); ctx.fillStyle = col; if (r() > 0.4) ctx.fillRect(-18, -8, 36, 16); else { circle(0, 0, 10 + r() * 8); ctx.fill(); } ctx.restore(); } }
    if (k === 'sparkle') { star(cx, cy, 4, 260, 70, c); star(cx + 210, cy - 190, 4, 100, 30, c); star(cx - 220, cy + 170, 4, 70, 24, c); star(cx - 190, cy - 180, 4, 46, 16, c); }
    if (k === 'stars') { star(280, 300, 5, 130, 54, c); star(540, 260, 5, 80, 34, P.alt); star(500, 540, 5, 110, 46, c); star(250, 560, 5, 60, 26, P.alt); }
    if (k === 'bubble') { ctx.fillStyle = c; rr(110, 150, 580, 360, 90); ctx.fill(); ctx.strokeStyle = P.alt; ctx.lineWidth = 20; rr(130, 170, 540, 320, 76); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(260, 500); ctx.lineTo(300, 660); ctx.lineTo(390, 500); ctx.closePath(); ctx.fill(); }
    if (k === 'cloudBubble') { ctx.fillStyle = c; circle(260, 380, 110); ctx.fill(); circle(400, 300, 150); ctx.fill(); circle(560, 380, 120); ctx.fill(); ctx.fillRect(250, 360, 320, 140); ctx.fill(); ctx.strokeStyle = P.alt; ctx.lineWidth = 18; ctx.stroke(); ctx.beginPath(); ctx.moveTo(340, 490); ctx.lineTo(300, 640); ctx.lineTo(440, 490); ctx.fillStyle = c; ctx.fill(); }
    if (k === 'waveDivider') { ctx.strokeStyle = c; ctx.lineWidth = 26; ctx.beginPath(); for (let x = 100; x <= 700; x += 8) { const y = cy + Math.sin((x - 100) / 40) * 40; if (x === 100) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); }
    if (k === 'dotDivider') { ctx.fillStyle = c; for (let i = 0; i < 9; i += 1) { circle(130 + i * 67.5, cy, i === 4 ? 34 : 18); ctx.fill(); } }
    if (k === 'ring') { ctx.strokeStyle = c; ctx.lineWidth = 46; circle(cx, cy, 240); ctx.stroke(); }
    if (k === 'doubleRing') { ctx.strokeStyle = c; ctx.lineWidth = 28; circle(cx, cy, 250); ctx.stroke(); ctx.lineWidth = 14; circle(cx, cy, 170); ctx.stroke(); }
    if (k === 'blob') { ctx.fillStyle = c; ctx.beginPath(); const r = rnd(97); for (let i = 0; i <= 48; i += 1) { const a = (i / 48) * Math.PI * 2, rad = 270 * (1 + Math.sin(a * 3 + 1) * 0.13 + Math.cos(a * 5) * 0.06); const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.closePath(); ctx.fill(); void r; }
    if (k === 'brushSweep') { ctx.strokeStyle = c; ctx.lineWidth = 100; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(120, 480); ctx.bezierCurveTo(280, 330, 500, 560, 690, 350); ctx.stroke(); ctx.globalAlpha = 0.4; ctx.lineWidth = 40; ctx.beginPath(); ctx.moveTo(160, 560); ctx.bezierCurveTo(320, 430, 500, 610, 640, 460); ctx.stroke(); ctx.globalAlpha = 1; }
    if (k === 'stitch') { ctx.strokeStyle = c; ctx.lineWidth = 18; ctx.setLineDash([40, 36]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(100, cy); ctx.bezierCurveTo(260, cy - 120, 520, cy + 120, 700, cy); ctx.stroke(); ctx.setLineDash([]); }
    if (k === 'washiCheck') { ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.2); ctx.fillStyle = c; ctx.fillRect(-300, -75, 600, 150); ctx.fillStyle = P.alt; for (let i = -300; i < 300; i += 60) for (let j = -75; j < 75; j += 60) if (((i + j) / 60) % 2 === 0) ctx.fillRect(i, j, 60, 60); ctx.restore(); }
    if (k === 'corner') { ctx.strokeStyle = c; ctx.lineWidth = 24; for (let i = 0; i < 3; i += 1) { const o = 120 + i * 60; ctx.beginPath(); ctx.moveTo(o, S - o); ctx.lineTo(o, o); ctx.lineTo(S - o, o); ctx.stroke(); } leaf(200, 200, 190, 54, 0.6, c, 'rgba(255,255,255,0.3)'); leaf(200, 200, 190, 54, 1.0, c, 'rgba(255,255,255,0.3)'); }
    if (k === 'ribbonCurl') { ctx.strokeStyle = c; ctx.lineWidth = 60; ctx.beginPath(); ctx.moveTo(140, 520); ctx.bezierCurveTo(260, 180, 460, 640, 640, 280); ctx.stroke(); ctx.strokeStyle = P.alt; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(150, 500); ctx.bezierCurveTo(270, 170, 460, 620, 640, 270); ctx.stroke(); }
    return canvas;
  }

  return canvas;
}

/* ------------------------------------------------------------------ */
/* Driver                                                              */
/* ------------------------------------------------------------------ */

const onlyArg = process.argv.indexOf('--only');
const only = onlyArg >= 0 ? new Set((process.argv[onlyArg + 1] || '').split(',')) : null;
const selected = items.filter((it) => !only || only.has(it.category) || only.has(it.key));
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(THUMBS, { recursive: true });
fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });

const browser = await chromium.launch({
  executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
});
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};
try {
  const page = await browser.newPage();
  for (const spec of selected) {
    const res = await page.evaluate(
      ({ fnStr, specIn }) => {
        // eslint-disable-next-line no-new-func
        const render = new Function(`return (${fnStr})`)();
        const canvas = render(specIn);
        const full = canvas.toDataURL(specIn.transparent ? 'image/png' : 'image/webp', 0.84);
        const tc = document.createElement('canvas');
        tc.width = 320; tc.height = 320;
        const tctx = tc.getContext('2d');
        tctx.drawImage(canvas, 0, 0, 320, 320);
        const thumb = tc.toDataURL('image/webp', 0.8);
        return { full, thumb };
      },
      { fnStr: renderInPage.toString(), specIn: spec },
    );
    const ext = spec.transparent ? 'png' : 'webp';
    const file = `assets/library/${spec.key}.${ext}`;
    const fullBuf = Buffer.from(res.full.slice(res.full.indexOf(',') + 1), 'base64');
    const thumbBuf = Buffer.from(res.thumb.slice(res.thumb.indexOf(',') + 1), 'base64');
    fs.writeFileSync(path.join(REPO, 'public', file), fullBuf);
    fs.writeFileSync(path.join(THUMBS, `${spec.key}.webp`), thumbBuf);
    manifest[spec.key] = {
      key: spec.key,
      assetId: `lib_${spec.key.replace(/[^a-z0-9]+/gi, '_')}`,
      name: spec.name,
      category: spec.category,
      categoryLabel: CATS[spec.category],
      tags: spec.tags,
      family: spec.family,
      file,
      thumb: `assets/library/thumbs/${spec.key}.webp`,
      width: spec.size,
      height: spec.size,
      bytes: fullBuf.length,
      thumbBytes: thumbBuf.length,
      sha256: crypto.createHash('sha256').update(fullBuf).digest('hex'),
      license: 'CC0-1.0',
      source: 'HD2Lab original — procedural Canvas 2D (tools/assets/gen-rev06-library.mjs)',
      origin: 'hd2lab-original',
    };
    console.log(`${spec.key.padEnd(30)} ${spec.category.padEnd(12)} ${(fullBuf.length / 1024).toFixed(1).padStart(6)}KB  ${spec.size}²`);
  }
} finally {
  await browser.close();
}
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
console.log(`wrote ${Object.keys(manifest).length} library entries → ${MANIFEST}`);
