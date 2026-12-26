import { RATIOS } from './defaults';
import { clamp, round2 } from './documentOps';
import { ARTBOARD_MAX, ARTBOARD_MIN, type AssetRecord, type Crop, type DesignDocument, type Layer } from './schema';

/**
 * R2.0 ratio reconfiguration.
 *
 * Re-shapes the ACTIVE page to another aspect ratio (1:1 · 4:5 · 16:9 · 9:16)
 * while keeping every layer as its own editable object:
 *  - full-bleed photos/shapes fill the new artboard and their crop is re-fitted
 *    so the photo is never stretched;
 *  - full-width bands stretch across the new width and keep their height ratio;
 *  - every other layer is repositioned proportionally per axis; text keeps a
 *    balanced type scale (geometric mean of the two axis factors) so headlines
 *    stay readable on tall or wide canvases.
 *
 * Pure in-place mutation on a cloned document → one Undo step in the store.
 */

export interface RatioReconfigureResult {
  changed: boolean;
  from: { width: number; height: number };
  to: { width: number; height: number };
  layers: number;
}

export function ratioSizeById(id: string): { width: number; height: number } | null {
  const hit = RATIOS.find((r) => r.id === id);
  return hit ? { width: hit.width, height: hit.height } : null;
}

export function ratioKeyOf(width: number, height: number): string {
  const r = width / height;
  const best = RATIOS.map((x) => ({ x, d: Math.abs(x.width / x.height - r) })).sort((a, b) => a.d - b.d)[0];
  return best && best.d < 0.03 ? best.x.ratio : `${round2(r)}:1`;
}

/**
 * Re-fit an existing crop rectangle to a new target aspect so the visible
 * region keeps covering the layer box without stretching the pixels.
 */
export function refitCropToAspect(asset: Pick<AssetRecord, 'width' | 'height'>, crop: Crop, targetAspect: number): Crop {
  if (!asset.width || !asset.height || !Number.isFinite(targetAspect) || targetAspect <= 0) return crop;
  const cx = crop.x + crop.w / 2;
  const cy = crop.y + crop.h / 2;
  const curW = crop.w * asset.width;
  const curH = crop.h * asset.height;
  const curAspect = curW / Math.max(1, curH);
  let w = crop.w;
  let h = crop.h;
  if (curAspect > targetAspect) {
    // currently wider than the box → keep height, narrow the width
    w = (curH * targetAspect) / asset.width;
  } else if (curAspect < targetAspect) {
    h = (curW / targetAspect) / asset.height;
  }
  w = clamp(w, 0.02, 1);
  h = clamp(h, 0.02, 1);
  let x = clamp(cx - w / 2, 0, 1 - w);
  let y = clamp(cy - h / 2, 0, 1 - h);
  // If the new crop is larger than the image on an axis, expand from the edge.
  if (w >= 1) x = 0;
  if (h >= 1) y = 0;
  x = round2(x * 1000) / 1000;
  y = round2(y * 1000) / 1000;
  w = Math.max(0.02, round2(Math.min(w, 1 - x) * 1000) / 1000);
  h = Math.max(0.02, round2(Math.min(h, 1 - y) * 1000) / 1000);
  return { x, y, w, h };
}

function isFullBleed(layer: Layer, W: number, H: number): boolean {
  return layer.x <= 2 && layer.y <= 2 && layer.width >= W * 0.96 && layer.height >= H * 0.96;
}

function isFullWidthBand(layer: Layer, W: number, H: number): boolean {
  return !isFullBleed(layer, W, H) && layer.x <= 2 && layer.width >= W * 0.96 && layer.height <= H * 0.4;
}

export function reconfigureRatio(
  doc: DesignDocument,
  width: number,
  height: number,
  assets: Record<string, AssetRecord> = {},
): RatioReconfigureResult {
  const from = { width: doc.artboard.width, height: doc.artboard.height };
  const aw = Math.round(clamp(width, ARTBOARD_MIN, ARTBOARD_MAX));
  const ah = Math.round(clamp(height, ARTBOARD_MIN, ARTBOARD_MAX));
  if (aw === from.width && ah === from.height) {
    return { changed: false, from, to: from, layers: 0 };
  }
  const sx = aw / from.width;
  const sy = ah / from.height;
  const fg = clamp(Math.pow(sx * sy, 0.4), 0.62, 1.55);
  const shapeScale = Math.sqrt(sx * sy);

  for (const layer of doc.layers) {
    const wasInsideX = layer.x >= 0 && layer.x + layer.width <= from.width + 0.5;
    const wasInsideY = layer.y >= 0 && layer.y + layer.height <= from.height + 0.5;

    if (isFullBleed(layer, from.width, from.height)) {
      layer.x = 0;
      layer.y = 0;
      layer.width = aw;
      layer.height = ah;
      if (layer.type === 'image' && layer.assetId) {
        const asset = assets[layer.assetId];
        if (asset) layer.crop = refitCropToAspect(asset, layer.crop, aw / ah);
      }
      continue;
    }

    if (isFullWidthBand(layer, from.width, from.height)) {
      layer.x = round2(layer.x * sx);
      layer.width = round2(Math.min(aw, layer.width * sx));
      layer.y = round2(layer.y * sy);
      layer.height = round2(Math.max(1, layer.height * sy));
      if (layer.type === 'text') {
        layer.fontSize = round2(clamp(layer.fontSize * fg, 4, 600));
        layer.letterSpacing = round2(Math.min(40, layer.letterSpacing * fg));
      } else if (layer.type === 'shape') {
        layer.strokeWidth = round2(Math.min(80, layer.strokeWidth * shapeScale));
        layer.cornerRadius = round2(Math.min(1000, layer.cornerRadius * shapeScale));
      }
      continue;
    }

    layer.x = round2(layer.x * sx);
    layer.y = round2(layer.y * sy);
    layer.width = round2(Math.max(1, layer.width * sx));
    layer.height = round2(Math.max(1, layer.height * sy));

    if (layer.type === 'text') {
      layer.fontSize = round2(clamp(layer.fontSize * fg, 4, 600));
      layer.letterSpacing = round2(Math.min(40, layer.letterSpacing * fg));
      // keep the type box tall enough for the re-scaled text
      layer.height = round2(Math.max(layer.height, layer.fontSize));
    } else if (layer.type === 'shape') {
      layer.strokeWidth = round2(Math.min(80, layer.strokeWidth * shapeScale));
      layer.cornerRadius = round2(Math.min(1000, layer.cornerRadius * shapeScale));
    }

    // Layers that sat inside the old artboard stay inside the new one.
    if (wasInsideX) layer.x = round2(clamp(layer.x, 0, Math.max(0, aw - layer.width)));
    if (wasInsideY) layer.y = round2(clamp(layer.y, 0, Math.max(0, ah - layer.height)));
  }

  doc.artboard = { width: aw, height: ah, background: doc.artboard.background };
  return { changed: true, from, to: { width: aw, height: ah }, layers: doc.layers.length };
}
