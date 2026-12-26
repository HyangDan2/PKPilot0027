import { nowIso, uid } from './ids';
import { isKnownFontFamily } from '../fonts/catalog';
import {
  ARTBOARD_MAX,
  ARTBOARD_MIN,
  MAX_LAYERS,
  MAX_TEXT_LENGTH,
  type AssetRecord,
  type BrandKit,
  type Crop,
  type DesignDocument,
  type FontKey,
  type ImageLayer,
  type Layer,
  type ShapeLayer,
  type ShapeKind,
  type TextAlign,
  type TextLayer,
} from './schema';

export type LayerPatch = Partial<Omit<TextLayer, 'type' | 'id'>> &
  Partial<Omit<ShapeLayer, 'type' | 'id'>> &
  Partial<Omit<ImageLayer, 'type' | 'id'>>;

export type AlignKind = 'left' | 'centerX' | 'right' | 'top' | 'middle' | 'bottom';
export type ReorderKind = 'up' | 'down' | 'front' | 'back';

export const DEFAULT_CROP: Crop = { x: 0, y: 0, w: 1, h: 1 };

export function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

export function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function normalizeAngle(angle: number): number {
  let a = angle % 360;
  if (a > 180) a -= 360;
  if (a <= -180) a += 360;
  return round2(a);
}

export function cloneDoc(doc: DesignDocument): DesignDocument {
  return structuredClone(doc);
}

export function touchDoc(doc: DesignDocument): DesignDocument {
  doc.updatedAt = nowIso();
  return doc;
}

export function findLayer(doc: DesignDocument, id: string): Layer | undefined {
  return doc.layers.find((l) => l.id === id);
}

export function nextLayerName(doc: DesignDocument, base: string): string {
  const used = new Set(doc.layers.map((l) => l.name));
  if (!used.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base} ${i}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${base} ${Date.now().toString(36)}`;
}

export function sanitizeCrop(crop: Partial<Crop> | undefined): Crop {
  const x = clamp(Number(crop?.x ?? 0), 0, 0.98);
  const y = clamp(Number(crop?.y ?? 0), 0, 0.98);
  const w = clamp(Number(crop?.w ?? 1), 0.02, 1 - x);
  const h = clamp(Number(crop?.h ?? 1), 0.02, 1 - y);
  return {
    x: round2(x * 1000) / 1000,
    y: round2(y * 1000) / 1000,
    w: Math.max(0.02, round2(w * 1000) / 1000),
    h: Math.max(0.02, round2(h * 1000) / 1000),
  };
}

/** Apply a sanitised patch to one layer in place. Returns the layer or undefined. */
export function applyLayerPatch(doc: DesignDocument, id: string, patch: LayerPatch): Layer | undefined {
  const layer = findLayer(doc, id);
  if (!layer) return undefined;
  const p = patch as Record<string, unknown>;

  if (typeof p.x === 'number' && Number.isFinite(p.x)) layer.x = round2(clamp(p.x, -20000, 20000));
  if (typeof p.y === 'number' && Number.isFinite(p.y)) layer.y = round2(clamp(p.y, -20000, 20000));
  if (typeof p.width === 'number' && Number.isFinite(p.width)) layer.width = round2(clamp(p.width, 1, 20000));
  if (typeof p.height === 'number' && Number.isFinite(p.height)) layer.height = round2(clamp(p.height, 1, 20000));
  if (typeof p.rotation === 'number' && Number.isFinite(p.rotation)) layer.rotation = normalizeAngle(p.rotation);
  if (typeof p.opacity === 'number' && Number.isFinite(p.opacity)) layer.opacity = clamp(p.opacity, 0, 1);
  if (typeof p.locked === 'boolean') layer.locked = p.locked;
  if (typeof p.visible === 'boolean') layer.visible = p.visible;
  if (p.groupId === null || typeof p.groupId === 'string') layer.groupId = p.groupId as string | null;
  if (typeof p.name === 'string') {
    const name = p.name.trim().slice(0, 80);
    if (name) layer.name = name;
  }

  if (layer.type === 'text') {
    if (typeof p.text === 'string') layer.text = p.text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, MAX_TEXT_LENGTH);
    if (typeof p.fontFamily === 'string' && isKnownFontFamily(p.fontFamily)) {
      layer.fontFamily = p.fontFamily as FontKey;
    }
    if (typeof p.fontSize === 'number' && Number.isFinite(p.fontSize)) layer.fontSize = round2(clamp(p.fontSize, 4, 600));
    if (typeof p.fontWeight === 'number') {
      const fw = p.fontWeight;
      const allowed = [400, 500, 600, 700, 800, 900];
      const nearest = allowed.reduce((a, b) => (Math.abs(b - fw) < Math.abs(a - fw) ? b : a), 400);
      layer.fontWeight = nearest as TextLayer['fontWeight'];
    }
    if (typeof p.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.color)) layer.color = p.color.toUpperCase();
    if (typeof p.textAlign === 'string' && ['left', 'center', 'right'].includes(p.textAlign)) {
      layer.textAlign = p.textAlign as TextAlign;
    }
    if (typeof p.lineHeight === 'number' && Number.isFinite(p.lineHeight)) layer.lineHeight = round2(clamp(p.lineHeight, 0.7, 3));
    if (typeof p.letterSpacing === 'number' && Number.isFinite(p.letterSpacing)) {
      layer.letterSpacing = round2(clamp(p.letterSpacing, 0, 40));
    }
  }

  if (layer.type === 'shape') {
    if (typeof p.shape === 'string' && ['rect', 'ellipse', 'triangle'].includes(p.shape)) layer.shape = p.shape as ShapeKind;
    if (typeof p.fill === 'string' && (p.fill === 'transparent' || /^#[0-9a-fA-F]{6}$/.test(p.fill))) {
      layer.fill = p.fill === 'transparent' ? 'transparent' : p.fill.toUpperCase();
    }
    if (typeof p.stroke === 'string' && (p.stroke === 'transparent' || /^#[0-9a-fA-F]{6}$/.test(p.stroke))) {
      layer.stroke = p.stroke === 'transparent' ? 'transparent' : p.stroke.toUpperCase();
    }
    if (typeof p.strokeWidth === 'number' && Number.isFinite(p.strokeWidth)) layer.strokeWidth = round2(clamp(p.strokeWidth, 0, 80));
    if (typeof p.cornerRadius === 'number' && Number.isFinite(p.cornerRadius)) {
      layer.cornerRadius = round2(clamp(p.cornerRadius, 0, 1000));
    }
  }

  if (layer.type === 'image') {
    if (p.assetId === null || typeof p.assetId === 'string') layer.assetId = p.assetId as string | null;
    if (p.crop && typeof p.crop === 'object') layer.crop = sanitizeCrop(p.crop as Partial<Crop>);
  }

  return layer;
}

export function setArtboard(doc: DesignDocument, patch: Partial<DesignDocument['artboard']>): void {
  if (typeof patch.width === 'number') doc.artboard.width = Math.round(clamp(patch.width, ARTBOARD_MIN, ARTBOARD_MAX));
  if (typeof patch.height === 'number') doc.artboard.height = Math.round(clamp(patch.height, ARTBOARD_MIN, ARTBOARD_MAX));
  if (typeof patch.background === 'string' && /^#[0-9a-fA-F]{6}$/.test(patch.background)) {
    doc.artboard.background = patch.background.toUpperCase();
  }
}

/* ------------------------------------------------------------------ */
/* Layer factories                                                     */
/* ------------------------------------------------------------------ */

function baseLayer(w: number, h: number) {
  return {
    id: uid('l'),
    x: 0,
    y: 0,
    width: round2(w),
    height: round2(h),
    rotation: 0,
    opacity: 1,
    locked: false,
    visible: true,
    groupId: null,
  };
}

export function createTextLayer(
  doc: DesignDocument,
  opts: { text?: string; name?: string; brand?: BrandKit | null; x?: number; y?: number } = {},
): TextLayer {
  const { width: aw, height: ah } = doc.artboard;
  const unit = Math.min(aw, ah);
  const fontSize = Math.max(8, Math.round(unit * 0.075));
  const w = Math.round(aw * 0.6);
  const h = Math.round(fontSize * 1.3);
  return {
    ...baseLayer(w, h),
    type: 'text',
    name: nextLayerName(doc, opts.name ?? '텍스트'),
    x: round2(opts.x ?? Math.round((aw - w) / 2)),
    y: round2(opts.y ?? Math.round(ah * 0.4)),
    text: opts.text ?? '텍스트를 입력하세요',
    fontFamily: opts.brand?.fonts.body ?? 'Noto Sans KR',
    fontSize,
    fontWeight: 700,
    color: '#1D192B',
    textAlign: 'left',
    lineHeight: 1.25,
    letterSpacing: 0,
  };
}

const SHAPE_LABEL: Record<ShapeKind, string> = { rect: '사각형', ellipse: '원', triangle: '삼각형' };

export function createShapeLayer(
  doc: DesignDocument,
  shape: ShapeKind,
  opts: { brand?: BrandKit | null; x?: number; y?: number } = {},
): ShapeLayer {
  const { width: aw, height: ah } = doc.artboard;
  const unit = Math.min(aw, ah);
  const w = Math.round(unit * (shape === 'triangle' ? 0.3 : 0.36));
  const h = Math.round(unit * (shape === 'triangle' ? 0.28 : 0.24));
  return {
    ...baseLayer(w, h),
    type: 'shape',
    shape,
    name: nextLayerName(doc, SHAPE_LABEL[shape]),
    x: round2(opts.x ?? Math.round((aw - w) / 2)),
    y: round2(opts.y ?? Math.round((ah - h) / 2)),
    fill: opts.brand?.colors[0] ?? '#8B6CE8',
    stroke: 'transparent',
    strokeWidth: 0,
    cornerRadius: shape === 'rect' ? Math.round(unit * 0.02) : 0,
  };
}

export function createImageSlotLayer(
  doc: DesignDocument,
  opts: { name?: string; x?: number; y?: number; assetId?: string | null; width?: number; height?: number } = {},
): ImageLayer {
  const { width: aw, height: ah } = doc.artboard;
  const w = Math.round(opts.width ?? aw * 0.5);
  const h = Math.round(opts.height ?? ah * 0.36);
  return {
    ...baseLayer(w, h),
    type: 'image',
    name: nextLayerName(doc, opts.name ?? '이미지 슬롯'),
    x: round2(opts.x ?? Math.round((aw - w) / 2)),
    y: round2(opts.y ?? Math.round((ah - h) / 2)),
    assetId: opts.assetId ?? null,
    crop: { ...DEFAULT_CROP },
  };
}

/* ------------------------------------------------------------------ */
/* Document operations (pure, return true when the document changed)   */
/* ------------------------------------------------------------------ */

export function addLayer(doc: DesignDocument, layer: Layer): boolean {
  if (doc.layers.length >= MAX_LAYERS) return false;
  doc.layers.push(layer);
  return true;
}

export function removeLayers(doc: DesignDocument, ids: string[]): boolean {
  const set = new Set(ids);
  const before = doc.layers.length;
  doc.layers = doc.layers.filter((l) => !set.has(l.id));
  return doc.layers.length !== before;
}

export function duplicateLayers(doc: DesignDocument, ids: string[]): string[] {
  const originals = doc.layers.filter((l) => ids.includes(l.id));
  if (!originals.length) return [];
  const room = MAX_LAYERS - doc.layers.length;
  if (room <= 0) return [];
  const copies: Layer[] = [];
  const newGroupId = originals.length > 1 ? uid('g') : null;
  for (const layer of originals.slice(0, room)) {
    const copy = structuredClone(layer) as Layer;
    copy.id = uid('l');
    copy.name = `${layer.name} 복사`.slice(0, 80);
    copy.x = round2(layer.x + 24);
    copy.y = round2(layer.y + 24);
    copy.groupId = newGroupId;
    copy.locked = false;
    copies.push(copy);
  }
  const firstIndex = doc.layers.findIndex((l) => l.id === originals[originals.length - 1].id);
  doc.layers.splice(firstIndex + 1, 0, ...copies);
  return copies.map((c) => c.id);
}

export function reorderLayer(doc: DesignDocument, id: string, kind: ReorderKind): boolean {
  const index = doc.layers.findIndex((l) => l.id === id);
  if (index < 0) return false;
  const last = doc.layers.length - 1;
  let target = index;
  if (kind === 'up') target = Math.min(last, index + 1);
  if (kind === 'down') target = Math.max(0, index - 1);
  if (kind === 'front') target = last;
  if (kind === 'back') target = 0;
  if (target === index) return false;
  const [layer] = doc.layers.splice(index, 1);
  doc.layers.splice(target, 0, layer);
  return true;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function boundsOf(layers: Layer[]): Bounds | null {
  if (!layers.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const l of layers) {
    minX = Math.min(minX, l.x);
    minY = Math.min(minY, l.y);
    maxX = Math.max(maxX, l.x + l.width);
    maxY = Math.max(maxY, l.y + l.height);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function alignLayers(doc: DesignDocument, ids: string[], kind: AlignKind): boolean {
  const targets = doc.layers.filter((l) => ids.includes(l.id) && !l.locked);
  if (!targets.length) return false;
  const ref: Bounds =
    targets.length > 1
      ? (boundsOf(targets) as Bounds)
      : { x: 0, y: 0, width: doc.artboard.width, height: doc.artboard.height };
  for (const l of targets) {
    if (kind === 'left') l.x = round2(ref.x);
    if (kind === 'centerX') l.x = round2(ref.x + (ref.width - l.width) / 2);
    if (kind === 'right') l.x = round2(ref.x + ref.width - l.width);
    if (kind === 'top') l.y = round2(ref.y);
    if (kind === 'middle') l.y = round2(ref.y + (ref.height - l.height) / 2);
    if (kind === 'bottom') l.y = round2(ref.y + ref.height - l.height);
  }
  return true;
}

/** All layer ids that belong to the same logical group as `id` (including itself). */
export function groupMemberIds(doc: DesignDocument, id: string): string[] {
  const layer = findLayer(doc, id);
  if (!layer) return [];
  if (!layer.groupId) return [layer.id];
  return doc.layers.filter((l) => l.groupId === layer.groupId).map((l) => l.id);
}

export function groupLayers(doc: DesignDocument, ids: string[]): string | null {
  const targets = doc.layers.filter((l) => ids.includes(l.id));
  if (targets.length < 2) return null;
  const gid = uid('g');
  for (const l of targets) l.groupId = gid;
  return gid;
}

export function ungroupLayers(doc: DesignDocument, ids: string[]): boolean {
  const groups = new Set<string>();
  for (const l of doc.layers) {
    if (ids.includes(l.id) && l.groupId) groups.add(l.groupId);
  }
  if (!groups.size) return false;
  for (const l of doc.layers) {
    if (l.groupId && groups.has(l.groupId)) l.groupId = null;
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* Resize → preserved original + rearranged copy                       */
/* ------------------------------------------------------------------ */

export interface ResizeCopyResult {
  doc: DesignDocument;
  scale: number;
  offsetX: number;
  offsetY: number;
}

/**
 * Return a copy of the document scaled uniformly for rendering (canvas zoom /
 * export resolution). Used instead of a scaled canvas transform so text glyphs
 * are always rasterised at their target pixel size (crisp anti-aliasing in
 * every browser, including software-rendered headless Chromium).
 */
export function scaleDocumentForRender(doc: DesignDocument, scale: number): DesignDocument {
  if (Math.abs(scale - 1) < 1e-6) return cloneDoc(doc);
  const out = cloneDoc(doc);
  const s = scale;
  out.artboard.width = Math.max(1, Math.round(doc.artboard.width * s));
  out.artboard.height = Math.max(1, Math.round(doc.artboard.height * s));
  for (const layer of out.layers) {
    layer.x = round2(layer.x * s);
    layer.y = round2(layer.y * s);
    layer.width = Math.max(1, round2(layer.width * s));
    layer.height = Math.max(1, round2(layer.height * s));
    if (layer.type === 'text') {
      layer.fontSize = Math.max(1, round2(layer.fontSize * s));
      layer.letterSpacing = round2(layer.letterSpacing * s);
    } else if (layer.type === 'shape') {
      layer.strokeWidth = round2(layer.strokeWidth * s);
      layer.cornerRadius = round2(layer.cornerRadius * s);
    }
  }
  return out;
}

/**
 * Build a new document at `width`×`height`. The source document stays
 * untouched. Layers are scaled uniformly (contain) and centred — nothing is
 * stretched, so text and imagery keep their proportions.
 */
export function resizeCopy(
  source: DesignDocument,
  width: number,
  height: number,
  opts: { name?: string; brand?: BrandKit | null } = {},
): ResizeCopyResult {
  const aw = Math.round(clamp(width, ARTBOARD_MIN, ARTBOARD_MAX));
  const ah = Math.round(clamp(height, ARTBOARD_MIN, ARTBOARD_MAX));
  const src = source.artboard;
  const scale = Math.min(aw / src.width, ah / src.height);
  const offsetX = (aw - src.width * scale) / 2;
  const offsetY = (ah - src.height * scale) / 2;

  const layers: Layer[] = source.layers.map((layer) => {
    const next = structuredClone(layer) as Layer;
    next.id = uid('l');
    next.x = round2(offsetX + layer.x * scale);
    next.y = round2(offsetY + layer.y * scale);
    next.width = round2(Math.max(1, layer.width * scale));
    next.height = round2(Math.max(1, layer.height * scale));
    next.groupId = null;
    if (next.type === 'text') {
      next.fontSize = round2(Math.max(4, next.fontSize * scale));
      next.letterSpacing = round2(next.letterSpacing * scale);
    }
    if (next.type === 'shape') {
      next.strokeWidth = round2(next.strokeWidth * scale);
      next.cornerRadius = round2(next.cornerRadius * scale);
    }
    return next;
  });

  const now = nowIso();
  const doc: DesignDocument = {
    schemaVersion: source.schemaVersion,
    id: uid('proj'),
    name: opts.name ?? `${source.name} (${aw}×${ah})`.slice(0, 120),
    createdAt: now,
    updatedAt: now,
    artboard: { width: aw, height: ah, background: source.artboard.background },
    layers,
    pages: [
      {
        id: uid('pg'),
        name: '페이지 1',
        artboard: { width: aw, height: ah, background: source.artboard.background },
        layers: structuredClone(layers),
      },
    ],
    activePageIndex: 0,
    brandKitId: source.brandKitId,
  };
  return { doc, scale, offsetX, offsetY };
}

/* ------------------------------------------------------------------ */
/* Brand kit helpers                                                   */
/* ------------------------------------------------------------------ */

export function applyBrandKitToArtboard(doc: DesignDocument, kit: BrandKit, colorIndex = 0): boolean {
  const color = kit.colors[colorIndex];
  if (!color) return false;
  doc.artboard.background = color;
  doc.brandKitId = kit.id;
  return true;
}

export function brandLogoLayer(doc: DesignDocument, kit: BrandKit, asset?: AssetRecord): ImageLayer | null {
  if (!kit.logoAssetId) return null;
  const aw = doc.artboard.width;
  const ah = doc.artboard.height;
  const unit = Math.min(aw, ah);
  let w = unit * 0.16;
  let h = unit * 0.16;
  if (asset && asset.width > 0 && asset.height > 0) {
    const ratio = asset.width / asset.height;
    if (ratio >= 1) h = w / ratio;
    else w = h * ratio;
  }
  return {
    ...baseLayer(w, h),
    type: 'image',
    name: nextLayerName(doc, `${kit.name} 로고`),
    x: round2(aw * 0.06),
    y: round2(ah * 0.06),
    assetId: kit.logoAssetId,
    crop: { ...DEFAULT_CROP },
  };
}
