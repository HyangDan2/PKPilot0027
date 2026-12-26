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
import { dataUrlFor, makeAsset } from './assetFixtures';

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
    expect(svg).toContain('font-family="&quot;Noto Sans KR&quot;, &quot;Pretendard Variable&quot;, Pretendard');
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

describe('REV01 P1 — SVG serializer safety (synthetic negative tests)', () => {
  const marker = 'PK27_NEG_MARKER';

  function parseXml(svg: string): Document {
    const doc = new DOMParser().parseFromString(svg, 'application/xml');
    expect(doc.getElementsByTagName('parsererror').length, 'SVG must stay well-formed XML').toBe(0);
    return doc;
  }

  it('never lets a tampered asset data URL escape into SVG attributes/elements (benign marker)', () => {
    const doc = createBlankDocument({ name: 'neg', width: 200, height: 200, withStarter: false });
    const slot = createImageSlotLayer(doc, { assetId: 'as_neg', width: 100, height: 100 });
    addLayer(doc, slot);
    // Bypasses the schema on purpose (direct serializer call) to exercise defence in depth.
    const badAsset = {
      ...makeAsset('as_neg'),
      dataUrl: `data:image/png;base64,${'A'.repeat(4096)}" data-injected="${marker}`,
    } as AssetRecord;
    const { svg, warnings } = docToSvg(doc, { as_neg: badAsset }, { measure, exportedAt: '2026-12-24T00:00:00.000Z' });
    const xml = parseXml(svg);
    expect(xml.querySelectorAll('[data-injected]').length).toBe(0);
    expect(xml.querySelectorAll('script, foreignObject').length).toBe(0);
    expect(svg).not.toContain(marker);
    expect(svg).not.toContain('data-injected');
    expect(svg).not.toContain('<image');
    expect(svg).toContain('IMAGE SLOT');
    expect(warnings.some((w) => w.includes('as_neg') && w.includes('래스터'))).toBe(true);
  });

  it('rejects MIME-mismatched / non-raster assets in the href and keeps a placeholder', () => {
    const doc = createBlankDocument({ name: 'neg2', width: 200, height: 200, withStarter: false });
    const slot = createImageSlotLayer(doc, { assetId: 'as_spoof', width: 100, height: 100 });
    addLayer(doc, slot);
    const spoof = { ...makeAsset('as_spoof'), dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' } as AssetRecord;
    const { svg, warnings } = docToSvg(doc, { as_spoof: spoof }, { measure });
    parseXml(svg);
    expect(svg).not.toContain('<image');
    expect(svg).not.toContain('data:image/svg+xml');
    expect(svg).toContain('IMAGE SLOT');
    expect(warnings.some((w) => w.includes('as_spoof'))).toBe(true);
  });

  it('escapes hostile layer/document names and strips XML-invalid control characters', () => {
    const doc = createBlankDocument({
      name: `T" onload="${marker}`,
      width: 320,
      height: 200,
      withStarter: false,
    });
    const rect = createShapeLayer(doc, 'rect');
    addLayer(doc, rect);
    applyLayerPatch(doc, rect.id, {
      name: `name"<&>"${marker}`,
      x: 10,
      y: 10,
      width: 50,
      height: 50,
    });
    const text = createTextLayer(doc, { text: `본문 <tag> & "${marker}"` });
    addLayer(doc, text);
    const { svg } = docToSvg(doc, {}, { measure });
    const xml = parseXml(svg);
    expect(xml.querySelectorAll('onload, tag, script').length).toBe(0);
    expect(xml.querySelectorAll('[onload]').length).toBe(0);
    const groups = xml.querySelectorAll('g[data-name]');
    const names = Array.from(groups).map((g) => g.getAttribute('data-name') ?? '');
    expect(names).toContain(`name"<&>"${marker}`);
    expect(xml.querySelector('title')?.textContent).toBe(`T" onload="${marker}`);
    // Hostile text stays text content only, never markup.
    const texts = Array.from(xml.querySelectorAll('text')).map((t) => t.textContent ?? '').join(' ');
    expect(texts).toContain(marker);
    expect(svg).not.toContain(`onload="${marker}"`);
  });

  it('keeps valid png / jpeg / webp / gif embeds, crop windows and Korean vector text', () => {
    const doc = createBlankDocument({ name: '정상 자산 <검증>', width: 800, height: 600, withStarter: false });
    const assets: Record<string, AssetRecord> = {};
    const mimes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;
    mimes.forEach((mime, i) => {
      const id = `as_${i}`;
      assets[id] = makeAsset(id, { mime, extra: `sample-${i}` });
      const slot = createImageSlotLayer(doc, { assetId: id, x: i * 100, y: 20, width: 80, height: 40 });
      addLayer(doc, slot);
      applyLayerPatch(doc, slot.id, { crop: { x: 0.1, y: 0.1, w: 0.5, h: 0.5 } });
    });
    const text = createTextLayer(doc, { text: '한글 제목 벡터' });
    addLayer(doc, text);
    const { svg, warnings } = docToSvg(doc, assets, { measure, exportedAt: '2026-12-24T00:00:00.000Z' });
    parseXml(svg);
    for (const mime of mimes) {
      expect(svg).toContain(`<image href="${dataUrlFor(mime, 'sample-'.concat(String(mimes.indexOf(mime))))}"`);
    }
    expect(svg).toContain('한글 제목 벡터');
    expect(svg.match(/<clipPath id="clip-/g)?.length).toBe(4);
    expect(svg).toContain('preserveAspectRatio="none"');
    expect(warnings).toEqual([]);
  });
});
