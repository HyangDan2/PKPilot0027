import {
  APP_NAME,
  fontStack,
  parseImageDataUrl,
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

// XML 1.0 forbids these control characters even when escaped.
const XML_INVALID_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

/** Single XML serializer for every attribute value and text node. */
function esc(value: string): string {
  return value
    .replace(XML_INVALID_CHARS, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function attr(name: string, value: string | number): string {
  return ` ${name}="${esc(String(value))}"`;
}

/** Safe DOM id: only [A-Za-z0-9_-], unique inside one SVG document. */
function makeIdFactory() {
  const used = new Set<string>();
  return (prefix: string, raw: string, fallbackIndex: number): string => {
    const cleaned = raw.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64) || `n${fallbackIndex}`;
    let candidate = `${prefix}-${cleaned}`;
    let n = 1;
    while (used.has(candidate)) {
      n += 1;
      candidate = `${prefix}-${cleaned}-${n}`;
    }
    used.add(candidate);
    return candidate;
  };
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
  const strokeAttrs =
    stroke === 'none'
      ? attr('stroke', 'none')
      : `${attr('stroke', stroke)}${attr('stroke-width', n(layer.strokeWidth))}`;

  if (layer.shape === 'rect') {
    const r = Math.min(layer.cornerRadius, w / 2, h / 2);
    const rx = r > 0 ? `${attr('rx', n(r))}${attr('ry', n(r))}` : '';
    return `<rect${attr('x', 0)}${attr('y', 0)}${attr('width', n(w))}${attr('height', n(h))}${rx}${attr('fill', fill)}${strokeAttrs} />`;
  }
  if (layer.shape === 'ellipse') {
    return `<ellipse${attr('cx', n(w / 2))}${attr('cy', n(h / 2))}${attr('rx', n(w / 2))}${attr('ry', n(h / 2))}${attr('fill', fill)}${strokeAttrs} />`;
  }
  // triangle: apex top-centre, base at the bottom (matches Fabric's Triangle)
  const points = `${n(w / 2)},0 ${n(w)},${n(h)} 0,${n(h)}`;
  return `<polygon${attr('points', points)}${attr('fill', fill)}${strokeAttrs}${attr('stroke-linejoin', 'round')} />`;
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
    `${attr('font-family', fontStack(layer.fontFamily))}${attr('font-size', n(layer.fontSize))} ` +
    `${attr('font-weight', layer.fontWeight)}${attr('fill', layer.color)}` +
    (layer.letterSpacing > 0 ? attr('letter-spacing', n(layer.letterSpacing)) : '');
  const spans = lines
    .map((line, i) => {
      const baseline = i * lineStep + layer.fontSize * 0.82;
      return `<tspan${attr('x', n(x))}${attr('y', n(baseline))}>${esc(line) || ' '}</tspan>`;
    })
    .join('');
  return `<text${attr('xml:space', 'preserve')}${attr('text-anchor', anchor)} ${fontAttrs}>${spans}</text>`;
}

function imagePlaceholder(layer: Extract<Layer, { type: 'image' }>): string {
  const fontSize = Math.max(10, Math.min(layer.width, layer.height) * 0.08);
  return (
    `<rect${attr('x', 0)}${attr('y', 0)}${attr('width', n(layer.width))}${attr('height', n(layer.height))}${attr('fill', '#EEEAF8')} ` +
    `${attr('stroke', '#8B6CE8')}${attr('stroke-width', n(Math.max(1, fontSize / 10)))}${attr('stroke-dasharray', `${n(fontSize * 0.6)} ${n(fontSize * 0.45)}`)} />` +
    `<text${attr('x', n(layer.width / 2))}${attr('y', n(layer.height / 2))}${attr('text-anchor', 'middle')}${attr('dominant-baseline', 'central')} ` +
    `${attr('font-family', 'sans-serif')}${attr('font-size', n(fontSize))}${attr('font-weight', 700)}${attr('fill', '#6B4CD6')}>IMAGE SLOT</text>`
  );
}

function imageToSvg(
  layer: Extract<Layer, { type: 'image' }>,
  assets: Record<string, AssetRecord>,
  defs: string[],
  warnings: Set<string>,
  clipId: string,
): string {
  const asset = layer.assetId ? assets[layer.assetId] : undefined;
  if (!asset) {
    warnings.add(
      layer.assetId
        ? `이미지 자산(${layer.assetId})을 찾지 못해 "${layer.name}"을(를) 자리 표시자로 내보냈습니다.`
        : `이미지 슬롯 "${layer.name}"에는 이미지가 없어 자리 표시자로 내보냈습니다.`,
    );
    return imagePlaceholder(layer);
  }
  // Only a strictly validated raster data URL whose MIME matches the asset's
  // declared mime may reach an href. Anything else degrades to the placeholder.
  const parsed = parseImageDataUrl(asset.dataUrl);
  if (!parsed || parsed.mime !== asset.mime) {
    warnings.add(
      `이미지 자산 "${asset.name}"의 데이터가 허용된 래스터(PNG·JPEG·WebP·GIF) 형식이 아니어서 "${layer.name}"을(를) 자리 표시자로 내보냈습니다.`,
    );
    return imagePlaceholder(layer);
  }
  defs.push(
    `<clipPath${attr('id', clipId)}><rect${attr('x', 0)}${attr('y', 0)}${attr('width', n(layer.width))}${attr('height', n(layer.height))} /></clipPath>`,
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
  // attr() escapes the href as well (defence in depth; valid raster data URLs
  // contain only [A-Za-z0-9+/=,;:] and pass through unchanged).
  return (
    `<g${attr('clip-path', `url(#${clipId})`)}>` +
    `<image${attr('href', asset.dataUrl)}${attr('x', n(imgX))}${attr('y', n(imgY))}${attr('width', n(imgW))}${attr('height', n(imgH))}${attr('preserveAspectRatio', 'none')} />` +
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
  const makeId = makeIdFactory();

  const body: string[] = [];
  doc.layers.forEach((layer, index) => {
    if (!layer.visible) return;
    let inner = '';
    if (layer.type === 'shape') inner = shapeToSvg(layer);
    else if (layer.type === 'text') inner = textToSvg(layer, measure);
    else inner = imageToSvg(layer, assets, defs, warnings, makeId('clip', layer.id, index));
    if (!inner) return;
    const opacity = layer.opacity < 1 ? attr('opacity', n(layer.opacity)) : '';
    const rotation = layer.rotation ? ` rotate(${n(layer.rotation)})` : '';
    const layerDomId = makeId('layer', layer.id, index);
    body.push(
      `<g${attr('id', layerDomId)}${attr('data-name', layer.name)}${attr('data-type', layer.type)}${opacity} ` +
        `transform="translate(${n(layer.x)} ${n(layer.y)})${rotation}">${inner}</g>`,
    );
  });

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
    `<svg xmlns="http://www.w3.org/2000/svg"${attr('width', aw)}${attr('height', ah)}${attr('viewBox', `0 0 ${aw} ${ah}`)}${attr('role', 'img')}${attr('aria-label', doc.name)}>\n` +
    `<title>${esc(doc.name)}</title>\n` +
    `<desc>${esc(
      `${APP_NAME} vector export. Text references system fonts and may substitute in other viewers. ` +
        `Unsupported representations: ${warnings.size ? [...warnings].join(' ') : 'none'}.`,
    )}</desc>\n` +
    `<metadata>${metadata}</metadata>\n` +
    `<defs><clipPath id="artboard-clip"><rect x="0" y="0" width="${aw}" height="${ah}" /></clipPath>${defs.join('')}</defs>\n` +
    `<g clip-path="url(#artboard-clip)">\n` +
    `<rect x="0" y="0" width="${aw}" height="${ah}"${attr('fill', background)} />\n` +
    body.join('\n') +
    `\n</g>\n</svg>\n`;

  return { svg, warnings: [...warnings] };
}
