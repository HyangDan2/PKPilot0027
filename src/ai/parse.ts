import { clamp, round2 } from '../domain/documentOps';
import { uid } from '../domain/ids';
import {
  FONT_KEYS,
  LayoutDraftSchema,
  formatZodIssues,
  type BrandKit,
  type DesignDocument,
  type FontKey,
  type Layer,
  type LayoutDraft,
} from '../domain/schema';
import { AiError } from './providers';

/** Pull a JSON object out of a model reply (tolerates ```json fences and prose around it). */
export function extractJsonObject(raw: string): unknown {
  let text = raw.trim();
  const fence = /^```(?:json)?\s*([\s\S]*?)```$/i.exec(text);
  if (fence) text = fence[1].trim();
  if (!text.startsWith('{')) {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) text = text.slice(start, end + 1);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new AiError('schema', '모델 응답이 유효한 JSON이 아닙니다. 기존 디자인은 그대로 유지됩니다.');
  }
}

export function parseDraft(raw: string | unknown): LayoutDraft {
  const value = typeof raw === 'string' ? extractJsonObject(raw) : raw;
  const result = LayoutDraftSchema.safeParse(value);
  if (!result.success) {
    throw new AiError(
      'schema',
      `모델 응답이 레이아웃 스키마를 통과하지 못했습니다: ${formatZodIssues(result.error)}`,
    );
  }
  return result.data;
}

const FONT_ALIASES: Record<string, FontKey> = {
  'noto sans': 'Noto Sans KR',
  'noto sans kr': 'Noto Sans KR',
  'noto sans cjk kr': 'Noto Sans KR',
  'noto sans cjk': 'Noto Sans KR',
  'noto serif': 'Noto Serif KR',
  'noto serif kr': 'Noto Serif KR',
  'noto serif cjk kr': 'Noto Serif KR',
  pretendard: 'Pretendard',
  georgia: 'Georgia',
  arial: 'Arial',
  helvetica: 'Arial',
  inter: 'Pretendard',
  'sans-serif': 'Noto Sans KR',
  sans: 'Noto Sans KR',
  serif: 'Noto Serif KR',
};

export function resolveFontKey(candidate: string | undefined, fallback: FontKey): FontKey {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if ((FONT_KEYS as readonly string[]).includes(trimmed)) return trimmed as FontKey;
  const alias = FONT_ALIASES[trimmed.toLowerCase()];
  return alias ?? fallback;
}

function cleanText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, 600);
}

/**
 * Convert a validated layout draft into editor layers. Geometry is clamped to
 * the artboard, ids are issued here (never trusted from the model), and only
 * allow-listed fonts/colours survive.
 */
export function draftToLayers(draft: LayoutDraft, doc: DesignDocument, brandKit: BrandKit | null): Layer[] {
  const aw = doc.artboard.width;
  const ah = doc.artboard.height;
  const headingFont: FontKey = brandKit?.fonts.heading ?? 'Noto Sans KR';
  const bodyFont: FontKey = brandKit?.fonts.body ?? 'Noto Sans KR';
  const accent = brandKit?.colors[0] ?? '#6B4CD6';
  const dark = brandKit?.colors[1] ?? '#1D192B';
  const layers: Layer[] = [];
  let textCount = 0;

  for (const item of draft.layers) {
    const width = round2(clamp(Math.min(item.width, aw), 1, aw));
    const height = round2(clamp(Math.min(item.height, ah), 1, ah));
    const x = round2(clamp(item.x, 0, Math.max(0, aw - width)));
    const y = round2(clamp(item.y, 0, Math.max(0, ah - height)));
    const base = {
      id: uid('l'),
      x,
      y,
      width,
      height,
      rotation: round2(clamp(item.rotation ?? 0, -360, 360)),
      opacity: clamp(item.opacity ?? 1, 0, 1),
      locked: false,
      visible: true,
      groupId: null,
    };

    if (item.type === 'text') {
      textCount += 1;
      const text = cleanText(item.text);
      if (!text) continue;
      layers.push({
        ...base,
        type: 'text',
        name: (item.name?.trim() || (textCount === 1 ? '제목' : `텍스트 ${textCount}`)).slice(0, 60),
        text,
        fontFamily: resolveFontKey(item.fontFamily, textCount === 1 ? headingFont : bodyFont),
        fontSize: round2(clamp(item.fontSize, 6, 400)),
        fontWeight: item.fontWeight ?? 700,
        color: item.color ?? (textCount === 1 ? dark : '#544E68'),
        textAlign: item.textAlign ?? 'left',
        lineHeight: round2(clamp(item.lineHeight ?? 1.2, 0.8, 2.5)),
        letterSpacing: round2(clamp(item.letterSpacing ?? 0, 0, 20)),
      });
      continue;
    }

    if (item.type === 'shape') {
      layers.push({
        ...base,
        type: 'shape',
        name: (item.name?.trim() || (item.shape === 'ellipse' ? '원' : item.shape === 'triangle' ? '삼각형' : '사각형')).slice(0, 60),
        shape: item.shape,
        fill: item.fill ?? accent,
        stroke: item.stroke ?? 'transparent',
        strokeWidth: round2(clamp(item.strokeWidth ?? 0, 0, 40)),
        cornerRadius: round2(clamp(item.cornerRadius ?? 0, 0, 400)),
      });
      continue;
    }

    // image layer from the model = an image slot (no binary data is ever accepted from a model)
    layers.push({
      ...base,
      type: 'image',
      name: (item.name?.trim() || '이미지 슬롯').slice(0, 60),
      assetId: null,
      crop: { x: 0, y: 0, w: 1, h: 1 },
    });
  }
  return layers;
}
