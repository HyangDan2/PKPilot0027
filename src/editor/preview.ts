import type { AssetRecord, DesignDocument } from '../domain/schema';
import { exportPng } from './exporters';

/** Render a document to a PNG data URL for the AI draft preview modal (no UI/selection). */
export async function renderDocumentPreview(
  doc: DesignDocument,
  assets: Record<string, AssetRecord>,
  scale?: number,
): Promise<string> {
  let chosen = scale;
  if (!chosen) {
    const maxDim = Math.max(doc.artboard.width, doc.artboard.height);
    chosen = 1;
    if (maxDim > 1400) {
      const half = doc.artboard.width * 0.5;
      const halfH = doc.artboard.height * 0.5;
      if (Number.isInteger(half) && Number.isInteger(halfH)) chosen = 0.5;
    }
  }
  const res = await exportPng(doc, assets, chosen);
  return res.dataUrl;
}
