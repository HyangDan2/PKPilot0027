import { z } from 'zod';

/**
 * HD2Lab AI Design Studio — versioned document contract (schemaVersion 2).
 *
 * Everything the canvas renders is this JSON document. LLM output, imported
 * packages and stored projects all pass through these strict schemas before
 * they reach the editor; no HTML/JS/CSS from a model or file is ever executed.
 *
 * v2 (R3.0) adds multi-page `pages[]` on top of the v1 single-artboard shape.
 * v1 documents (stored projects, packages, legacy templates) are migrated
 * automatically at the parse boundary (see `parseDocument`).
 */

export const SCHEMA_VERSION = 2 as const;
export const LEGACY_SCHEMA_VERSION = 1 as const;
export const PACKAGE_FORMAT = 'hd2lab.design-package' as const;
export const PACKAGE_VERSION = 2 as const;
export const LEGACY_PACKAGE_VERSION = 1 as const;
export const APP_NAME = 'HD2Lab AI Design Studio';
export const APP_VERSION = '1.5.0-r30';
export const DB_NAME = 'hd2-design-studio';
export const MAX_PAGES = 24;

export const ARTBOARD_MIN = 16;
export const ARTBOARD_MAX = 6000;
export const MAX_LAYERS = 200;
export const MAX_ASSET_BYTES = 20_000_000; // 20 MB decoded raster byte budget per asset
export const MAX_ASSET_BASE64_LENGTH = 4 * Math.ceil(MAX_ASSET_BYTES / 3);
export const MAX_ASSET_DATA_URL_LENGTH = 64 + MAX_ASSET_BASE64_LENGTH; // header + base64 payload
export const MAX_TEXT_LENGTH = 2000;

export const FONT_KEYS = [
  'Noto Sans KR',
  'Noto Serif KR',
  'Pretendard',
  'Georgia',
  'Arial',
  'Gowun Batang',
  'Black Han Sans',
  'Nanum Pen Script',
  'Playfair Display',
  'Bebas Neue',
  'Space Grotesk',
] as const;
export type FontKey = (typeof FONT_KEYS)[number];

/**
 * CSS font stacks resolved at render/export time (no network fetch).
 * Every family named first in a stack is bundled locally (src/styles/fonts.css,
 * SIL OFL 1.1) as a woff2, so DOM text, the Fabric canvas, PNG/PDF and SVG
 * export all use the same real outline font on every device. Latin-only display
 * faces are paired with a bundled Korean family right after them, so Hangul in
 * a Playfair/Bebas/Space Grotesk layer never falls back to a system bitmap font.
 */
export const FONT_STACKS: Record<FontKey, string> = {
  'Noto Sans KR':
    '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif',
  'Noto Serif KR':
    '"Noto Serif KR", "Gowun Batang", "AppleMyungjo", Georgia, "Pretendard Variable", Pretendard, serif',
  Pretendard:
    '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
  Georgia: 'Georgia, "Noto Serif KR", "Gowun Batang", "Pretendard Variable", Pretendard, serif',
  Arial: 'Arial, "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
  'Gowun Batang': '"Gowun Batang", "Noto Serif KR", Georgia, "Pretendard Variable", Pretendard, serif',
  'Black Han Sans': '"Black Han Sans", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif',
  'Nanum Pen Script': '"Nanum Pen Script", "Gowun Batang", "Pretendard Variable", Pretendard, sans-serif',
  'Playfair Display': '"Playfair Display", "Noto Serif KR", "Gowun Batang", Georgia, serif',
  'Bebas Neue': '"Bebas Neue", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif',
  'Space Grotesk': '"Space Grotesk", "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif',
};

export function fontStack(key: string): string {
  return FONT_STACKS[key as FontKey] ?? FONT_STACKS['Noto Sans KR'];
}

export const FONT_WEIGHTS = [400, 500, 600, 700, 800, 900] as const;
export type FontWeight = (typeof FONT_WEIGHTS)[number];

export const SHAPE_KINDS = ['rect', 'ellipse', 'triangle'] as const;
export type ShapeKind = (typeof SHAPE_KINDS)[number];

export const TEXT_ALIGNS = ['left', 'center', 'right'] as const;
export type TextAlign = (typeof TEXT_ALIGNS)[number];

export const IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;
export type ImageMime = (typeof IMAGE_MIMES)[number];

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export const ColorSchema = z.string().regex(HEX_COLOR, 'color must be #RRGGBB');
export const FillSchema = z.union([ColorSchema, z.literal('transparent')]);

export const FontWeightSchema = z.union([
  z.literal(400),
  z.literal(500),
  z.literal(600),
  z.literal(700),
  z.literal(800),
  z.literal(900),
]);

export const ArtboardSchema = z
  .object({
    width: z.number().int().min(ARTBOARD_MIN).max(ARTBOARD_MAX),
    height: z.number().int().min(ARTBOARD_MIN).max(ARTBOARD_MAX),
    background: ColorSchema,
  })
  .strict();

const baseLayerFields = {
  id: z.string().regex(ID_PATTERN),
  name: z.string().min(1).max(80),
  x: z.number().finite().min(-20000).max(20000),
  y: z.number().finite().min(-20000).max(20000),
  width: z.number().finite().min(1).max(20000),
  height: z.number().finite().min(1).max(20000),
  rotation: z.number().finite().min(-360).max(360),
  opacity: z.number().min(0).max(1),
  locked: z.boolean(),
  visible: z.boolean(),
  groupId: z.string().regex(ID_PATTERN).nullable(),
};

export const TextLayerSchema = z
  .object({
    ...baseLayerFields,
    type: z.literal('text'),
    text: z.string().max(MAX_TEXT_LENGTH),
    fontFamily: z.enum(FONT_KEYS),
    fontSize: z.number().min(4).max(600),
    fontWeight: FontWeightSchema,
    color: ColorSchema,
    textAlign: z.enum(TEXT_ALIGNS),
    lineHeight: z.number().min(0.7).max(3),
    letterSpacing: z.number().min(0).max(40),
  })
  .strict();

export const ShapeLayerSchema = z
  .object({
    ...baseLayerFields,
    type: z.literal('shape'),
    shape: z.enum(SHAPE_KINDS),
    fill: FillSchema,
    stroke: FillSchema,
    strokeWidth: z.number().min(0).max(80),
    cornerRadius: z.number().min(0).max(1000),
  })
  .strict();

export const CropSchema = z
  .object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    w: z.number().min(0.02).max(1),
    h: z.number().min(0.02).max(1),
  })
  .strict()
  .refine((c) => c.x + c.w <= 1.0001 && c.y + c.h <= 1.0001, {
    message: 'crop rectangle must stay inside the image',
  });

export const ImageLayerSchema = z
  .object({
    ...baseLayerFields,
    type: z.literal('image'),
    assetId: z.string().regex(ID_PATTERN).nullable(),
    crop: CropSchema,
  })
  .strict();

export const LayerSchema = z.discriminatedUnion('type', [TextLayerSchema, ShapeLayerSchema, ImageLayerSchema]);

/** One page of a multi-page document: its own artboard and editable layers. */
export const PageSchema = z
  .object({
    id: z.string().regex(ID_PATTERN),
    name: z.string().min(1).max(80),
    artboard: ArtboardSchema,
    layers: z.array(LayerSchema).max(MAX_LAYERS),
  })
  .strict();

/** Legacy single-page document (schemaVersion 1) — accepted at the parse boundary and migrated. */
export const LegacyDesignDocumentSchema = z
  .object({
    schemaVersion: z.literal(LEGACY_SCHEMA_VERSION),
    id: z.string().regex(ID_PATTERN),
    name: z.string().min(1).max(120),
    createdAt: z.string(),
    updatedAt: z.string(),
    artboard: ArtboardSchema,
    layers: z.array(LayerSchema).max(MAX_LAYERS),
    brandKitId: z.string().regex(ID_PATTERN).nullable(),
  })
  .strict()
  .superRefine((doc, ctx) => {
    const seen = new Set<string>();
    for (const layer of doc.layers) {
      if (seen.has(layer.id)) {
        ctx.addIssue({ code: 'custom', message: `duplicate layer id: ${layer.id}`, path: ['layers'] });
      }
      seen.add(layer.id);
    }
  });

const DesignDocumentV2Schema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    id: z.string().regex(ID_PATTERN),
    name: z.string().min(1).max(120),
    createdAt: z.string(),
    updatedAt: z.string(),
    artboard: ArtboardSchema,
    layers: z.array(LayerSchema).max(MAX_LAYERS),
    pages: z.array(PageSchema).min(1).max(MAX_PAGES),
    activePageIndex: z.number().int().min(0).max(MAX_PAGES - 1),
    brandKitId: z.string().regex(ID_PATTERN).nullable(),
  })
  .strict()
  .superRefine((doc, ctx) => {
    if (doc.activePageIndex >= doc.pages.length) {
      ctx.addIssue({ code: 'custom', message: 'activePageIndex is outside pages', path: ['activePageIndex'] });
    }
    const seen = new Set<string>();
    doc.pages.forEach((page, pageIndex) => {
      for (const layer of page.layers) {
        if (seen.has(layer.id)) {
          ctx.addIssue({ code: 'custom', message: `duplicate layer id: ${layer.id}`, path: ['pages', pageIndex, 'layers'] });
        }
        seen.add(layer.id);
      }
    });
  });

/**
 * Auto-migrate a legacy v1 document into the v2 multi-page shape. Anything else
 * is passed through untouched so the v2 strict schema still rejects it.
 */
export function migrateDesignDocument(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const candidate = raw as Record<string, unknown>;
  if (candidate.schemaVersion !== LEGACY_SCHEMA_VERSION) return raw;
  const legacy = LegacyDesignDocumentSchema.safeParse(candidate);
  if (!legacy.success) return raw;
  const v1 = legacy.data;
  return {
    schemaVersion: SCHEMA_VERSION,
    id: v1.id,
    name: v1.name,
    createdAt: v1.createdAt,
    updatedAt: v1.updatedAt,
    artboard: v1.artboard,
    layers: v1.layers,
    pages: [
      {
        id: `pg_${v1.id.slice(0, 24).replace(/[^A-Za-z0-9_-]/g, '') || 'main'}`,
        name: '페이지 1',
        artboard: v1.artboard,
        layers: v1.layers,
      },
    ],
    activePageIndex: 0,
    brandKitId: v1.brandKitId,
  };
}

export const DesignDocumentSchema = z.preprocess(migrateDesignDocument, DesignDocumentV2Schema);

export const BrandKitRolesSchema = z
  .object({
    primary: ColorSchema,
    secondary: ColorSchema,
    accent: ColorSchema,
  })
  .strict();

export const BrandKitSchema = z
  .object({
    id: z.string().regex(ID_PATTERN),
    name: z.string().min(1).max(80),
    logoAssetId: z.string().regex(ID_PATTERN).nullable(),
    colors: z.array(ColorSchema).max(12),
    /** R2.0: explicit brand colour roles; optional so R1.0 kits stay valid. */
    roles: BrandKitRolesSchema.optional(),
    fonts: z
      .object({
        heading: z.enum(FONT_KEYS),
        body: z.enum(FONT_KEYS),
      })
      .strict(),
    /** R2.0: tone / style notes for the AI agent and the brand studio. */
    toneNotes: z.string().max(400).optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .strict();

/* ------------------------------------------------------------------ */
/* Raster asset data URL integrity (synchronous structural checks)     */
/* ------------------------------------------------------------------ */

const ASSET_DATA_URL_PATTERN = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/;
const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_LOOKUP = (() => {
  const table = new Int16Array(128).fill(-1);
  for (let i = 0; i < B64_ALPHABET.length; i += 1) table[B64_ALPHABET.charCodeAt(i)] = i;
  return table;
})();

/**
 * Strict, canonical base64 decoder (RFC 4648, padded). Returns null for any
 * non-alphabet character, misplaced/incorrect padding or non-zero pad bits.
 */
export function decodeBase64Strict(payload: string): Uint8Array | null {
  if (payload.length === 0 || payload.length % 4 !== 0) return null;
  const padding = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0;
  const byteLength = (payload.length / 4) * 3 - padding;
  if (byteLength < 1) return null;
  const out = new Uint8Array(byteLength);
  let offset = 0;
  const lookup = (ch: string): number => {
    const code = ch.charCodeAt(0);
    return code < 128 ? B64_LOOKUP[code] : -1;
  };
  for (let i = 0; i < payload.length; i += 4) {
    const isLast = i + 4 === payload.length;
    const groupPad = isLast ? padding : 0;
    const c0 = lookup(payload[i]);
    const c1 = lookup(payload[i + 1]);
    if (c0 < 0 || c1 < 0) return null;
    if (groupPad === 2) {
      if (payload[i + 2] !== '=' || payload[i + 3] !== '=') return null;
      if ((c1 & 0x0f) !== 0) return null;
      out[offset++] = (c0 << 2) | (c1 >> 4);
      continue;
    }
    const c2 = lookup(payload[i + 2]);
    if (c2 < 0) return null;
    if (groupPad === 1) {
      if (payload[i + 3] !== '=') return null;
      if ((c2 & 0x03) !== 0) return null;
      out[offset++] = (c0 << 2) | (c1 >> 4);
      out[offset++] = ((c1 & 0x0f) << 4) | (c2 >> 2);
      continue;
    }
    const c3 = lookup(payload[i + 3]);
    if (c3 < 0) return null;
    out[offset++] = (c0 << 2) | (c1 >> 4);
    out[offset++] = ((c1 & 0x0f) << 4) | (c2 >> 2);
    out[offset++] = ((c2 & 0x03) << 6) | c3;
  }
  return out;
}

function hasRasterMagic(mime: ImageMime, bytes: Uint8Array): boolean {
  const hasAscii = (start: number, text: string): boolean => {
    if (bytes.length < start + text.length) return false;
    for (let i = 0; i < text.length; i += 1) {
      if (bytes[start + i] !== text.charCodeAt(i)) return false;
    }
    return true;
  };
  switch (mime) {
    case 'image/png':
      return (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );
    case 'image/jpeg':
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case 'image/gif':
      return hasAscii(0, 'GIF87a') || hasAscii(0, 'GIF89a');
    case 'image/webp':
      return bytes.length >= 12 && hasAscii(0, 'RIFF') && hasAscii(8, 'WEBP');
    default:
      return false;
  }
}

export interface ParsedImageDataUrl {
  mime: ImageMime;
  bytes: Uint8Array;
}

/**
 * Parse a raster image data URL with strict whole-string validation:
 * allowed raster MIME only, canonical base64 for the ENTIRE payload, byte
 * ceiling, and a file signature that matches the declared MIME type. Returns
 * null for anything else (never throws).
 */
export function parseImageDataUrl(value: string): ParsedImageDataUrl | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_ASSET_DATA_URL_LENGTH) return null;
  const match = ASSET_DATA_URL_PATTERN.exec(value);
  if (!match) return null;
  const mime = match[1] as ImageMime;
  const bytes = decodeBase64Strict(match[2]);
  if (!bytes || bytes.length === 0 || bytes.length > MAX_ASSET_BYTES) return null;
  if (!hasRasterMagic(mime, bytes)) return null;
  return { mime, bytes };
}

export function isImageDataUrl(value: string, expectedMime?: ImageMime): boolean {
  const parsed = parseImageDataUrl(value);
  return parsed !== null && (!expectedMime || parsed.mime === expectedMime);
}

export const AssetSchema = z
  .object({
    id: z.string().regex(ID_PATTERN),
    name: z.string().min(1).max(160),
    mime: z.enum(IMAGE_MIMES),
    dataUrl: z
      .string()
      .max(MAX_ASSET_DATA_URL_LENGTH)
      .refine((value) => parseImageDataUrl(value) !== null, 'asset must be a valid raster image data URL'),
    width: z.number().int().min(1).max(20000),
    height: z.number().int().min(1).max(20000),
    size: z.number().int().min(0).max(MAX_ASSET_BYTES),
    createdAt: z.string(),
  })
  .strict()
  .superRefine((asset, ctx) => {
    const parsed = parseImageDataUrl(asset.dataUrl);
    if (!parsed) return;
    if (parsed.mime !== asset.mime) {
      ctx.addIssue({
        code: 'custom',
        message: `asset mime (${asset.mime}) does not match the data URL type (${parsed.mime})`,
        path: ['mime'],
      });
    }
  });

export const ProjectRecordSchema = z
  .object({
    id: z.string().regex(ID_PATTERN),
    name: z.string().min(1).max(120),
    doc: DesignDocumentSchema,
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export const DesignPackageSchema = z
  .object({
    format: z.literal(PACKAGE_FORMAT),
    /** v2 packages are written; v1 packages (R1.0) are still accepted and normalized. */
    version: z.union([z.literal(PACKAGE_VERSION), z.literal(LEGACY_PACKAGE_VERSION)]),
    exportedAt: z.string(),
    app: z.string().max(80),
    project: DesignDocumentSchema,
    brandKits: z.array(BrandKitSchema).max(50),
    assets: z.array(AssetSchema).max(120),
  })
  .strict()
  .superRefine((pkg, ctx) => {
    const seenAssets = new Set<string>();
    pkg.assets.forEach((asset, index) => {
      if (seenAssets.has(asset.id)) {
        ctx.addIssue({ code: 'custom', message: `duplicate asset id: ${asset.id}`, path: ['assets', index, 'id'] });
      }
      seenAssets.add(asset.id);
    });
  });

export type Artboard = z.infer<typeof ArtboardSchema>;
export type Page = z.infer<typeof PageSchema>;
export type BrandKitRoles = z.infer<typeof BrandKitRolesSchema>;
export type TextLayer = z.infer<typeof TextLayerSchema>;
export type ShapeLayer = z.infer<typeof ShapeLayerSchema>;
export type Crop = z.infer<typeof CropSchema>;
export type ImageLayer = z.infer<typeof ImageLayerSchema>;
export type Layer = z.infer<typeof LayerSchema>;
export type DesignDocument = z.infer<typeof DesignDocumentSchema>;
export type BrandKit = z.infer<typeof BrandKitSchema>;
export type AssetRecord = z.infer<typeof AssetSchema>;
export type ProjectRecord = z.infer<typeof ProjectRecordSchema>;
export type DesignPackage = z.infer<typeof DesignPackageSchema>;
export type LayerType = Layer['type'];

export function isTextLayer(layer: Layer): layer is TextLayer {
  return layer.type === 'text';
}
export function isShapeLayer(layer: Layer): layer is ShapeLayer {
  return layer.type === 'shape';
}
export function isImageLayer(layer: Layer): layer is ImageLayer {
  return layer.type === 'image';
}

/* ------------------------------------------------------------------ */
/* Shared validation helpers                                           */
/* ------------------------------------------------------------------ */

/** Expand #RGB to #RRGGBB; returns null when the value is not a hex color. */
export function normalizeHexColor(value: string): string | null {
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

/** Validate a document, throwing a readable error. Used at import/load boundaries. */
export function parseDocument(value: unknown): DesignDocument {
  const result = DesignDocumentSchema.safeParse(value);
  if (!result.success) {
    throw new Error(formatZodIssues(result.error));
  }
  return result.data;
}

export function parsePackage(value: unknown): DesignPackage {
  const result = DesignPackageSchema.safeParse(value);
  if (!result.success) {
    throw new Error(formatZodIssues(result.error));
  }
  return result.data;
}

export function formatZodIssues(error: z.ZodError, max = 3): string {
  return error.issues
    .slice(0, max)
    .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join(' / ');
}
