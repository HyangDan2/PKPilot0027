import { describe, expect, it } from 'vitest';
import { verifyPackageAssets, type RasterDecoder } from '../../src/domain/assetIntegrity';
import { createBlankDocument } from '../../src/domain/defaults';
import { addLayer, createImageSlotLayer } from '../../src/domain/documentOps';
import { buildPackage, parsePackageText } from '../../src/domain/package';
import {
  AssetSchema,
  DesignPackageSchema,
  MAX_ASSET_BYTES,
  decodeBase64Strict,
  isImageDataUrl,
  parseImageDataUrl,
  type AssetRecord,
  type DesignPackage,
} from '../../src/domain/schema';
import { dataUrlFor, makeAsset, PNG_MAGIC } from './assetFixtures';

function packageWith(assets: AssetRecord[]): DesignPackage {
  const doc = createBlankDocument({ name: '안전성 패키지', width: 400, height: 300, withStarter: false });
  assets.forEach((asset, i) => {
    const slot = createImageSlotLayer(doc, { assetId: asset.id, x: i * 10, y: 0, width: 100, height: 80 });
    addLayer(doc, slot);
  });
  const kit = {
    id: 'bk_test',
    name: 'K',
    logoAssetId: null,
    colors: ['#112233'],
    fonts: { heading: 'Noto Sans KR' as const, body: 'Noto Sans KR' as const },
    createdAt: '2026-12-24T00:00:00.000Z',
    updatedAt: '2026-12-24T00:00:00.000Z',
  };
  const map: Record<string, AssetRecord> = {};
  for (const a of assets) map[a.id] = a;
  return buildPackage(doc, [kit], map);
}

const okDecoder: RasterDecoder = async ({ name }) => {
  const asset = name.includes('wide') ? { width: 200, height: 100 } : { width: 100, height: 80 };
  return asset;
};

describe('REV01 P1 — raster asset data URL integrity (schema)', () => {
  it('accepts valid png / jpeg / webp / gif data URLs with matching magic', () => {
    for (const mime of ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const) {
      const url = dataUrlFor(mime, 'sample');
      expect(isImageDataUrl(url)).toBe(true);
      expect(isImageDataUrl(url, mime)).toBe(true);
      expect(isImageDataUrl(url, mime === 'image/png' ? 'image/jpeg' : 'image/png')).toBe(false);
      expect(parseImageDataUrl(url)?.mime).toBe(mime);
    }
  });

  it('rejects non-raster MIME types (svg/html/text) and non-base64 encodings', () => {
    expect(isImageDataUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=')).toBe(false);
    expect(isImageDataUrl('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
    expect(isImageDataUrl('data:image/png,notbase64')).toBe(false);
    expect(isImageDataUrl('data:image/png;utf8,AAAA')).toBe(false);
    expect(isImageDataUrl(`data:image/png;base64,${PNG_MAGIC.toString('base64')} `)).toBe(false);
  });

  it('rejects a payload that stops being base64 after the first 4096 characters (attribute-breakout class)', () => {
    const marker = 'PK27_NEG_MARKER';
    const bad = `data:image/png;base64,${'A'.repeat(4096)}" data-injected="${marker}`;
    expect(parseImageDataUrl(bad)).toBeNull();
    expect(isImageDataUrl(bad)).toBe(false);
    const asset = makeAsset('as_bad');
    (asset as unknown as Record<string, unknown>).dataUrl = bad;
    expect(AssetSchema.safeParse(asset).success).toBe(false);
  });

  it('rejects base64 syntax/padding errors and non-canonical pad bits', () => {
    const valid = PNG_MAGIC.toString('base64'); // iVBORw0KGgo=
    expect(decodeBase64Strict(valid)).not.toBeNull();
    expect(decodeBase64Strict(valid.replace('=', ''))).toBeNull(); // wrong length
    expect(decodeBase64Strict('iVBORw0KGgo==')).toBeNull(); // wrong padding count
    expect(decodeBase64Strict('iVBORw0KGh=')).toBeNull(); // non-zero pad bits
    expect(decodeBase64Strict('iVBORw0KGgo=AAAA')).toBeNull(); // padding in the middle
    expect(decodeBase64Strict('iVBORw0KGgo\n')).toBeNull();
    expect(decodeBase64Strict(`data:image/png;base64,${valid}`)).toBeNull();
    expect(parseImageDataUrl(`data:image/png;base64,${valid}AAAA`)).toBeNull(); // trailing invalid length
    expect(parseImageDataUrl('data:image/png;base64,iVBORw0KGh=')).toBeNull();
  });

  it('rejects MIME spoofing: declared image/png carrying SVG bytes or another raster type', () => {
    const svgBytesAsPng = `data:image/png;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>').toString('base64')}`;
    expect(parseImageDataUrl(svgBytesAsPng)).toBeNull();
    const jpegUrl = dataUrlFor('image/jpeg');
    const spoof = makeAsset('as_spoof');
    (spoof as unknown as Record<string, unknown>).dataUrl = jpegUrl; // mime stays image/png
    expect(isImageDataUrl(jpegUrl)).toBe(true);
    expect(AssetSchema.safeParse(spoof).success).toBe(false);
    const fixed = { ...spoof, mime: 'image/jpeg' as const };
    expect(AssetSchema.safeParse(fixed).success).toBe(true);
  });

  it('enforces the decoded byte ceiling', () => {
    const oversizedBytes = Buffer.alloc(MAX_ASSET_BYTES + 3);
    PNG_MAGIC.copy(oversizedBytes);
    const oversizedUrl = `data:image/png;base64,${oversizedBytes.toString('base64')}`;
    expect(decodeBase64Strict(oversizedUrl.slice('data:image/png;base64,'.length))?.length).toBe(MAX_ASSET_BYTES + 3);
    expect(parseImageDataUrl(oversizedUrl)).toBeNull();
    const fitsBytes = Buffer.alloc(MAX_ASSET_BYTES);
    PNG_MAGIC.copy(fitsBytes);
    const fitsUrl = `data:image/png;base64,${fitsBytes.toString('base64')}`;
    expect(parseImageDataUrl(fitsUrl)?.bytes.length).toBe(MAX_ASSET_BYTES);
  });

  it('rejects duplicate asset ids in a package', () => {
    const pkg = packageWith([makeAsset('as_1')]);
    expect(DesignPackageSchema.safeParse(pkg).success).toBe(true);
    const dup = JSON.parse(JSON.stringify(pkg));
    dup.assets.push(JSON.parse(JSON.stringify(dup.assets[0])));
    expect(DesignPackageSchema.safeParse(dup).success).toBe(false);
    expect(() => parsePackageText(JSON.stringify(dup))).toThrow(/duplicate asset id/);
  });
});

describe('REV01 P1 — package asset verification (real decode contract)', () => {
  it('passes a package whose decoded dimensions match the declared metadata', async () => {
    const pkg = packageWith([makeAsset('as_png'), makeAsset('as_jpg', { mime: 'image/jpeg' })]);
    const calls: string[] = [];
    const decoder: RasterDecoder = async (input) => {
      calls.push(input.name);
      return { width: 100, height: 80 };
    };
    await expect(verifyPackageAssets(pkg, decoder)).resolves.toBeUndefined();
    expect(calls).toEqual(['as_png.png', 'as_jpg.jpeg']);
  });

  it('rejects a corrupted image (decoder failure) with a readable error and leaves the package untouched', async () => {
    const pkg = packageWith([makeAsset('as_corrupt')]);
    const snapshot = JSON.stringify(pkg);
    const failing: RasterDecoder = async () => {
      throw new Error('decode failed');
    };
    await expect(verifyPackageAssets(pkg, failing)).rejects.toThrow(/디코딩하지 못했습니다/);
    expect(JSON.stringify(pkg)).toBe(snapshot);
  });

  it('rejects declared dimensions that do not match the decoded bitmap', async () => {
    const pkg = packageWith([makeAsset('as_wide', { width: 100, height: 80 })]);
    const mismatch: RasterDecoder = async () => ({ width: 200, height: 100 });
    await expect(verifyPackageAssets(pkg, mismatch)).rejects.toThrow(/크기 정보/);
  });

  it('rejects non-raster or MIME-mismatched data before calling the decoder', async () => {
    const pkg = packageWith([makeAsset('as_1')]);
    const tampered = JSON.parse(JSON.stringify(pkg)) as DesignPackage;
    (tampered.assets[0] as unknown as Record<string, unknown>).dataUrl = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=';
    let called = 0;
    const decoder: RasterDecoder = async () => {
      called += 1;
      return { width: 100, height: 80 };
    };
    await expect(verifyPackageAssets(tampered, decoder)).rejects.toThrow(/형식/);
    expect(called).toBe(0);

    const mimeMismatch = JSON.parse(JSON.stringify(pkg)) as DesignPackage;
    (mimeMismatch.assets[0] as unknown as Record<string, unknown>).mime = 'image/gif';
    await expect(verifyPackageAssets(mimeMismatch, decoder)).rejects.toThrow(/형식/);
    expect(called).toBe(0);
  });

  it('accepts a package with no assets without calling the decoder', async () => {
    const pkg = packageWith([]);
    let called = 0;
    await verifyPackageAssets(pkg, async () => {
      called += 1;
      return { width: 100, height: 80 };
    });
    expect(called).toBe(0);
    void okDecoder;
  });
});
