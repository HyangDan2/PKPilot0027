import {
  SCHEMA_VERSION,
  type DesignDocument,
  type FontKey,
  type FontWeight,
  type ImageLayer,
  type Layer,
  type ShapeKind,
  type ShapeLayer,
  type TextAlign,
  type TextLayer,
} from '../domain/schema';

/**
 * Tiny authoring kit for the static template library.
 *
 * Every template is a plain `schemaVersion: 1` DesignDocument whose text,
 * shapes and photos are separate editable layers — exactly the same contract
 * the AI planner and the manual editor write. Nothing here runs at runtime
 * beyond building the catalog arrays once (they are plain objects).
 */

export const F = {
  sans: 'Pretendard',
  nsans: 'Noto Sans KR',
  nserif: 'Noto Serif KR',
  gowun: 'Gowun Batang',
  black: 'Black Han Sans',
  pen: 'Nanum Pen Script',
  playfair: 'Playfair Display',
  bebas: 'Bebas Neue',
  grotesk: 'Space Grotesk',
  georgia: 'Georgia',
  arial: 'Arial',
} as const satisfies Record<string, FontKey>;

export type Box = readonly [x: number, y: number, w: number, h: number];

const BASE = {
  rotation: 0,
  opacity: 1,
  locked: false,
  visible: true,
  groupId: null as string | null,
};

export interface TextOpts {
  f?: FontKey;
  w?: FontWeight;
  c: string;
  align?: TextAlign;
  lh?: number;
  ls?: number;
  o?: number;
  rot?: number;
}

/** Editable text layer. Korean glyph width ≈ 1em, so keep the box ≥ chars × size. */
export function T(
  id: string,
  name: string,
  text: string,
  box: Box,
  size: number,
  opts: TextOpts,
): TextLayer {
  return {
    ...BASE,
    id,
    type: 'text',
    name,
    text,
    x: box[0],
    y: box[1],
    width: box[2],
    height: box[3],
    fontFamily: opts.f ?? F.sans,
    fontSize: size,
    fontWeight: opts.w ?? 700,
    color: opts.c,
    textAlign: opts.align ?? 'left',
    lineHeight: opts.lh ?? 1.2,
    letterSpacing: opts.ls ?? 0,
    opacity: opts.o ?? 1,
    rotation: opts.rot ?? 0,
  };
}

export interface ShapeOpts {
  stroke?: string;
  sw?: number;
  r?: number;
  o?: number;
  rot?: number;
  kind?: ShapeKind;
  /** Text/overlay layers are usually locked so canvas drags do not accidentally shift the backdrop. */
  locked?: boolean;
}

/** Editable shape layer (rect by default; ellipse via `kind: 'ellipse'`, triangle via `kind: 'triangle'`). */
export function S(id: string, name: string, box: Box, fill: string, opts: ShapeOpts = {}): ShapeLayer {
  return {
    ...BASE,
    id,
    type: 'shape',
    name,
    shape: opts.kind ?? 'rect',
    x: box[0],
    y: box[1],
    width: box[2],
    height: box[3],
    fill,
    stroke: opts.stroke ?? 'transparent',
    strokeWidth: opts.sw ?? 0,
    cornerRadius: opts.r ?? 0,
    opacity: opts.o ?? 1,
    rotation: opts.rot ?? 0,
    locked: opts.locked ?? false,
  };
}

export function E(id: string, name: string, box: Box, fill: string, opts: ShapeOpts = {}): ShapeLayer {
  return S(id, name, box, fill, { ...opts, kind: 'ellipse' });
}

export function TRI(id: string, name: string, box: Box, fill: string, opts: ShapeOpts = {}): ShapeLayer {
  return S(id, name, box, fill, { ...opts, kind: 'triangle' });
}

export interface ImageOpts {
  o?: number;
  rot?: number;
  /** Crop rectangle in 0..1 image space. Keep crop aspect == layer aspect to avoid stretching. */
  crop?: [x: number, y: number, w: number, h: number];
}

/** Editable photo/image layer bound to a template asset. */
export function IMG(id: string, name: string, box: Box, assetId: string, opts: ImageOpts = {}): ImageLayer {
  const c = opts.crop ?? [0, 0, 1, 1];
  return {
    ...BASE,
    id,
    type: 'image',
    name,
    x: box[0],
    y: box[1],
    width: box[2],
    height: box[3],
    assetId,
    crop: { x: c[0], y: c[1], w: c[2], h: c[3] },
    opacity: opts.o ?? 1,
    rotation: opts.rot ?? 0,
  };
}

export function templateDoc(
  id: string,
  name: string,
  width: number,
  height: number,
  background: string,
  layers: Layer[],
): DesignDocument {
  const artboard = { width, height, background };
  return {
    schemaVersion: SCHEMA_VERSION,
    id,
    name,
    createdAt: '2026-12-26T00:00:00.000Z',
    updatedAt: '2026-12-26T00:00:00.000Z',
    artboard,
    layers,
    pages: [{ id: `pg_${id.replace(/^tpl_/, '').slice(0, 40)}`, name: '페이지 1', artboard: { ...artboard }, layers: structuredClone(layers) }],
    activePageIndex: 0,
    brandKitId: null,
  };
}
