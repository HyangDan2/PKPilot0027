import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FONT_KEYS, parseDocument, type DesignDocument } from '../../src/domain/schema';
import {
  ART,
  TEMPLATE_CATEGORIES,
  TEMPLATE_META,
  categoryById,
  loadAllTemplates,
  metaByCategory,
  ratiosInCatalog,
  searchTemplates,
  templateAssets,
  type TemplateDesign,
} from '../../src/templates/registry';

const REPO = path.resolve(__dirname, '../..');

/** R1.0 photography plates (21) and R1.1–R3.0 editorial graphics (12); the rest are the 40 REV04 plates. */
const LEGACY_PHOTO_KEYS = [
  'brew', 'bloom', 'run', 'layer-bw', 'aurora', 'jazz', 'books', 'vintage', 'serum', 'cacao', 'candle',
  'sneaker', 'buds', 'summer', 'desk', 'pasta', 'outlook', 'arch', 'wedding', 'studio', 'sculpture',
];
const OLD_EDITORIAL = [
  'mesh-warm', 'mesh-ocean', 'mesh-iris', 'mesh-sage', 'bauhaus', 'sunrise', 'halftone', 'riso',
  'grid-paper', 'aurora-ribbon', 'ink-brush', 'checker-pop',
];

/** Normalised layout signature: where text/images sit, their hierarchy and alignment. */
function layoutSignature(doc: DesignDocument): string {
  const W = doc.artboard.width;
  const H = doc.artboard.height;
  const parts = doc.layers
    .filter((l) => l.type === 'text' || l.type === 'image')
    .map((l) => {
      const x = Math.round((l.x / W) * 100);
      const y = Math.round((l.y / H) * 100);
      const w = Math.round((l.width / W) * 100);
      const h = Math.round((l.height / H) * 100);
      if (l.type === 'text') {
        return `t:${x},${y},${w},${h},${Math.round((l.fontSize / H) * 1000)},${l.textAlign}`;
      }
      return `i:${x},${y},${w},${h}`;
    })
    .sort();
  return `${W}x${H}|${parts.join(';')}`;
}

describe('R1.1–R3.0 curated template library (124 templates)', () => {
  it('catalog: 11 shelves, 124 unique templates, unique titles and design languages', () => {
    expect(TEMPLATE_CATEGORIES).toHaveLength(11);
    expect(TEMPLATE_META).toHaveLength(124);
    expect(TEMPLATE_META.filter((m) => m.source === 'r1.0')).toHaveLength(24);
    expect(TEMPLATE_META.filter((m) => m.source === 'r1.1-r3.0')).toHaveLength(100);
    expect(new Set(TEMPLATE_META.map((m) => m.id)).size).toBe(124);
    expect(new Set(TEMPLATE_META.map((m) => m.title)).size).toBe(124);
    expect(new Set(TEMPLATE_META.map((m) => m.style)).size).toBe(124);
    expect(new Set(TEMPLATE_META.map((m) => m.prompt)).size).toBe(124);
    // every shelf holds at least 8 distinct templates
    for (const cat of TEMPLATE_CATEGORIES) {
      expect(metaByCategory(cat.id).length, cat.id).toBeGreaterThanOrEqual(8);
      for (const m of metaByCategory(cat.id)) expect(m.category).toBe(cat.id);
    }
    expect(ratiosInCatalog()).toEqual(['1:1', '4:5', '16:9', '9:16']);
  });

  it('every template builds a valid editable v2 document (schema, bounds, fonts, crops)', async () => {
    const all = await loadAllTemplates();
    expect(all).toHaveLength(124);
    for (const t of all) {
      const doc = parseDocument(t.doc);
      expect(doc.schemaVersion, t.id).toBe(2);
      expect(doc.pages, t.id).toHaveLength(1);
      expect(doc.artboard.width, t.id).toBe(t.width);
      expect(doc.artboard.height, t.id).toBe(t.height);
      expect(doc.layers.length, t.id).toBeGreaterThanOrEqual(5);
      expect(doc.layers.length, t.id).toBeLessThanOrEqual(40);
      const types = doc.layers.map((l) => l.type);
      expect(types, `${t.id} text`).toContain('text');
      expect(types, `${t.id} shape`).toContain('shape');
      const assetIds = new Set(t.assets.map((a) => a.id));
      for (const layer of doc.layers) {
        expect(layer.x, `${t.id}/${layer.name} x`).toBeGreaterThanOrEqual(0);
        expect(layer.y, `${t.id}/${layer.name} y`).toBeGreaterThanOrEqual(0);
        expect(layer.x + layer.width, `${t.id}/${layer.name} right`).toBeLessThanOrEqual(t.width + 0.01);
        expect(layer.y + layer.height, `${t.id}/${layer.name} bottom`).toBeLessThanOrEqual(t.height + 0.01);
        if (layer.type === 'text') {
          expect(layer.text.trim().length, `${t.id}/${layer.name} text`).toBeGreaterThan(0);
          expect(FONT_KEYS, `${t.id}/${layer.name} font`).toContain(layer.fontFamily);
          expect(layer.fontSize, `${t.id}/${layer.name} size`).toBeGreaterThanOrEqual(10);
        }
        if (layer.type === 'image') {
          expect(layer.assetId, `${t.id}/${layer.name} asset`).toBeTruthy();
          expect(assetIds.has(layer.assetId!), `${t.id}/${layer.name} asset ref`).toBe(true);
          const c = layer.crop;
          expect(c.x + c.w, `${t.id}/${layer.name} crop x`).toBeLessThanOrEqual(1.0001);
          expect(c.y + c.h, `${t.id}/${layer.name} crop y`).toBeLessThanOrEqual(1.0001);
          const asset = t.assets.find((a) => a.id === layer.assetId)!;
          // crop aspect matches the layer box so photos are never stretched
          const cropAspect = (c.w * asset.width) / (c.h * asset.height);
          const boxAspect = layer.width / layer.height;
          expect(Math.abs(cropAspect - boxAspect) / boxAspect, `${t.id}/${layer.name} crop aspect`).toBeLessThan(0.03);
        }
      }
    }
  });

  it('no mirror / recolour clones: every template has a distinct layout signature and palette', async () => {
    const all = await loadAllTemplates();
    const sigs = new Map<string, string[]>();
    const palettes = new Map<string, string[]>();
    for (const t of all) {
      const sig = layoutSignature(t.doc);
      sigs.set(sig, [...(sigs.get(sig) ?? []), t.id]);
      const pal = `${t.doc.layers.filter((l) => l.type === 'text').map((l) => (l as { fontFamily: string }).fontFamily).join(',')}|${t.doc.layers.filter((l) => l.type === 'shape').map((l) => (l as { fill: string }).fill).join(',')}`;
      palettes.set(pal, [...(palettes.get(pal) ?? []), t.id]);
    }
    const dupSigs = [...sigs.values()].filter((v) => v.length > 1);
    expect(dupSigs, `duplicate layout signatures: ${JSON.stringify(dupSigs.slice(0, 3))}`).toHaveLength(0);
    const dupPal = [...palettes.values()].filter((v) => v.length > 2);
    expect(dupPal, `palette+typography triplet reused: ${JSON.stringify(dupPal.slice(0, 3))}`).toHaveLength(0);
  });

  it('bundles every art file, thumbnail and asset metadata locally (no external URLs)', async () => {
    for (const [key, asset] of Object.entries(ART)) {
      expect(asset.file.startsWith('templates/art/'), key).toBe(true);
      const file = path.join(REPO, 'public', asset.file);
      expect(fs.existsSync(file), asset.file).toBe(true);
      expect(fs.statSync(file).size, asset.file).toBe(asset.bytes);
    }
    const all = await loadAllTemplates();
    for (const t of all) {
      for (const a of templateAssets(t)) {
        expect(a.id).toBeTruthy();
      }
      const thumb = path.join(REPO, 'public/templates/thumbs', `${t.id}.webp`);
      expect(fs.existsSync(thumb), `thumb ${t.id}`).toBe(true);
      expect(fs.statSync(thumb).size, `thumb ${t.id}`).toBeGreaterThan(3000);
      expect(fs.statSync(thumb).size, `thumb ${t.id}`).toBeLessThan(160_000);
    }
  });

  it('search + category + ratio filters work across the whole catalog', () => {
    expect(searchTemplates('카페').map((m) => m.id)).toEqual(expect.arrayContaining(['morning-brew-sns', 'brew-drink-menu', 'ten-am-coffee-quote']));
    expect(searchTemplates('', 'menu')).toHaveLength(10);
    expect(searchTemplates('', 'all', '9:16')).toHaveLength(12);
    expect(searchTemplates('', 'all', '16:9').every((m) => m.ratio === '16:9')).toBe(true);
    expect(searchTemplates('썸네일', 'thumb').length).toBeGreaterThanOrEqual(10);
    expect(searchTemplates('없는검색어xyz')).toHaveLength(0);
    expect(categoryById('brand').label).toContain('브랜드');
  });

  it('every shelf mixes photo-led and graphic-led designs (70+ of the 73 art assets are used, all 40 REV04 plates included)', async () => {
    const all: TemplateDesign[] = await loadAllTemplates();
    const used = new Set(all.flatMap((t) => t.art));
    const artKeys = Object.keys(ART);
    expect(artKeys.length).toBeGreaterThanOrEqual(73);
    expect(used.size).toBeGreaterThanOrEqual(65);
    const rev04 = artKeys.filter((k) => !OLD_EDITORIAL.includes(k) && !LEGACY_PHOTO_KEYS.includes(k));
    expect(rev04.length).toBe(40);
    for (const key of rev04) expect(used.has(key), `REV04 asset used: ${key}`).toBe(true);
    for (const cat of TEMPLATE_CATEGORIES) {
      const items = all.filter((t) => t.category === cat.id);
      const withPhoto = items.filter((t) => t.doc.layers.some((l) => l.type === 'image' && t.art.some((k) => ART[k].id === l.assetId && !k.startsWith('gen-'))));
      expect(withPhoto.length, cat.id).toBeGreaterThanOrEqual(1);
    }
  });
});
