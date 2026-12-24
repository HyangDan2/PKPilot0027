import { describe, expect, it } from 'vitest';
import { createBrandKit, createDefaultBrandKit } from '../../src/domain/defaults';
import {
  addLayer,
  alignLayers,
  applyLayerPatch,
  boundsOf,
  brandLogoLayer,
  createImageSlotLayer,
  createShapeLayer,
  createTextLayer,
  duplicateLayers,
  groupLayers,
  groupMemberIds,
  removeLayers,
  reorderLayer,
  resizeCopy,
  sanitizeCrop,
  scaleDocumentForRender,
  ungroupLayers,
  type LayerPatch,
} from '../../src/domain/documentOps';
import { createBlankDocument } from '../../src/domain/defaults';
import type { DesignDocument, TextLayer } from '../../src/domain/schema';

function docWith3(): DesignDocument {
  return createBlankDocument({ name: 'ops', width: 1000, height: 1000, withStarter: false });
}

describe('layer factories + patches', () => {
  it('creates text, shape and image slot layers inside the artboard', () => {
    const doc = docWith3();
    const text = createTextLayer(doc);
    expect(text.id).toMatch(/^l_/);
    expect(text.width).toBeGreaterThan(0);
    expect(createShapeLayer(doc, 'ellipse').shape).toBe('ellipse');
    expect(createImageSlotLayer(doc).assetId).toBeNull();
  });

  it('clamps geometry and rejects unsafe values in patches', () => {
    const doc = docWith3();
    const text = createTextLayer(doc);
    addLayer(doc, text);
    applyLayerPatch(doc, text.id, { fontSize: 9999, opacity: 9, rotation: 450, color: 'red; background:url(x)' } as LayerPatch);
    const updated = doc.layers.find((l) => l.id === text.id) as TextLayer;
    expect(updated.fontSize).toBe(600);
    expect(updated.opacity).toBe(1);
    expect(updated.rotation).toBe(90);
    expect(updated.color).toBe('#1D192B');
    applyLayerPatch(doc, text.id, { text: 'a\u0000b\u0007c\n둘째 줄' });
    expect(updated.text).toBe('abc\n둘째 줄');
  });

  it('sanitises crop rectangles', () => {
    const crop = sanitizeCrop({ x: 0.9, y: 0.1, w: 0.5, h: 0.2 });
    expect(crop.x + crop.w).toBeLessThanOrEqual(1.0001);
    expect(crop.w).toBeGreaterThanOrEqual(0.02);
    expect(sanitizeCrop({ x: 0, y: 0, w: 1, h: 1 })).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });
});

describe('document operations', () => {
  it('adds, deletes, duplicates and reorders layers', () => {
    const doc = docWith3();
    const a = createShapeLayer(doc, 'rect');
    const b = createShapeLayer(doc, 'ellipse');
    const c = createShapeLayer(doc, 'triangle');
    addLayer(doc, a);
    addLayer(doc, b);
    addLayer(doc, c);
    expect(doc.layers.map((l) => l.id)).toEqual([a.id, b.id, c.id]);
    expect(reorderLayer(doc, a.id, 'front')).toBe(true);
    expect(doc.layers[2].id).toBe(a.id);
    expect(reorderLayer(doc, a.id, 'back')).toBe(true);
    expect(doc.layers[0].id).toBe(a.id);
    expect(reorderLayer(doc, a.id, 'down')).toBe(false);

    const copies = duplicateLayers(doc, [b.id]);
    expect(copies).toHaveLength(1);
    const copy = doc.layers.find((l) => l.id === copies[0])!;
    expect(copy.name).toContain('복사');
    expect(copy.x).toBe(b.x + 24);

    expect(removeLayers(doc, [c.id])).toBe(true);
    expect(doc.layers.some((l) => l.id === c.id)).toBe(false);
  });

  it('aligns single layers to the artboard and groups to their bounds', () => {
    const doc = docWith3();
    const a = createShapeLayer(doc, 'rect');
    a.x = 10;
    a.y = 20;
    a.width = 100;
    a.height = 50;
    const b = createShapeLayer(doc, 'rect');
    b.x = 300;
    b.y = 400;
    b.width = 200;
    b.height = 100;
    addLayer(doc, a);
    addLayer(doc, b);

    alignLayers(doc, [a.id], 'centerX');
    expect(a.x + a.width / 2).toBeCloseTo(500, 1);
    alignLayers(doc, [a.id], 'bottom');
    expect(a.y + a.height).toBeCloseTo(1000, 1);

    alignLayers(doc, [a.id, b.id], 'left');
    const bounds = boundsOf([a, b])!;
    expect(a.x).toBeCloseTo(bounds.x, 1);
    expect(b.x).toBeCloseTo(bounds.x, 1);
    expect(boundsOf([])).toBeNull();
  });

  it('groups and ungroups layers logically', () => {
    const doc = docWith3();
    const a = createShapeLayer(doc, 'rect');
    const b = createTextLayer(doc);
    const c = createShapeLayer(doc, 'ellipse');
    addLayer(doc, a);
    addLayer(doc, b);
    addLayer(doc, c);
    expect(groupLayers(doc, [a.id])).toBeNull();
    const gid = groupLayers(doc, [a.id, b.id]);
    expect(gid).toBeTruthy();
    expect(groupMemberIds(doc, a.id).sort()).toEqual([a.id, b.id].sort());
    expect(groupMemberIds(doc, c.id)).toEqual([c.id]);
    expect(ungroupLayers(doc, [a.id])).toBe(true);
    expect(groupMemberIds(doc, a.id)).toEqual([a.id]);
  });
});

describe('resizeCopy — original preserved, uniform contain scaling', () => {
  it('creates a new document without mutating the source', () => {
    const source = createBlankDocument({ name: '원본', width: 1080, height: 1080, withStarter: false });
    const text = createTextLayer(source, { brand: createDefaultBrandKit() });
    text.x = 100;
    text.y = 100;
    text.width = 400;
    text.height = 100;
    text.fontSize = 80;
    const shape = createShapeLayer(source, 'rect');
    shape.x = 200;
    shape.y = 600;
    shape.width = 300;
    shape.height = 200;
    shape.strokeWidth = 10;
    shape.cornerRadius = 40;
    addLayer(source, text);
    addLayer(source, shape);
    const snapshot = JSON.stringify(source);

    const wide = resizeCopy(source, 1600, 900);
    expect(JSON.stringify(source)).toBe(snapshot);
    expect(wide.doc.id).not.toBe(source.id);
    expect(wide.doc.artboard).toEqual({ width: 1600, height: 900, background: '#FAFAFD' });
    expect(wide.scale).toBeCloseTo(900 / 1080, 5);
    const scaledText = wide.doc.layers.find((l) => l.type === 'text')!;
    expect(scaledText.width).toBeCloseTo(text.width * wide.scale, 0);
    expect(scaledText.height).toBeCloseTo(text.height * wide.scale, 0);
    if (scaledText.type === 'text') expect(scaledText.fontSize).toBeCloseTo(text.fontSize * wide.scale, 0);
    const scaledShape = wide.doc.layers.find((l) => l.type === 'shape')!;
    if (scaledShape.type === 'shape') {
      expect(scaledShape.strokeWidth).toBeCloseTo(10 * wide.scale, 1);
      expect(scaledShape.cornerRadius).toBeCloseTo(40 * wide.scale, 1);
    }
    // every new layer id is unique
    expect(new Set(wide.doc.layers.map((l) => l.id)).size).toBe(wide.doc.layers.length);

    const square = resizeCopy(source, 1080, 1080);
    expect(square.scale).toBe(1);
    const portrait = resizeCopy(source, 1080, 1350);
    expect(portrait.scale).toBe(1);
    expect(portrait.doc.artboard.height).toBe(1350);
    // square content is vertically centred in the taller artboard
    const centred = portrait.doc.layers.find((l) => l.type === 'text')!;
    expect(centred.x).toBeCloseTo(100, 0);
    expect(centred.y).toBeCloseTo(100 + (1350 - 1080) / 2, 0);
  });

  it('clamps to artboard limits', () => {
    const source = createBlankDocument({ name: 'lim', width: 1080, height: 1080 });
    const tiny = resizeCopy(source, 1, 1);
    expect(tiny.doc.artboard).toEqual({ width: 16, height: 16, background: '#FAFAFD' });
    const huge = resizeCopy(source, 99999, 99999);
    expect(huge.doc.artboard).toEqual({ width: 6000, height: 6000, background: '#FAFAFD' });
  });
});


describe('scaleDocumentForRender — render at target pixel size', () => {
  it('scales geometry, font size and stroke uniformly without mutating the source', () => {
    const doc = createBlankDocument({ name: 'r', width: 1000, height: 500, withStarter: false });
    const text = createTextLayer(doc, { text: '렌더' });
    addLayer(doc, text);
    applyLayerPatch(doc, text.id, { x: 100, y: 50, width: 400, height: 120, fontSize: 80, letterSpacing: 4 });
    const shape = createShapeLayer(doc, 'rect');
    addLayer(doc, shape);
    applyLayerPatch(doc, shape.id, { x: 20, y: 30, width: 200, height: 100, strokeWidth: 6, cornerRadius: 24 });
    const before = JSON.stringify(doc);

    const scaled = scaleDocumentForRender(doc, 2);
    expect(JSON.stringify(doc)).toBe(before);
    expect(scaled).not.toBe(doc);
    expect(scaled.artboard).toEqual({ width: 2000, height: 1000, background: doc.artboard.background });
    const t = scaled.layers.find((l) => l.type === 'text')!;
    expect(t.x).toBe(200);
    expect(t.width).toBe(800);
    if (t.type === 'text') {
      expect(t.fontSize).toBe(160);
      expect(t.letterSpacing).toBe(8);
    }
    const sh = scaled.layers.find((l) => l.type === 'shape')!;
    if (sh.type === 'shape') {
      expect(sh.strokeWidth).toBe(12);
      expect(sh.cornerRadius).toBe(48);
    }
    // scale 1 returns an equal, independent clone
    const same = scaleDocumentForRender(doc, 1);
    expect(same).toEqual(doc);
    expect(same).not.toBe(doc);
    // fractional scale rounds the artboard to whole pixels
    const half = scaleDocumentForRender(doc, 0.5);
    expect(half.artboard.width).toBe(500);
    expect(half.artboard.height).toBe(250);
  });
});

describe('brand helpers', () => {
  it('builds a logo layer that respects the asset aspect ratio', () => {
    const doc = docWith3();
    const kit = createBrandKit({ name: 'B', logoAssetId: 'as_logo' });
    const layer = brandLogoLayer(doc, kit, {
      id: 'as_logo',
      name: 'logo.png',
      mime: 'image/png',
      dataUrl: 'data:image/png;base64,AAAA',
      width: 400,
      height: 200,
      size: 10,
      createdAt: new Date().toISOString(),
    })!;
    expect(layer.assetId).toBe('as_logo');
    expect(layer.width / layer.height).toBeCloseTo(2, 2);
    expect(brandLogoLayer(doc, createBrandKit({ name: '빈' }))).toBeNull();
  });
});
