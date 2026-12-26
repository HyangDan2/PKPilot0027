import {
  AssetSchema,
  parseImageDataUrl,
  type AssetRecord,
  type BrandKit,
  type DesignDocument,
  type Layer,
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
  campaignPageToDocLayers,
  collectDraftImageRequests,
  collectEditImageRequests,
  parseCampaignPlan,
  parseEditPlan,
  parseGenerationPlan,
  reflowCampaignPage,
  type CampaignConversionOptions,
  type ImageRequest,
} from './plan';
import type { AiCampaignPage, AiCampaignPlan, AiDraft, AiGenerationPlan } from './planSchema';
import { buildCampaignPrompt, buildEditPrompt, buildGenerationPrompt, buildImagePrompt } from './prompt';
import { artboardForRatio, ratioById, type RatioId } from '../domain/defaults';
import { critiqueDraft, type CritiqueToolset, type FontCheckEntry } from './critique';

/**
 * AI generation / editing engine.
 *
 * Pure orchestration (fetch + decode are injected) so the same code path is
 * unit-tested and used by the store in the browser:
 *   1. Gemini text model → strict design plan JSON
 *   2. Gemini image model → real raster art for image layers (validated)
 *   3. plan → editable document layers via the existing document schema
 */

export type EngineStage = 'planning' | 'imaging' | 'refining';

export interface EngineDeps {
  config: { apiKey: string; textModel: string; imageModel: string };
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  /** Measures a raster data URL and returns its intrinsic pixel size. */
  decodeImage: (dataUrl: string) => Promise<{ width: number; height: number }>;
  /** REV07 — render the editable draft for the optional self-review (browser Fabric PNG). */
  renderPreview?: (doc: DesignDocument, assets: Record<string, AssetRecord>) => Promise<string | null>;
  /** REV07 — verify every text layer's font is actually loaded before/after render. */
  checkFonts?: (doc: DesignDocument) => FontCheckEntry[];
  /** REV07 — override the model tools (tests inject deterministic search/resolve stubs). */
  critiqueTools?: Partial<CritiqueToolset>;
  onProgress?: (stage: EngineStage, detail?: string) => void;
}

export interface CritiqueSummary {
  verdict: string;
  summary: string;
  textCalls: number;
  imageCalls: number;
  applied: number;
  totalTokens?: number;
}

export interface GeneratedDraft {
  id: string;
  label: string;
  doc: DesignDocument;
  assets: AssetRecord[];
  /** REV07 — optional post-render self-review result. */
  critique?: CritiqueSummary;
}

export interface GenerationInput {
  prompt: string;
  artboard: { width: number; height: number };
  reference?: AssetRecord | null;
  brandKit?: BrandKit | null;
  /** default name when the draft has no label */
  name?: string;
  /** REV07 — optional generate → render → observe → refine pass (off by default). */
  refine?: boolean;
}

export interface GenerationResult {
  plan: AiGenerationPlan;
  drafts: GeneratedDraft[];
  direction: string;
  /** partial-completion notes (e.g. an image call failed but the draft stayed usable) */
  warnings: string[];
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
  ctx: {
    deps: EngineDeps;
    reference?: AssetRecord | null;
    brandKit?: BrandKit | null;
    fallbackName?: string;
    warnings?: string[];
  },
): Promise<GeneratedDraft> {
  const requests = collectDraftImageRequests(draft, artboard);
  const palette = paletteOfDraft(draft, ctx.brandKit ?? null);
  const referenceImages = referenceInline(ctx.reference);
  const generated = new Map<string, string>();
  const assets: AssetRecord[] = [];

  for (const req of requests) {
    // Partial-completion resilience: a failed / cancelled / 429 image call must
    // not discard completed layers or previously generated images. Text and
    // shape layers (and earlier images) stay in the draft immediately usable.
    if (ctx.deps.signal?.aborted) {
      ctx.warnings?.push('이미지 생성을 중간에 멈춰 남은 이미지 자리를 비운 채 현재 레이어를 유지했어요.');
      break;
    }
    ctx.deps.onProgress?.('imaging', `${draftIndex + 1}번째 시안 이미지 만드는 중`);
    try {
      const asset = await generateImageAsset(req, palette, {
        deps: ctx.deps,
        hasReference: Boolean(ctx.reference),
        referenceImages,
      });
      generated.set(req.key, asset.id);
      assets.push(asset);
    } catch (error) {
      const message = describeAiError(error);
      ctx.warnings?.push(`이미지 ‘${req.name}’을(를) 만들지 못해 그 자리만 비우고 계속했어요 (${message}).`);
      if (ctx.deps.signal?.aborted) break;
    }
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
    const warnings: string[] = [];
    for (let i = 0; i < plan.drafts.length; i += 1) {
      try {
        const draft = await materializeDraft(plan.drafts[i], input.artboard, i, {
          deps,
          reference: input.reference,
          brandKit: input.brandKit,
          fallbackName: input.name,
          warnings,
        });
        if (input.refine && !deps.signal?.aborted) {
          // REV07 — optional self-review: render → observe (layout/fonts) → model judges → tools apply.
          const assetMap: Record<string, AssetRecord> = {};
          for (const a of draft.assets) assetMap[a.id] = a;
          if (input.reference) assetMap[input.reference.id] = input.reference;
          const crit = await critiqueDraft(draft.doc, assetMap, input.prompt, {
            config: deps.config,
            fetchImpl: deps.fetchImpl,
            signal: deps.signal,
            renderPreview: deps.renderPreview,
            checkFonts: deps.checkFonts,
            tools: deps.critiqueTools,
            onProgress: (_stage, detail) => deps.onProgress?.('refining', detail),
            generateImage: async (req, palette) =>
              generateImageAsset(req, palette, {
                deps,
                hasReference: Boolean(input.reference),
                referenceImages: referenceInline(input.reference),
              }),
          });
          if (crit.changed) draft.doc = crit.doc;
          if (crit.assets.length) draft.assets.push(...crit.assets);
          draft.critique = {
            verdict: crit.verdict,
            summary: crit.summary,
            textCalls: crit.budget.textCalls,
            imageCalls: crit.budget.imageCalls,
            applied: crit.applied,
            ...(crit.budget.totalTokens !== undefined ? { totalTokens: crit.budget.totalTokens } : {}),
          };
          warnings.push(...crit.warnings);
        }
        drafts.push(draft);
      } catch (error) {
        warnings.push(`시안 ${i + 1}을(를) 완성하지 못해 건너뛰었어요 (${describeAiError(error)}).`);
        if (deps.signal?.aborted) break;
      }
    }
    if (!drafts.length) {
      throw new AiError('schema', '사용할 수 있는 시안을 만들지 못했어요. 다시 시도해 주세요.');
    }
    return { plan, drafts, direction: plan.direction, warnings };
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
  /** partial-completion notes (failed image calls kept the rest of the edit usable) */
  warnings: string[];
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
      const warnings: string[] = [];
      for (let i = 0; i < plan.drafts.length; i += 1) {
        try {
          drafts.push(
            await materializeDraft(plan.drafts[i], input.doc.artboard, i, {
              deps,
              reference: input.reference,
              brandKit: input.brandKit,
              fallbackName: input.doc.name,
              warnings,
            }),
          );
        } catch (error) {
          warnings.push(`새 시안 ${i + 1}을(를) 완성하지 못해 건너뛰었어요 (${describeAiError(error)}).`);
          if (deps.signal?.aborted) break;
        }
      }
      if (!drafts.length) throw new AiError('schema', '새 시안을 만들지 못했어요. 다시 시도해 주세요.');
      return { direction: plan.direction, scope: 'full', drafts, assets: [], applied: 0, skipped: 0, touched: [], warnings };
    }

    const ops = plan.operations ?? [];
    const requests = collectEditImageRequests(ops, input.doc);
    const referenceImages = referenceInline(input.reference);
    const palette = input.brandKit?.colors ?? [];
    const generatedImages = new Map<string, string>();
    const assets: AssetRecord[] = [];
    const patchWarnings: string[] = [];
    for (const req of requests) {
      if (deps.signal?.aborted) {
        patchWarnings.push('이미지 생성을 중간에 멈춰 나머지 수정은 그대로 적용했어요.');
        break;
      }
      deps.onProgress?.('imaging', '이미지 다시 만드는 중');
      try {
        const asset = await generateImageAsset(req, palette, {
          deps,
          hasReference: Boolean(input.reference),
          referenceImages,
        });
        generatedImages.set(req.key, asset.id);
        assets.push(asset);
      } catch (error) {
        patchWarnings.push(`이미지 ‘${req.name}’을(를) 다시 만들지 못해 그 수정만 건너뛰고 나머지를 적용했어요 (${describeAiError(error)}).`);
        if (deps.signal?.aborted) break;
      }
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
      warnings: patchWarnings,
    };
  } catch (error) {
    throw friendlyError(error);
  }
}


/* ------------------------------------------------------------------ */
/* REV06 campaign set — ONE art direction + SHARED generated visuals    */
/* ------------------------------------------------------------------ */

export interface CampaignGenerationInput {
  brandName: string;
  headline: string;
  sub: string;
  cta: string;
  ratios: RatioId[];
  brandKit?: BrandKit | null;
  name?: string;
}

export interface CampaignPageOutput {
  ratioId: RatioId;
  ratioKey: string;
  ratioLabel: string;
  name: string;
  artboard: { width: number; height: number };
  background: string;
  layers: Layer[];
}

export interface CampaignGenerationResult {
  direction: string;
  brandNote?: string;
  pages: CampaignPageOutput[];
  /** shared generated visuals (one per referenced campaign asset) */
  assets: AssetRecord[];
  warnings: string[];
  failedAssets: string[];
  plan: AiCampaignPlan;
}

const GEMINI_ASPECTS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'];

function nearestGeminiAspect(aspect: number): string {
  if (!Number.isFinite(aspect) || aspect <= 0) return '1:1';
  let best = '1:1';
  let bestDiff = Infinity;
  for (const candidate of GEMINI_ASPECTS) {
    const [w, h] = candidate.split(':').map(Number);
    const diff = Math.abs(Math.log(w / h / aspect));
    if (diff < bestDiff) {
      bestDiff = diff;
      best = candidate;
    }
  }
  return best;
}

function paletteOfCampaign(plan: AiCampaignPlan, brandKit?: BrandKit | null): string[] {
  const colors = new Set<string>();
  for (const page of plan.pages) {
    if (page.background) colors.add(page.background);
    for (const layer of page.layers) {
      if (layer.type === 'text' && layer.color) colors.add(layer.color);
      if (layer.type === 'shape') {
        if (layer.fill && layer.fill !== 'transparent') colors.add(layer.fill);
        if (layer.stroke && layer.stroke !== 'transparent') colors.add(layer.stroke);
      }
    }
  }
  if (colors.size < 2 && brandKit) for (const c of brandKit.colors.slice(0, 5)) colors.add(c);
  if (!colors.size) ['#140D24', '#E2B04A', '#F6F1E6', '#FFFFFF'].forEach((c) => colors.add(c));
  return [...colors].slice(0, 6);
}

/**
 * Campaign set generation (REV06):
 *   1 text call → ONE art direction + 1~4 shared visual briefs + a page per ratio.
 *   1 image call per referenced shared asset (never per ratio, never extra drafts).
 *   Each page adapts the same assets with focus/zoom crops and its own reflowed layout.
 *
 * Partial completion: if an image call fails / is cancelled / hits 429, the
 * pages still come back with all text + shape layers (and any images that did
 * succeed) plus warnings — nothing already generated is thrown away.
 */
export async function generateCampaignSet(
  input: CampaignGenerationInput,
  deps: EngineDeps,
): Promise<CampaignGenerationResult> {
  try {
    const ratioDefs = input.ratios.map((id) => ratioById(id));
    if (!ratioDefs.length) throw new AiError('schema', '비율을 한 가지 이상 골라 주세요.');
    deps.onProgress?.('planning', '캠페인 방향과 공용 비주얼을 설계하는 중');
    const { system, user } = buildCampaignPrompt({
      brandName: input.brandName,
      headline: input.headline,
      sub: input.sub,
      cta: input.cta,
      ratios: ratioDefs,
      brandKit: input.brandKit ?? null,
      name: input.name,
    });
    const raw = await callGeminiText(
      deps.config,
      { system, user, json: true },
      { fetchImpl: deps.fetchImpl, signal: deps.signal },
    );
    const plan = parseCampaignPlan(raw);

    const warnings: string[] = [];
    const pagesByRatio = new Map(plan.pages.map((p) => [p.ratio, p]));
    const rawPages: Array<{
      ratioId: RatioId;
      ratioDef: (typeof ratioDefs)[number];
      ratioKey: AiCampaignPage['ratio'];
      page: AiCampaignPage;
      reflowed: boolean;
    }> = [];
    for (const ratio of ratioDefs) {
      const ratioKey = ratio.ratio as AiCampaignPage['ratio'];
      let page = pagesByRatio.get(ratioKey);
      let reflowed = false;
      if (!page) {
        const fallback = plan.pages[0];
        const from = artboardForRatio(fallback.ratio) ?? { width: 1080, height: 1080 };
        page = reflowCampaignPage(fallback, from, { width: ratio.width, height: ratio.height }, ratioKey, `${ratio.name} · ${fallback.name ?? '리플로우'}`);
        reflowed = true;
        warnings.push(
          `${ratio.label} 페이지가 응답에 없어 ${fallback.ratio} 레이아웃을 비율에 맞게 재배치했어요.`,
        );
      }
      rawPages.push({ ratioId: ratio.id, ratioDef: ratio, ratioKey, page, reflowed });
    }

    // Only generate shared assets that the pages actually reference.
    const referenced = new Set<string>();
    for (const { page } of rawPages) {
      for (const layer of page.layers) if (layer.type === 'image') referenced.add(layer.assetKey);
    }
    const assetsToGenerate = plan.assets.filter((a) => referenced.has(a.key));
    if (!assetsToGenerate.length) {
      warnings.push('페이지가 참조하는 공용 비주얼이 없어 글자·도형 레이아웃만으로 구성했어요.');
    }

    const palette = paletteOfCampaign(plan, input.brandKit);
    const assetIds = new Map<string, string>();
    const assetSizes = new Map<string, { width: number; height: number }>();
    const assets: AssetRecord[] = [];
    const failedAssets: string[] = [];
    let done = 0;
    for (const asset of assetsToGenerate) {
      if (deps.signal?.aborted) {
        failedAssets.push(asset.key);
        warnings.push('이미지 생성을 중간에 멈춰 남은 공용 비주얼을 비운 채 글자·도형 레이아웃을 유지했어요.');
        break;
      }
      done += 1;
      // Pick the image model aspect closest to how the pages use this asset.
      let aspectSum = 0;
      let aspectCount = 0;
      for (const { page } of rawPages) {
        for (const layer of page.layers) {
          if (layer.type === 'image' && layer.assetKey === asset.key) {
            aspectSum += layer.width / layer.height;
            aspectCount += 1;
          }
        }
      }
      const genAspect = nearestGeminiAspect(aspectCount ? aspectSum / aspectCount : 1);
      deps.onProgress?.('imaging', `공용 비주얼 ${done}/${assetsToGenerate.length} 만드는 중 · ${asset.name ?? asset.key}`);
      try {
        const record = await generateImageAsset(
          {
            key: asset.key,
            prompt: asset.prompt,
            style: asset.style ?? 'photo',
            name: asset.name ?? asset.key,
            aspectRatio: genAspect,
            asBackground: asset.style === 'background' || asset.style === 'texture',
            width: 1024,
            height: 1024,
          },
          palette,
          { deps, hasReference: false, referenceImages: [] },
        );
        assetIds.set(asset.key, record.id);
        assetSizes.set(asset.key, { width: record.width, height: record.height });
        assets.push(record);
      } catch (error) {
        failedAssets.push(asset.key);
        warnings.push(
          `공용 이미지 ‘${asset.name ?? asset.key}’을(를) 만들지 못해 그 이미지를 뺀 레이아웃으로 계속했어요 (${describeAiError(error)}).`,
        );
        if (deps.signal?.aborted) break;
      }
    }

    const options: CampaignConversionOptions = { assetIds, assetSizes, brandKit: input.brandKit ?? null };
    const pages: CampaignPageOutput[] = [];
    const missingWarned = new Set<string>();
    for (const { ratioId, ratioDef, ratioKey, page } of rawPages) {
      const artboard = { width: ratioDef.width, height: ratioDef.height };
      const { layers, missingAssets } = campaignPageToDocLayers(page, artboard, options);
      for (const key of missingAssets) {
        if (missingWarned.has(key)) continue;
        missingWarned.add(key);
        warnings.push(`공용 이미지 ‘${key}’ 레이어는 사용할 수 없어 해당 레이어만 빼고 계속했어요.`);
      }
      if (!layers.length) {
        warnings.push(`${ratioDef.label} 페이지에 남길 레이어가 없어 건너뛰었어요.`);
        continue;
      }
      pages.push({
        ratioId,
        ratioKey,
        ratioLabel: ratioDef.label,
        name: (page.name?.trim() || ratioDef.name).slice(0, 60),
        artboard,
        background: page.background,
        layers,
      });
    }
    if (!pages.length) {
      throw new AiError('schema', '사용할 수 있는 캠페인 레이어가 없어요. 다시 시도해 주세요.');
    }
    return {
      direction: plan.direction,
      brandNote: plan.brandNote,
      pages,
      assets,
      warnings: [...new Set(warnings)],
      failedAssets,
      plan,
    };
  } catch (error) {
    throw friendlyError(error);
  }
}
