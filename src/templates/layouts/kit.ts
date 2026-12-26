import { F, T, S, E, TRI, IMG, templateDoc, type Box, type ImageOpts, type ShapeOpts, type TextOpts } from '../../examples/kit';
import { artOf } from '../art';
import type { TemplateMeta } from '../types';
import type { DesignDocument, FontKey, FontWeight, Layer, TextAlign } from '../../domain/schema';

/**
 * Authoring kit for the R1.1–R3.0 curated template layouts.
 *
 * Every recipe below is plain data → layers: text, shapes and photos stay
 * independent editable objects that use the same schemaVersion 2 document the
 * editor and AI write. Helpers only keep coordinates readable; they never
 * generate variations or recolour an existing layout.
 */

export { F, T, S, E, TRI, IMG };
export type { Box, ImageOpts, ShapeOpts, TextOpts };

export interface Palette {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  alt: string;
  /** Text/icon colour on top of an `accent` fill. */
  on: string;
}

/** Curated palettes (colour direction per template). */
export const PAL = {
  cream: { bg: '#FAF4EA', ink: '#2B1D14', muted: '#7C5E49', accent: '#C8553D', alt: '#E9D6BC', on: '#FFFFFF' },
  espresso: { bg: '#2A1A12', ink: '#F8EADB', muted: '#C9AE95', accent: '#C98A4B', alt: '#3E2A1E', on: '#2A1A12' },
  ivory: { bg: '#F5F1E6', ink: '#22261F', muted: '#5C6355', accent: '#4F6B3A', alt: '#E2E3D0', on: '#FFFFFF' },
  noir: { bg: '#0E0E0E', ink: '#F5F5F2', muted: '#A6A6A1', accent: '#D7FF3F', alt: '#1C1C1C', on: '#0E0E0E' },
  navy: { bg: '#0E1A33', ink: '#F4F1E8', muted: '#9DAFC5', accent: '#F2B33D', alt: '#182A4D', on: '#0E1A33' },
  cobalt: { bg: '#1E46D6', ink: '#FFFFFF', muted: '#C4D2FF', accent: '#FFE14D', alt: '#16359E', on: '#1E46D6' },
  lemon: { bg: '#FFE14D', ink: '#161616', muted: '#4A4318', accent: '#2146D8', alt: '#FFD01F', on: '#FFFFFF' },
  lime: { bg: '#D7FF3F', ink: '#12140D', muted: '#414A2A', accent: '#1D1D1D', alt: '#BFE82E', on: '#D7FF3F' },
  blush: { bg: '#FBF1EC', ink: '#2B1A16', muted: '#7A5348', accent: '#C4563A', alt: '#F3DCD0', on: '#FFFFFF' },
  terracotta: { bg: '#C4563A', ink: '#FFF6EE', muted: '#FFD7C6', accent: '#2B1A16', alt: '#A94329', on: '#FFF6EE' },
  sage: { bg: '#E8EADB', ink: '#26301F', muted: '#5B6A4E', accent: '#7D9B5A', alt: '#D2D8BD', on: '#FFFFFF' },
  forest: { bg: '#1F2E22', ink: '#F2F1E3', muted: '#A9BFA0', accent: '#E9D98C', alt: '#2C4030', on: '#1F2E22' },
  sky: { bg: '#EEF4F7', ink: '#0E2233', muted: '#46647A', accent: '#1F6F8B', alt: '#D6E5EE', on: '#FFFFFF' },
  ocean: { bg: '#082B3C', ink: '#EAF6F8', muted: '#8FB7C4', accent: '#4FD1C5', alt: '#0F3D52', on: '#082B3C' },
  purple: { bg: '#241B3A', ink: '#F4EEFF', muted: '#B4A6CE', accent: '#C9A7FF', alt: '#33264F', on: '#241B3A' },
  plum: { bg: '#F3F1F6', ink: '#241B33', muted: '#5E5373', accent: '#5B3F86', alt: '#E2DDE9', on: '#FFFFFF' },
  peach: { bg: '#FFE3D3', ink: '#3A1E14', muted: '#8A5A48', accent: '#E2573A', alt: '#FFCDB4', on: '#FFFFFF' },
  sand: { bg: '#E9DCC6', ink: '#2E2418', muted: '#75634C', accent: '#3E5C4B', alt: '#D6C5A8', on: '#FFFFFF' },
  berry: { bg: '#5B1F3A', ink: '#FFEAF2', muted: '#D9A3BC', accent: '#FFB24D', alt: '#74294C', on: '#5B1F3A' },
  ice: { bg: '#E7F1F6', ink: '#102434', muted: '#4E6C82', accent: '#2D7FF9', alt: '#CBE1EE', on: '#FFFFFF' },
  monoLight: { bg: '#EFEFEC', ink: '#151515', muted: '#5E5E5A', accent: '#151515', alt: '#DCDCD7', on: '#FFFFFF' },
  monoDark: { bg: '#151515', ink: '#EDEDE9', muted: '#9B9B96', accent: '#EDEDE9', alt: '#262626', on: '#151515' },
  sunrise: { bg: '#FF8A4C', ink: '#23140F', muted: '#6E3320', accent: '#FFE08A', alt: '#FFB07A', on: '#23140F' },
  mint: { bg: '#DCF7EC', ink: '#0F2E26', muted: '#3E6A5E', accent: '#0E9F7E', alt: '#BDEEDC', on: '#FFFFFF' },
} satisfies Record<string, Palette>;

export type PaletteKey = keyof typeof PAL;

/** Font pairing direction. */
export interface Typo {
  h: FontKey;
  hw: FontWeight;
  b: FontKey;
  bw: FontWeight;
}

export type TypoKey =
  | 'modern'
  | 'editorial'
  | 'gowun'
  | 'black'
  | 'playfair'
  | 'bebas'
  | 'grotesk'
  | 'pen'
  | 'georgia'
  | 'nsans';

export const TYPO: Record<TypoKey, Typo> = {
  modern: { h: F.sans, hw: 800, b: F.sans, bw: 500 },
  editorial: { h: F.nserif, hw: 700, b: F.nserif, bw: 400 },
  gowun: { h: F.gowun, hw: 700, b: F.gowun, bw: 400 },
  black: { h: F.black, hw: 400, b: F.sans, bw: 500 },
  playfair: { h: F.playfair, hw: 700, b: F.sans, bw: 500 },
  bebas: { h: F.bebas, hw: 400, b: F.sans, bw: 500 },
  grotesk: { h: F.grotesk, hw: 700, b: F.sans, bw: 500 },
  pen: { h: F.pen, hw: 400, b: F.gowun, bw: 400 },
  georgia: { h: F.georgia, hw: 700, b: F.sans, bw: 500 },
  nsans: { h: F.nsans, hw: 700, b: F.nsans, bw: 400 },
};

/* ------------------------------------------------------------------ */
/* Layer helpers                                                       */
/* ------------------------------------------------------------------ */

/** Heading text layer (uses the typography direction's heading face/weight). */
export function H(pre: string, name: string, text: string, box: Box, size: number, color: string, t: Typo, extra: Partial<Omit<TextOpts, 'c'>> = {}) {
  return T(`${pre}_${name}`, name, text, box, size, { f: t.h, w: t.hw, ...extra, c: color });
}

/** Body/caption text layer. */
export function Bd(pre: string, name: string, text: string, box: Box, size: number, color: string, t: Typo, extra: Partial<Omit<TextOpts, 'c'>> = {}) {
  return T(`${pre}_${name}`, name, text, box, size, { f: t.b, w: t.bw, ...extra, c: color });
}

/** Crop rectangle (0..1 image space) so an asset covers `box` without stretching. */
export function coverCrop(key: string, box: Box, fx = 0.5, fy = 0.5): [number, number, number, number] {
  const a = artOf(key);
  const target = box[2] / box[3];
  const aspect = a.width / a.height;
  let w = 1;
  let h = 1;
  if (aspect > target) w = target / aspect;
  else h = aspect / target;
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const x = Math.min(1 - w, Math.max(0, fx * (1 - w)));
  const y = Math.min(1 - h, Math.max(0, fy * (1 - h)));
  return [r3(x), r3(y), r3(w), r3(h)];
}

/** Photo layer bound to an art asset key. Default crop covers the box without distortion. */
export function pic(pre: string, name: string, box: Box, key: string, opts: ImageOpts & { fx?: number; fy?: number } = {}) {
  const crop = opts.crop ?? coverCrop(key, box, opts.fx ?? 0.5, opts.fy ?? 0.5);
  return IMG(`${pre}_${name}`, name, box, artOf(key).id, { o: opts.o, rot: opts.rot, crop });
}

/** Rounded pill button (shape + centred label). */
export function pill(
  pre: string,
  text: string,
  box: Box,
  bg: string,
  fg: string,
  t: Typo,
  opts: { size?: number; weight?: 500 | 600 | 700 | 800; font?: TextOpts['f']; r?: number } = {},
): Layer[] {
  const [x, y, w, h] = box;
  const size = opts.size ?? Math.round(h * 0.36);
  const font = opts.font ?? t.b;
  const weight: FontWeight = opts.weight ?? 700;
  return [
    S(`${pre}_pill`, `${text} 버튼 배경`, [x, y, w, h], bg, { r: opts.r ?? h / 2 }),
    T(`${pre}_pill_label`, `${text} 버튼`, text, [x, y + Math.round((h - size * 1.25) / 2), w, Math.round(size * 1.3)], size, {
      f: font,
      w: weight,
      c: fg,
      align: 'center',
      lh: 1.1,
    }),
  ];
}

/**
 * REV04 — print-convention outlined stamp/tag (square corners, outlined or
 * solid rectangular fill). Posters, menus and product-detail pages use this
 * instead of the web CTA pill; digital shelves keep `pill`.
 */
export function stamp(
  pre: string,
  text: string,
  box: Box,
  color: string,
  t: Typo,
  opts: { size?: number; weight?: 600 | 700 | 800; font?: TextOpts['f']; fill?: string; r?: number } = {},
): Layer[] {
  const [x, y, w, h] = box;
  const size = opts.size ?? Math.round(h * 0.34);
  const font = opts.font ?? t.b;
  const weight: FontWeight = opts.weight ?? 700;
  const out: Layer[] = [];
  if (opts.fill) out.push(S(`${pre}_stamp_bg`, `${text} 배경`, [x, y, w, h], opts.fill, { r: opts.r ?? 3 }));
  out.push(
    S(`${pre}_stamp_box`, `${text} 테두리`, [x, y, w, h], 'transparent', {
      r: opts.r ?? 3,
      stroke: color,
      sw: Math.max(2, Math.round(h * 0.045)),
    }),
  );
  out.push(
    T(`${pre}_stamp_label`, `${text} 라벨`, text, [x, y + Math.round((h - size * 1.25) / 2), w, Math.round(size * 1.3)], size, {
      f: font,
      w: weight,
      c: color,
      align: 'center',
      lh: 1.1,
      ls: 1,
    }),
  );
  return out;
}

/**
 * REV04 — typographic caption with a short rule (invitations, covers, magazine
 * ads): information lines instead of clickable-button pills.
 */
export function note(
  pre: string,
  text: string,
  box: Box,
  color: string,
  t: Typo,
  opts: { size?: number; weight?: 400 | 500 | 600 | 700; font?: TextOpts['f']; align?: TextAlign; rule?: boolean } = {},
): Layer[] {
  const [x, y, w, h] = box;
  const size = opts.size ?? Math.round(h * 0.46);
  const font = opts.font ?? t.b;
  const weight: FontWeight = opts.weight ?? 600;
  const align: TextAlign = opts.align ?? 'left';
  const out: Layer[] = [];
  if (opts.rule !== false) {
    const rw = Math.min(72, w);
    out.push(rule(`${pre}_note_rule`, `${text} 구분선`, [align === 'center' ? x + (w - rw) / 2 : x, y - 12, rw, 3], color));
  }
  out.push(
    T(`${pre}_note`, `${text} 안내`, text, [x, y, w, h], size, {
      f: font,
      w: weight,
      c: color,
      align,
      lh: 1.25,
      ls: 0.5,
    }),
  );
  return out;
}

/** Thin rule / accent bar. */
export function rule(pre: string, name: string, box: Box, color: string, opts: ShapeOpts = {}) {
  return S(`${pre}_${name}`, name, box, color, opts);
}

/** Outline frame. */
export function frame(pre: string, name: string, box: Box, color: string, sw = 2) {
  return S(`${pre}_${name}`, name, box, 'transparent', { stroke: color, sw });
}

/** Finish a template document with the meta identity (id `tpl_*`, library copy). */
export function buildDoc(meta: TemplateMeta, bg: string, layers: Layer[]): DesignDocument {
  const id = `tpl_${meta.id.replace(/-/g, '_')}`;
  const used = new Set<string>();
  const safeLayers = layers.map((layer) => {
    let next = layer.id.replace(/[^A-Za-z0-9_-]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '').slice(0, 56);
    if (!next) next = 'layer';
    let candidate = next;
    let n = 2;
    while (used.has(candidate)) {
      candidate = `${next}_${n}`.slice(0, 64);
      n += 1;
    }
    used.add(candidate);
    return candidate === layer.id ? layer : { ...layer, id: candidate };
  });
  return templateDoc(id, meta.title, meta.width, meta.height, bg, safeLayers);
}
