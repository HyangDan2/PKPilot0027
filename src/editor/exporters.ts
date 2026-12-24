import { StaticCanvas } from 'fabric';
import { jsPDF } from 'jspdf';
import { scaleDocumentForRender } from '../domain/documentOps';
import { docToSvg, type SvgExportResult } from '../domain/svgExport';
import type { AssetRecord, DesignDocument } from '../domain/schema';
import { buildFabricObject, ensureCanvasFonts } from './fabricSync';

export const EXPORT_SCALES = [1, 2, 3, 4] as const;
export type ExportScale = (typeof EXPORT_SCALES)[number];

/**
 * REV01 P2 — deterministic raster export budget.
 *
 * One pixel at export time holds 4 bytes (RGBA) in a single canvas buffer, and
 * the PNG make path briefly keeps more than one buffer (canvas + encoded
 * image). The ceiling is fixed (not device dependent) so behaviour is
 * reproducible everywhere:
 *   - total pixels: 24,000,000 px (RGBA estimate 96 MB per buffer)
 *   - one side:     8,192 px (typical browser canvas limits)
 * Normal high-resolution exports (1600×900 @2x, 1080×1080 @3x, PDF 1200×675pt)
 * stay far below these limits.
 */
export const MAX_EXPORT_PIXELS = 24_000_000;
export const MAX_EXPORT_SIDE = 8192;
export const MAX_EXPORT_RGBA_BYTES = MAX_EXPORT_PIXELS * 4;

export interface ExportBudget {
  allowed: boolean;
  width: number;
  height: number;
  pixels: number;
  rgbaBytes: number;
  maxPixels: number;
  maxSide: number;
  /** Largest standard scale (4→1) that fits the budget, or 0 when even 1x exceeds it. */
  recommendedScale: number;
  reason: string | null;
}

function budgetAt(doc: DesignDocument, scale: number): { width: number; height: number; pixels: number; reason: string | null } {
  const { width, height } = expectedPixelSize(doc, scale);
  const pixels = width * height;
  let reason: string | null = null;
  if (width > MAX_EXPORT_SIDE || height > MAX_EXPORT_SIDE) {
    reason = `한 변이 축당 상한 ${MAX_EXPORT_SIDE}px을 넘습니다 (${width}×${height})`;
  } else if (pixels > MAX_EXPORT_PIXELS) {
    reason = `픽셀 수 ${pixels} px가 상한 ${MAX_EXPORT_PIXELS} px을 넘습니다`;
  }
  return { width, height, pixels, reason };
}

export function evaluateExportBudget(doc: DesignDocument, scale: number): ExportBudget {
  const current = budgetAt(doc, scale);
  let recommendedScale = 0;
  if (current.reason) {
    for (const candidate of [...EXPORT_SCALES].reverse()) {
      if (candidate > Math.ceil(scale)) continue;
      if (!budgetAt(doc, candidate).reason) {
        recommendedScale = candidate;
        break;
      }
    }
  }
  return {
    allowed: current.reason === null,
    width: current.width,
    height: current.height,
    pixels: current.pixels,
    rgbaBytes: current.pixels * 4,
    maxPixels: MAX_EXPORT_PIXELS,
    maxSide: MAX_EXPORT_SIDE,
    recommendedScale,
    reason: current.reason,
  };
}

export class ExportLimitError extends Error {
  budget: ExportBudget;
  constructor(budget: ExportBudget, format: string) {
    const mb = Math.round(budget.rgbaBytes / (1024 * 1024));
    const advice =
      budget.recommendedScale >= 1
        ? `배율을 ${budget.recommendedScale}x로 낮추거나 아트보드를 줄여 주세요.`
        : '1x도 상한을 넘으므로 아트보드를 줄인 복제본을 만든 뒤 내보내 주세요.';
    super(
      `${format} ${budget.width}×${budget.height} (${budget.pixels} px, RGBA 약 ${mb} MB)는 내보내기 상한(${MAX_EXPORT_PIXELS} px · 축당 ${MAX_EXPORT_SIDE}px)을 넘습니다. ${advice}`,
    );
    this.name = 'ExportLimitError';
    this.budget = budget;
  }
}

export interface StaticRender {
  canvas: StaticCanvas;
  width: number;
  height: number;
}

/**
 * Fresh offscreen canvas rendered at 1:1 render units — no UI, zoom, or
 * selection handles. The document is scaled to the target resolution first
 * (instead of scaling the canvas transform) so text stays crisp at any scale.
 */
export async function buildStaticCanvas(
  doc: DesignDocument,
  assets: Record<string, AssetRecord>,
  scale = 1,
): Promise<StaticRender> {
  const budget = evaluateExportBudget(doc, scale);
  if (!budget.allowed) throw new ExportLimitError(budget, '렌더링');
  const scaled = scaleDocumentForRender(doc, scale);
  await ensureCanvasFonts(scaled);
  const width = scaled.artboard.width;
  const height = scaled.artboard.height;
  const canvas = new StaticCanvas(undefined, {
    width,
    height,
    enableRetinaScaling: false,
    backgroundColor: scaled.artboard.background,
    renderOnAddRemove: false,
  });
  try {
    for (const layer of scaled.layers) {
      const obj = await buildFabricObject(layer, { assets, static: true });
      if (obj) canvas.add(obj);
    }
    canvas.backgroundColor = scaled.artboard.background;
    canvas.renderAll();
    return { canvas, width, height };
  } catch (error) {
    // Never leave a partially allocated canvas behind when layer rendering fails.
    try {
      await canvas.dispose();
    } catch {
      /* ignore dispose failure */
    }
    throw error;
  }
}

export interface PngExportResult {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
}

export function expectedPixelSize(doc: DesignDocument, scale: number): { width: number; height: number } {
  return {
    width: Math.max(1, Math.round(doc.artboard.width * scale)),
    height: Math.max(1, Math.round(doc.artboard.height * scale)),
  };
}

export async function exportPng(
  doc: DesignDocument,
  assets: Record<string, AssetRecord>,
  scale: number,
): Promise<PngExportResult> {
  // Pre-flight budget check BEFORE any canvas allocation.
  const budget = evaluateExportBudget(doc, scale);
  if (!budget.allowed) throw new ExportLimitError(budget, 'PNG');
  const expected = expectedPixelSize(doc, scale);
  let canvas: StaticCanvas | null = null;
  try {
    const rendered = await buildStaticCanvas(doc, assets, scale);
    canvas = rendered.canvas;
    const { width, height } = rendered;
    if (width !== expected.width || height !== expected.height) {
      throw new Error(`PNG 크기 불일치: ${width}×${height} (기대 ${expected.width}×${expected.height})`);
    }
    const el = canvas.toCanvasElement(1, { width, height, left: 0, top: 0 });
    if (el.width !== expected.width || el.height !== expected.height) {
      throw new Error(`PNG 크기 불일치: ${el.width}×${el.height} (기대 ${expected.width}×${expected.height})`);
    }
    const dataUrl = el.toDataURL('image/png');
    const blob = await new Promise<Blob>((resolve, reject) => {
      el.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG 파일을 만들지 못했습니다.'))), 'image/png');
    });
    return { blob, dataUrl, width: el.width, height: el.height };
  } catch (error) {
    if (error instanceof ExportLimitError) throw error;
    const message = error instanceof Error ? error.message : '알 수 없는 오류';
    if (message.startsWith('PNG 크기 불일치') || message.startsWith('PNG 파일을 만들지 못했습니다')) throw error;
    throw new Error(`PNG 렌더링·인코딩 중 오류가 발생했습니다(메모리 부족 가능성): ${message}`);
  } finally {
    if (canvas) {
      try {
        await canvas.dispose();
      } catch {
        /* ignore dispose failure */
      }
    }
  }
}

export interface PdfExportResult {
  blob: Blob;
  widthPt: number;
  heightPt: number;
  orientation: 'portrait' | 'landscape';
}

/** 96 dpi CSS pixels → PDF points (1 px = 0.75 pt). */
export function pxToPt(px: number): number {
  return Math.round(px * 0.75 * 100) / 100;
}

export async function exportPdf(
  doc: DesignDocument,
  assets: Record<string, AssetRecord>,
  scale = 2,
): Promise<PdfExportResult> {
  const budget = evaluateExportBudget(doc, scale);
  if (!budget.allowed) throw new ExportLimitError(budget, 'PDF');
  const { width: aw, height: ah } = doc.artboard;
  const orientation = aw >= ah ? 'landscape' : 'portrait';
  try {
    const png = await exportPng(doc, assets, scale);
    const pdf = new jsPDF({
      orientation,
      unit: 'px',
      format: [aw, ah],
      hotfixes: ['px_scaling'],
      compress: true,
    });
    pdf.addImage(png.dataUrl, 'PNG', 0, 0, aw, ah, undefined, 'FAST');
    const blob = pdf.output('blob');
    return { blob, widthPt: pxToPt(aw), heightPt: pxToPt(ah), orientation };
  } catch (error) {
    if (error instanceof ExportLimitError) throw error;
    const message = error instanceof Error ? error.message : '알 수 없는 오류';
    throw new Error(`PDF 생성 중 오류가 발생했습니다: ${message}`);
  }
}

export function exportSvg(doc: DesignDocument, assets: Record<string, AssetRecord>): SvgExportResult {
  return docToSvg(doc, assets);
}

export function safeFileName(name: string, suffix: string): string {
  const base = name
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return `${base || 'design'}-${suffix}`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
