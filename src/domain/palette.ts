import { rgbToHex } from './tokens';

/**
 * R2.0 reference-image palette extraction (works fully offline).
 *
 * Pure quantizer (unit-tested) + a thin browser canvas wrapper that samples a
 * small downscaled copy of the reference image. Nothing leaves the browser.
 */

export interface PaletteSample {
  hex: string;
  share: number;
}

interface Bucket {
  r: number;
  g: number;
  b: number;
  count: number;
}

/**
 * Quantize RGBA pixels into up to `count` representative colours.
 *  - 4-bit per channel histogram (4096 buckets), averaged per bucket;
 *  - near-transparent pixels are skipped;
 *  - buckets are picked by population with a minimum perceptual distance so the
 *    result is a spread of distinct colours, then returned from dark to light.
 */
export function quantizePalette(pixels: Uint8ClampedArray, count = 5, minDistance = 60): PaletteSample[] {
  const buckets = new Map<number, Bucket>();
  let total = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const hit = buckets.get(key);
    if (hit) {
      hit.r += r;
      hit.g += g;
      hit.b += b;
      hit.count += 1;
    } else {
      buckets.set(key, { r, g, b, count: 1 });
    }
    total += 1;
  }
  if (!total) return [];
  const sorted = [...buckets.values()]
    .map((b) => ({ r: b.r / b.count, g: b.g / b.count, b: b.b / b.count, count: b.count }))
    .sort((a, b) => b.count - a.count);

  const picked: Array<{ r: number; g: number; b: number; count: number }> = [];
  for (const cand of sorted) {
    const dist = picked.every((p) => Math.hypot(p.r - cand.r, p.g - cand.g, p.b - cand.b) >= minDistance);
    if (dist) picked.push(cand);
    if (picked.length >= count) break;
  }
  // If minDistance was too strict to fill the quota, top up with the next buckets.
  if (picked.length < count) {
    for (const cand of sorted) {
      if (picked.length >= count) break;
      if (!picked.includes(cand)) picked.push(cand);
    }
  }
  return picked
    .map((p) => ({ hex: rgbToHex(p.r, p.g, p.b), share: p.count / total }))
    .sort((a, b) => b.share - a.share);
}

/** Draw a downscaled copy of the data URL into a canvas and read its pixels. */
export function sampleImagePixels(dataUrl: string, size = 48): Promise<Uint8ClampedArray> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, size / Math.max(img.naturalWidth || img.width || 1, img.naturalHeight || img.height || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('canvas unavailable');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(ctx.getImageData(0, 0, w, h).data);
      } catch (error) {
        reject(error instanceof Error ? error : new Error('이미지 색상을 읽지 못했어요.'));
      }
    };
    img.onerror = () => reject(new Error('참고 이미지를 읽지 못했어요.'));
    img.src = dataUrl;
  });
}

export async function extractPaletteFromDataUrl(dataUrl: string, count = 5): Promise<PaletteSample[]> {
  const pixels = await sampleImagePixels(dataUrl);
  return quantizePalette(pixels, count);
}
