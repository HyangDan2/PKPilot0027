import { z } from 'zod';

/**
 * HD2Lab AI Design Studio — versioned document contract (schemaVersion 1).
 *
 * Everything the canvas renders is this JSON document. LLM output, imported
 * packages and stored projects all pass through these strict schemas before
 * they reach the editor; no HTML/JS/CSS from a model or file is ever executed.
 */

export const SCHEMA_VERSION = 1 as const;
export const PACKAGE_FORMAT = 'hd2lab.design-package' as const;
export const PACKAGE_VERSION = 1 as const;
export const APP_NAME = 'HD2Lab AI Design Studio';
export const APP_VERSION = '1.0.0-r10.mvp';
export const DB_NAME = 'hd2-design-studio';

export const ARTBOARD_MIN = 16;
export const ARTBOARD_MAX = 6000;
export const MAX_LAYERS = 200;
export const MAX_ASSET_BYTES = 20_000_000; // 20 MB decoded data URL budget per asset
export const MAX_TEXT_LENGTH = 2000;

export const FONT_KEYS = ['Noto Sans KR', 'Noto Serif KR', 'Pretendard', 'Georgia', 'Arial'] as const;
export type FontKey = (typeof FONT_KEYS)[number];

/** CSS font stacks resolved at render/export time (all system fonts — no network fetch). */
export const FONT_STACKS: Record<FontKey, string> = {
  // "Noto Sans KR Variable" is bundled (OFL, @fontsource-variable/noto-sans-kr) so the
  // canvas gets a real outline Korean font on every device without a network fetch.
  'Noto Sans KR':
    '"Noto Sans KR Variable", "Noto Sans KR", "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", sans-serif',
  'Noto Serif KR': '"Noto Serif KR", "Noto Serif CJK KR", "AppleMyungjo", Georgia, serif',
  Pretendard: 'Pretendard, "Noto Sans KR Variable", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
  Georgia: 'Georgia, "Noto Serif KR", "Noto Serif CJK KR", serif',
  Arial: 'Arial, "Noto Sans KR Variable", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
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
const HEX_COLOR_LOOSE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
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

export const DesignDocumentSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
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

export const BrandKitSchema = z
  .object({
    id: z.string().regex(ID_PATTERN),
    name: z.string().min(1).max(80),
    logoAssetId: z.string().regex(ID_PATTERN).nullable(),
    colors: z.array(ColorSchema).max(12),
    fonts: z
      .object({
        heading: z.enum(FONT_KEYS),
        body: z.enum(FONT_KEYS),
      })
      .strict(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export function isImageDataUrl(value: string): boolean {
  if (!value.startsWith('data:image/')) return false;
  const comma = value.indexOf(',');
  if (comma < 0) return false;
  const header = value.slice(5, comma);
  const [mime, encoding] = header.split(';');
  if (!(IMAGE_MIMES as readonly string[]).includes(mime)) return false;
  if (encoding !== 'base64') return false;
  const payload = value.slice(comma + 1);
  if (payload.length === 0 || payload.length > MAX_ASSET_BYTES) return false;
  return /^[A-Za-z0-9+/]+={0,2}$/.test(payload.slice(0, 4096));
}

export const AssetSchema = z
  .object({
    id: z.string().regex(ID_PATTERN),
    name: z.string().min(1).max(160),
    mime: z.enum(IMAGE_MIMES),
    dataUrl: z.string().max(MAX_ASSET_BYTES * 1.4).refine(isImageDataUrl, 'asset must be a raster image data URL'),
    width: z.number().int().min(1).max(20000),
    height: z.number().int().min(1).max(20000),
    size: z.number().int().min(0).max(MAX_ASSET_BYTES),
    createdAt: z.string(),
  })
  .strict();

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
    version: z.literal(PACKAGE_VERSION),
    exportedAt: z.string(),
    app: z.string().max(80),
    project: DesignDocumentSchema,
    brandKits: z.array(BrandKitSchema).max(50),
    assets: z.array(AssetSchema).max(120),
  })
  .strict();

export type Artboard = z.infer<typeof ArtboardSchema>;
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
/* AI layout draft contract (what the LLM is asked to return)          */
/* ------------------------------------------------------------------ */

const LooseColorSchema = z
  .string()
  .regex(HEX_COLOR_LOOSE, 'color must be #RGB or #RRGGBB')
  .transform((value) => normalizeHexColor(value));

const DraftBase = {
  name: z.string().max(60).optional(),
  x: z.number().finite().min(-100000).max(100000),
  y: z.number().finite().min(-100000).max(100000),
  width: z.number().finite().min(1).max(100000),
  height: z.number().finite().min(1).max(100000),
  rotation: z.number().finite().min(-360).max(360).optional(),
  opacity: z.number().finite().min(0).max(1).optional(),
};

export const DraftTextLayerSchema = z
  .object({
    ...DraftBase,
    type: z.literal('text'),
    text: z.string().min(1).max(600),
    fontSize: z.number().finite().min(6).max(400),
    fontWeight: FontWeightSchema.optional(),
    color: LooseColorSchema.optional(),
    fontFamily: z.string().max(40).optional(),
    textAlign: z.enum(TEXT_ALIGNS).optional(),
    lineHeight: z.number().finite().min(0.8).max(2.5).optional(),
    letterSpacing: z.number().finite().min(0).max(20).optional(),
  })
  .strict();

export const DraftShapeLayerSchema = z
  .object({
    ...DraftBase,
    type: z.literal('shape'),
    shape: z.enum(SHAPE_KINDS),
    fill: z.union([LooseColorSchema, z.literal('transparent')]).optional(),
    stroke: z.union([LooseColorSchema, z.literal('transparent')]).optional(),
    strokeWidth: z.number().finite().min(0).max(40).optional(),
    cornerRadius: z.number().finite().min(0).max(400).optional(),
  })
  .strict();

export const DraftImageLayerSchema = z
  .object({
    ...DraftBase,
    type: z.literal('image'),
  })
  .strict();

export const DraftLayerSchema = z.discriminatedUnion('type', [
  DraftTextLayerSchema,
  DraftShapeLayerSchema,
  DraftImageLayerSchema,
]);

export const LayoutDraftSchema = z
  .object({
    title: z.string().max(80).optional(),
    background: LooseColorSchema.optional(),
    layers: z.array(DraftLayerSchema).min(1).max(40),
  })
  .strict();

export type DraftTextLayer = z.infer<typeof DraftTextLayerSchema>;
export type DraftShapeLayer = z.infer<typeof DraftShapeLayerSchema>;
export type DraftImageLayer = z.infer<typeof DraftImageLayerSchema>;
export type DraftLayer = z.infer<typeof DraftLayerSchema>;
export type LayoutDraft = z.infer<typeof LayoutDraftSchema>;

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
