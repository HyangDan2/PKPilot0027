import { parseImageDataUrl, type DesignPackage, type ImageMime } from './schema';

/**
 * REV01 P1 — raster asset integrity.
 *
 * The synchronous zod schema already enforces the data URL shape (allowed
 * raster MIME, canonical base64 over the whole payload, byte ceiling, file
 * magic matching the MIME). Importing a package additionally decodes every
 * embedded raster in the browser (createImageBitmap / HTMLImageElement) so a
 * corrupted or spoofed file (valid header, broken body) is rejected BEFORE any
 * existing project/asset record is written.
 */

export interface DecodedRasterInfo {
  width: number;
  height: number;
}

export interface RasterDecodeInput {
  dataUrl: string;
  mime: ImageMime;
  name: string;
}

export type RasterDecoder = (input: RasterDecodeInput) => Promise<DecodedRasterInfo>;

const DECODE_ERROR = '이미지를 디코딩하지 못했습니다(손상되었거나 위조된 이미지).';

/** Real browser decoder. Forces a full decode so truncated/corrupt files fail. */
export const decodeRasterInBrowser: RasterDecoder = async ({ dataUrl, mime }) => {
  if (typeof createImageBitmap === 'function') {
    try {
      const parsed = parseImageDataUrl(dataUrl);
      if (!parsed) throw new Error('invalid');
      const blob = new Blob([parsed.bytes as unknown as BlobPart], { type: mime });
      const bitmap = await createImageBitmap(blob);
      const info = { width: bitmap.width, height: bitmap.height };
      if (typeof bitmap.close === 'function') bitmap.close();
      if (!Number.isFinite(info.width) || !Number.isFinite(info.height) || info.width < 1 || info.height < 1) {
        throw new Error('empty');
      }
      return info;
    } catch {
      throw new Error(DECODE_ERROR);
    }
  }
  if (typeof Image === 'undefined') throw new Error('이 환경에서는 이미지 디코딩을 지원하지 않습니다.');
  const img = new Image();
  img.decoding = 'async';
  const loaded = new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('decode'));
  });
  img.src = dataUrl;
  try {
    await loaded;
    if (typeof img.decode === 'function') await img.decode();
  } catch {
    throw new Error(DECODE_ERROR);
  }
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) throw new Error('이미지 크기를 확인하지 못했습니다.');
  return { width, height };
};

/**
 * Verify every asset in a schema-valid package:
 *  - strict data URL parse again (defence in depth) and MIME agreement
 *  - real raster decode (injected decoder for tests)
 *  - declared width/height must match the decoded bitmap
 * Throws a readable Korean error on the first invalid asset. Read-only.
 */
export async function verifyPackageAssets(
  pkg: DesignPackage,
  decode: RasterDecoder = decodeRasterInBrowser,
): Promise<void> {
  const seen = new Set<string>();
  for (const asset of pkg.assets) {
    if (seen.has(asset.id)) {
      throw new Error(`패키지에 중복된 자산 ID가 있습니다: ${asset.id}`);
    }
    seen.add(asset.id);
    const parsed = parseImageDataUrl(asset.dataUrl);
    if (!parsed || parsed.mime !== asset.mime) {
      throw new Error(`자산 "${asset.name}"의 이미지 형식이 허용된 래스터(PNG·JPEG·WebP·GIF) 형식과 일치하지 않습니다.`);
    }
    let info: DecodedRasterInfo;
    try {
      info = await decode({ dataUrl: asset.dataUrl, mime: asset.mime, name: asset.name });
    } catch {
      throw new Error(`자산 "${asset.name}"을(를) 이미지로 디코딩하지 못했습니다(손상되었거나 위조된 파일).`);
    }
    if (!Number.isInteger(info.width) || !Number.isInteger(info.height) || info.width < 1 || info.height < 1) {
      throw new Error(`자산 "${asset.name}"의 이미지 크기를 확인하지 못했습니다.`);
    }
    if (info.width !== asset.width || info.height !== asset.height) {
      throw new Error(
        `자산 "${asset.name}"의 크기 정보(${asset.width}×${asset.height})가 실제 이미지(${info.width}×${info.height})와 일치하지 않습니다.`,
      );
    }
  }
}
