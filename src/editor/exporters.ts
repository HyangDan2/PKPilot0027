import { StaticCanvas } from 'fabric';
import { jsPDF } from 'jspdf';
import { scaleDocumentForRender } from '../domain/documentOps';
import { docToSvg, type SvgExportResult } from '../domain/svgExport';
import type { AssetRecord, DesignDocument } from '../domain/schema';
import { buildFabricObject, ensureCanvasFonts } from './fabricSync';

export const EXPORT_SCALES = [1, 2, 3, 4] as const;
export type ExportScale = (typeof EXPORT_SCALES)[number];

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
  for (const layer of scaled.layers) {
    const obj = await buildFabricObject(layer, { assets, static: true });
    if (obj) canvas.add(obj);
  }
  canvas.backgroundColor = scaled.artboard.background;
  canvas.renderAll();
  return { canvas, width, height };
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
  const expected = expectedPixelSize(doc, scale);
  const { canvas, width, height } = await buildStaticCanvas(doc, assets, scale);
  try {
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
  } finally {
    await canvas.dispose();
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
  const { width: aw, height: ah } = doc.artboard;
  const png = await exportPng(doc, assets, scale);
  const orientation = aw >= ah ? 'landscape' : 'portrait';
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
