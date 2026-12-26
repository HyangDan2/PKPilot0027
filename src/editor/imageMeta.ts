import { parseImageDataUrl, type AssetRecord } from '../domain/schema';

/** Measure the intrinsic pixel size of a raster data URL (browser only). */
export async function measureImageDataUrl(dataUrl: string): Promise<{ width: number; height: number }> {
  const parsed = parseImageDataUrl(dataUrl);
  if (!parsed) throw new Error('이미지를 읽지 못했어요.');
  if (typeof createImageBitmap === 'function') {
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const bitmap = await createImageBitmap(blob);
      const dims = { width: bitmap.width, height: bitmap.height };
      bitmap.close?.();
      if (dims.width > 0 && dims.height > 0) return dims;
    } catch {
      /* fall through to HTMLImageElement */
    }
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || img.width, height: img.naturalHeight || img.height });
    img.onerror = () => reject(new Error('이미지를 읽지 못했어요.'));
    img.src = dataUrl;
  });
}

/** Convert a data URL asset to an inline Gemini part; large references are downscaled to ~1024px for the request. */
export async function assetToInlineLimited(
  asset: AssetRecord,
  maxDim = 1024,
): Promise<{ mimeType: string; data: string } | null> {
  const parsed = parseImageDataUrl(asset.dataUrl);
  if (!parsed) return null;
  const comma = asset.dataUrl.indexOf(',');
  const rawBase64 = asset.dataUrl.slice(comma + 1);
  const maxSide = Math.max(asset.width, asset.height);
  if (maxSide <= maxDim || typeof document === 'undefined') {
    return { mimeType: parsed.mime, data: rawBase64 };
  }
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('이미지를 읽지 못했어요.'));
      el.src = asset.dataUrl;
    });
    const scale = maxDim / maxSide;
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { mimeType: parsed.mime, data: rawBase64 };
    ctx.drawImage(img, 0, 0, w, h);
    const jpeg = canvas.toDataURL('image/jpeg', 0.9);
    return { mimeType: 'image/jpeg', data: jpeg.slice(jpeg.indexOf(',') + 1) };
  } catch {
    return { mimeType: parsed.mime, data: rawBase64 };
  }
}
