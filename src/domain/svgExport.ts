import {
  APP_NAME,
  fontStack,
  type AssetRecord,
  type DesignDocument,
  type Layer,
  type ShapeLayer,
  type TextLayer,
} from './schema';

export interface SvgExportResult {
  svg: string;
  warnings: string[];
}

export interface SvgExportOptions {
  measure?: (text: string, font: string) => number;
  exportedAt?: string;
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function n(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

let fallbackCtx: CanvasRenderingContext2D | null | undefined;

function defaultMeasure(text: string, font: string): number {
  if (fallbackCtx === undefined) {
    try {
      const el = typeof document !== 'undefined' ? document.createElement('canvas') : null;
      fallbackCtx = el ? el.getContext('2d') : null;
    } catch {
      fallbackCtx = null;
    }
  }
  if (fallbackCtx) {
    fallbackCtx.font = font;
    return fallbackCtx.measureText(text).width;
  }
  // Headless approximation when no 2D context is available (unit tests).
  const sizeMatch = /(\d+(?:\.\d+)?)px/.exec(font);
  const size = sizeMatch ? Number(sizeMatch[1]) : 16;
  let width = 0;
  for (const ch of Array.from(text)) {
    width += ch.charCodeAt(0) > 0x2e80 ? size : size * 0.56;
  }
  return width;
}

export function wrapTextForSvg(
  text: string,
  layerWidth: number,
  fontSize: number,
  fontWeight: number,
  fontFamily: string,
  letterSpacing: number,
  measure: (text: string, font: string) => number = defaultMeasure,
): string[] {
  const font = `${fontWeight} ${fontSize}px ${fontStack(fontFamily)}`;
  const widthOf = (value: string) => {
    const graphemes = Array.from(value).length;
    return measure(value, font) + Math.max(0, graphemes - 1) * letterSpacing;
  };
  const maxWidth = Math.max(1, layerWidth);
  const lines: string[] = [];
  const paragraphs = text.split(/\r?\n/);
  for (const paragraph of paragraphs) {
    if (paragraph.trim() === '') {
      lines.push('');
      continue;
    }
    const words = paragraph.split(' ');
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (widthOf(candidate) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      if (widthOf(word) <= maxWidth) {
        line = word;
        continue;
      }
      // Long unbroken word (common for Korean phrases without spaces): break by grapheme.
      let chunk = '';
      for (const ch of Array.from(word)) {
        const next = chunk + ch;
        if (chunk && widthOf(next) > maxWidth) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk = next;
        }
      }
      line = chunk;
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [''];
}

function shapeToSvg(layer: ShapeLayer): string {
  const { width: w, height: h } = layer;
  const fill = layer.fill === 'transparent' ? 'none' : layer.fill;
  const stroke = layer.stroke === 'transparent' || layer.strokeWidth <= 0 ? 'none' : layer.stroke;
  const strokeAttrs = stroke === 'none' ? ' stroke="none"' : ` stroke="${stroke}" stroke-width="${n(layer.strokeWidth)}"`;

  if (layer.shape === 'rect') {
    const r = Math.min(layer.cornerRadius, w / 2, h / 2);
    const rx = r > 0 ? ` rx="${n(r)}" ry="${n(r)}"` : '';
    return `<rect x="0" y="0" width="${n(w)}" height="${n(h)}"${rx} fill="${fill}"${strokeAttrs} />`;
  }
  if (layer.shape === 'ellipse') {
    return `<ellipse cx="${n(w / 2)}" cy="${n(h / 2)}" rx="${n(w / 2)}" ry="${n(h / 2)}" fill="${fill}"${strokeAttrs} />`;
  }
  // triangle: apex top-centre, base at the bottom (matches Fabric's Triangle)
  const points = `${n(w / 2)},0 ${n(w)},${n(h)} 0,${n(h)}`;
  return `<polygon points="${points}" fill="${fill}"${strokeAttrs} stroke-linejoin="round" />`;
}

function textToSvg(layer: TextLayer, measure: (text: string, font: string) => number): string {
  const lines = wrapTextForSvg(
    layer.text,
    layer.width,
    layer.fontSize,
    layer.fontWeight,
    layer.fontFamily,
    layer.letterSpacing,
    measure,
  );
  const anchor = layer.textAlign === 'center' ? 'middle' : layer.textAlign === 'right' ? 'end' : 'start';
  const x = layer.textAlign === 'center' ? layer.width / 2 : layer.textAlign === 'right' ? layer.width : 0;
  const lineStep = layer.fontSize * layer.lineHeight;
  const fontAttrs =
    `font-family="${esc(fontStack(layer.fontFamily))}" font-size="${n(layer.fontSize)}" ` +
    `font-weight="${layer.fontWeight}" fill="${layer.color}"` +
    (layer.letterSpacing > 0 ? ` letter-spacing="${n(layer.letterSpacing)}"` : '');
  const spans = lines
    .map((line, i) => {
      const baseline = i * lineStep + layer.fontSize * 0.82;
      return `<tspan x="${n(x)}" y="${n(baseline)}">${esc(line) || ' '}</tspan>`;
    })
    .join('');
  return `<text xml:space="preserve" text-anchor="${anchor}" ${fontAttrs}>${spans}</text>`;
}

function imageToSvg(
  layer: Extract<Layer, { type: 'image' }>,
  assets: Record<string, AssetRecord>,
  defs: string[],
  warnings: Set<string>,
): string {
  const asset = layer.assetId ? assets[layer.assetId] : undefined;
  if (!asset) {
    warnings.add(
      layer.assetId
        ? `이미지 자산(${layer.assetId})을 찾지 못해 "${layer.name}"을(를) 자리 표시자로 내보냈습니다.`
        : `이미지 슬롯 "${layer.name}"에는 이미지가 없어 자리 표시자로 내보냈습니다.`,
    );
    const fontSize = Math.max(10, Math.min(layer.width, layer.height) * 0.08);
    return (
      `<rect x="0" y="0" width="${n(layer.width)}" height="${n(layer.height)}" fill="#EEEAF8" ` +
      `stroke="#8B6CE8" stroke-width="${n(Math.max(1, fontSize / 10))}" stroke-dasharray="${n(fontSize * 0.6)} ${n(fontSize * 0.45)}" />` +
      `<text x="${n(layer.width / 2)}" y="${n(layer.height / 2)}" text-anchor="middle" dominant-baseline="central" ` +
      `font-family="sans-serif" font-size="${n(fontSize)}" font-weight="700" fill="#6B4CD6">IMAGE SLOT</text>`
    );
  }
  const clipId = `clip-${layer.id}`;
  defs.push(
    `<clipPath id="${clipId}"><rect x="0" y="0" width="${n(layer.width)}" height="${n(layer.height)}" /></clipPath>`,
  );
  const nw = asset.width;
  const nh = asset.height;
  const crop = layer.crop;
  const sx = layer.width / Math.max(1e-6, crop.w * nw);
  const sy = layer.height / Math.max(1e-6, crop.h * nh);
  const imgX = -crop.x * nw * sx;
  const imgY = -crop.y * nh * sy;
  const imgW = nw * sx;
  const imgH = nh * sy;
  return (
    `<g clip-path="url(#${clipId})">` +
    `<image href="${asset.dataUrl}" x="${n(imgX)}" y="${n(imgY)}" width="${n(imgW)}" height="${n(imgH)}" preserveAspectRatio="none" />` +
    `</g>`
  );
}

/**
 * Serialise the document to a real-vector SVG (shapes and text stay vector;
 * raster images are embedded as data URLs with a clip-path crop window).
 * Anything the document model cannot express is reported in `warnings`.
 */
export function docToSvg(
  doc: DesignDocument,
  assets: Record<string, AssetRecord>,
  options: SvgExportOptions = {},
): SvgExportResult {
  const measure = options.measure ?? defaultMeasure;
  const warnings = new Set<string>();
  const defs: string[] = [];
  const { width: aw, height: ah, background } = doc.artboard;

  const body: string[] = [];
  for (const layer of doc.layers) {
    if (!layer.visible) continue;
    let inner = '';
    if (layer.type === 'shape') inner = shapeToSvg(layer);
    else if (layer.type === 'text') inner = textToSvg(layer, measure);
    else inner = imageToSvg(layer, assets, defs, warnings);
    if (!inner) continue;
    const opacity = layer.opacity < 1 ? ` opacity="${n(layer.opacity)}"` : '';
    const rotation = layer.rotation ? ` rotate(${n(layer.rotation)})` : '';
    body.push(
      `<g id="layer-${esc(layer.id)}" data-name="${esc(layer.name)}" data-type="${layer.type}"${opacity} ` +
        `transform="translate(${n(layer.x)} ${n(layer.y)})${rotation}">${inner}</g>`,
    );
  }

  const exportedAt = options.exportedAt ?? new Date().toISOString();
  const metadata = esc(
    JSON.stringify({
      generator: APP_NAME,
      schemaVersion: doc.schemaVersion,
      documentId: doc.id,
      exportedAt,
      size: { width: aw, height: ah },
      unsupported: warnings.size ? [...warnings] : [],
    }),
  );

  const svg =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${aw}" height="${ah}" viewBox="0 0 ${aw} ${ah}" role="img" aria-label="${esc(doc.name)}">\n` +
    `<title>${esc(doc.name)}</title>\n` +
    `<desc>${esc(
      `${APP_NAME} vector export. Text references system fonts and may substitute in other viewers. ` +
        `Unsupported representations: ${warnings.size ? [...warnings].join(' ') : 'none'}.`,
    )}</desc>\n` +
    `<metadata>${metadata}</metadata>\n` +
    `<defs><clipPath id="artboard-clip"><rect x="0" y="0" width="${aw}" height="${ah}" /></clipPath>${defs.join('')}</defs>\n` +
    `<g clip-path="url(#artboard-clip)">\n` +
    `<rect x="0" y="0" width="${aw}" height="${ah}" fill="${background}" />\n` +
    body.join('\n') +
    `\n</g>\n</svg>\n`;

  return { svg, warnings: [...warnings] };
}
