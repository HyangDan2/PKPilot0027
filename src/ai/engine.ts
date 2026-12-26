import {
  AssetSchema,
  parseImageDataUrl,
  type AssetRecord,
  type BrandKit,
  type DesignDocument,
} from '../domain/schema';
import { nowIso, uid } from '../domain/ids';
import {
  callGeminiImage,
  callGeminiText,
  dataUrlToInline,
  describeAiError,
  AiError,
  type AiErrorCode,
  type InlineImage,
} from './gemini';
import {
  applyEditPlan,
  buildDocFromDraft,
  collectDraftImageRequests,
  collectEditImageRequests,
  parseEditPlan,
  parseGenerationPlan,
  type ImageRequest,
} from './plan';
import type { AiDraft, AiGenerationPlan } from './planSchema';
import { buildEditPrompt, buildGenerationPrompt, buildImagePrompt } from './prompt';

/**
 * AI generation / editing engine.
 *
 * Pure orchestration (fetch + decode are injected) so the same code path is
 * unit-tested and used by the store in the browser:
 *   1. Gemini text model → strict design plan JSON
 *   2. Gemini image model → real raster art for image layers (validated)
 *   3. plan → editable document layers via the existing document schema
 */

export type EngineStage = 'planning' | 'imaging';

export interface EngineDeps {
  config: { apiKey: string; textModel: string; imageModel: string };
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  /** Measures a raster data URL and returns its intrinsic pixel size. */
  decodeImage: (dataUrl: string) => Promise<{ width: number; height: number }>;
  onProgress?: (stage: EngineStage, detail?: string) => void;
}

export interface GeneratedDraft {
  id: string;
  label: string;
  doc: DesignDocument;
  assets: AssetRecord[];
}

export interface GenerationInput {
  prompt: string;
  artboard: { width: number; height: number };
  reference?: AssetRecord | null;
  brandKit?: BrandKit | null;
  /** default name when the draft has no label */
  name?: string;
}

export interface GenerationResult {
  plan: AiGenerationPlan;
  drafts: GeneratedDraft[];
  direction: string;
}

function referenceInline(reference?: AssetRecord | null): InlineImage[] {
  if (!reference) return [];
  const inline = dataUrlToInline(reference.dataUrl);
  return inline ? [inline] : [];
}

function paletteOfDraft(draft: AiDraft, fallback?: BrandKit | null): string[] {
  const colors = new Set<string>();
  if (draft.background) colors.add(draft.background);
  for (const layer of draft.layers) {
    if (layer.type === 'text' && layer.color) colors.add(layer.color);
    if (layer.type === 'shape') {
      if (layer.fill && layer.fill !== 'transparent') colors.add(layer.fill);
      if (layer.stroke && layer.stroke !== 'transparent') colors.add(layer.stroke);
    }
  }
  if (colors.size < 2 && fallback) {
    for (const c of fallback.colors.slice(0, 5)) colors.add(c);
  }
  return [...colors].slice(0, 6);
}

function friendlyError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  const message = describeAiError(error);
  return new AiError('schema' as AiErrorCode, message);
}

/** Turn a validated data URL + declared name into a strict asset record. */
export async function createAssetFromDataUrl(
  dataUrl: string,
  name: string,
  decodeImage: (dataUrl: string) => Promise<{ width: number; height: number }>,
): Promise<AssetRecord> {
  const parsed = parseImageDataUrl(dataUrl);
  if (!parsed) {
    throw new AiError('schema', '생성된 이미지 형식이 올바르지 않아요. 다시 시도해 주세요.');
  }
  let dims: { width: number; height: number };
  try {
    dims = await decodeImage(dataUrl);
  } catch {
    throw new AiError('schema', '생성된 이미지를 읽지 못했어요. 다시 시도해 주세요.');
  }
  if (!dims.width || !dims.height) {
    throw new AiError('schema', '생성된 이미지 크기를 확인하지 못했어요.');
  }
  const record: AssetRecord = {
    id: uid('as'),
    name: name.replace(/[^\p{L}\p{N}._ -]+/gu, ' ').trim().slice(0, 120) || 'AI 이미지',
    mime: parsed.mime,
    dataUrl: dataUrl.startsWith(`data:${parsed.mime};base64,`)
      ? dataUrl
      : `data:${parsed.mime};base64,${dataUrl.slice(dataUrl.indexOf(',') + 1)}`,
    width: Math.max(1, Math.min(20000, Math.round(dims.width))),
    height: Math.max(1, Math.min(20000, Math.round(dims.height))),
    size: parsed.bytes.length,
    createdAt: nowIso(),
  };
  const checked = AssetSchema.safeParse(record);
  if (!checked.success) {
    throw new AiError('schema', '생성된 이미지가 허용 범위를 넘었어요. 다시 시도해 주세요.');
  }
  return checked.data;
}

async function generateImageAsset(
  req: ImageRequest,
  palette: string[],
  ctx: { deps: EngineDeps; hasReference: boolean; referenceImages: InlineImage[] },
): Promise<AssetRecord> {
  const prompt = buildImagePrompt({
    prompt: req.prompt,
    style: req.style,
    palette,
    layerAspect: req.aspectRatio,
    hasReference: ctx.hasReference,
    asBackground: req.asBackground,
  });
  const result = await callGeminiImage(
    ctx.deps.config,
    {
      prompt,
      aspectRatio: req.aspectRatio,
      imageSize: '1K',
      images: ctx.referenceImages,
    },
    { fetchImpl: ctx.deps.fetchImpl, signal: ctx.deps.signal },
  );
  return createAssetFromDataUrl(result.dataUrl, `AI 이미지 · ${req.name}`, ctx.deps.decodeImage);
}

async function materializeDraft(
  draft: AiDraft,
  artboard: { width: number; height: number },
  draftIndex: number,
  ctx: { deps: EngineDeps; reference?: AssetRecord | null; brandKit?: BrandKit | null; fallbackName?: string },
): Promise<GeneratedDraft> {
  const requests = collectDraftImageRequests(draft, artboard);
  const palette = paletteOfDraft(draft, ctx.brandKit ?? null);
  const referenceImages = referenceInline(ctx.reference);
  const generated = new Map<string, string>();
  const assets: AssetRecord[] = [];

  for (const req of requests) {
    ctx.deps.onProgress?.('imaging', `${draftIndex + 1}번째 시안 이미지 만드는 중`);
    const asset = await generateImageAsset(req, palette, {
      deps: ctx.deps,
      hasReference: Boolean(ctx.reference),
      referenceImages,
    });
    generated.set(req.key, asset.id);
    assets.push(asset);
  }

  const label = (draft.label?.trim() || ctx.fallbackName || `시안 ${draftIndex + 1}`).slice(0, 120);
  const doc = buildDocFromDraft(draft, artboard, {
    name: label,
    background: draft.background,
    generated,
    referenceAssetId: ctx.reference?.id ?? null,
    brandKit: ctx.brandKit ?? null,
  });
  if (!doc.layers.length) {
    throw new AiError('schema', '시안에 사용할 수 있는 레이어가 없어요. 다시 시도해 주세요.');
  }
  return { id: uid('dr'), label: draft.label?.trim() || label, doc, assets };
}

/** First-screen generation: prompt (+ optional reference) → 1~3 complete drafts. */
export async function generateDesigns(input: GenerationInput, deps: EngineDeps): Promise<GenerationResult> {
  try {
    deps.onProgress?.('planning', '디자인 방향을 구상하는 중');
    const { system, user } = buildGenerationPrompt({
      prompt: input.prompt,
      artboard: input.artboard,
      hasReference: Boolean(input.reference),
      brandKit: input.brandKit ?? null,
    });
    const raw = await callGeminiText(
      deps.config,
      { system, user, images: referenceInline(input.reference), json: true },
      { fetchImpl: deps.fetchImpl, signal: deps.signal },
    );
    const plan = parseGenerationPlan(raw);

    const drafts: GeneratedDraft[] = [];
    for (let i = 0; i < plan.drafts.length; i += 1) {
      drafts.push(
        await materializeDraft(plan.drafts[i], input.artboard, i, {
          deps,
          reference: input.reference,
          brandKit: input.brandKit,
          fallbackName: input.name,
        }),
      );
    }
    return { plan, drafts, direction: plan.direction };
  } catch (error) {
    throw friendlyError(error);
  }
}

export interface EditInput {
  instruction: string;
  doc: DesignDocument;
  selection: string[];
  reference?: AssetRecord | null;
  brandKit?: BrandKit | null;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
}

export interface EditResult {
  direction: string;
  scope: 'patch' | 'full';
  doc?: DesignDocument;
  assets: AssetRecord[];
  drafts?: GeneratedDraft[];
  applied: number;
  skipped: number;
  touched: Array<{ op: string; detail: string }>;
}

/**
 * Conversational edit: a minimal patch applied to the current document (keeps
 * every untouched layer and manual edit), or full drafts when the user asked
 * to start over.
 */
export async function editDesign(input: EditInput, deps: EngineDeps): Promise<EditResult> {
  try {
    deps.onProgress?.('planning', '수정 방향을 정리하는 중');
    const { system, user } = buildEditPrompt({
      instruction: input.instruction,
      doc: input.doc,
      selection: input.selection,
      hasReference: Boolean(input.reference),
      brandKit: input.brandKit ?? null,
      history: input.history,
    });
    const raw = await callGeminiText(
      deps.config,
      { system, user, images: referenceInline(input.reference), json: true },
      { fetchImpl: deps.fetchImpl, signal: deps.signal },
    );
    const plan = parseEditPlan(raw);

    if (plan.scope === 'full' && plan.drafts?.length) {
      const drafts: GeneratedDraft[] = [];
      for (let i = 0; i < plan.drafts.length; i += 1) {
        drafts.push(
          await materializeDraft(plan.drafts[i], input.doc.artboard, i, {
            deps,
            reference: input.reference,
            brandKit: input.brandKit,
            fallbackName: input.doc.name,
          }),
        );
      }
      return { direction: plan.direction, scope: 'full', drafts, assets: [], applied: 0, skipped: 0, touched: [] };
    }

    const ops = plan.operations ?? [];
    const requests = collectEditImageRequests(ops, input.doc);
    const referenceImages = referenceInline(input.reference);
    const palette = input.brandKit?.colors ?? [];
    const generatedImages = new Map<string, string>();
    const assets: AssetRecord[] = [];
    for (const req of requests) {
      deps.onProgress?.('imaging', '이미지 다시 만드는 중');
      const asset = await generateImageAsset(req, palette, {
        deps,
        hasReference: Boolean(input.reference),
        referenceImages,
      });
      generatedImages.set(req.key, asset.id);
      assets.push(asset);
    }

    const applied = applyEditPlan(input.doc, { ...plan, scope: 'patch', operations: ops }, {
      generatedImages,
      referenceAssetId: input.reference?.id ?? null,
      brandKit: input.brandKit ?? null,
    });
    return {
      direction: plan.direction,
      scope: 'patch',
      doc: applied.doc,
      assets,
      applied: applied.applied,
      skipped: applied.skipped,
      touched: applied.touched,
    };
  } catch (error) {
    throw friendlyError(error);
  }
}
