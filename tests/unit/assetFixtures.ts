import type { AssetRecord, ImageMime } from '../../src/domain/schema';

/** Minimal valid raster signatures for unit tests (schema checks magic bytes). */
export const PNG_MAGIC = Buffer.from('89504e470d0a1a0a', 'hex');
export const JPEG_MAGIC = Buffer.from('ffd8ffe000104a464946', 'hex');
export const GIF_MAGIC = Buffer.from('GIF89a01000100', 'ascii');
export const WEBP_MAGIC = Buffer.concat([Buffer.from('RIFF', 'ascii'), Buffer.from([0x24, 0, 0, 0]), Buffer.from('WEBP', 'ascii'), Buffer.from('VP8 ', 'ascii')]);

export function dataUrlFor(mime: ImageMime, extra = 'payload'): string {
  const magic =
    mime === 'image/png' ? PNG_MAGIC : mime === 'image/jpeg' ? JPEG_MAGIC : mime === 'image/gif' ? GIF_MAGIC : WEBP_MAGIC;
  return `data:${mime};base64,${Buffer.concat([magic, Buffer.from(extra, 'utf8')]).toString('base64')}`;
}

export function makeAsset(id: string, opts: { mime?: ImageMime; extra?: string; width?: number; height?: number } = {}): AssetRecord {
  const mime = opts.mime ?? 'image/png';
  const dataUrl = dataUrlFor(mime, opts.extra ?? id);
  return {
    id,
    name: `${id}.${mime.split('/')[1]}`,
    mime,
    dataUrl,
    width: opts.width ?? 100,
    height: opts.height ?? 80,
    size: dataUrl.length,
    createdAt: '2026-12-24T00:00:00.000Z',
  };
}
