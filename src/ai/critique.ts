import { reviewDocumentLayout, type LayoutIssue, type LayoutReviewResult } from '../domain/layoutReview';
import { fontStack, type AssetRecord, type DesignDocument } from '../domain/schema';
import { FONT_CATALOG, FONT_CATEGORY_KO, FONT_SEARCH_ALIASES, type FontCategory } from '../fonts/catalog';
import {
  AiError,
  callGeminiTextWithUsage,
  dataUrlToInline,
  describeAiError,
  type GeminiConfig,
  type InlineImage,
} from './gemini';
import { applyEditPlan, collectEditImageRequests, parseCritiquePlan, type ImageRequest } from './plan';
import type { AiOperation, CritiqueIssue, CritiquePlan, CritiqueToolCall } from './planSchema';

/**
 * REV07 Step 3 — optional `generate → render → observe → refine` contract.
 *
 * The model JUDGES (aesthetics · meaning · composition · purpose) and the
 * deterministic tools MEASURE and EDIT:
 *   • observe   — render the editable document to a preview bitmap, run the
 *                 layout/contrast/PPI review, and check that every font is
 *                 actually loaded
 *   • tools     — search_library / search_fonts (reuse bundled assets & OFL
 *                 fonts instead of paying for another image generation)
 *   • refine    — apply only the minimal layers operations the model asked for
 *                 via the existing edit-plan applier (ids and manual edits kept)
 *
 * Optional (off by default), bounded (max text calls / image calls / rounds)
 * and cancellable. A `keep` verdict is first-class — nothing is forced, no
 * scenario coordinates or counts are hard-coded. Any failure or cancellation
 * returns the original draft untouched.
 */

/* ------------------------------------------------------------------ */
/* Tools available to the reviewing model                              */
/* ------------------------------------------------------------------ */

export interface LibrarySearchHit {
  key: string;
  name: string;
  category: string;
  categoryLabel: string;
  tags: string[];
  width: number;
  height: number;
  family: string;
}

export interface FontSearchHit {
  family: string;
  category: FontCategory;
  categoryLabel: string;
  languages: string[];
  variable: boolean;
  weights: Array<number | [number, number]>;
  license: string;
}

export interface CritiqueToolset {
  searchLibrary(query: string, category?: string): Promise<LibrarySearchHit[]>;
  searchFonts(query: string): FontSearchHit[];
  /** Resolve a library key into a strict AssetRecord (fetched locally, CC0-1.0). */
  resolveLibraryAsset(key: string): Promise<AssetRecord | null>;
}

/** Pure font search over the bundled OFL catalog (sync — used by tests and the browser). */
export function searchFontsForModel(query: string): FontSearchHit[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hits: FontSearchHit[] = [];
  for (const f of FONT_CATALOG) {
    if (!f.bundled) continue;
    const alias = FONT_SEARCH_ALIASES[f.id] ?? [];
    const haystack = [f.family, f.id, f.fontFace, f.category, FONT_CATEGORY_KO[f.category], ...alias].join(' ').toLowerCase();
    if (terms.length && !terms.every((t) => haystack.includes(t))) continue;
    hits.push({
      family: f.family,
      category: f.category,
      categoryLabel: FONT_CATEGORY_KO[f.category],
      languages: f.languages,
      variable: f.variable,
      weights: f.weights,
      license: f.license,
    });
    if (hits.length >= 8) break;
  }
  return hits;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('에셋을 변환하지 못했어요.'));
    reader.readAsDataURL(blob);
  });
}

/** Browser-default toolset — lazy-imports the library so the initial bundle stays small. */
export function createDefaultCritiqueTools(): CritiqueToolset {
  return {
    async searchLibrary(query, category) {
      const lib = await import('../library');
      const validCats = lib.LIBRARY_CATEGORIES.map((c) => c.id as string);
      const cat = category && validCats.includes(category) ? (category as Parameters<typeof lib.searchLibrary>[1]) : 'all';
      return lib.searchLibrary(query, cat).slice(0, 8).map((e) => ({
        key: e.key,
        name: e.name,
        category: e.category,
        categoryLabel: e.categoryLabel,
        tags: e.tags.slice(0, 6),
        width: e.width,
        height: e.height,
        family: e.family,
      }));
    },
    searchFonts: searchFontsForModel,
    async resolveLibraryAsset(key) {
      const lib = await import('../library');
      const entry = lib.libraryEntryByKey(key);
      if (!entry) return null;
      const res = await fetch(lib.libraryFileUrl(entry, 'file'));
      if (!res.ok) return null;
      const blob = await res.blob();
      const dataUrl = await blobToDataUrl(blob);
      const ext = entry.file.split('.').pop()?.toLowerCase();
      const mime =
        blob.type === 'image/png' || ext === 'png'
          ? 'image/png'
          : blob.type === 'image/webp' || ext === 'webp'
            ? 'image/webp'
            : ext === 'gif'
              ? 'image/gif'
              : 'image/jpeg';
      return {
        id: entry.assetId,
        name: entry.name,
        mime,
        dataUrl,
        width: entry.width,
        height: entry.height,
        size: blob.size || entry.bytes,
        createdAt: new Date().toISOString(),
      } as AssetRecord;
    },
  };
}

/* ------------------------------------------------------------------ */
/* Observation                                                         */
/* ------------------------------------------------------------------ */

export interface FontCheckEntry {
  family: string;
  loaded: boolean;
  usedBy: Array<{ layerId: string; layerName: string; fontSize: number; fontWeight: number }>;
}

/**
 * Browser font check: every text layer's family + weight must actually be
 * loaded before the rendered preview can be trusted. Returns [] in Node/SSR.
 */
export function browserFontCheck(doc: DesignDocument): FontCheckEntry[] {
  if (typeof document === 'undefined' || !('fonts' in document)) return [];
  const byFamily = new Map<string, FontCheckEntry>();
  for (const layer of doc.layers) {
    if (layer.type !== 'text' || !layer.visible) continue;
    let entry = byFamily.get(layer.fontFamily);
    if (!entry) {
      entry = { family: layer.fontFamily, loaded: true, usedBy: [] };
      byFamily.set(layer.fontFamily, entry);
    }
    if (entry.usedBy.length < 4) {
      entry.usedBy.push({ layerId: layer.id, layerName: layer.name, fontSize: layer.fontSize, fontWeight: layer.fontWeight });
    }
    try {
      const ok = document.fonts.check(
        `${layer.fontWeight} ${Math.max(1, Math.round(layer.fontSize))}px ${fontStack(layer.fontFamily)}`,
        layer.text || '가나다',
      );
      if (!ok) entry.loaded = false;
    } catch {
      /* unparseable font shorthand — keep previous state */
    }
  }
  return [...byFamily.values()];
}

export interface ObservationReport {
  previewAttached: boolean;
  layout: {
    pass: boolean;
    counts: LayoutReviewResult['counts'];
    thresholds: LayoutReviewResult['thresholds'];
    issues: Array<{
      layerId: string;
      layerName: string;
      kind: LayoutIssue['kind'];
      severity: string;
      message: string;
      metrics?: Record<string, number | string>;
    }>;
  };
  fonts: { checked: boolean; allLoaded: boolean; families: FontCheckEntry[] };
}

/** Compact document view for the reviewer: stable ids + every editable property. */
export function documentForCritique(doc: DesignDocument): Record<string, unknown> {
  const layers = doc.layers.map((l) => {
    if (l.type === 'text') {
      return {
        id: l.id, type: l.type, name: l.name, text: l.text,
        x: l.x, y: l.y, width: l.width, height: l.height,
        fontSize: l.fontSize, fontWeight: l.fontWeight, color: l.color, fontFamily: l.fontFamily,
        textAlign: l.textAlign, lineHeight: l.lineHeight, letterSpacing: l.letterSpacing,
        rotation: l.rotation, opacity: l.opacity, visible: l.visible, locked: l.locked,
      };
    }
    if (l.type === 'shape') {
      return {
        id: l.id, type: l.type, name: l.name, shape: l.shape,
        x: l.x, y: l.y, width: l.width, height: l.height,
        fill: l.fill, stroke: l.stroke, strokeWidth: l.strokeWidth, cornerRadius: l.cornerRadius,
        rotation: l.rotation, opacity: l.opacity, visible: l.visible, locked: l.locked,
      };
    }
    return {
      id: l.id, type: l.type, name: l.name,
      x: l.x, y: l.y, width: l.width, height: l.height,
      assetId: l.assetId, crop: l.crop,
      rotation: l.rotation, opacity: l.opacity, visible: l.visible, locked: l.locked,
    };
  });
  return {
    name: doc.name,
    artboard: doc.artboard,
    layers,
  };
}

/* ------------------------------------------------------------------ */
/* Prompts                                                             */
/* ------------------------------------------------------------------ */

export const CRITIQUE_SYSTEM_PROMPT = `You are the senior design director of "HD2Lab AI Design Studio" (a Korean design app) doing ONE optional self-review of a freshly generated design before the user sees it.
You judge aesthetics, meaning, composition and purpose. Deterministic tools measure and apply — never invent measurements.

Return ONLY one JSON object:
{
  "verdict": "keep" | "refine",
  "critique": {
    "aesthetics": string,   // 1 short Korean sentence on visual quality
    "meaning": string,      // copy/product/unit/price semantic coherence
    "composition": string,  // hierarchy, spacing, crop, readability
    "purpose": string       // does it serve the user's brief
  },
  "issues"?: [ { "layerId"?: string, "kind": "hierarchy"|"contrast"|"spacing"|"crop"|"meaning"|"copy"|"purpose"|"other", "note": string } ],
  "toolCalls"?: [          // optional, at most 4 total — use these BEFORE refining
    { "tool": "search_library", "query": string, "category"?: "photo"|"background"|"texture"|"pattern"|"illustration"|"icon"|"chart"|"frame"|"badge"|"decor" },
    { "tool": "search_fonts", "query": string }
  ],
  "operations"?: [ ... ]   // ONLY when verdict="refine"; minimal edit operations against real layer ids
}

RULES:
- "keep" is a first-class answer and preferred when the design already works. NEVER force a change, never repeat the same layout, never rewrite everything just to look busy.
- You MAY refine only for concrete, stated reasons (overflow, low contrast, wrong product/unit/copy meaning, awkward crop, weak hierarchy). Prefer 1–4 minimal operations.
- Allowed operations (same contract as edits):
  { "op": "update_layer", "id": string, "patch": { ...only changed fields (text, color, fontSize, x, y, width, height, fill, stroke, opacity, visible, crop, fontFamily...) } }
  { "op": "add_layer", "layer": <text|shape|image layer>, "index"?: number }
  { "op": "remove_layer", "id": string }
  { "op": "set_background", "background": "#RRGGBB" }
  { "op": "use_library_asset", "id"?: string (existing image layer to swap; omit to add), "assetKey": string (ONLY keys returned by search_library), "x"?, "y"?, "width"?, "height"? }
  { "op": "regenerate_image", "id": string, "prompt": string }   // LAST resort — only when no library asset fits
- Reuse what exists: call search_library and/or search_fonts instead of regenerating images or inventing assets. Search results come back once in a follow-up message; then return your FINAL JSON with no toolCalls.
- Font families must be real bundled catalog families (use search_fonts to confirm).
- Geometry uses artboard pixels; keep every layer inside the artboard. Keep text boxes big enough (Korean ≈ 1em per glyph; box height ≥ fontSize × lineHeight × lines × 1.15).
- Copy stays in the user's language (normally Korean) and matches the requested product/unit/price — never mix a candle photo with perfume units.
- Never output HTML, CSS, JavaScript, SVG, URLs, markdown fences or commentary. Return ONLY the JSON object.`;

function ratioText(width: number, height: number): string {
  const r = width / height;
  if (Math.abs(r - 1) < 0.02) return '1:1';
  if (Math.abs(r - 16 / 9) < 0.05) return '16:9';
  if (Math.abs(r - 4 / 5) < 0.02) return '4:5';
  if (Math.abs(r - 9 / 16) < 0.03) return '9:16';
  return `${(Math.round(r * 100) / 100).toFixed(2)}:1`;
}

function observationSummary(observation: ObservationReport): Record<string, unknown> {
  return {
    previewAttached: observation.previewAttached,
    layout: {
      pass: observation.layout.pass,
      counts: observation.layout.counts,
      thresholds: observation.layout.thresholds,
      issues: observation.layout.issues.slice(0, 24),
    },
    fonts: {
      checked: observation.fonts.checked,
      allLoaded: observation.fonts.allLoaded,
      families: observation.fonts.families.slice(0, 12),
    },
  };
}

export interface CritiquePromptInput {
  brief: string;
  doc: DesignDocument;
  observation: ObservationReport;
  toolResults?: Array<{ tool: string; query: string; category?: string; results: unknown[] }>;
}

export function buildCritiquePrompt(input: CritiquePromptInput): { system: string; user: string } {
  const { width, height } = input.doc.artboard;
  const lines: string[] = [];
  lines.push(`사용자 브리프: ${input.brief.trim() || '(브리프 없음 — 문서 자체를 기준으로 평가)'}`);
  lines.push(`아트보드: ${width} × ${height} px (비율 ${ratioText(width, height)})`);
  lines.push(`렌더 미리보기 이미지 첨부: ${input.observation.previewAttached ? '예 (첨부된 이미지를 먼저 관찰)' : '아니오 (계측값과 문서 JSON만으로 판단)'}`);
  lines.push('관찰 리포트 (도구 측정값 — 그대로 신뢰):');
  lines.push(JSON.stringify(observationSummary(input.observation)));
  lines.push('현재 문서(JSON):');
  lines.push(JSON.stringify(documentForCritique(input.doc)));
  if (input.toolResults?.length) {
    lines.push('도구 결과 (search_library / search_fonts):');
    lines.push(JSON.stringify(input.toolResults));
    lines.push('이제 최종 JSON만 출력하세요 — toolCalls 없이 verdict / critique / issues / operations.');
  } else {
    lines.push('위 문서를 검토해 JSON만 출력하세요. 필요하면 먼저 toolCalls로 소재·글꼴을 찾아보세요(선택, 최대 4회). 개선이 필요 없으면 verdict="keep".');
  }
  return { system: CRITIQUE_SYSTEM_PROMPT, user: lines.join('\n') };
}

/* ------------------------------------------------------------------ */
/* Running the critique                                                */
/* ------------------------------------------------------------------ */

export interface CritiqueOptions {
  /** default 2 text calls (inspect + one optional tool follow-up) */
  maxTextCalls?: number;
  /** default 1 extra image generation allowed only for regenerate_image/add image ops */
  maxImageCalls?: number;
  /** default 1 bounded round (never loops) */
  maxRounds?: number;
}

export interface CritiqueDeps {
  config: GeminiConfig;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  /** Render the editable document to a preview data URL (browser Fabric PNG). */
  renderPreview?: (doc: DesignDocument, assets: Record<string, AssetRecord>) => Promise<string | null>;
  /** Check that the fonts used by text layers are actually loaded. */
  checkFonts?: (doc: DesignDocument) => FontCheckEntry[];
  /** Generate one image for regenerate_image / generated add_layer ops requested by the model. */
  generateImage?: (req: ImageRequest, palette: string[]) => Promise<AssetRecord>;
  tools?: Partial<CritiqueToolset>;
  onProgress?: (stage: 'critique' | 'refining', detail?: string) => void;
}

export interface CritiqueBudgetReport {
  maxTextCalls: number;
  maxImageCalls: number;
  maxRounds: number;
  rounds: number;
  textCalls: number;
  imageCalls: number;
  toolCalls: number;
  promptTokens?: number;
  candidatesTokens?: number;
  totalTokens?: number;
}

export type CritiqueVerdict = 'keep' | 'refine' | 'skipped' | 'aborted' | 'error';

export interface CritiqueResult {
  doc: DesignDocument;
  changed: boolean;
  verdict: CritiqueVerdict;
  critique?: CritiquePlan['critique'];
  issues: CritiqueIssue[];
  applied: number;
  skipped: number;
  touched: Array<{ op: string; detail: string }>;
  /** New assets created during refinement (regenerated images / resolved library assets). */
  assets: AssetRecord[];
  warnings: string[];
  budget: CritiqueBudgetReport;
  /** Short Korean note safe to show after the direction text. */
  summary: string;
}

function clampInt(value: number | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

function paletteOfDoc(doc: DesignDocument): string[] {
  const colors = new Set<string>();
  colors.add(doc.artboard.background);
  for (const l of doc.layers) {
    if (l.type === 'text') colors.add(l.color);
    if (l.type === 'shape') {
      if (l.fill && l.fill !== 'transparent') colors.add(l.fill);
      if (l.stroke && l.stroke !== 'transparent') colors.add(l.stroke);
    }
  }
  return [...colors].slice(0, 6);
}

export async function observeDraft(
  doc: DesignDocument,
  assets: Record<string, AssetRecord>,
  deps: Pick<CritiqueDeps, 'renderPreview' | 'checkFonts'>,
  precomputedPreview?: string | null,
): Promise<ObservationReport> {
  const layout = reviewDocumentLayout(doc, assets);
  let previewDataUrl: string | null = precomputedPreview ?? null;
  if (precomputedPreview === undefined && deps.renderPreview) {
    try {
      previewDataUrl = await deps.renderPreview(doc, assets);
    } catch {
      previewDataUrl = null;
    }
  }
  let families: FontCheckEntry[] = [];
  let checked = false;
  if (deps.checkFonts) {
    try {
      families = deps.checkFonts(doc);
      checked = families.length > 0;
    } catch {
      families = [];
    }
  }
  return {
    previewAttached: Boolean(previewDataUrl),
    layout: {
      pass: layout.pass,
      counts: layout.counts,
      thresholds: layout.thresholds,
      issues: layout.issues.map((i) => ({
        layerId: i.layerId,
        layerName: i.layerName,
        kind: i.kind,
        severity: i.severity,
        message: i.message,
        ...(i.metrics ? { metrics: i.metrics } : {}),
      })),
    },
    fonts: { checked, allLoaded: families.every((f) => f.loaded), families },
  };
}

function critiqueSummaryText(verdict: 'keep' | 'refine', critique: CritiquePlan['critique'], applied: number, touched: Array<{ op: string; detail: string }>): string {
  if (verdict === 'keep') {
    return `AI 자가 점검: 유지 — ${critique.composition.slice(0, 70)}`;
  }
  const items = touched.map((t) => t.detail).filter(Boolean).slice(0, 3).join(', ');
  return `AI 자가 점검: ${applied}건 다듬음${items ? ` (${items})` : ''} — ${critique.composition.slice(0, 60)}`;
}

/**
 * Run the optional `render → observe → critique → refine` pass on ONE draft
 * document. Never throws for model/transport failures: the original document is
 * returned untouched with `verdict: 'error' | 'aborted'` and a warning.
 */
export async function critiqueDraft(
  doc: DesignDocument,
  assets: Record<string, AssetRecord>,
  brief: string,
  deps: CritiqueDeps,
  options: CritiqueOptions = {},
): Promise<CritiqueResult> {
  const maxTextCalls = clampInt(options.maxTextCalls, 2, 1, 4);
  const maxImageCalls = clampInt(options.maxImageCalls, 1, 0, 4);
  const maxRounds = clampInt(options.maxRounds, 1, 1, 2);
  const budget: CritiqueBudgetReport = {
    maxTextCalls,
    maxImageCalls,
    maxRounds,
    rounds: 0,
    textCalls: 0,
    imageCalls: 0,
    toolCalls: 0,
  };
  const warnings: string[] = [];
  const empty = (verdict: CritiqueVerdict, summary: string): CritiqueResult => ({
    doc,
    changed: false,
    verdict,
    issues: [],
    applied: 0,
    skipped: 0,
    touched: [],
    assets: [],
    warnings,
    budget,
    summary,
  });

  if (deps.signal?.aborted) return empty('aborted', 'AI 자가 점검을 취소했어요 — 완성된 시안은 그대로 유지했어요.');

  const tools: CritiqueToolset = { ...createDefaultCritiqueTools(), ...(deps.tools ?? {}) };

  try {
    // Render ONCE: the same preview bitmap is both observed/logged and attached to the model call.
    let previewDataUrl: string | null = null;
    if (deps.renderPreview) {
      try {
        previewDataUrl = await deps.renderPreview(doc, assets);
      } catch {
        previewDataUrl = null;
      }
    }
    const observation = await observeDraft(doc, assets, deps, previewDataUrl);
    const previewInline: InlineImage[] = [];
    const inline = previewDataUrl ? dataUrlToInline(previewDataUrl) : null;
    if (inline) previewInline.push(inline);

    const callModel = async (prompt: { system: string; user: string }) => {
      deps.onProgress?.('critique', 'AI가 렌더 결과와 계측값을 살펴보는 중');
      const res = await callGeminiTextWithUsage(
        deps.config,
        { system: prompt.system, user: prompt.user, images: previewInline, json: true },
        { fetchImpl: deps.fetchImpl, signal: deps.signal },
      );
      budget.textCalls += 1;
      if (res.usage.promptTokens !== undefined) budget.promptTokens = (budget.promptTokens ?? 0) + res.usage.promptTokens;
      if (res.usage.candidatesTokens !== undefined) budget.candidatesTokens = (budget.candidatesTokens ?? 0) + res.usage.candidatesTokens;
      if (res.usage.totalTokens !== undefined) budget.totalTokens = (budget.totalTokens ?? 0) + res.usage.totalTokens;
      return parseCritiquePlan(res.text);
    };

    let plan = await callModel(buildCritiquePrompt({ brief, doc, observation }));
    budget.rounds = 1;

    // Optional tool round: execute search_library / search_fonts, then ONE follow-up call.
    if (plan.toolCalls?.length) {
      const calls: CritiqueToolCall[] = plan.toolCalls.slice(0, 4);
      const toolResults: Array<{ tool: string; query: string; category?: string; results: unknown[] }> = [];
      for (const call of calls) {
        if (deps.signal?.aborted) throw new AiError('aborted', '생성을 취소했어요.');
        budget.toolCalls += 1;
        if (call.tool === 'search_library') {
          const hits = await tools.searchLibrary(call.query, call.category);
          toolResults.push({ tool: call.tool, query: call.query, ...(call.category ? { category: call.category } : {}), results: hits });
        } else {
          const hits = tools.searchFonts(call.query);
          toolResults.push({ tool: call.tool, query: call.query, results: hits });
        }
      }
      if (budget.textCalls < maxTextCalls) {
        deps.onProgress?.('critique', '찾은 소재·글꼴 결과를 모델에 전달하는 중');
        plan = await callModel(buildCritiquePrompt({ brief, doc, observation, toolResults }));
      } else {
        warnings.push('도구 호출 예산을 다 써서 추가 탐색 결과는 반영하지 못했어요.');
      }
    }

    if (plan.verdict === 'keep' || !plan.operations?.length) {
      if (plan.verdict === 'refine' && !plan.operations?.length) {
        warnings.push('개선 판정만 있고 적용할 작업이 없어 시안을 그대로 두었어요.');
      }
      return {
        ...empty('keep', critiqueSummaryText('keep', plan.critique, 0, [])),
        critique: plan.critique,
        issues: plan.issues ?? [],
      };
    }

    // ---- refine ----
    deps.onProgress?.('refining', 'AI가 찾은 개선점을 적용하는 중');
    let ops: AiOperation[] = plan.operations;
    const imageRequests = collectEditImageRequests(ops, doc);

    // Budget the image calls: drop image-writing ops beyond the budget (keep the rest).
    const allowedImageKeys = new Set<string>();
    let regeneratedCount = 0;
    for (let i = 0; i < ops.length; i += 1) {
      const op = ops[i];
      const isImageOp = op.op === 'regenerate_image' || (op.op === 'add_layer' && op.layer.type === 'image' && (op.layer.source ?? 'generate') === 'generate');
      if (!isImageOp) continue;
      if (deps.generateImage && regeneratedCount < maxImageCalls) {
        regeneratedCount += 1;
        allowedImageKeys.add(`op:${i}`);
      } else if (regeneratedCount >= maxImageCalls) {
        warnings.push('자가 점검 이미지 생성 예산(최대 1회)을 넘어 해당 수정은 건너뛰었어요.');
      }
    }
    if (regeneratedCount > 0 && !deps.generateImage) {
      warnings.push('이 환경에서는 이미지 재생성이 없어 해당 수정은 건너뛰었어요.');
    }

    const generatedImages = new Map<string, string>();
    const newAssets: AssetRecord[] = [];
    const palette = paletteOfDoc(doc);
    for (const req of imageRequests) {
      if (!allowedImageKeys.has(req.key) || !deps.generateImage) continue;
      if (deps.signal?.aborted) throw new AiError('aborted', '생성을 취소했어요.');
      budget.imageCalls += 1;
      try {
        const asset = await deps.generateImage(req, palette);
        generatedImages.set(req.key, asset.id);
        newAssets.push(asset);
      } catch (error) {
        warnings.push(`자가 점검 이미지 ‘${req.name}’을(를) 다시 만들지 못해 그 수정만 건너뛰었어요 (${describeAiError(error)}).`);
      }
    }

    // Resolve library assets requested via use_library_asset (no image call).
    const libraryAssets = new Map<string, { id: string; width: number; height: number; name?: string }>();
    for (const op of ops) {
      if (op.op !== 'use_library_asset' || libraryAssets.has(op.assetKey)) continue;
      if (deps.signal?.aborted) throw new AiError('aborted', '생성을 취소했어요.');
      try {
        const record = await tools.resolveLibraryAsset(op.assetKey);
        if (!record) {
          warnings.push(`라이브러리 소재 ‘${op.assetKey}’를 찾지 못해 그 수정은 건너뛰었어요.`);
          continue;
        }
        libraryAssets.set(op.assetKey, { id: record.id, width: record.width, height: record.height, name: record.name });
        if (!assets[record.id] && !newAssets.some((a) => a.id === record.id)) newAssets.push(record);
      } catch {
        warnings.push(`라이브러리 소재 ‘${op.assetKey}’를 불러오지 못해 그 수정은 건너뛰었어요.`);
      }
    }

    // Drop image ops that lost their budget/failed so applyEditPlan counts stay honest.
    ops = ops.filter((op, i) => {
      const isImageOp = op.op === 'regenerate_image' || (op.op === 'add_layer' && op.layer.type === 'image' && (op.layer.source ?? 'generate') === 'generate');
      if (!isImageOp) return true;
      return allowedImageKeys.has(`op:${i}`) && generatedImages.has(`op:${i}`);
    });

    const applied = applyEditPlan(
      doc,
      { direction: 'critique', scope: 'patch', operations: ops },
      { generatedImages, referenceAssetId: null, libraryAssets },
    );
    const changed = applied.applied > 0;
    return {
      doc: changed ? applied.doc : doc,
      changed,
      verdict: 'refine',
      critique: plan.critique,
      issues: plan.issues ?? [],
      applied: applied.applied,
      skipped: applied.skipped,
      touched: applied.touched,
      assets: newAssets,
      warnings,
      budget,
      summary: critiqueSummaryText('refine', plan.critique, applied.applied, applied.touched),
    };
  } catch (error) {
    if (error instanceof AiError && error.code === 'aborted') {
      return empty('aborted', 'AI 자가 점검을 취소했어요 — 완성된 시안은 그대로 유지했어요.');
    }
    warnings.push(`AI 자가 점검을 건너뛰었어요 (${describeAiError(error)}). 완성된 시안은 그대로예요.`);
    return empty('error', '');
  }
}
