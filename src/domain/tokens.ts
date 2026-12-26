import type { DesignDocument, FontKey, Layer, ShapeLayer, TextLayer } from './schema';

/**
 * R1.1 design tokens: palette swap, font-pairing swap and typography density.
 *
 * All operations are pure mutations of an already-cloned document and skip
 * locked layers, so the store applies them through `updateDoc()` as one
 * undoable step.
 */

export interface Palette {
  id: string;
  name: string;
  /** Artboard background. */
  bg: string;
  /** Subtle surface / secondary block close to the background. */
  surface: string;
  /** Main readable ink (title text). */
  text: string;
  /** Secondary readable ink (captions, meta). */
  muted: string;
  /** Main brand block colour. */
  primary: string;
  /** Highlight colour. */
  accent: string;
}

export const PALETTES: Palette[] = [
  { id: 'soft-iris', name: 'Soft Iris', bg: '#FAFAFD', surface: '#E8E4F2', text: '#1D192B', muted: '#544E68', primary: '#6B4CD6', accent: '#A78BFA' },
  { id: 'cream-espresso', name: '크림 & 에스프레소', bg: '#F6EADB', surface: '#E9D5BC', text: '#2A1A10', muted: '#6B4B35', primary: '#8A5A38', accent: '#C98A4B' },
  { id: 'forest-ivory', name: '포레스트 & 아이보리', bg: '#F4F1E6', surface: '#E3E6D3', text: '#1F2A1C', muted: '#55624A', primary: '#2F4A32', accent: '#7D9B5A' },
  { id: 'ink-lime', name: '잉크 & 라임', bg: '#0F0F0F', surface: '#1E1E1E', text: '#FFFFFF', muted: '#B8B8B8', primary: '#D7FF3F', accent: '#9BE564' },
  { id: 'midnight-gold', name: '미드나이트 & 골드', bg: '#0E1420', surface: '#1B2635', text: '#F7F2E7', muted: '#A8B0BD', primary: '#C9A227', accent: '#E6C866' },
  { id: 'blush-terracotta', name: '블러시 & 테라코타', bg: '#FBF1EC', surface: '#F3DCD0', text: '#2B1A16', muted: '#7A5348', primary: '#C4563A', accent: '#E39A7B' },
  { id: 'ocean-mist', name: '오션 & 미스트', bg: '#EEF4F7', surface: '#D6E5EE', text: '#0E2233', muted: '#46647A', primary: '#1F6F8B', accent: '#58B4D1' },
  { id: 'mono-editorial', name: '모노 에디토리얼', bg: '#111111', surface: '#222222', text: '#F5F5F2', muted: '#A9A9A5', primary: '#D9D9D4', accent: '#8E8E88' },
  { id: 'butter-navy', name: '버터 & 네이비', bg: '#FFF7DC', surface: '#F2E6BC', text: '#101B3A', muted: '#4B5878', primary: '#1B3A8C', accent: '#F2A63B' },
  { id: 'sage-plum', name: '세이지 & 플럼', bg: '#F3F1F6', surface: '#E2DDE9', text: '#241B33', muted: '#5E5373', primary: '#5B3F86', accent: '#B494CE' },
];

export interface FontPairing {
  id: string;
  name: string;
  heading: FontKey;
  body: FontKey;
  headingWeight: 400 | 500 | 600 | 700 | 800 | 900;
}

export const FONT_PAIRINGS: FontPairing[] = [
  { id: 'modern-sans', name: '모던 산스', heading: 'Pretendard', body: 'Pretendard', headingWeight: 800 },
  { id: 'serif-editorial', name: '명조 에디토리얼', heading: 'Noto Serif KR', body: 'Noto Serif KR', headingWeight: 700 },
  { id: 'gowun-calm', name: '고운 붓결', heading: 'Gowun Batang', body: 'Gowun Batang', headingWeight: 700 },
  { id: 'black-impact', name: '블랙 임팩트', heading: 'Black Han Sans', body: 'Pretendard', headingWeight: 400 },
  { id: 'playfair-luxe', name: '플레이페어 럭스', heading: 'Playfair Display', body: 'Pretendard', headingWeight: 700 },
  { id: 'bebas-poster', name: '비바스 포스터', heading: 'Bebas Neue', body: 'Pretendard', headingWeight: 400 },
  { id: 'grotesk-tech', name: '그로테스크 테크', heading: 'Space Grotesk', body: 'Pretendard', headingWeight: 700 },
  { id: 'pen-hand', name: '펜 손글씨', heading: 'Nanum Pen Script', body: 'Gowun Batang', headingWeight: 400 },
  { id: 'georgia-classic', name: '조지아 클래식', heading: 'Georgia', body: 'Pretendard', headingWeight: 700 },
  { id: 'nanum-myeongjo', name: '나눔 명조 에디토리얼', heading: 'Nanum Myeongjo', body: 'Nanum Myeongjo', headingWeight: 700 },
  { id: 'hahmlet-serif', name: '함렛 모던 세리프', heading: 'Hahmlet', body: 'Pretendard', headingWeight: 700 },
  { id: 'ibm-plex-corp', name: 'IBM 플렉스 코퍼레이트', heading: 'IBM Plex Sans KR', body: 'IBM Plex Sans KR', headingWeight: 700 },
  { id: 'nanum-gothic', name: '나눔 고딕 클래식', heading: 'Nanum Gothic', body: 'Nanum Gothic', headingWeight: 700 },
  { id: 'jua-friendly', name: '주아 라운드', heading: 'Jua', body: 'Gowun Dodum', headingWeight: 400 },
  { id: 'do-hyeon-bold', name: '도현 임팩트', heading: 'Do Hyeon', body: 'Pretendard', headingWeight: 400 },
  { id: 'instrument-serif', name: '인스트루먼트 세리프', heading: 'Instrument Serif', body: 'Pretendard', headingWeight: 400 },
  { id: 'anton-poster', name: '안톤 포스터', heading: 'Anton', body: 'Pretendard', headingWeight: 400 },
  { id: 'dmserif-luxe', name: 'DM 세리프 럭스', heading: 'DM Serif Display', body: 'DM Sans', headingWeight: 400 },
  { id: 'cormorant-classic', name: '코모란트 클래식', heading: 'Cormorant Garamond', body: 'Karla', headingWeight: 600 },
  { id: 'oswald-condensed', name: '오스왈드 컨덴스드', heading: 'Oswald', body: 'Pretendard', headingWeight: 600 },
  { id: 'fraunces-soft', name: '프론시스 소프트', heading: 'Fraunces', body: 'Manrope', headingWeight: 600 },
  { id: 'syne-display', name: '사인 디스플레이', heading: 'Syne', body: 'Sora', headingWeight: 700 },
  { id: 'cinzel-classic', name: '진젤 클래식', heading: 'Cinzel', body: 'Lora', headingWeight: 600 },
  { id: 'abril-display', name: '아브릴 디스플레이', heading: 'Abril Fatface', body: 'Karla', headingWeight: 400 },
  { id: 'alfaslab-poster', name: '알파 슬랩', heading: 'Alfa Slab One', body: 'Pretendard', headingWeight: 400 },
  { id: 'nanum-brush', name: '나눔 붓글씨', heading: 'Nanum Brush Script', body: 'Gowun Batang', headingWeight: 400 },
  { id: 'yeon-sung', name: '연성 붓글씨', heading: 'Yeon Sung', body: 'Gowun Dodum', headingWeight: 400 },
  { id: 'gaegu-hand', name: '개구 손글씨', heading: 'Gaegu', body: 'Gowun Dodum', headingWeight: 700 },
  { id: 'gothic-a1', name: '고딕 A1 클린', heading: 'Gothic A1', body: 'Gothic A1', headingWeight: 700 },
];

export type SpacingPreset = 'tight' | 'normal' | 'airy';

export const SPACING_PRESETS: Array<{ id: SpacingPreset; name: string; lineHeightScale: number; tracking: number }> = [
  { id: 'tight', name: '타이트', lineHeightScale: 0.9, tracking: -0.4 },
  { id: 'normal', name: '보통', lineHeightScale: 1, tracking: 0 },
  { id: 'airy', name: '여유', lineHeightScale: 1.14, tracking: 0.6 },
];

/* ------------------------------------------------------------------ */
/* Colour maths                                                        */
/* ------------------------------------------------------------------ */

export function hexToRgb(hex: string): [number, number, number] {
  const v = hex.replace('#', '');
  const full = v.length === 3 ? v.split('').map((c) => c + c).join('') : v;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const to = (x: number) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

export function saturation(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

/* ------------------------------------------------------------------ */
/* Palette swap                                                        */
/* ------------------------------------------------------------------ */

interface ColorUsage {
  hex: string;
  weight: number;
}

/** Collect every visible colour of the page with a rough visual-importance weight. */
export function collectColorUsage(doc: DesignDocument): ColorUsage[] {
  const usage = new Map<string, number>();
  const add = (hex: string | undefined | null, weight: number) => {
    if (!hex || hex === 'transparent') return;
    const key = hex.toUpperCase();
    usage.set(key, (usage.get(key) ?? 0) + weight);
  };
  const area = Math.max(1, doc.artboard.width * doc.artboard.height);
  for (const layer of doc.layers) {
    if (!layer.visible) continue;
    if (layer.type === 'text') add(layer.color, 2);
    else if (layer.type === 'shape') {
      const a = (layer.width * layer.height) / area;
      add(layer.fill, 0.6 + Math.min(4, a * 5));
      add(layer.stroke, 0.4);
    }
  }
  return [...usage.entries()]
    .map(([hex, weight]) => ({ hex, weight }))
    .sort((a, b) => b.weight - a.weight);
}

/**
 * Map each colour currently in the page to a role in `palette`.
 *  - colours close to the old background → surface
 *  - the most used foreground colour → text (ink)
 *  - the most saturated remaining colours → accent, then primary
 *  - the rest → muted / text by contrast
 */
export function paletteColorMap(doc: DesignDocument, palette: Palette): Map<string, string> {
  const map = new Map<string, string>();
  const oldBg = doc.artboard.background.toUpperCase();
  const usage = collectColorUsage(doc).filter((u) => u.hex !== oldBg);
  const fg = usage.filter((u) => contrastRatio(u.hex, oldBg) >= 1.6);
  const subtle = usage.filter((u) => contrastRatio(u.hex, oldBg) < 1.6);
  for (const u of subtle) map.set(u.hex, palette.surface);
  if (fg.length) {
    map.set(fg[0].hex, palette.text);
    const rest = fg.slice(1);
    const bySat = [...rest].sort((a, b) => saturation(b.hex) - saturation(a.hex) || b.weight - a.weight);
    const saturated = bySat.filter((u) => saturation(u.hex) >= 0.22);
    let accentAssigned = false;
    let primaryAssigned = false;
    for (const u of saturated) {
      if (!accentAssigned) {
        map.set(u.hex, palette.accent);
        accentAssigned = true;
      } else if (!primaryAssigned) {
        map.set(u.hex, palette.primary);
        primaryAssigned = true;
      }
    }
    for (const u of rest) {
      if (map.has(u.hex)) continue;
      const cText = contrastRatio(u.hex, oldBg);
      const cInk = contrastRatio(fg[0].hex, oldBg);
      map.set(u.hex, cText >= cInk * 0.72 ? palette.text : palette.muted);
    }
    if (!primaryAssigned && rest.length === 0 && palette.primary !== palette.accent) {
      // nothing else to colour: leave primary for shapes the user adds later
    }
  }
  map.set(oldBg, palette.bg);
  return map;
}

export function applyPalette(doc: DesignDocument, palette: Palette): number {
  const map = paletteColorMap(doc, palette);
  let changed = 0;
  doc.artboard.background = palette.bg;
  for (const layer of doc.layers) {
    if (layer.locked) continue;
    if (layer.type === 'text') {
      const next = map.get(layer.color.toUpperCase());
      if (next && next !== layer.color) {
        layer.color = next;
        changed += 1;
      }
    } else if (layer.type === 'shape') {
      if (layer.fill !== 'transparent') {
        const next = map.get(layer.fill.toUpperCase());
        if (next && next !== layer.fill) {
          layer.fill = next;
          changed += 1;
        }
      }
      if (layer.stroke !== 'transparent') {
        const next = map.get(layer.stroke.toUpperCase());
        if (next && next !== layer.stroke) {
          layer.stroke = next;
          changed += 1;
        }
      }
    }
  }
  return changed;
}

/* ------------------------------------------------------------------ */
/* Font pairing swap                                                   */
/* ------------------------------------------------------------------ */

export function headingLayerIds(doc: DesignDocument): Set<string> {
  const texts = doc.layers.filter((l): l is TextLayer => l.type === 'text');
  const ids = new Set<string>();
  if (!texts.length) return ids;
  const sizes = texts.map((t) => t.fontSize);
  const min = Math.min(...sizes);
  const max = Math.max(...sizes);
  const sorted = [...texts].sort((a, b) => b.fontSize - a.fontSize);
  if (Math.abs(max - min) < 0.5) {
    // uniform type size: the top 40% (by layer order, read first) act as headings
    sorted.slice(0, Math.max(1, Math.ceil(sorted.length * 0.4))).forEach((t) => ids.add(t.id));
    return ids;
  }
  for (const t of texts) {
    if (t.fontSize > min + 0.5) ids.add(t.id);
  }
  return ids;
}

export function applyFontPairing(doc: DesignDocument, pairing: FontPairing): number {
  const headings = headingLayerIds(doc);
  let changed = 0;
  for (const layer of doc.layers) {
    if (layer.locked || layer.type !== 'text') continue;
    if (headings.has(layer.id)) {
      if (layer.fontFamily !== pairing.heading || layer.fontWeight !== pairing.headingWeight) {
        layer.fontFamily = pairing.heading;
        layer.fontWeight = pairing.headingWeight;
        changed += 1;
      }
    } else if (layer.fontFamily !== pairing.body) {
      layer.fontFamily = pairing.body;
      changed += 1;
    }
  }
  return changed;
}

/* ------------------------------------------------------------------ */
/* Typography density                                                  */
/* ------------------------------------------------------------------ */

export function applySpacingPreset(doc: DesignDocument, preset: SpacingPreset): number {
  const spec = SPACING_PRESETS.find((p) => p.id === preset) ?? SPACING_PRESETS[1];
  let changed = 0;
  for (const layer of doc.layers) {
    if (layer.locked || layer.type !== 'text') continue;
    const lh = Math.min(2.8, Math.max(0.8, Math.round(layer.lineHeight * spec.lineHeightScale * 100) / 100));
    const ls = Math.min(40, Math.max(0, Math.round((layer.letterSpacing + spec.tracking) * 100) / 100));
    if (lh !== layer.lineHeight || ls !== layer.letterSpacing) {
      layer.lineHeight = lh;
      layer.letterSpacing = ls;
      changed += 1;
    }
  }
  return changed;
}

/** Re-export for convenience in UI components. */
export type { Layer, ShapeLayer, TextLayer };
