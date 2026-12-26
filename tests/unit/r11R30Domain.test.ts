import { describe, expect, it } from 'vitest';
import { createBrandKit, createBlankDocument, RATIOS } from '../../src/domain/defaults';
import { addLayer, createImageSlotLayer, createShapeLayer, createTextLayer } from '../../src/domain/documentOps';
import {
  addPage,
  allPageViews,
  syncActivePage,
  deletePageAt,
  duplicatePageAt,
  freshDocumentCopy,
  movePage,
  renamePage,
  switchPage,
} from '../../src/domain/pages';
import { applyFontPairing, applyPalette, applySpacingPreset, contrastRatio, FONT_PAIRINGS, PALETTES, collectColorUsage } from '../../src/domain/tokens';
import { quantizePalette } from '../../src/domain/palette';
import { applyBrandKitToDocument, brandPaletteFromKit, normalizeBrandKit } from '../../src/domain/brand';
import { reconfigureRatio, ratioKeyOf, ratioSizeById } from '../../src/domain/reflow';
import { crc32, createZip, readZipDirectory, readZipEntry } from '../../src/domain/zip';
import { buildCampaignPages } from '../../src/domain/campaign';
import { buildPackage, packageToJson, parsePackageText, planPackageImport } from '../../src/domain/package';
import { parseDocument, MAX_PAGES, type AssetRecord, type BrandKit, type DesignDocument, type ProjectRecord } from '../../src/domain/schema';
import { makeAsset } from './assetFixtures';

function simpleDoc(): DesignDocument {
  const doc = createBlankDocument({ name: '테스트', width: 1080, height: 1080, withStarter: false });
  const bg = createShapeLayer(doc, 'rect');
  Object.assign(bg, { name: '배경', x: 0, y: 0, width: 1080, height: 1080, fill: '#FAFAFD', cornerRadius: 0 });
  const block = createShapeLayer(doc, 'rect');
  Object.assign(block, { name: '블록', x: 600, y: 0, width: 480, height: 1080, fill: '#6B4CD6', cornerRadius: 0 });
  const title = createTextLayer(doc, { name: '제목', text: '좋은 디자인' });
  Object.assign(title, { x: 72, y: 120, width: 700, height: 120, fontSize: 88, color: '#1D192B' });
  const sub = createTextLayer(doc, { name: '부제', text: '작은 설명' });
  Object.assign(sub, { x: 72, y: 300, width: 500, height: 44, fontSize: 28, color: '#544E68' });
  addLayer(doc, bg);
  addLayer(doc, block);
  addLayer(doc, title);
  addLayer(doc, sub);
  return doc;
}

describe('R3.0 multi-page document engine', () => {
  it('adds, duplicates, reorders, renames and deletes pages while keeping the active mirror in sync', () => {
    const doc = simpleDoc();
    expect(doc.pages).toHaveLength(1);
    const p2 = addPage(doc, { name: '두 번째', artboard: { width: 1600, height: 900, background: '#FFFFFF' }, layers: [] });
    expect(p2).not.toBeNull();
    expect(doc.pages).toHaveLength(2);
    expect(doc.activePageIndex).toBe(1);
    expect(doc.artboard).toEqual({ width: 1600, height: 900, background: '#FFFFFF' });
    expect(doc.layers).toHaveLength(0);

    expect(switchPage(doc, 0)).toBe(true);
    expect(doc.layers).toHaveLength(4);
    expect(doc.artboard.width).toBe(1080);

    const dup = duplicatePageAt(doc, 0);
    expect(dup).not.toBeNull();
    expect(doc.pages).toHaveLength(3);
    expect(doc.pages[1].layers).toHaveLength(4);
    // duplicated layers get fresh ids
    const originalIds = new Set(doc.pages[0].layers.map((l) => l.id));
    for (const l of doc.pages[1].layers) expect(originalIds.has(l.id)).toBe(false);

    expect(movePage(doc, 0, 2)).toBe(true);
    expect(doc.pages[2].name).toBe('페이지 1');
    expect(renamePage(doc, 0, '새 이름')).toBe(true);
    expect(doc.pages[0].name).toBe('새 이름');

    expect(deletePageAt(doc, 0)).toBe(true);
    expect(deletePageAt(doc, 0)).toBe(true);
    expect(doc.pages).toHaveLength(1);
    expect(deletePageAt(doc, 0)).toBe(false); // min 1 page
  });

  it('rejects duplicate layer ids across pages and caps pages at MAX_PAGES', () => {
    const doc = simpleDoc();
    const dupId = doc.layers[0].id;
    const bad = JSON.parse(JSON.stringify(doc));
    bad.pages[0].layers[0].id = dupId;
    bad.pages.push({ id: 'pg_x', name: 'x', artboard: { ...bad.artboard }, layers: [{ ...bad.layers[0], id: dupId }] });
    expect(() => parseDocument(bad)).toThrow();

    for (let i = 1; i < MAX_PAGES; i += 1) {
      expect(addPage(doc, { name: `p${i}`, artboard: { width: 1080, height: 1080, background: '#FFFFFF' }, layers: [] })).not.toBeNull();
    }
    expect(doc.pages).toHaveLength(MAX_PAGES);
    expect(addPage(doc, { name: 'overflow', artboard: { width: 1080, height: 1080, background: '#FFFFFF' }, layers: [] })).toBeNull();
  });

  it('builds per-page document views with their own artboard and layers, and fresh copies reissue every id', () => {
    const doc = simpleDoc();
    addPage(doc, { name: '와이드', artboard: { width: 1600, height: 900, background: '#101010' }, layers: [] });
    const views = allPageViews(doc);
    expect(views).toHaveLength(2);
    expect(views[0].artboard.width).toBe(1080);
    expect(views[0].layers).toHaveLength(4);
    expect(views[1].artboard.width).toBe(1600);
    expect(views[1].layers).toHaveLength(0);
    for (const v of views) expect(parseDocument(JSON.parse(JSON.stringify(v))).pages).toHaveLength(1);

    const copy = freshDocumentCopy(doc, '복사본');
    expect(copy.id).not.toBe(doc.id);
    expect(copy.pages).toHaveLength(2);
    expect(copy.pages[1].artboard.width).toBe(1600);
    const ids = new Set<string>();
    for (const p of copy.pages) for (const l of p.layers) ids.add(l.id);
    const originalIds = new Set(doc.pages.flatMap((p) => p.layers.map((l) => l.id)));
    expect(ids.size).toBe(4);
    for (const id of originalIds) expect(ids.has(id)).toBe(false);
  });
});

describe('R1.1 design tokens', () => {
  it('applyPalette rewrites background and mapped colours but leaves locked layers alone', () => {
    const doc = simpleDoc();
    doc.layers[1].locked = true; // block
    const dark = PALETTES.find((p) => p.id === 'ink-lime')!;
    const changed = applyPalette(doc, dark);
    expect(changed).toBeGreaterThan(0);
    expect(doc.artboard.background).toBe(dark.bg);
    expect((doc.layers[1] as { fill: string }).fill).toBe('#6B4CD6'); // locked untouched
    expect((doc.layers[3] as { color: string }).color).not.toBe('#544E68');
    expect(parseDocument(JSON.parse(JSON.stringify(doc))).schemaVersion).toBe(2);
  });

  it('applyFontPairing promotes the largest text to the heading face and the rest to body', () => {
    const doc = simpleDoc();
    const pairing = FONT_PAIRINGS.find((p) => p.id === 'serif-editorial')!;
    const changed = applyFontPairing(doc, pairing);
    expect(changed).toBeGreaterThanOrEqual(2);
    expect((doc.layers[2] as { fontFamily: string }).fontFamily).toBe('Noto Serif KR');
    expect((doc.layers[3] as { fontFamily: string }).fontFamily).toBe('Noto Serif KR');
    const groove = FONT_PAIRINGS.find((p) => p.id === 'black-impact')!;
    applyFontPairing(doc, groove);
    expect((doc.layers[2] as { fontFamily: string; fontWeight: number }).fontFamily).toBe('Black Han Sans');
    expect((doc.layers[3] as { fontFamily: string }).fontFamily).toBe('Pretendard');
  });

  it('applySpacingPreset tightens/loosens line height and tracking within bounds', () => {
    const doc = simpleDoc();
    const before = (doc.layers[2] as { lineHeight: number }).lineHeight;
    expect(applySpacingPreset(doc, 'airy')).toBeGreaterThan(0);
    const airy = (doc.layers[2] as { lineHeight: number }).lineHeight;
    expect(airy).toBeGreaterThan(before);
    expect(applySpacingPreset(doc, 'tight')).toBeGreaterThan(0);
    expect((doc.layers[2] as { lineHeight: number }).lineHeight).toBeLessThan(airy);
    expect(contrastRatio('#000000', '#FFFFFF')).toBeGreaterThan(20);
    expect(collectColorUsage(doc).length).toBeGreaterThan(0);
  });
});

describe('R2.0 brand kit apply', () => {
  it('normalises roles, derives a readable palette, applies colours + fonts + optional logo in one step', () => {
    const kit: BrandKit = createBrandKit({
      name: '하루 스튜디오',
      colors: ['#0B1F3A', '#F5EFE3', '#E2573A', '#FFFFFF'],
      fonts: { heading: 'Noto Serif KR', body: 'Pretendard' },
    });
    const normalized = normalizeBrandKit(kit);
    expect(normalized.roles.primary).toMatch(/^#[0-9A-F]{6}$/);
    expect(normalized.toneNotes).toBe('');
    kit.roles = normalized.roles;
    kit.toneNotes = '담백한 말투';

    const palette = brandPaletteFromKit(kit);
    expect(contrastRatio(palette.text, palette.bg)).toBeGreaterThan(4.5);

    const doc = simpleDoc();
    doc.layers[1].locked = true; // locked colour block
    const assets: Record<string, AssetRecord> = { as_logo: makeAsset('as_logo', { width: 200, height: 80 }) };
    kit.logoAssetId = 'as_logo';

    const result = applyBrandKitToDocument(doc, kit, assets, { insertLogo: true });
    expect(result.paletteChanges).toBeGreaterThan(0);
    expect(result.fontChanges).toBeGreaterThan(0);
    expect(result.logoInserted).toBe(true);
    expect(doc.brandKitId).toBe(kit.id);
    expect(doc.layers.filter((l) => l.type === 'image')).toHaveLength(1);
    expect((doc.layers[1] as { fill: string }).fill).toBe('#6B4CD6'); // locked untouched

    // applying again does not duplicate the logo
    const again = applyBrandKitToDocument(doc, kit, assets, { insertLogo: true });
    expect(again.logoInserted).toBe(false);
    expect(doc.layers.filter((l) => l.type === 'image')).toHaveLength(1);
  });
});

describe('R2.0 ratio reconfiguration (in-place, layer preserving)', () => {
  it('resizes 1:1 → 16:9 keeping every layer editable and inside the new artboard', () => {
    const doc = simpleDoc();
    const assets: Record<string, AssetRecord> = { as_photo: makeAsset('as_photo', { width: 1200, height: 800 }) };
    const photo = createImageSlotLayer(doc, { assetId: 'as_photo', name: '사진', x: 0, y: 0, width: 1080, height: 1080 });
    photo.crop = { x: 0.15, y: 0, w: 0.7, h: 1 };
    addLayer(doc, photo);
    const before = doc.layers.length;

    const res = reconfigureRatio(doc, 1600, 900, assets);
    expect(res.changed).toBe(true);
    expect(doc.artboard).toEqual({ width: 1600, height: 900, background: '#FAFAFD' });
    expect(doc.layers).toHaveLength(before);
    for (const l of doc.layers) {
      expect(l.x).toBeGreaterThanOrEqual(-0.5);
      expect(l.y).toBeGreaterThanOrEqual(-0.5);
      expect(l.x + l.width).toBeLessThanOrEqual(1600.5);
      expect(l.y + l.height).toBeLessThanOrEqual(900.5);
      if (l.type === 'image') {
        // full-bleed photo was refit to the new aspect instead of stretched
        const cropAspect = (l.crop.w * 1200) / (l.crop.h * 800);
        const boxAspect = l.width / l.height;
        expect(Math.abs(cropAspect - boxAspect) / boxAspect).toBeLessThan(0.03);
      }
    }
    syncActivePage(doc);
    expect(parseDocument(JSON.parse(JSON.stringify(doc))).pages[0].artboard.width).toBe(1600);
    expect(parseDocument(JSON.parse(JSON.stringify(doc))).pages[0].layers).toHaveLength(before);

    expect(reconfigureRatio(doc, 1600, 900, assets).changed).toBe(false);
    expect(ratioSizeById('story')).toEqual({ width: 1080, height: 1920 });
    expect(ratioKeyOf(1080, 1350)).toBe('4:5');
  });
});

describe('R3.0 zip writer + palette quantiser', () => {
  it('writes a standard ZIP that round-trips file names (UTF-8) and bytes, with correct CRC32', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    const files = [
      { name: '01-포스터.png', data: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]) },
      { name: 'manifest.json', data: new TextEncoder().encode('{"pages":2}') },
    ];
    const zip = createZip(files);
    // local file header signature PK\x03\x04 and EOCD PK\x05\x06
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    const dir = readZipDirectory(zip);
    expect(dir.map((d) => d.name)).toEqual(['01-포스터.png', 'manifest.json']);
    expect(Array.from(readZipEntry(zip, dir[0]))).toEqual(Array.from(files[0].data));
    expect(new TextDecoder().decode(readZipEntry(zip, dir[1]))).toBe('{"pages":2}');
  });

  it('quantises an image pixel buffer into dominant, distinct colours sorted by share', () => {
    const pixels: number[] = [];
    const push = (r: number, g: number, b: number, n: number) => {
      for (let i = 0; i < n; i += 1) pixels.push(r, g, b, 255);
    };
    push(200, 40, 40, 60);
    push(20, 40, 200, 30);
    push(240, 240, 240, 10);
    const samples = quantizePalette(new Uint8ClampedArray(pixels), 3, 40);
    expect(samples.length).toBe(3);
    expect(samples[0].share).toBeGreaterThan(samples[1].share);
    expect(samples[0].hex).toMatch(/^#[0-9A-F]{6}$/);
    // red dominant
    const r = parseInt(samples[0].hex.slice(1, 3), 16);
    const b = parseInt(samples[0].hex.slice(5, 7), 16);
    expect(r).toBeGreaterThan(b);
    expect(samples[0].share).toBeGreaterThan(0.5);
  });
});

describe('R2.0 campaign set (local layout engine)', () => {
  it('builds one distinct, editable page per ratio with the brand kit palette and fonts', () => {
    const kit = createBrandKit({
      name: 'AURA',
      colors: ['#0E1420', '#F7F2E7', '#C9A227', '#E6C866'],
      fonts: { heading: 'Noto Serif KR', body: 'Pretendard' },
      roles: { primary: '#C9A227', secondary: '#F7F2E7', accent: '#E6C866' },
      logoAssetId: null,
    });
    const pages = buildCampaignPages({
      brandName: 'AURA',
      headline: '겨울의 잔향을 피우다',
      sub: '오렌지 블로섬 · 시더우드 · 앰버',
      cta: '지금 만나보기',
      kit,
      ratios: ['square', 'portrait', 'wide', 'story'],
    });
    expect(pages).toHaveLength(4);
    const ids = new Set<string>();
    for (const [i, page] of pages.entries()) {
      const spec = RATIOS[i];
      expect(page.artboard.width).toBe(spec.width);
      expect(page.artboard.height).toBe(spec.height);
      expect(page.layers.length).toBeGreaterThanOrEqual(7);
      const texts = page.layers.filter((l) => l.type === 'text');
      expect(texts.some((t) => (t as { text: string }).text.includes('겨울의 잔향을 피우다'))).toBe(true);
      expect(texts.some((t) => (t as { text: string }).text === 'AURA')).toBe(true);
      expect(texts.some((t) => (t as { fontFamily: string }).fontFamily === 'Noto Serif KR')).toBe(true);
      for (const l of page.layers) {
        expect(ids.has(l.id)).toBe(false);
        ids.add(l.id);
        expect(l.x).toBeGreaterThanOrEqual(0);
        expect(l.y).toBeGreaterThanOrEqual(0);
        expect(l.x + l.width).toBeLessThanOrEqual(spec.width + 0.5);
        expect(l.y + l.height).toBeLessThanOrEqual(spec.height + 0.5);
      }
    }
  });
});

describe('R3.0 portable package with multi-page documents', () => {
  it('embeds assets referenced by ANY page and imports every page with remapped asset ids', () => {
    const doc = simpleDoc();
    const kit = createBrandKit({ name: 'K' });
    doc.brandKitId = kit.id;
    addLayer(doc, createImageSlotLayer(doc, { assetId: 'as_1', name: 'p1' }));
    addPage(doc, { name: 'p2', artboard: { width: 1600, height: 900, background: '#FFFFFF' }, layers: [] });
    addLayer(doc, createImageSlotLayer(doc, { assetId: 'as_2', name: 'p2' }));
    const assets: Record<string, AssetRecord> = { as_1: makeAsset('as_1'), as_2: makeAsset('as_2'), as_unused: makeAsset('as_unused') };

    const pkg = buildPackage(doc, [kit], assets);
    expect(pkg.version).toBe(2);
    expect(pkg.assets.map((a) => a.id).sort()).toEqual(['as_1', 'as_2']);

    const parsed = parsePackageText(packageToJson(pkg));
    expect(parsed.project.pages).toHaveLength(2);
    expect(parsed.project.pages[1].layers.some((l) => l.type === 'image')).toBe(true);

    const existing = {
      projects: [{ id: doc.id, name: doc.name, doc, createdAt: doc.createdAt, updatedAt: doc.updatedAt } as ProjectRecord],
      assets: {} as Record<string, AssetRecord>,
      brandKits: [kit],
    };
    const plan = planPackageImport(pkg, existing);
    const page2 = plan.project.doc.pages[1];
    const img = page2.layers.find((l) => l.type === 'image');
    expect(img && img.type === 'image' && plan.assets.some((a) => a.id === img.assetId)).toBe(true);
  });
});

describe('REV04 multi-page & ratio polish (edits, locks, hierarchy survive)', () => {
  it('ratio 4:5 → 9:16 → 1:1 keeps user-edited text, fonts, locks, order and typographic hierarchy', () => {
    const doc = createBlankDocument({ name: '리플로우', width: 1080, height: 1350, withStarter: false });
    const assets: Record<string, AssetRecord> = { as_photo: makeAsset('as_photo', { width: 1400, height: 1400 }) };
    const bg = createImageSlotLayer(doc, { assetId: 'as_photo', name: '배경 사진', x: 0, y: 0, width: 1080, height: 1350 });
    bg.crop = { x: 0, y: 0.1, w: 1, h: 0.8 };
    const band = createShapeLayer(doc, 'rect');
    Object.assign(band, { name: '하단 띠', x: 0, y: 1100, width: 1080, height: 250, fill: '#111111' });
    const title = createTextLayer(doc, { name: '제목', text: '에이전트 수정 제목' });
    Object.assign(title, { x: 72, y: 160, width: 900, height: 180, fontSize: 96, fontWeight: 800, fontFamily: 'Nanum Myeongjo', locked: true });
    const sub = createTextLayer(doc, { name: '부제', text: '사용자가 고친 부제' });
    Object.assign(sub, { x: 72, y: 360, width: 700, height: 50, fontSize: 30, fontWeight: 600 });
    addLayer(doc, bg);
    addLayer(doc, band);
    addLayer(doc, title);
    addLayer(doc, sub);

    const orderBefore = doc.layers.map((l) => l.id);
    for (const [w, h] of [[1080, 1920], [1080, 1080], [1080, 1350]] as const) {
      const res = reconfigureRatio(doc, w, h, assets);
      expect(res.changed).toBe(true);
      expect(doc.artboard.width).toBe(w);
      expect(doc.artboard.height).toBe(h);
      // same layer objects / ids / order — nothing is flattened or recreated
      expect(doc.layers.map((l) => l.id)).toEqual(orderBefore);
      const t = doc.layers.find((l) => l.name === '제목')!;
      const s = doc.layers.find((l) => l.name === '부제')!;
      expect(t.type).toBe('text');
      expect(s.type).toBe('text');
      if (t.type === 'text' && s.type === 'text') {
        // user edits, font family, weight and lock survive
        expect(t.text).toBe('에이전트 수정 제목');
        expect(t.fontFamily).toBe('Nanum Myeongjo');
        expect(t.fontWeight).toBe(800);
        expect(t.locked).toBe(true);
        expect(s.text).toBe('사용자가 고친 부제');
        expect(s.locked).toBe(false);
        // hierarchy: the headline stays clearly larger than the subtitle, text stays readable
        expect(t.fontSize).toBeGreaterThan(s.fontSize * 2);
        expect(t.fontSize).toBeGreaterThanOrEqual(40);
        expect(t.fontSize).toBeLessThanOrEqual(200);
        // text boxes stay tall enough for the scaled font
        expect(t.height).toBeGreaterThanOrEqual(t.fontSize);
        expect(s.height).toBeGreaterThanOrEqual(s.fontSize);
      }
      // every layer stays inside the new artboard
      for (const l of doc.layers) {
        expect(l.x).toBeGreaterThanOrEqual(-0.5);
        expect(l.y).toBeGreaterThanOrEqual(-0.5);
        expect(l.x + l.width).toBeLessThanOrEqual(w + 0.5);
        expect(l.y + l.height).toBeLessThanOrEqual(h + 0.5);
      }
      // full-bleed photo fills new artboard and is cropped (never stretched) to match its box
      const photo = doc.layers.find((l) => l.name === '배경 사진')!;
      expect(photo.width).toBe(w);
      expect(photo.height).toBe(h);
      if (photo.type === 'image') {
        const cropAspect = (photo.crop.w * 1400) / (photo.crop.h * 1400);
        expect(Math.abs(cropAspect - w / h) / (w / h)).toBeLessThan(0.03);
      }
      // full-width band still spans the width below the headline
      const b = doc.layers.find((l) => l.name === '하단 띠')!;
      expect(b.width).toBe(w);
    }
  });

  it('reconfigures only the active page — other pages keep their ratio, edits and locks', () => {
    const doc = simpleDoc();
    const p2 = addPage(doc, {
      name: '페이지 2',
      artboard: { width: 1080, height: 1350, background: '#FFFFFF' },
      layers: [],
    });
    expect(p2).not.toBeNull();
    const t2 = createTextLayer(doc, { name: '둘째 제목', text: '둘째 페이지 편집본' });
    Object.assign(t2, { x: 60, y: 80, width: 800, height: 120, fontSize: 72, locked: true });
    addLayer(doc, t2);
    syncActivePage(doc);
    expect(doc.pages).toHaveLength(2);
    expect(doc.activePageIndex).toBe(1);

    // resize ONLY page 2 (active page)
    const res = reconfigureRatio(doc, 1080, 1920, {});
    expect(res.changed).toBe(true);
    syncActivePage(doc);
    expect(doc.pages[1].artboard).toMatchObject({ width: 1080, height: 1920 });
    expect(doc.pages[1].layers).toHaveLength(1);
    const kept = doc.pages[1].layers[0];
    expect(kept.type === 'text' && kept.text).toBe('둘째 페이지 편집본');
    expect(kept.locked).toBe(true);
    // page 1 untouched: ratio, layers, text
    expect(doc.pages[0].artboard).toMatchObject({ width: 1080, height: 1080 });
    expect(doc.pages[0].layers).toHaveLength(4);
    const t1 = doc.pages[0].layers.find((l) => l.name === '제목');
    expect(t1 && t1.type === 'text' && t1.text).toBe('좋은 디자인');
    // ids remain unique across pages; document still validates
    const ids = doc.pages.flatMap((p) => p.layers.map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(parseDocument(JSON.parse(JSON.stringify(doc))).pages.map((p) => p.artboard.width)).toEqual([1080, 1080]);
    expect(parseDocument(JSON.parse(JSON.stringify(doc))).pages[1].artboard.height).toBe(1920);
  });

  it('duplicate / rename / move / switch keep edited text and locked layers across pages', () => {
    const doc = simpleDoc();
    const title = doc.layers.find((l) => l.name === '제목')!;
    if (title.type === 'text') {
      title.text = '사용자가 직접 고친 제목';
      title.fontFamily = 'IBM Plex Sans KR';
    }
    title.locked = true;
    syncActivePage(doc);

    addPage(doc, { name: '빈 페이지', artboard: { width: 1080, height: 1080, background: '#FFFFFF' }, layers: [] });
    syncActivePage(doc);
    const dup = duplicatePageAt(doc, 0);
    expect(dup).not.toBeNull();
    expect(doc.activePageIndex).toBe(1);
    const dupTitle = doc.pages[1].layers.find((l) => l.name === '제목');
    expect(dupTitle && dupTitle.type === 'text' && dupTitle.text).toBe('사용자가 직접 고친 제목');
    expect(dupTitle?.locked).toBe(true);
    expect(dupTitle && dupTitle.type === 'text' && dupTitle.fontFamily).toBe('IBM Plex Sans KR');

    expect(renamePage(doc, 1, '복제본')).toBe(true);
    expect(movePage(doc, 1, 2)).toBe(true);
    expect(doc.pages[2].name).toBe('복제본');
    expect(switchPage(doc, 0)).toBe(true);
    const orig = doc.layers.find((l) => l.name === '제목');
    expect(orig && orig.type === 'text' && orig.text).toBe('사용자가 직접 고친 제목');
    expect(orig?.locked).toBe(true);
    expect(doc.pages.map((p) => p.name)[0]).toBe('페이지 1');
  });
});
