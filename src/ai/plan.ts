import {
  addLayer,
  applyLayerPatch,
  clamp,
  findLayer,
  removeLayers,
  round2,
  sanitizeCrop,
  setArtboard,
  type LayerPatch,
} from '../domain/documentOps';
import { artboardForRatio } from '../domain/defaults';
import { nowIso, uid } from '../domain/ids';
import { isKnownFontFamily } from '../fonts/catalog';
import {
  formatZodIssues,
  normalizeHexColor,
  type BrandKit,
  type DesignDocument,
  type FontKey,
  type Layer,
  type ShapeKind,
  type TextAlign,
} from '../domain/schema';
import { AiError } from './gemini';
import {
  AiCampaignPlanSchema,
  AiEditPlanSchema,
  AiGenerationPlanSchema,
  CritiquePlanSchema,
  type AiCampaignImageLayer,
  type AiCampaignPage,
  type AiCampaignPlan,
  type AiDraft,
  type AiEditPlan,
  type AiGenerationPlan,
  type AiImageLayer,
  type AiLayer,
  type AiLayerPatch,
  type AiOperation,
  type CritiquePlan,
} from './planSchema';

/* ------------------------------------------------------------------ */
/* JSON extraction + schema validation                                  */
/* ------------------------------------------------------------------ */

/** Pull a JSON object out of a model reply (tolerates ```json fences and prose around it). */
export function extractJsonObject(raw: string): unknown {
  let text = raw.trim();
  const fence = /^```(?:json)?\s*([\s\S]*?)```$/i.exec(text);
  if (fence) text = fence[1].trim();
  if (!text.startsWith('{')) {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) text = text.slice(start, end + 1);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new AiError('schema', 'AI 응답을 해석하지 못했어요. 다시 시도해 주세요.');
  }
}

export function parseGenerationPlan(raw: string | unknown): AiGenerationPlan {
  const value = typeof raw === 'string' ? extractJsonObject(raw) : raw;
  const result = AiGenerationPlanSchema.safeParse(value);
  if (!result.success) {
    throw new AiError('schema', `AI 응답 형식이 맞지 않아요: ${formatZodIssues(result.error)}`);
  }
  return result.data;
}

export function parseCampaignPlan(raw: string | unknown): AiCampaignPlan {
  const value = typeof raw === 'string' ? extractJsonObject(raw) : raw;
  const result = AiCampaignPlanSchema.safeParse(value);
  if (!result.success) {
    throw new AiError('schema', `AI 캠페인 응답 형식이 맞지 않아요: ${formatZodIssues(result.error)}`);
  }
  return result.data;
}

export function parseEditPlan(raw: string | unknown): AiEditPlan {
  const value = typeof raw === 'string' ? extractJsonObject(raw) : raw;
  const result = AiEditPlanSchema.safeParse(value);
  if (!result.success) {
    throw new AiError('schema', `AI 응답 형식이 맞지 않아요: ${formatZodIssues(result.error)}`);
  }
  return result.data;
}

/** REV07 — parse the optional post-render design critique / refinement plan. */
export function parseCritiquePlan(raw: string | unknown): CritiquePlan {
  const value = typeof raw === 'string' ? extractJsonObject(raw) : raw;
  const result = CritiquePlanSchema.safeParse(value);
  if (!result.success) {
    throw new AiError('schema', `AI 비평 응답 형식이 맞지 않아요: ${formatZodIssues(result.error)}`);
  }
  return result.data;
}

/* ------------------------------------------------------------------ */
/* Font / text helpers                                                  */
/* ------------------------------------------------------------------ */

const FONT_ALIASES: Record<string, FontKey> = {
  'noto sans': 'Noto Sans KR',
  'noto sans kr': 'Noto Sans KR',
  'noto sans cjk kr': 'Noto Sans KR',
  'noto sans cjk': 'Noto Sans KR',
  'noto serif': 'Noto Serif KR',
  'noto serif kr': 'Noto Serif KR',
  'noto serif cjk kr': 'Noto Serif KR',
  pretendard: 'Pretendard',
  georgia: 'Georgia',
  arial: 'Arial',
  helvetica: 'Arial',
  inter: 'Pretendard',
  'sans-serif': 'Noto Sans KR',
  sans: 'Noto Sans KR',
  serif: 'Noto Serif KR',
  'gowun batang': 'Gowun Batang',
  batang: 'Gowun Batang',
  'black han sans': 'Black Han Sans',
  blackhan: 'Black Han Sans',
  'nanum pen script': 'Nanum Pen Script',
  'nanum pen': 'Nanum Pen Script',
  handwriting: 'Nanum Pen Script',
  script: 'Nanum Pen Script',
  'playfair display': 'Playfair Display',
  playfair: 'Playfair Display',
  'bebas neue': 'Bebas Neue',
  bebas: 'Bebas Neue',
  'space grotesk': 'Space Grotesk',
  grotesk: 'Space Grotesk',
};

export function resolveFontKey(candidate: string | undefined, fallback: FontKey): FontKey {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (isKnownFontFamily(trimmed)) return trimmed;
  const alias = FONT_ALIASES[trimmed.toLowerCase()];
  return alias ?? fallback;
}

export function cleanText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, 600);
}

/* ------------------------------------------------------------------ */
/* AI layer → document layer conversion                                 */
/* ------------------------------------------------------------------ */

export interface LayerConversionOptions {
  /** asset ids for generated image layers, keyed by request key */
  generated?: Map<string, string>;
  keyForLayer: (layerIndex: number, layer: AiLayer) => string;
  referenceAssetId: string | null;
  brandKit?: BrandKit | null;
}

const DEFAULT_ACCENT = '#6B4CD6';
const DEFAULT_DARK = '#1D192B';

function clampBox(item: { x: number; y: number; width: number; height: number }, aw: number, ah: number) {
  const width = round2(clamp(Math.min(item.width, aw), 1, aw));
  const height = round2(clamp(Math.min(item.height, ah), 1, ah));
  const x = round2(clamp(item.x, 0, Math.max(0, aw - width)));
  const y = round2(clamp(item.y, 0, Math.max(0, ah - height)));
  return { x, y, width, height };
}

function dashLabel(index: number, type: 'text' | 'shape' | 'image'): string {
  if (type === 'text') return index === 0 ? '텍스트' : `텍스트 ${index + 1}`;
  if (type === 'image') return index === 0 ? '이미지' : `이미지 ${index + 1}`;
  return index === 0 ? '도형' : `도형 ${index + 1}`;
}

/**
 * Convert a validated AI layer into a strict document layer.
 * - geometry is clamped inside the artboard
 * - fonts/colors are allow-listed
 * - image layers WITHOUT an actual asset are dropped (never create an empty
 *   image slot from AI output)
 */
export function aiLayerToDocLayer(
  item: AiLayer,
  index: number,
  artboard: { width: number; height: number },
  opts: LayerConversionOptions,
): Layer | null {
  const aw = artboard.width;
  const ah = artboard.height;
  const box = clampBox(item, aw, ah);
  const base = {
    id: uid('l'),
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    rotation: round2(clamp(item.rotation ?? 0, -360, 360)),
    opacity: clamp(item.opacity ?? 1, 0, 1),
    locked: false,
    visible: true,
    groupId: null,
  };
  const headingFont: FontKey = opts.brandKit?.fonts.heading ?? 'Noto Sans KR';
  const bodyFont: FontKey = opts.brandKit?.fonts.body ?? 'Noto Sans KR';
  const accent = opts.brandKit?.colors[0] ?? DEFAULT_ACCENT;
  const dark = opts.brandKit?.colors[1] ?? DEFAULT_DARK;

  if (item.type === 'text') {
    const text = cleanText(item.text);
    if (!text) return null;
    return {
      ...base,
      type: 'text',
      name: (item.name?.trim() || dashLabel(index, 'text')).slice(0, 80),
      text,
      fontFamily: resolveFontKey(item.fontFamily, index === 0 ? headingFont : bodyFont),
      fontSize: round2(clamp(item.fontSize, 6, 400)),
      fontWeight: item.fontWeight ?? 700,
      color: item.color ? (normalizeHexColor(item.color) ?? dark) : index === 0 ? dark : '#544E68',
      textAlign: (item.textAlign ?? 'left') as TextAlign,
      lineHeight: round2(clamp(item.lineHeight ?? 1.2, 0.8, 2.5)),
      letterSpacing: round2(clamp(item.letterSpacing ?? 0, 0, 20)),
    };
  }

  if (item.type === 'shape') {
    const fill = item.fill === 'transparent' ? 'transparent' : normalizeHexColor(item.fill ?? accent) ?? accent;
    const stroke = item.stroke === 'transparent' ? 'transparent' : normalizeHexColor(item.stroke ?? 'transparent') ?? 'transparent';
    const fallbackName = item.shape === 'ellipse' ? '원' : item.shape === 'triangle' ? '삼각형' : '사각형';
    return {
      ...base,
      type: 'shape',
      name: (item.name?.trim() || fallbackName).slice(0, 80),
      shape: item.shape as ShapeKind,
      fill,
      stroke,
      strokeWidth: round2(clamp(item.strokeWidth ?? 0, 0, 40)),
      cornerRadius: round2(clamp(item.cornerRadius ?? 0, 0, 400)),
    };
  }

  // image layer — must reference a real asset (generated or attached reference)
  const source = item.source ?? 'generate';
  const assetId =
    source === 'reference' ? opts.referenceAssetId : (opts.generated?.get(opts.keyForLayer(index, item)) ?? null);
  if (!assetId) return null;
  return {
    ...base,
    type: 'image',
    name: (item.name?.trim() || dashLabel(index, 'image')).slice(0, 80),
    assetId,
    crop: { x: 0, y: 0, w: 1, h: 1 },
  };
}

export function draftToDocLayers(
  draft: AiDraft,
  artboard: { width: number; height: number },
  opts: {
    generated?: Map<string, string>;
    referenceAssetId: string | null;
    brandKit?: BrandKit | null;
  },
): Layer[] {
  const layers: Layer[] = [];
  draft.layers.forEach((item, index) => {
    const layer = aiLayerToDocLayer(item, layers.length, artboard, {
      generated: opts.generated,
      keyForLayer: (i) => `d${i}`,
      referenceAssetId: opts.referenceAssetId,
      brandKit: opts.brandKit,
    });
    if (layer) layers.push(layer);
    void index;
  });
  return layers;
}

/* ------------------------------------------------------------------ */
/* Image request planning                                               */
/* ------------------------------------------------------------------ */

export interface ImageRequest {
  key: string;
  prompt: string;
  style?: AiImageLayer['style'];
  aspectRatio: string;
  name: string;
  width: number;
  height: number;
  asBackground: boolean;
}

const BG_ASPECT_RATIOS = ['1:1', '4:5', '3:4', '16:9', '9:16', '4:3', '3:2', '2:3'];

export function aspectRatioForBox(width: number, height: number, supported: readonly string[] = BG_ASPECT_RATIOS): string {
  const target = Math.log(Math.max(0.01, width) / Math.max(0.01, height));
  let best = supported[0];
  let bestDiff = Infinity;
  for (const preset of supported) {
    const [w, h] = preset.split(':').map(Number);
    const diff = Math.abs(Math.log(w / h) - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = preset;
    }
  }
  return best;
}

function isFullBleed(layer: { x: number; y: number; width: number; height: number }, aw: number, ah: number): boolean {
  return layer.width >= aw * 0.92 && layer.height >= ah * 0.92;
}

export function collectDraftImageRequests(
  draft: AiDraft,
  artboard: { width: number; height: number },
): ImageRequest[] {
  const reqs: ImageRequest[] = [];
  draft.layers.forEach((layer, index) => {
    if (layer.type !== 'image') return;
    if ((layer.source ?? 'generate') !== 'generate') return;
    const prompt = (layer.prompt ?? '').trim();
    if (!prompt) return;
    reqs.push({
      key: `d${index}`,
      prompt,
      style: layer.style,
      aspectRatio: aspectRatioForBox(layer.width, layer.height),
      name: layer.name?.trim() || 'AI 이미지',
      width: layer.width,
      height: layer.height,
      asBackground: isFullBleed(layer, artboard.width, artboard.height),
    });
  });
  return reqs;
}

export function collectEditImageRequests(ops: AiOperation[], doc: DesignDocument): ImageRequest[] {
  const reqs: ImageRequest[] = [];
  const aw = doc.artboard.width;
  const ah = doc.artboard.height;
  ops.forEach((op, index) => {
    if (op.op === 'add_layer' && op.layer.type === 'image' && (op.layer.source ?? 'generate') === 'generate') {
      const prompt = (op.layer.prompt ?? '').trim();
      if (!prompt) return;
      reqs.push({
        key: `op:${index}`,
        prompt,
        style: op.layer.style,
        aspectRatio: aspectRatioForBox(op.layer.width, op.layer.height),
        name: op.layer.name?.trim() || 'AI 이미지',
        width: op.layer.width,
        height: op.layer.height,
        asBackground: isFullBleed(op.layer, aw, ah),
      });
    }
    if (op.op === 'regenerate_image') {
      const target = findLayer(doc, op.id);
      const width = target?.width ?? aw;
      const height = target?.height ?? ah;
      reqs.push({
        key: `op:${index}`,
        prompt: op.prompt,
        style: 'photo',
        aspectRatio: aspectRatioForBox(width, height),
        name: target?.name ?? 'AI 이미지',
        width,
        height,
        asBackground: isFullBleed({ x: 0, y: 0, width, height }, aw, ah),
      });
    }
  });
  return reqs;
}

/* ------------------------------------------------------------------ */
/* Applying an edit plan to the current document                        */
/* ------------------------------------------------------------------ */

export interface EditApplyOptions {
  generatedImages: Map<string, string>;
  referenceAssetId: string | null;
  brandKit?: BrandKit | null;
  /** REV07 — resolved library assets (assetKey → record id + intrinsic size) for `use_library_asset` ops. */
  libraryAssets?: Map<string, { id: string; width: number; height: number; name?: string }>;
}

export interface EditApplyResult {
  doc: DesignDocument;
  applied: number;
  skipped: number;
  changedLayerIds: string[];
  touched: Array<{ op: string; detail: string }>;
}

function normalizeColorOrUndefined(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (value === 'transparent') return 'transparent';
  return normalizeHexColor(value) ?? undefined;
}

function buildPatch(layer: Layer, p: AiLayerPatch): LayerPatch {
  const patch: Record<string, unknown> = {};
  const copy = <K extends keyof AiLayerPatch>(key: K) => {
    if (p[key] !== undefined) patch[key as string] = p[key];
  };
  (['name', 'x', 'y', 'width', 'height', 'rotation', 'opacity', 'visible'] as Array<keyof AiLayerPatch>).forEach(copy);

  if (layer.type === 'text') {
    if (p.text !== undefined) patch.text = cleanText(p.text);
    if (p.fontFamily !== undefined) patch.fontFamily = resolveFontKey(p.fontFamily, layer.fontFamily);
    (['fontSize', 'fontWeight', 'textAlign', 'lineHeight', 'letterSpacing'] as Array<keyof AiLayerPatch>).forEach(copy);
    if (p.color !== undefined) {
      const color = normalizeHexColor(p.color);
      if (color) patch.color = color;
    }
  } else if (layer.type === 'shape') {
    (['shape', 'strokeWidth', 'cornerRadius'] as Array<keyof AiLayerPatch>).forEach(copy);
    const fill = normalizeColorOrUndefined(p.fill);
    if (fill !== undefined) patch.fill = fill;
    const stroke = normalizeColorOrUndefined(p.stroke);
    if (stroke !== undefined) patch.stroke = stroke;
  } else {
    // image layers: only geometry / crop / name / opacity via patch; pixels stay until regenerated
    if (p.crop) {
      patch.crop = sanitizeCrop(p.crop);
    }
  }
  return patch as LayerPatch;
}

function insertLayerAt(doc: DesignDocument, layer: Layer, index?: number): boolean {
  if (doc.layers.length >= 200) return false;
  if (typeof index === 'number' && index >= 0 && index < doc.layers.length) {
    doc.layers.splice(Math.floor(index), 0, layer);
    return true;
  }
  return addLayer(doc, layer);
}

/**
 * Apply an AiEditPlan (scope "patch") to a clone of the current document.
 * Untouched layers keep every property (including manual edits). Locked
 * layers are left alone. Returns a new document; the input is never mutated.
 */
export function applyEditPlan(current: DesignDocument, plan: AiEditPlan, opts: EditApplyOptions): EditApplyResult {
  const doc = structuredClone(current);
  const ops = plan.operations ?? [];
  let applied = 0;
  let skipped = 0;
  const changed = new Set<string>();
  const touched: Array<{ op: string; detail: string }> = [];

  ops.forEach((op, index) => {
    if (op.op === 'update_layer') {
      const layer = findLayer(doc, op.id);
      if (!layer || layer.locked) {
        skipped += 1;
        return;
      }
      const patch = buildPatch(layer, op.patch);
      if (!Object.keys(patch).length) {
        skipped += 1;
        return;
      }
      applyLayerPatch(doc, op.id, patch);
      applied += 1;
      changed.add(op.id);
      touched.push({ op: 'update', detail: `${layer.name}` });
      return;
    }

    if (op.op === 'add_layer') {
      const layer = aiLayerToDocLayer(op.layer, doc.layers.length, doc.artboard, {
        generated: opts.generatedImages,
        keyForLayer: () => `op:${index}`,
        referenceAssetId: opts.referenceAssetId,
        brandKit: opts.brandKit,
      });
      if (!layer || !insertLayerAt(doc, layer, op.index)) {
        skipped += 1;
        return;
      }
      applied += 1;
      changed.add(layer.id);
      touched.push({ op: 'add', detail: layer.name });
      return;
    }

    if (op.op === 'remove_layer') {
      const layer = findLayer(doc, op.id);
      if (!layer || layer.locked) {
        skipped += 1;
        return;
      }
      removeLayers(doc, [op.id]);
      applied += 1;
      changed.add(op.id);
      touched.push({ op: 'remove', detail: layer.name });
      return;
    }

    if (op.op === 'set_background') {
      const color = normalizeHexColor(op.background);
      if (!color) {
        skipped += 1;
        return;
      }
      doc.artboard.background = color;
      applied += 1;
      touched.push({ op: 'background', detail: color });
      return;
    }

    if (op.op === 'set_artboard') {
      const size = op.ratio ? artboardForRatio(op.ratio) : null;
      const width = op.width ?? size?.width;
      const height = op.height ?? size?.height;
      if (!width || !height) {
        skipped += 1;
        return;
      }
      setArtboard(doc, { width, height });
      applied += 1;
      touched.push({ op: 'artboard', detail: `${doc.artboard.width}×${doc.artboard.height}` });
      return;
    }

    if (op.op === 'regenerate_image') {
      const layer = findLayer(doc, op.id);
      const assetId = opts.generatedImages.get(`op:${index}`);
      if (!layer || layer.type !== 'image' || layer.locked || !assetId) {
        skipped += 1;
        return;
      }
      layer.assetId = assetId;
      layer.crop = { x: 0, y: 0, w: 1, h: 1 };
      applied += 1;
      changed.add(layer.id);
      touched.push({ op: 'image', detail: layer.name });
      return;
    }

    if (op.op === 'use_reference_image') {
      const layer = findLayer(doc, op.id);
      if (!layer || layer.type !== 'image' || layer.locked || !opts.referenceAssetId) {
        skipped += 1;
        return;
      }
      layer.assetId = opts.referenceAssetId;
      layer.crop = { x: 0, y: 0, w: 1, h: 1 };
      applied += 1;
      changed.add(layer.id);
      touched.push({ op: 'reference', detail: layer.name });
      return;
    }

    if (op.op === 'use_library_asset') {
      const asset = opts.libraryAssets?.get(op.assetKey);
      if (!asset) {
        skipped += 1;
        return;
      }
      if (op.id) {
        const layer = findLayer(doc, op.id);
        if (!layer || layer.type !== 'image' || layer.locked) {
          skipped += 1;
          return;
        }
        layer.assetId = asset.id;
        layer.crop = { x: 0, y: 0, w: 1, h: 1 };
        applied += 1;
        changed.add(layer.id);
        touched.push({ op: 'library_asset', detail: `${layer.name} ← ${op.assetKey}` });
        return;
      }
      if (doc.layers.length >= 200 || op.width === undefined || op.height === undefined) {
        skipped += 1;
        return;
      }
      const box = clampBox({ x: op.x ?? 0, y: op.y ?? 0, width: op.width, height: op.height }, doc.artboard.width, doc.artboard.height);
      const layer: Layer = {
        id: uid('l'),
        type: 'image',
        name: (op.name?.trim() || asset.name || `라이브러리 · ${op.assetKey}`).slice(0, 80),
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        groupId: null,
        assetId: asset.id,
        crop: { x: 0, y: 0, w: 1, h: 1 },
      };
      if (!insertLayerAt(doc, layer)) {
        skipped += 1;
        return;
      }
      applied += 1;
      changed.add(layer.id);
      touched.push({ op: 'library_add', detail: layer.name });
      return;
    }
  });

  return { doc, applied, skipped, changedLayerIds: [...changed], touched };
}

/** Build a fresh document from a draft (used for both generation and full-scope edits). */
export function buildDocFromDraft(
  draft: AiDraft,
  artboard: { width: number; height: number },
  opts: {
    name: string;
    background?: string;
    generated?: Map<string, string>;
    referenceAssetId: string | null;
    brandKit?: BrandKit | null;
  },
): DesignDocument {
  const now = nowIso();
  const layers = draftToDocLayers(draft, artboard, opts);
  const artboardSpec = {
    width: Math.round(artboard.width),
    height: Math.round(artboard.height),
    background: (opts.background ? normalizeHexColor(opts.background) : null) ?? '#FAFAFD',
  };
  return {
    schemaVersion: 2,
    id: uid('proj'),
    name: opts.name.slice(0, 120),
    createdAt: now,
    updatedAt: now,
    artboard: artboardSpec,
    layers,
    pages: [{ id: uid('pg'), name: '페이지 1', artboard: { ...artboardSpec }, layers: structuredClone(layers) }],
    activePageIndex: 0,
    brandKitId: null,
  };
}


/* ------------------------------------------------------------------ */
/* REV06 campaign plan → editable multi-page pages                     */
/* ------------------------------------------------------------------ */

export interface CampaignConversionOptions {
  /** generated asset id per shared assetKey */
  assetIds: Map<string, string>;
  /** measured pixel size of each generated asset (for aspect-correct crops) */
  assetSizes: Map<string, { width: number; height: number }>;
  brandKit?: BrandKit | null;
}

export interface CampaignPageConversion {
  layers: Layer[];
  /** shared assetKeys referenced by the page that were unavailable (failed generation / dropped) */
  missingAssets: string[];
}

function campaignCropFor(
  item: AiCampaignImageLayer,
  box: { width: number; height: number },
  assetSize: { width: number; height: number } | undefined,
): { x: number; y: number; w: number; h: number } {
  const zoom = clamp(item.zoom ?? 1, 1, 2.5);
  const focus = item.focus ?? { x: 0.5, y: 0.5 };
  if (!assetSize || !assetSize.width || !assetSize.height) {
    // unknown source size: keep the full image; caller only has this when asset metadata is missing
    return { x: 0, y: 0, w: 1, h: 1 };
  }
  const sourceAspect = assetSize.width / assetSize.height;
  const boxAspect = box.width / box.height;
  let w: number;
  let h: number;
  if (sourceAspect > boxAspect) {
    // source is wider than the box → crop left/right
    h = 1 / zoom;
    w = h * (boxAspect / sourceAspect);
  } else {
    // source is taller than the box → crop top/bottom
    w = 1 / zoom;
    h = w * (sourceAspect / boxAspect);
  }
  w = clamp(w, 0.02, 1);
  h = clamp(h, 0.02, 1);
  const x = clamp(focus.x - w / 2, 0, Math.max(0, 1 - w));
  const y = clamp(focus.y - h / 2, 0, Math.max(0, 1 - h));
  return { x: round2(x), y: round2(y), w: round2(w), h: round2(h) };
}

/** One validated campaign layer (text | shape | shared-asset image) → strict document layer. */
export function campaignLayerToDocLayer(
  item: AiLayer | AiCampaignImageLayer,
  index: number,
  artboard: { width: number; height: number },
  opts: CampaignConversionOptions,
  missingAssets: string[],
): Layer | null {
  if (item.type !== 'image') {
    // text / shape share the exact conversion (allowed fonts, normalized hex, clamped box)
    return aiLayerToDocLayer(item as AiLayer, index, artboard, {
      keyForLayer: () => '',
      referenceAssetId: null,
      brandKit: opts.brandKit ?? null,
    });
  }
  const image = item as AiCampaignImageLayer;
  const assetId = opts.assetIds.get(image.assetKey);
  if (!assetId) {
    if (!missingAssets.includes(image.assetKey)) missingAssets.push(image.assetKey);
    return null;
  }
  const box = clampBox(image, artboard.width, artboard.height);
  const crop = campaignCropFor(image, box, opts.assetSizes.get(image.assetKey));
  return {
    id: uid('l'),
    type: 'image',
    name: (image.name?.trim() || `공용 이미지 · ${image.assetKey}`).slice(0, 80),
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    rotation: round2(clamp(image.rotation ?? 0, -360, 360)),
    opacity: clamp(image.opacity ?? 1, 0, 1),
    locked: false,
    visible: true,
    groupId: null,
    assetId,
    crop,
  };
}

/** Convert a campaign page into strict editable layers (image layers referencing failed assets are dropped safely). */
export function campaignPageToDocLayers(
  page: AiCampaignPage,
  artboard: { width: number; height: number },
  opts: CampaignConversionOptions,
): CampaignPageConversion {
  const layers: Layer[] = [];
  const missingAssets: string[] = [];
  for (const item of page.layers) {
    const layer = campaignLayerToDocLayer(item, layers.length, artboard, opts, missingAssets);
    if (layer) layers.push(layer);
  }
  return { layers, missingAssets };
}

/**
 * Adapt a raw page layout (model wrote it for one ratio) to another artboard
 * by proportional reflow. Used only when the model omitted a requested ratio
 * or returned an unusable page — shared asset references, focus and zoom are
 * preserved so crops are recomputed for the target ratio.
 */
export function reflowCampaignPage(
  page: AiCampaignPage,
  from: { width: number; height: number },
  to: { width: number; height: number },
  ratioKey: AiCampaignPage['ratio'],
  name?: string,
): AiCampaignPage {
  const sx = to.width / from.width;
  const sy = to.height / from.height;
  const sMin = Math.min(sx, sy);
  const layers = page.layers.map((item) => {
    const box = clampBox({ x: item.x * sx, y: item.y * sy, width: item.width * sx, height: item.height * sy }, to.width, to.height);
    if (item.type === 'text') {
      return { ...item, ...box, fontSize: Math.round(clamp(item.fontSize * sMin, 6, 400) * 100) / 100 };
    }
    if (item.type === 'shape') {
      return { ...item, ...box, cornerRadius: Math.round(clamp((item.cornerRadius ?? 0) * sMin, 0, 400) * 100) / 100 };
    }
    // image layers: keep focus/zoom so the new box aspect produces a fresh, un-stretched crop
    return { ...item, ...box };
  });
  return { ...page, ratio: ratioKey, name: name ?? page.name, layers };
}
