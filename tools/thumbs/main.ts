/**
 * Dev-only template renderer (never part of the production bundle).
 *
 * Served by Vite at /tools/thumbs/index.html. It renders the exact template
 * documents through the app's own `exportPng` exporter (same Fabric pipeline,
 * same bundled fonts, same assets), so the gallery thumbnails, contact sheet
 * and evidence PNGs are pixel-faithful previews of what opening the template
 * shows on the Studio canvas.
 *
 * Used by tools/thumbs/render.mjs (Playwright drives window.__renderTemplates).
 */
import { TEMPLATE_META, loadAllTemplates, loadTemplate, templateAssetUrl } from '../../src/templates/registry';
import type { TemplateAsset, TemplateDesign } from '../../src/templates/types';
import type { AssetRecord } from '../../src/domain/schema';
import { exportPng } from '../../src/editor/exporters';

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('dataURL 변환 실패'));
    reader.readAsDataURL(blob);
  });
}

async function loadAssetRecord(meta: TemplateAsset, cache: Map<string, AssetRecord>): Promise<AssetRecord> {
  const cached = cache.get(meta.id);
  if (cached) return cached;
  const res = await fetch(templateAssetUrl(meta));
  if (!res.ok) throw new Error(`asset fetch 실패: ${meta.file} (${res.status})`);
  const blob = await res.blob();
  const record: AssetRecord = {
    id: meta.id,
    name: meta.name,
    mime: meta.file.endsWith('.png') ? 'image/png' : 'image/jpeg',
    dataUrl: await blobToDataUrl(blob),
    width: meta.width,
    height: meta.height,
    size: blob.size,
    createdAt: '2026-12-26T00:00:00.000Z',
  };
  cache.set(meta.id, record);
  return record;
}

async function toWebp(pngDataUrl: string, quality: number): Promise<string> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('webp 변환용 이미지 로드 실패'));
    img.src = pngDataUrl;
  });
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d context 없음');
  ctx.drawImage(img, 0, 0);
  return canvas.toDataURL('image/webp', quality);
}

export interface RenderOptions {
  /** Longest side of the rendered image in pixels (scale = maxSide / max(artboard w,h)). */
  maxSide: number;
  /** Output encoding: png (evidence originals) or webp (compressed card thumbs). */
  format?: 'png' | 'webp';
  /** WebP quality (0..1). */
  quality?: number;
}

export interface RenderResult {
  id: string;
  title: string;
  width: number;
  height: number;
  dataUrl: string;
  layers: number;
  fonts: string[];
}

declare global {
  interface Window {
    __renderTemplates?: (opts: RenderOptions, ids?: string[]) => Promise<RenderResult[]>;
  }
}

async function renderOne(t: TemplateDesign, opts: RenderOptions, assetCache: Map<string, AssetRecord>): Promise<RenderResult> {
  const assets: Record<string, AssetRecord> = {};
  for (const meta of t.assets) assets[meta.id] = await loadAssetRecord(meta, assetCache);
  const longest = Math.max(t.width, t.height);
  const scale = opts.maxSide / longest;
  const res = await exportPng(t.doc, assets, scale);
  const dataUrl = opts.format === 'webp' ? await toWebp(res.dataUrl, opts.quality ?? 0.8) : res.dataUrl;
  const fonts = [...new Set(t.doc.layers.filter((l) => l.type === 'text').map((l) => (l as { fontFamily: string }).fontFamily))];
  return { id: t.id, title: t.title, width: res.width, height: res.height, dataUrl, layers: t.doc.layers.length, fonts };
}

window.__renderTemplates = async (opts, ids) => {
  const list: TemplateDesign[] = ids?.length
    ? ((await Promise.all(ids.map((id) => loadTemplate(id)))).filter(Boolean) as TemplateDesign[])
    : await loadAllTemplates();
  const cache = new Map<string, AssetRecord>();
  const out: RenderResult[] = [];
  for (const t of list) {
    // Make sure every face the document needs is decoded before Fabric measures text.
    await document.fonts.ready;
    out.push(await renderOne(t, opts, cache));
  }
  return out;
};

document.getElementById('status')!.textContent = `template renderer ready — ${TEMPLATE_META.length} templates`;
