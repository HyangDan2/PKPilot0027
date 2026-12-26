import type { AssetRecord, DesignDocument, ImageLayer, Layer, ShapeLayer, TextLayer } from './schema';

/**
 * REV06 Phase 2 — render-based layout review / diagnostic pass.
 *
 * Deterministic, single-pass checks over an editable page:
 *   • text measurement → wrapping / overflow (canvas measureText in the browser,
 *     deterministic heuristic fallback in Node)
 *   • WCAG contrast for text whose background is a solid color / shape stack
 *     (text over photos is intentionally skipped — overlays are a design choice)
 *   • image resolution (upscaling) and print spec (PPI at a chosen print width)
 *   • layers left outside the artboard
 *
 * Intentional overlaps and whitespace are NOT defects here: there are no rigid
 * template pinset rules and no overlap/whitespace warnings. Auto-fix runs at
 * most once, never loops, and reports what remains.
 */

export interface TextMeasureStyle {
  fontSize: number;
  fontWeight: number;
  fontFamily: string;
  letterSpacing: number;
}

export type TextMeasure = (text: string, style: TextMeasureStyle) => number;

const CJK_RE = /[\u1100-\u11FF\u2E80-\u9FFF\uAC00-\uD7A3\uF900-\uFAFF]/;
const NARROW_RE = /[ilI.,'!:;|·]/;

/** Deterministic fallback: Hangul/CJK ≈ 1em, Latin ≈ 0.55em, spaces ≈ 0.3em. */
export const heuristicTextMeasure: TextMeasure = (text, style) => {
  let units = 0;
  for (const ch of text) {
    if (/\s/.test(ch)) units += 0.3;
    else if (CJK_RE.test(ch)) units += 1;
    else if (NARROW_RE.test(ch)) units += 0.32;
    else if (/[A-Z]/.test(ch)) units += 0.64;
    else units += 0.56;
  }
  const chars = [...text].length;
  return units * style.fontSize + Math.max(0, chars - 1) * style.letterSpacing;
};

/** Real glyph measurement in the browser via a 2D canvas (falls back to heuristic in SSR/tests). */
export function createCanvasTextMeasure(): TextMeasure {
  if (typeof document === 'undefined') return heuristicTextMeasure;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return heuristicTextMeasure;
  return (text, style) => {
    ctx.font = `${style.fontWeight} ${style.fontSize}px "${style.fontFamily}", "Noto Sans KR", sans-serif`;
    const width = ctx.measureText(text).width;
    const chars = [...text].length;
    return width + Math.max(0, chars - 1) * style.letterSpacing;
  };
}

/** Greedy line count for a text box of a given width (char-level wrapping is safe for Korean). */
export function countWrappedLines(text: string, maxWidth: number, measure: TextMeasure, style: TextMeasureStyle): number {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  let lines = 0;
  for (const para of paragraphs) {
    if (!para) {
      lines += 1;
      continue;
    }
    let current = '';
    let paraLines = 1;
    for (const ch of para) {
      const next = current + ch;
      if (current && measure(next, style) > maxWidth + 0.5) {
        paraLines += 1;
        current = ch === ' ' ? '' : ch;
      } else {
        current = next;
      }
    }
    // a single glyph wider than the box still counts as its own overflowing line
    if (paraLines === 1 && measure(para, style) > maxWidth + 0.5) paraLines = Math.max(paraLines, 1);
    lines += paraLines;
  }
  return Math.max(1, lines);
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6);
  const n = parseInt(full, 16);
  if (!Number.isFinite(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function blendHex(fg: string, bg: string, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  const f = hexToRgb(fg);
  const b = hexToRgb(bg);
  const mix = f.map((v, i) => Math.round(v * a + b[i] * (1 - a)));
  return `#${mix.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export type LayoutIssueKind = 'text_overflow' | 'out_of_bounds' | 'contrast' | 'low_resolution' | 'print_dpi';

export interface LayoutIssue {
  kind: LayoutIssueKind;
  severity: 'warning' | 'info';
  pageIndex: number;
  pageName: string;
  layerId: string;
  layerName: string;
  message: string;
  autoFixable: boolean;
  metrics?: Record<string, number | string>;
}

export interface LayoutReviewOptions {
  measureText?: TextMeasure;
  /** WCAG AA normal-text target (large text uses 3.0). Default 4.5. */
  minContrast?: number;
  /** Print resolution target; below this is reported as info. Default 150 PPI. */
  minPrintPpi?: number;
  /** Physical print width used for the PPI estimate. Default 300 mm. */
  printWidthMm?: number;
  /** Upscaling factor above which an image is flagged as low resolution. Default 2.0×. */
  maxUpscale?: number;
  /** Only review one page (e.g. the active page); default reviews every page. */
  pageIndex?: number;
}

export interface LayoutReviewCounts {
  pages: number;
  texts: number;
  shapes: number;
  images: number;
  contrastChecked: number;
  contrastSkippedOverImage: number;
  overlapsFlagged: 0;
}

export interface LayoutReviewResult {
  issues: LayoutIssue[];
  counts: LayoutReviewCounts;
  pass: boolean;
  thresholds: { minContrast: number; minPrintPpi: number; printWidthMm: number; maxUpscale: number };
}

export interface LayoutAutoFix {
  doc: DesignDocument;
  fixes: Array<{ pageIndex: number; layerId: string; layerName: string; kind: 'text_overflow' | 'out_of_bounds' | 'contrast'; detail: string }>;
  before: LayoutReviewResult;
  after: LayoutReviewResult;
  remaining: LayoutIssue[];
}

function textStyleOf(layer: TextLayer): TextMeasureStyle {
  return {
    fontSize: layer.fontSize,
    fontWeight: layer.fontWeight,
    fontFamily: layer.fontFamily,
    letterSpacing: layer.letterSpacing ?? 0,
  };
}

export function textNeededHeight(layer: TextLayer, measure: TextMeasure): { lines: number; needed: number } {
  const style = textStyleOf(layer);
  const lines = countWrappedLines(layer.text, layer.width, measure, style);
  const needed = lines * layer.fontSize * (layer.lineHeight || 1.2);
  return { lines, needed };
}

function layerCoversPoint(layer: Layer, x: number, y: number): boolean {
  if (!layer.visible) return false;
  const w = layer.width;
  const h = layer.height;
  if (x < layer.x || y < layer.y || x > layer.x + w || y > layer.y + h) return false;
  if (layer.type === 'shape' && (layer as ShapeLayer).shape === 'ellipse') {
    const rx = w / 2;
    const ry = h / 2;
    const dx = (x - (layer.x + rx)) / rx;
    const dy = (y - (layer.y + ry)) / ry;
    return dx * dx + dy * dy <= 1;
  }
  return true;
}

/**
 * Determine the background color behind a text layer from the artboard fill and
 * the layers beneath it. Returns unknown=true when an image (or a transparent
 * shape over an image) sits directly behind — photo overlays are deliberate and
 * not scored. A nearly-opaque scrim (opacity >= 0.85) makes it knowable again.
 */
export function resolveTextBackground(
  layers: Layer[],
  layerIndex: number,
  artboardBackground: string,
): { color: string; unknown: boolean } {
  const text = layers[layerIndex] as TextLayer;
  const cx = text.x + text.width / 2;
  const cy = text.y + text.height / 2;
  let color = artboardBackground;
  let unknown = false;
  for (let i = 0; i < layerIndex; i += 1) {
    const below = layers[i];
    if (!below.visible) continue;
    if (!layerCoversPoint(below, cx, cy)) continue;
    if (below.type === 'image') {
      unknown = true;
      continue;
    }
    if (below.type !== 'shape') continue;
    const shape = below as ShapeLayer;
    const fill = shape.fill;
    if (!fill || fill === 'transparent') continue;
    const opacity = Math.max(0, Math.min(1, shape.opacity ?? 1));
    if (unknown) {
      if (opacity >= 0.85) {
        color = fill;
        unknown = false;
      }
    } else {
      color = blendHex(fill, color, opacity);
    }
  }
  return { color, unknown };
}

function contrastThreshold(layer: TextLayer, minContrast: number): number {
  const large = layer.fontSize >= 24 || (layer.fontSize >= 18.66 && layer.fontWeight >= 700);
  return large ? Math.min(3, minContrast) : minContrast;
}

function bestContrastColor(bg: string): string {
  const candidates = ['#FFFFFF', '#0F172A'];
  let best = candidates[0];
  let bestRatio = 0;
  for (const c of candidates) {
    const r = contrastRatio(c, bg);
    if (r > bestRatio) {
      bestRatio = r;
      best = c;
    }
  }
  return best;
}

export function reviewDocumentLayout(
  doc: DesignDocument,
  assets: Record<string, AssetRecord>,
  options: LayoutReviewOptions = {},
): LayoutReviewResult {
  const measure = options.measureText ?? heuristicTextMeasure;
  const minContrast = options.minContrast ?? 4.5;
  const minPrintPpi = options.minPrintPpi ?? 150;
  const printWidthMm = options.printWidthMm ?? 300;
  const maxUpscale = options.maxUpscale ?? 2;
  const issues: LayoutIssue[] = [];
  const counts: LayoutReviewCounts = {
    pages: 0,
    texts: 0,
    shapes: 0,
    images: 0,
    contrastChecked: 0,
    contrastSkippedOverImage: 0,
    overlapsFlagged: 0,
  };
  const pages = doc.pages.length ? doc.pages : [{ id: 'page', name: '페이지 1', artboard: doc.artboard, layers: doc.layers }];
  pages.forEach((page, pageIndex) => {
    if (options.pageIndex !== undefined && options.pageIndex !== pageIndex) return;
    counts.pages += 1;
    const { width: aw, height: ah, background: bg } = page.artboard;
    const printWidthIn = printWidthMm / 25.4;
    page.layers.forEach((layer, layerIndex) => {
      if (layer.type === 'text') counts.texts += 1;
      else if (layer.type === 'shape') counts.shapes += 1;
      else counts.images += 1;
      if (!layer.visible) return;
      const base = { pageIndex, pageName: page.name, layerId: layer.id, layerName: layer.name || layer.type };

      // 1) out of artboard bounds
      const outX = layer.x < -0.01 || layer.y < -0.01;
      const outRight = layer.x + layer.width > aw + 0.5;
      const outBottom = layer.y + layer.height > ah + 0.5;
      if (outX || outRight || outBottom) {
        issues.push({
          ...base,
          kind: 'out_of_bounds',
          severity: 'warning',
          message: `레이어가 아트보드 밖으로 나가 있어요 (오른쪽 ${Math.round(layer.x + layer.width - aw)}px · 아래 ${Math.round(layer.y + layer.height - ah)}px).`,
          autoFixable: !layer.locked,
          metrics: { x: layer.x, y: layer.y, width: layer.width, height: layer.height },
        });
      }

      if (layer.type === 'text') {
        const text = layer as TextLayer;
        const { lines, needed } = textNeededHeight(text, measure);
        // 2) wrapped text taller than its box → clipped/overflowing text
        if (needed > text.height + 2) {
          const canGrow = !text.locked && text.y + needed <= ah + 0.5;
          issues.push({
            ...base,
            kind: 'text_overflow',
            severity: 'warning',
            message: `글자가 상자 높이를 넘어요 — ${lines}줄 기준 ${Math.round(needed)}px 필요, 현재 ${Math.round(text.height)}px.`,
            autoFixable: canGrow,
            metrics: { lines, neededHeight: Math.round(needed), boxHeight: Math.round(text.height) },
          });
        }
        // 3) contrast where the background is knowable (solid / shape stack)
        const resolved = resolveTextBackground(page.layers, layerIndex, bg);
        if (resolved.unknown) {
          counts.contrastSkippedOverImage += 1;
        } else {
          counts.contrastChecked += 1;
          const alpha = Math.max(0, Math.min(1, text.opacity ?? 1));
          const fg = alpha >= 1 ? text.color : blendHex(text.color, resolved.color, alpha);
          const ratio = contrastRatio(fg, resolved.color);
          const threshold = contrastThreshold(text, minContrast);
          if (ratio + 0.01 < threshold) {
            const better = bestContrastColor(resolved.color);
            const betterRatio = contrastRatio(better, resolved.color);
            issues.push({
              ...base,
              kind: 'contrast',
              severity: 'warning',
              message: `글자와 배경 대비가 ${ratio.toFixed(2)}:1로 부족해요 (권장 ${threshold}:1).`,
              autoFixable: !text.locked && betterRatio >= threshold && betterRatio > ratio + 0.2,
              metrics: { ratio: Number(ratio.toFixed(2)), threshold, background: resolved.color, textColor: text.color },
            });
          }
        }
      }

      if (layer.type === 'image') {
        const image = layer as ImageLayer;
        const asset = image.assetId ? assets[image.assetId] : undefined;
        if (asset) {
          const crop = image.crop ?? { x: 0, y: 0, w: 1, h: 1 };
          const naturalW = Math.max(1, asset.width * crop.w);
          const naturalH = Math.max(1, asset.height * crop.h);
          const upscale = Math.max(image.width / naturalW, image.height / naturalH);
          // 4) screen resolution: heavy upscaling looks blurry
          if (upscale > maxUpscale + 0.001) {
            issues.push({
              ...base,
              kind: 'low_resolution',
              severity: 'warning',
              message: `이미지 원본보다 ${upscale.toFixed(1)}배 크게 늘려 흐려 보일 수 있어요 (${Math.round(naturalW)}×${Math.round(naturalH)}px → ${Math.round(image.width)}×${Math.round(image.height)}px).`,
              autoFixable: false,
              metrics: { upscale: Number(upscale.toFixed(2)), naturalWidth: Math.round(naturalW), naturalHeight: Math.round(naturalH) },
            });
          }
          // 5) print spec: estimated PPI at the chosen physical print width
          const printFraction = image.width / aw;
          const ppi = naturalW / Math.max(0.001, printFraction * printWidthIn);
          if (ppi + 0.5 < minPrintPpi) {
            issues.push({
              ...base,
              kind: 'print_dpi',
              severity: 'info',
              message: `인쇄(폭 ${printWidthMm}mm) 기준 약 ${Math.round(ppi)} PPI예요 — 권장 ${minPrintPpi} PPI에 미치지 않아요.`,
              autoFixable: false,
              metrics: { ppi: Math.round(ppi), recommended: minPrintPpi, printWidthMm },
            });
          }
        }
      }
    });
  });
  const pass = !issues.some((i) => i.severity === 'warning');
  return {
    issues,
    counts,
    pass,
    thresholds: { minContrast, minPrintPpi, printWidthMm, maxUpscale },
  };
}

/**
 * Bounded auto-fix — ONE pass (no loop):
 *   • clamp layers back inside the artboard
 *   • grow text boxes to their measured wrapped height (when space allows)
 *   • swap low-contrast text color to the higher-contrast white/ink option
 * Then re-review once and return what remains. Locked layers are never changed.
 */
export function autoFixLayout(
  doc: DesignDocument,
  assets: Record<string, AssetRecord>,
  options: LayoutReviewOptions = {},
): LayoutAutoFix {
  const measure = options.measureText ?? heuristicTextMeasure;
  const before = reviewDocumentLayout(doc, assets, options);
  const fixed: DesignDocument = structuredClone(doc);
  const fixes: LayoutAutoFix['fixes'] = [];
  const pages = fixed.pages.length ? fixed.pages : [];
  const issueKey = (i: LayoutIssue) => `${i.pageIndex}:${i.layerId}:${i.kind}`;
  const issueMap = new Map(before.issues.map((i) => [issueKey(i), i]));

  for (const page of pages) {
    if (options.pageIndex !== undefined && fixed.pages.indexOf(page) !== options.pageIndex) continue;
    const pageIndex = fixed.pages.indexOf(page);
    const { width: aw, height: ah, background: bg } = page.artboard;
    page.layers.forEach((layer, layerIndex) => {
      if (layer.locked || !layer.visible) return;
      const name = layer.name || layer.type;
      // bounds first
      if (issueMap.has(issueKey({ pageIndex, layerId: layer.id, kind: 'out_of_bounds' } as LayoutIssue))) {
        const w = Math.min(layer.width, aw);
        const h = Math.min(layer.height, ah);
        const x = Math.max(0, Math.min(layer.x, aw - w));
        const y = Math.max(0, Math.min(layer.y, ah - h));
        layer.x = Math.round(x * 100) / 100;
        layer.y = Math.round(y * 100) / 100;
        layer.width = Math.round(w * 100) / 100;
        layer.height = Math.round(h * 100) / 100;
        fixes.push({ pageIndex, layerId: layer.id, layerName: name, kind: 'out_of_bounds', detail: '아트보드 안으로 위치·크기를 맞췄어요.' });
      }
      if (layer.type === 'text') {
        const text = layer as TextLayer;
        if (issueMap.has(issueKey({ pageIndex, layerId: layer.id, kind: 'text_overflow' } as LayoutIssue))) {
          const { needed } = textNeededHeight(text, measure);
          const maxHeight = ah - text.y;
          if (needed <= maxHeight + 0.5) {
            const next = Math.min(Math.ceil(needed) + 2, Math.floor(maxHeight));
            if (next > text.height) {
              text.height = next;
              fixes.push({ pageIndex, layerId: layer.id, layerName: name, kind: 'text_overflow', detail: `높이를 ${next}px로 늘려 글자가 잘리지 않게 했어요.` });
            }
          }
        }
        if (issueMap.has(issueKey({ pageIndex, layerId: layer.id, kind: 'contrast' } as LayoutIssue))) {
          const resolved = resolveTextBackground(page.layers, layerIndex, bg);
          if (!resolved.unknown) {
            const threshold = contrastThreshold(text, options.minContrast ?? 4.5);
            const current = contrastRatio(text.color, resolved.color);
            const candidate = bestContrastColor(resolved.color);
            if (contrastRatio(candidate, resolved.color) >= threshold && contrastRatio(candidate, resolved.color) > current + 0.2) {
              const prev = text.color;
              text.color = candidate;
              fixes.push({ pageIndex, layerId: layer.id, layerName: name, kind: 'contrast', detail: `글자색을 ${prev} → ${candidate}로 바꿔 대비를 확보했어요.` });
            }
          }
        }
      }
    });
  }

  // keep the top-level mirror in sync with the active page (the store applies page state too)
  const activeIndex = Math.min(fixed.activePageIndex ?? 0, Math.max(0, fixed.pages.length - 1));
  if (fixed.pages[activeIndex]) {
    fixed.layers = structuredClone(fixed.pages[activeIndex].layers);
    fixed.artboard = { ...fixed.pages[activeIndex].artboard };
  }
  const after = reviewDocumentLayout(fixed, assets, options);
  return { doc: fixed, fixes, before, after, remaining: after.issues };
}
