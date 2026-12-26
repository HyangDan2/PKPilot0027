import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FONT_KEYS, parseDocument } from '../../src/domain/schema';
import {
  findTemplate,
  searchTemplates,
  TEMPLATE_CATEGORIES,
  TEMPLATES,
  templateNumber,
  templatesByCategory,
} from '../../src/examples';

const REPO = path.resolve(__dirname, '../..');

describe('R10 REV02 — 24-template editable library', () => {
  it('ships exactly 24 templates: 6 shelves × 4 distinct design languages', () => {
    expect(TEMPLATES).toHaveLength(24);
    expect(TEMPLATE_CATEGORIES).toHaveLength(6);
    for (const cat of TEMPLATE_CATEGORIES) {
      const items = templatesByCategory(cat.id);
      expect(items, cat.id).toHaveLength(4);
      for (const item of items) expect(item.category).toBe(cat.id);
    }
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(24);
    expect(new Set(TEMPLATES.map((t) => t.title)).size).toBe(24);
    expect(new Set(TEMPLATES.map((t) => t.style)).size).toBe(24);
    expect(new Set(TEMPLATES.map((t) => t.prompt)).size).toBe(24);
    // canonical t01…t24 numbering follows catalog order
    expect(templateNumber(TEMPLATES[0].id)).toBe(1);
    expect(templateNumber(TEMPLATES[23].id)).toBe(24);
  });

  it('every template is a valid, fully editable Fabric document inside its artboard', () => {
    for (const t of TEMPLATES) {
      const doc = parseDocument(t.doc);
      expect(doc.artboard.width, t.id).toBe(t.width);
      expect(doc.artboard.height, t.id).toBe(t.height);
      expect(doc.layers.length, t.id).toBeGreaterThanOrEqual(7);
      expect(doc.layers.length, t.id).toBeLessThanOrEqual(20);

      const types = doc.layers.map((l) => l.type);
      expect(types, `${t.id} text`).toContain('text');
      expect(types, `${t.id} shape`).toContain('shape');

      const assetIds = new Set(t.assets.map((a) => a.id));
      const imageLayers = doc.layers.filter((l) => l.type === 'image');
      if (imageLayers.length) {
        expect(types, `${t.id} image`).toContain('image');
      }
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
        }
      }
    }
  });

  it('uses varied formats: 1:1 SNS, 4:5 posters/ads/invites, 16:9 banners/covers', () => {
    const ratioOf = (w: number, h: number) => (Math.abs(w / h - 1) < 0.01 ? '1:1' : Math.abs(w / h - 0.8) < 0.01 ? '4:5' : Math.abs(w / h - 16 / 9) < 0.01 ? '16:9' : 'other');
    for (const t of TEMPLATES) {
      expect(ratioOf(t.width, t.height), t.id).toBe(t.ratio);
    }
    expect(new Set(templatesByCategory('sns').map((t) => t.ratio))).toEqual(new Set(['1:1']));
    expect(new Set(templatesByCategory('poster').map((t) => t.ratio))).toEqual(new Set(['4:5']));
    expect(new Set(templatesByCategory('product').map((t) => t.ratio))).toEqual(new Set(['4:5']));
    expect(new Set(templatesByCategory('banner').map((t) => t.ratio))).toEqual(new Set(['16:9']));
    expect(new Set(templatesByCategory('cover').map((t) => t.ratio))).toEqual(new Set(['16:9']));
    expect(new Set(templatesByCategory('invite').map((t) => t.ratio))).toEqual(new Set(['4:5']));
  });

  it('bundles every photo asset and compressed thumbnail locally (no external URLs)', () => {
    const seenAssets = new Set<string>();
    for (const t of TEMPLATES) {
      for (const asset of t.assets) {
        expect(seenAssets.has(asset.id), `duplicate asset ${asset.id}`).toBe(false);
        seenAssets.add(asset.id);
        expect(asset.file.startsWith('templates/art/')).toBe(true);
        const artFile = path.join(REPO, 'public', asset.file);
        expect(fs.existsSync(artFile), asset.file).toBe(true);
        expect(fs.statSync(artFile).size, asset.file).toBe(asset.bytes);
        expect(asset.width).toBeGreaterThanOrEqual(1000);
        expect(asset.height).toBeGreaterThanOrEqual(900);
      }
      const thumb = path.join(REPO, 'public/templates/thumbs', `${t.id}.webp`);
      expect(fs.existsSync(thumb), `thumb ${t.id}`).toBe(true);
      expect(fs.statSync(thumb).size).toBeGreaterThan(3000);
      expect(fs.statSync(thumb).size).toBeLessThan(120_000);
    }
    // every shelf mixes photo-led designs (at least 2) + typographic/graphic-led ones
    for (const cat of TEMPLATE_CATEGORIES) {
      expect(templatesByCategory(cat.id).filter((t) => t.assets.length > 0).length, cat.id).toBeGreaterThanOrEqual(2);
    }
    expect(TEMPLATES.filter((t) => t.assets.length === 0).map((t) => t.id).sort()).toEqual([
      'birthday-invite',
      'pitch-cover',
      'strategy-cover',
    ]);
  });

  it('opens from a fresh id namespace (library documents are never mutated by the copy)', () => {
    for (const t of TEMPLATES) {
      expect(t.doc.id.startsWith('tpl_'), t.id).toBe(true);
      expect(t.doc.layers.every((l) => !l.id.includes(' '))).toBe(true);
    }
  });

  it('featured strip is curated to 4 templates, one per major format contrast', () => {
    const featured = TEMPLATES.filter((t) => t.featured);
    expect(featured.map((t) => t.id)).toEqual([
      'morning-brew-sns',
      'aurora-poster',
      'nova-buds-banner',
      'wedding-invite',
    ]);
  });

  it('filters by shelf and searches Korean/English keywords across the library', () => {
    expect(searchTemplates('', 'poster')).toHaveLength(4);
    expect(searchTemplates('카페').map((t) => t.id)).toContain('morning-brew-sns');
    expect(searchTemplates('럭셔리').map((t) => t.id)).toEqual(expect.arrayContaining(['aurora-poster', 'serum-ad']));
    expect(searchTemplates('배너', 'banner')).toHaveLength(4);
    expect(searchTemplates('16:9', 'cover')).toHaveLength(4);
    expect(searchTemplates('초대장').map((t) => t.id)).toEqual(expect.arrayContaining(['wedding-invite', 'birthday-invite']));
    expect(searchTemplates('없는검색어xyz')).toHaveLength(0);
    expect(findTemplate('serum-ad')?.title).toContain('MAISON ONYX');
    expect(findTemplate('nope')).toBeUndefined();
    // shelf filter is honoured by search too
    expect(searchTemplates('럭셔리', 'product').every((t) => t.category === 'product')).toBe(true);
  });
});
