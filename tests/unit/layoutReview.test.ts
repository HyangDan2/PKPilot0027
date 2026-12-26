import { describe, expect, it } from 'vitest';
import {
  autoFixLayout,
  blendHex,
  contrastRatio,
  countWrappedLines,
  heuristicTextMeasure,
  reviewDocumentLayout,
} from '../../src/domain/layoutReview';
import { createBlankDocument } from '../../src/domain/defaults';
import { addLayer, applyLayerPatch, createShapeLayer, createTextLayer, type LayerPatch } from '../../src/domain/documentOps';
import type { AssetRecord, DesignDocument, Layer } from '../../src/domain/schema';

const asset = (id: string, width: number, height: number): AssetRecord => ({
  id,
  name: `${id}.png`,
  mime: 'image/png',
  dataUrl: 'data:image/png;base64,AAAA',
  width,
  height,
  size: 4,
  createdAt: '2026-12-26T00:00:00.000Z',
});

function baseDoc(bg = '#101018'): DesignDocument {
  return createBlankDocument({ name: '테스트', width: 1080, height: 1080, withStarter: false, background: bg });
}

function pushText(doc: DesignDocument, text: string, patch: LayerPatch): Layer {
  const layer = createTextLayer(doc, { text });
  addLayer(doc, layer);
  applyLayerPatch(doc, layer.id, patch);
  return doc.layers.find((l) => l.id === layer.id)!;
}

function pushShape(doc: DesignDocument, patch: LayerPatch): Layer {
  const layer = createShapeLayer(doc, 'rect');
  addLayer(doc, layer);
  applyLayerPatch(doc, layer.id, patch);
  return doc.layers.find((l) => l.id === layer.id)!;
}

function syncPage(doc: DesignDocument) {
  doc.pages[0].layers = structuredClone(doc.layers);
  doc.pages[0].artboard = { ...doc.artboard };
}

describe('REV06 Phase 2 — render-based layout review', () => {
  it('measures Korean wraps with the deterministic fallback and counts explicit lines', () => {
    const style = { fontSize: 20, fontWeight: 700, fontFamily: 'Noto Sans KR', letterSpacing: 0 };
    // 7 Hangul syllables × 20px = 140px → wraps into 2 lines inside 100px
    expect(heuristicTextMeasure('가나다라마바사', style)).toBeCloseTo(140, 1);
    expect(countWrappedLines('가나다라마바사', 100, heuristicTextMeasure, style)).toBe(2);
    expect(countWrappedLines('가나다\n라마바', 500, heuristicTextMeasure, style)).toBe(2);
    expect(countWrappedLines('', 500, heuristicTextMeasure, style)).toBe(1);
    expect(heuristicTextMeasure('가나다', { ...style, letterSpacing: 4 })).toBeCloseTo(60 + 8, 1);
  });

  it('contrast math matches WCAG reference values and alpha blending', () => {
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 1);
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 2);
    expect(blendHex('#FFFFFF', '#000000', 0.5)).toBe('#808080');
  });

  it('flags overflow, contrast, bounds, resolution and print PPI — while overlaps/whitespace are never defects', () => {
    const doc = baseDoc('#F5F5F5');
    // text with near-invisible color on #F5F5F5 + too short a box for the copy
    pushText(doc, '가나다라마바사아자차카타파하가나다라마바사', {
      x: 80,
      y: 80,
      width: 220,
      height: 40,
      fontSize: 28,
      lineHeight: 1.2,
      color: '#F5F5F5',
    });
    // intentional overlap: a second text box overlapping the first (decorative composition) — never flagged
    pushText(doc, 'OVERLAP', { x: 120, y: 100, width: 180, height: 40, fontSize: 22, color: '#333333' });
    const outside = pushShape(doc, { x: 1000, y: 1000, width: 300, height: 200, fill: '#FF0000' });
    // small original stretched 3× → low_resolution + print PPI info
    const imgBase = createShapeLayer(doc, 'rect');
    const imageLayer = {
      ...imgBase,
      id: 'l_img_small',
      type: 'image' as const,
      name: '작은 원본 사진',
      x: 100,
      y: 460,
      width: 600,
      height: 600,
      assetId: 'as_tiny',
      crop: { x: 0, y: 0, w: 1, h: 1 },
    } as unknown as Layer;
    doc.layers.push(imageLayer);
    // text on top of the photo: contrast is intentionally skipped (design overlay)
    pushText(doc, '사진 위 타이틀', { x: 120, y: 560, width: 500, height: 70, fontSize: 40, color: '#FFFFFF' });
    syncPage(doc);

    const assets = { as_tiny: asset('as_tiny', 200, 200) };
    const result = reviewDocumentLayout(doc, assets, { measureText: heuristicTextMeasure, printWidthMm: 300, minPrintPpi: 150 });
    const kinds = result.issues.map((i) => i.kind);
    expect(kinds).toContain('text_overflow');
    expect(kinds).toContain('contrast');
    expect(kinds).toContain('out_of_bounds');
    expect(kinds).toContain('low_resolution');
    expect(kinds).toContain('print_dpi');
    const print = result.issues.find((i) => i.kind === 'print_dpi')!;
    expect(print.severity).toBe('info');
    // only the artboard-out shape is out of bounds (not the overlapping composition)
    expect(result.issues.filter((i) => i.kind === 'out_of_bounds').map((i) => i.layerId)).toEqual([outside.id]);
    // overlaps & whitespace are never flagged
    expect(result.counts.overlapsFlagged).toBe(0);
    expect(result.issues.some((i) => /overlap|겹침|여백/.test(i.message))).toBe(false);
    // text over the image skipped for contrast (not flagged)
    expect(result.counts.contrastSkippedOverImage).toBe(1);
    expect(result.pass).toBe(false);
  });

  it('auto-fix runs ONE bounded pass: grows overflowing text, clamps bounds, swaps low-contrast color, respects locks', () => {
    const doc = baseDoc('#FFFFFF');
    const dark = pushText(doc, '보이지 않는 글자입니다 가나다라마바사', {
      x: 80,
      y: 80,
      width: 360,
      height: 40,
      fontSize: 30,
      lineHeight: 1.3,
      color: '#FFFFFF',
    });
    const locked = pushText(doc, '잠긴 글자', { x: 80, y: 400, width: 120, height: 30, fontSize: 30, color: '#FFFFFF', locked: true });
    const outside = pushShape(doc, { x: 1000, y: 1000, width: 200, height: 200, fill: '#22AA88' });
    // an overflow that cannot be fixed: near the artboard bottom, not enough room to grow
    const bottom = pushText(doc, '바닥에 붙은 아주 긴 문장입니다 줄이 넘칩니다 가나다라마바사아자차카타파하', {
      x: 80,
      y: 1040,
      width: 240,
      height: 30,
      fontSize: 26,
      lineHeight: 1.3,
      color: '#111111',
    });
    syncPage(doc);

    const lockedBefore = JSON.stringify(doc.layers.find((l) => l.id === locked.id));
    const textsBefore = doc.layers.filter((l) => l.type === 'text').map((l) => (l as { text: string }).text);
    const beforeDarkHeight = (doc.layers.find((l) => l.id === dark.id) as { height: number }).height;

    const fixed = autoFixLayout(doc, {}, { measureText: heuristicTextMeasure });
    expect(fixed.fixes.map((f) => f.kind).sort()).toEqual(['contrast', 'out_of_bounds', 'text_overflow']);
    expect(fixed.before.issues.some((i) => i.layerId === dark.id && i.kind === 'contrast')).toBe(true);
    const activePage = fixed.doc.pages[0];
    const darkAfter = activePage.layers.find((l) => l.id === dark.id) as { color: string; height: number };
    expect(darkAfter.color).toBe('#0F172A');
    expect(darkAfter.height).toBeGreaterThan(beforeDarkHeight);
    const outsideAfter = activePage.layers.find((l) => l.id === outside.id)!;
    expect(outsideAfter.x + outsideAfter.width).toBeLessThanOrEqual(1080.01);
    expect(outsideAfter.y + outsideAfter.height).toBeLessThanOrEqual(1080.01);
    // locked layer untouched
    expect(JSON.stringify(activePage.layers.find((l) => l.id === locked.id))).toBe(lockedBefore);
    // text content never altered
    expect(activePage.layers.filter((l) => l.type === 'text').map((l) => (l as { text: string }).text)).toEqual(textsBefore);
    // the unfixable overflow remains listed; nothing fixable left for the fixed layers
    expect(fixed.remaining.some((i) => i.layerId === bottom.id && i.kind === 'text_overflow' && !i.autoFixable)).toBe(true);
    expect(fixed.remaining.some((i) => i.layerId === dark.id)).toBe(false);
    expect(fixed.remaining.some((i) => i.layerId === outside.id)).toBe(false);
    // original doc untouched
    expect((doc.layers.find((l) => l.id === dark.id) as { color: string }).color).toBe('#FFFFFF');
    // a second pass is a no-op (no fix loop)
    const second = autoFixLayout(fixed.doc, {}, { measureText: heuristicTextMeasure });
    expect(second.fixes).toEqual([]);
  });

  it('large text gets the 3:1 WCAG threshold while body text requires 4.5:1', () => {
    const doc = baseDoc('#777777');
    pushText(doc, '큰 제목', { x: 80, y: 80, width: 500, height: 120, fontSize: 72, fontWeight: 700, color: '#FFFFFF' });
    syncPage(doc);
    const result = reviewDocumentLayout(doc, {}, { measureText: heuristicTextMeasure });
    // white on #777777 ≈ 4.48:1 → passes the large-text 3:1 threshold
    expect(contrastRatio('#FFFFFF', '#777777')).toBeGreaterThan(4.4);
    expect(result.issues.filter((i) => i.kind === 'contrast')).toHaveLength(0);
  });
});
