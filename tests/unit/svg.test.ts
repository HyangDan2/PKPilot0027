import { describe, expect, it } from 'vitest';
import { createBlankDocument } from '../../src/domain/defaults';
import {
  addLayer,
  applyLayerPatch,
  createImageSlotLayer,
  createShapeLayer,
  createTextLayer,
} from '../../src/domain/documentOps';
import { docToSvg, wrapTextForSvg } from '../../src/domain/svgExport';
import type { AssetRecord } from '../../src/domain/schema';

const measure = (text: string, font: string) => {
  const size = Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 16);
  return Array.from(text).length * size * 0.6;
};

const asset: AssetRecord = {
  id: 'as_img',
  name: 'photo.png',
  mime: 'image/png',
  dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
  width: 400,
  height: 200,
  size: 20,
  createdAt: new Date().toISOString(),
};

describe('SVG export (real vector + explicit unsupported notes)', () => {
  it('wraps long text by measured width', () => {
    const lines = wrapTextForSvg('가나다라마바사 아자차카타파하', 100, 20, 400, 'Noto Sans KR', 0, measure);
    expect(lines.length).toBeGreaterThan(1);
    const empty = wrapTextForSvg('첫줄\n\n셋째줄', 500, 20, 400, 'Noto Sans KR', 0, measure);
    expect(empty).toEqual(['첫줄', '', '셋째줄']);
  });

  it('serialises shapes and text as vector elements, skips hidden layers', () => {
    const doc = createBlankDocument({ name: 'SVG <테스트>', width: 800, height: 600, withStarter: false });
    const rect = createShapeLayer(doc, 'rect');
    addLayer(doc, rect);
    applyLayerPatch(doc, rect.id, { x: 10, y: 20, width: 200, height: 100, fill: '#112233', stroke: '#FF0000', strokeWidth: 4, cornerRadius: 12, rotation: 30 });
    const ellipse = createShapeLayer(doc, 'ellipse');
    addLayer(doc, ellipse);
    applyLayerPatch(doc, ellipse.id, { x: 300, y: 50, width: 120, height: 80, fill: 'transparent', stroke: 'transparent', strokeWidth: 0 });
    const triangle = createShapeLayer(doc, 'triangle');
    addLayer(doc, triangle);
    const text = createTextLayer(doc, { text: '안녕 <SVG> & "따옴표"' });
    addLayer(doc, text);
    applyLayerPatch(doc, text.id, { x: 40, y: 300, width: 400, height: 80, fontSize: 40, color: '#334455', textAlign: 'center' });
    const hidden = createShapeLayer(doc, 'rect');
    addLayer(doc, hidden);
    applyLayerPatch(doc, hidden.id, { visible: false });

    const { svg, warnings } = docToSvg(doc, {}, { measure, exportedAt: '2026-12-24T00:00:00.000Z' });
    expect(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(svg).toContain('width="800" height="600" viewBox="0 0 800 600"');
    expect(svg).toContain('<rect x="0" y="0" width="800" height="600" fill="#FAFAFD" />');
    expect(svg).toContain('<rect x="0" y="0" width="200" height="100" rx="12" ry="12" fill="#112233" stroke="#FF0000" stroke-width="4" />');
    expect(svg).toContain('<ellipse cx="60" cy="40" rx="60" ry="40" fill="none" stroke="none" />');
    expect(svg).toContain('<polygon points="');
    expect(svg).toContain('transform="translate(10 20) rotate(30)"');
    expect(svg).toContain('안녕 &lt;SVG&gt; &amp; &quot;따옴표&quot;');
    expect(svg).toContain('font-family="&quot;Noto Sans KR Variable&quot;, &quot;Noto Sans KR&quot;');
    expect(svg).toContain('text-anchor="middle"');
    expect(svg).not.toContain(`layer-${hidden.id}`);
    expect(svg).not.toContain('<script');
    expect(warnings).toEqual([]);
    expect(svg).toContain('&quot;unsupported&quot;:[]');
  });

  it('embeds raster images with a clip-path crop window and warns on empty slots', () => {
    const doc = createBlankDocument({ name: 'img', width: 1000, height: 1000, withStarter: false });
    const slot = createImageSlotLayer(doc, { assetId: 'as_img', width: 200, height: 100 });
    addLayer(doc, slot);
    applyLayerPatch(doc, slot.id, { crop: { x: 0.25, y: 0.5, w: 0.5, h: 0.5 }, opacity: 0.5 });
    const empty = createImageSlotLayer(doc, { name: '빈 슬롯' });
    addLayer(doc, empty);

    const { svg, warnings } = docToSvg(doc, { as_img: asset }, { measure });
    expect(svg).toContain(`<clipPath id="clip-${slot.id}"><rect x="0" y="0" width="200" height="100" /></clipPath>`);
    expect(svg).toContain(`clip-path="url(#clip-${slot.id})"`);
    expect(svg).toContain('href="data:image/png;base64,iVBORw0KGgo="');
    // crop: 400x200 source, crop 0.5x0.5 → 200x100 source window scaled 1:1, offset -100,-100
    expect(svg).toContain('x="-100" y="-100" width="400" height="200"');
    expect(svg).toContain('opacity="0.5"');
    expect(svg).toContain('IMAGE SLOT');
    expect(warnings.length).toBeGreaterThanOrEqual(1);
    expect(warnings[0]).toContain('빈 슬롯');
    expect(svg).toContain('&quot;unsupported&quot;:');
  });

  it('notes system-font substitution when text measurement exceeds its box', () => {
    const doc = createBlankDocument({ name: 't', width: 400, height: 400, withStarter: false });
    const text = createTextLayer(doc, { text: '측정' });
    addLayer(doc, text);
    applyLayerPatch(doc, text.id, { width: 600, height: 60, fontSize: 60 });
    const { svg, warnings } = docToSvg(doc, {}, { measure: (t) => Array.from(t).length * 60 * 0.6 + 1, exportedAt: '2026-01-01T00:00:00Z' });
    expect(warnings).toEqual([]);
    expect(svg).toContain('Text references system fonts');
  });
});
