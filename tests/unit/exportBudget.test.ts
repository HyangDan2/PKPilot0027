import { describe, expect, it } from 'vitest';
import { createBlankDocument } from '../../src/domain/defaults';
import {
  ExportLimitError,
  MAX_EXPORT_PIXELS,
  MAX_EXPORT_SIDE,
  evaluateExportBudget,
  exportPdf,
  exportPng,
  expectedPixelSize,
} from '../../src/editor/exporters';

function docOf(width: number, height: number) {
  return createBlankDocument({ name: 'budget', width, height, withStarter: false });
}

describe('REV01 P2 — raster export pixel/memory budget', () => {
  it('allows the documented normal high-resolution exports', () => {
    const cases: Array<[number, number, number, string]> = [
      [1600, 900, 2, '3200×1800'],
      [1080, 1080, 3, '3240×3240'],
      [1200, 675, 2, '2400×1350'], // PDF 1200×675pt raster
      [1080, 1350, 4, '4320×5400'],
      [1600, 900, 4, '6400×3600'],
    ];
    for (const [w, h, scale, label] of cases) {
      const budget = evaluateExportBudget(docOf(w, h), scale);
      expect(budget.allowed, `${label} should be allowed`).toBe(true);
      expect(budget.reason).toBeNull();
      expect(budget.pixels).toBeLessThanOrEqual(MAX_EXPORT_PIXELS);
      expect(budget.rgbaBytes).toBe(budget.pixels * 4);
      expect(budget.recommendedScale).toBe(0);
    }
  });

  it('blocks oversized exports and recommends the largest allowed lower scale', () => {
    // 2500×2500 @2x = 5000×5000 = 25M px > 24M → 1x allowed
    const a = evaluateExportBudget(docOf(2500, 2500), 2);
    expect(a.allowed).toBe(false);
    expect(a.pixels).toBe(25_000_000);
    expect(a.rgbaBytes).toBe(100_000_000);
    expect(a.recommendedScale).toBe(1);
    expect(a.reason).toContain('상한');

    // 1080×1920 @4x = 4320×7680 = 33.18M px → 3x (18.66M) allowed
    const b = evaluateExportBudget(docOf(1080, 1920), 4);
    expect(b.allowed).toBe(false);
    expect(b.recommendedScale).toBe(3);

    // 6000×6000 (max artboard) @1x = 36M px → even 1x blocked, no recommendation
    const c = evaluateExportBudget(docOf(6000, 6000), 1);
    expect(c.allowed).toBe(false);
    expect(c.recommendedScale).toBe(0);
    expect(expectedPixelSize(docOf(6000, 6000), 4)).toEqual({ width: 24000, height: 24000 });
    expect(evaluateExportBudget(docOf(6000, 6000), 4).pixels).toBe(576_000_000);
  });

  it('blocks a long side above the per-axis canvas limit even when total pixels fit', () => {
    const budget = evaluateExportBudget(docOf(6000, 500), 2); // 12000×1000 = 12M px but side 12000
    expect(budget.allowed).toBe(false);
    expect(budget.width).toBe(12000);
    expect(budget.reason).toContain(String(MAX_EXPORT_SIDE));
    expect(budget.recommendedScale).toBe(1);
    expect(evaluateExportBudget(docOf(6000, 500), 1).allowed).toBe(true);
  });

  it('allows the fractional 0.5x preview render path', () => {
    const budget = evaluateExportBudget(docOf(1600, 900), 0.5);
    expect(budget.allowed).toBe(true);
    expect(budget.width).toBe(800);
    expect(budget.height).toBe(450);
  });

  it('rejects over-limit PNG/PDF before any canvas allocation and keeps the document intact', async () => {
    const doc = docOf(6000, 6000);
    const snapshot = JSON.stringify(doc);
    await expect(exportPng(doc, {}, 4)).rejects.toBeInstanceOf(ExportLimitError);
    await expect(exportPng(doc, {}, 4)).rejects.toThrow(/PNG 24000×24000.*상한.*1x도 상한을 넘으므로/);
    await expect(exportPdf(doc, {}, 2)).rejects.toBeInstanceOf(ExportLimitError);
    await expect(exportPdf(doc, {}, 2)).rejects.toThrow(/PDF 12000×12000/);
    await expect(exportPng(docOf(2500, 2500), {}, 2)).rejects.toThrow(/배율을 1x로 낮추거나/);
    expect(JSON.stringify(doc)).toBe(snapshot);
  });
});
