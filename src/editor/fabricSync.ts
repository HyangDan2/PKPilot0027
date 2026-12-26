import {
  Canvas,
  Ellipse,
  FabricImage,
  FabricObject,
  Rect,
  Textbox,
  Triangle,
} from 'fabric';
import { DEFAULT_CROP, normalizeAngle, round2, type LayerPatch } from '../domain/documentOps';
import { fontStack, type AssetRecord, type DesignDocument, type Layer } from '../domain/schema';

export type StudioFabricObject = FabricObject & { layerId?: string };
/** The bundled Korean family name — must match src/styles/fonts.css @font-face exactly. */
export const BUNDLED_FONT_FAMILY = 'Pretendard Variable';

/**
 * Make sure the bundled Pretendard Variable faces (and any extra layer font)
 * covering a text layer's actual characters + weight are loaded and ready
 * before Fabric measures and rasterises text onto the canvas.
 */
export async function ensureCanvasFonts(doc: DesignDocument): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const textLayers = doc.layers.filter((l): l is Extract<Layer, { type: 'text' }> => l.type === 'text' && l.visible);
  const weights = new Set<string>(['400', '500', '600', '700', '800']);
  for (const layer of textLayers) weights.add(String(layer.fontWeight));
  const sample =
    (textLayers.map((l) => l.text).join('') || '가나다라마바사') + ' 가나다라마바사아자차카타파하 ABC abc 123 !?·';
  const jobs: Array<Promise<unknown>> = [];
  for (const weight of weights) {
    jobs.push(document.fonts.load(`${weight} 40px "${BUNDLED_FONT_FAMILY}"`, sample));
  }
  for (const layer of textLayers) {
    jobs.push(
      document.fonts.load(
        `${layer.fontWeight} ${Math.max(1, layer.fontSize)}px ${fontStack(layer.fontFamily)}`,
        layer.text || '가나다',
      ),
    );
  }
  try {
    await Promise.all(jobs);
    await document.fonts.ready;
  } catch {
    /* keep going: the stack still lists system fallbacks */
  }
}


const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'));
    img.src = dataUrl;
  });
}

function cachedImage(asset: AssetRecord): Promise<HTMLImageElement> {
  const cached = imageCache.get(asset.id);
  if (cached) return cached;
  const promise = loadImageElement(asset.dataUrl);
  imageCache.set(asset.id, promise);
  promise.catch(() => imageCache.delete(asset.id));
  return promise;
}

export function clearImageCache(): void {
  imageCache.clear();
}

/** Draw the cropped region of an asset onto an offscreen canvas (the bitmap Fabric renders). */
export function createCroppedCanvas(asset: AssetRecord, crop: { x: number; y: number; w: number; h: number }, img: HTMLImageElement): HTMLCanvasElement {
  const nw = img.naturalWidth || asset.width;
  const nh = img.naturalHeight || asset.height;
  const sx = Math.max(0, Math.floor(crop.x * nw));
  const sy = Math.max(0, Math.floor(crop.y * nh));
  const sw = Math.max(1, Math.min(nw - sx, Math.round(crop.w * nw)));
  const sh = Math.max(1, Math.min(nh - sy, Math.round(crop.h * nh)));
  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  }
  return canvas;
}

const CONTROL_STYLE = {
  borderColor: '#8B6CE8',
  cornerColor: '#FFFFFF',
  cornerStrokeColor: '#8B6CE8',
  cornerStyle: 'circle' as const,
  cornerSize: 12,
  touchCornerSize: 26,
  transparentCorners: false,
  borderScaleFactor: 1.6,
  padding: 4,
  hoverCursor: 'move',
  moveCursor: 'move',
};

export interface BuildContext {
  assets: Record<string, AssetRecord>;
  /** When true (export/offscreen), render without interactive controls. */
  static?: boolean;
}

/** Build the Fabric object that represents one document layer. */
export async function buildFabricObject(layer: Layer, ctx: BuildContext): Promise<FabricObject | null> {
  const locked = layer.locked || Boolean(ctx.static);
  const common = {
    left: layer.x,
    top: layer.y,
    originX: 'left' as const,
    originY: 'top' as const,
    angle: layer.rotation,
    opacity: layer.opacity,
    visible: layer.visible,
    selectable: !locked,
    evented: !locked,
    hasControls: !locked,
    hasBorders: !locked,
    lockMovementX: locked,
    lockMovementY: locked,
    lockScalingX: locked,
    lockScalingY: locked,
    lockRotation: locked,
    objectCaching: false,
    ...CONTROL_STYLE,
  };

  let obj: FabricObject;

  if (layer.type === 'text') {
    const charSpacing = layer.fontSize > 0 ? (layer.letterSpacing / layer.fontSize) * 1000 : 0;
    obj = new Textbox(layer.text, {
      ...common,
      width: Math.max(1, layer.width),
      fontFamily: fontStack(layer.fontFamily),
      fontSize: layer.fontSize,
      fontWeight: layer.fontWeight,
      fill: layer.color,
      textAlign: layer.textAlign,
      lineHeight: layer.lineHeight,
      charSpacing,
      splitByGrapheme: false,
      editable: !locked,
    });
  } else if (layer.type === 'shape') {
    const fill = layer.fill === 'transparent' ? 'transparent' : layer.fill;
    const hasStroke = layer.stroke !== 'transparent' && layer.strokeWidth > 0;
    const stroke = hasStroke ? layer.stroke : undefined;
    const shapeOptions = {
      ...common,
      width: Math.max(1, layer.width),
      height: Math.max(1, layer.height),
      fill,
      stroke,
      strokeWidth: hasStroke ? layer.strokeWidth : 0,
    };
    if (layer.shape === 'ellipse') {
      obj = new Ellipse({ ...shapeOptions, rx: Math.max(0.5, layer.width / 2), ry: Math.max(0.5, layer.height / 2) });
    } else if (layer.shape === 'triangle') {
      obj = new Triangle(shapeOptions);
    } else {
      const r = Math.min(layer.cornerRadius, layer.width / 2, layer.height / 2);
      obj = new Rect({ ...shapeOptions, rx: r, ry: r });
    }
  } else {
    const asset = layer.assetId ? ctx.assets[layer.assetId] : undefined;
    if (asset) {
      const img = await cachedImage(asset);
      const bitmap = createCroppedCanvas(asset, layer.crop ?? DEFAULT_CROP, img);
      const image = new FabricImage(bitmap, {
        ...common,
        left: layer.x,
        top: layer.y,
        originX: 'left',
        originY: 'top',
        angle: layer.rotation,
      });
      image.set({ scaleX: layer.width / bitmap.width, scaleY: layer.height / bitmap.height });
      obj = image;
    } else {
      // Image slot with no local image yet: a dashed placeholder box the user can select.
      const sw = Math.max(2, Math.min(10, Math.min(layer.width, layer.height) * 0.006));
      obj = new Rect({
        ...common,
        width: Math.max(1, layer.width),
        height: Math.max(1, layer.height),
        fill: '#EEEAF8',
        stroke: '#8B6CE8',
        strokeWidth: sw,
        strokeDashArray: [sw * 4, sw * 3],
        rx: Math.min(16, layer.width * 0.02),
        ry: Math.min(16, layer.height * 0.02),
      });
    }
  }

  (obj as StudioFabricObject).layerId = layer.id;
  obj.setCoords();
  return obj;
}

export interface GeometrySnapshot {
  id: string;
  patch: LayerPatch;
}

/** Read final geometry from canvas objects back into document layer patches. */
export function readGeometryFromCanvas(
  canvas: Canvas,
  doc: DesignDocument,
  renderScale = 1,
): GeometrySnapshot[] {
  const byId = new Map(doc.layers.map((l) => [l.id, l]));
  const s = renderScale || 1;
  const out: GeometrySnapshot[] = [];
  for (const raw of canvas.getObjects()) {
    const obj = raw as StudioFabricObject;
    const id = obj.layerId;
    if (!id) continue;
    const layer = byId.get(id);
    if (!layer) continue;
    const scaleX = obj.scaleX ?? 1;
    const scaleY = obj.scaleY ?? 1;
    const patch: LayerPatch = {
      x: round2((obj.left ?? layer.x * s) / s),
      y: round2((obj.top ?? layer.y * s) / s),
      rotation: normalizeAngle(obj.angle ?? 0),
      opacity: Math.min(1, Math.max(0, obj.opacity ?? 1)),
      width: round2(Math.max(1, ((obj.width ?? layer.width * s) * scaleX) / s)),
      height: round2(Math.max(1, ((obj.height ?? layer.height * s) * scaleY) / s)),
    };
    out.push({ id, patch });
  }
  return out;
}

export interface RebuildToken {
  cancelled: boolean;
}

/**
 * Rebuild the canvas object stack from the document (bottom → top).
 * The caller is responsible for restoring the active selection afterwards.
 */
export async function rebuildCanvas(
  canvas: Canvas,
  doc: DesignDocument,
  assets: Record<string, AssetRecord>,
  token?: RebuildToken,
): Promise<StudioFabricObject[] | null> {
  await ensureCanvasFonts(doc);
  if (token?.cancelled) return null;
  const built: StudioFabricObject[] = [];
  for (const layer of doc.layers) {
    const obj = (await buildFabricObject(layer, { assets })) as StudioFabricObject | null;
    if (token?.cancelled) return null;
    if (obj) built.push(obj);
  }
  if (token?.cancelled) return null;
  const existing = canvas.getObjects();
  if (existing.length) canvas.remove(...existing);
  if (built.length) canvas.add(...built);
  canvas.backgroundColor = doc.artboard.background;
  canvas.requestRenderAll();
  return built;
}

/** Extract layer ids from the current canvas selection. */
export function selectedLayerIds(canvas: Canvas): string[] {
  return canvas
    .getActiveObjects()
    .map((o) => (o as StudioFabricObject).layerId)
    .filter((id): id is string => Boolean(id));
}

/**
 * Control handles are drawn in render units. `screenToScene` is how many render
 * units one CSS pixel spans (ss), keeping handles at a comfortable screen size
 * regardless of the zoom level.
 */
export function applyControlScale(canvas: Canvas, screenToScene: number): void {
  const inv = Math.max(0.05, screenToScene);
  const sizes = {
    cornerSize: 12 * inv,
    touchCornerSize: 28 * inv,
    borderScaleFactor: 1.6 * inv,
    padding: 4 * inv,
  };
  for (const obj of canvas.getObjects()) {
    obj.set(sizes);
    obj.setCoords();
  }
  const active = canvas.getActiveObject();
  if (active) active.setCoords();
}
