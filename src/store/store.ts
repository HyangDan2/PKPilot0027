import {
  editDesign,
  generateCampaignSet,
  generateDesigns,
  type EditResult,
  type GeneratedDraft,
  type GenerationResult,
} from '../ai/engine';
import {
  describeAiError,
  AiError,
  DEFAULT_IMAGE_MODEL,
  DEFAULT_TEXT_MODEL,
  type GeminiConfig,
} from '../ai/gemini';
import {
  closeDb,
  deleteAssetRecord,
  deleteBrandKitRecord,
  deleteKv,
  deleteProjectRecord,
  getKv,
  isIndexedDbAvailable,
  loadWorkspace,
  putAssetRecord,
  putBrandKitRecord,
  putProject,
  setKv,
  writeImportPlan,
} from '../db/idb';
import { createBlankDocument, createBrandKit, createDefaultBrandKit, ratioById, RATIOS, type RatioId } from '../domain/defaults';
import {
  addLayer,
  alignLayers,
  applyBrandKitToArtboard,
  applyLayerPatch,
  brandLogoLayer,
  cloneDoc,
  createImageSlotLayer,
  createShapeLayer,
  createTextLayer,
  duplicateLayers,
  groupLayers,
  removeLayers,
  reorderLayer,
  resizeCopy,
  setArtboard,
  touchDoc,
  ungroupLayers,
  type AlignKind,
  type LayerPatch,
  type ReorderKind,
} from '../domain/documentOps';
import { nowIso, uid } from '../domain/ids';
import { verifyPackageAssets } from '../domain/assetIntegrity';
import { buildPackage, packageToJson, parsePackageText, planPackageImport } from '../domain/package';
import { applyBrandKitToDocument, normalizeBrandKit, type BrandApplyResult } from '../domain/brand';
import {
  addPage,
  allPageViews,
  deletePageAt,
  duplicatePageAt,
  freshDocumentCopy,
  movePage,
  renamePage,
  switchPage,
  syncActivePage,
} from '../domain/pages';
import { reconfigureRatio } from '../domain/reflow';
import {
  applyFontPairing,
  applyPalette,
  applySpacingPreset,
  type FontPairing,
  type Palette,
  type SpacingPreset,
} from '../domain/tokens';
import { extractPaletteFromDataUrl, type PaletteSample } from '../domain/palette';
import { buildCampaignPages } from '../domain/campaign';
import {
  AssetSchema,
  MAX_ASSET_BYTES,
  MAX_LAYERS,
  parseDocument,
  type AssetRecord,
  type BrandKit,
  type DesignDocument,
  type Layer,
  type ProjectRecord,
  type ShapeKind,
} from '../domain/schema';
import {
  evaluateExportBudget,
  downloadBlob,
  exportBatchZip,
  exportPdf,
  exportPng,
  exportSvg,
  safeFileName,
} from '../editor/exporters';
import { measureImageDataUrl } from '../editor/imageMeta';
import { loadTemplate as loadRegistryTemplate, templateAssetUrl } from '../templates/registry';
import type { TemplateAsset, TemplateRatio } from '../templates/types';
import type { LibraryEntry } from '../library';
import { autoFixLayout, createCanvasTextMeasure } from '../domain/layoutReview';
import { browserFontCheck } from '../ai/critique';

export type Screen = 'home' | 'studio';
export type EditTab = 'layers' | 'props' | 'tokens' | 'brand' | 'assets';
export type ToastKind = 'ok' | 'error' | 'info';
export type ExportFormat = 'png' | 'pdf' | 'svg';

export interface ExportOptions {
  scale?: number;
  transparent?: boolean;
  bleedMm?: number;
  cropMarks?: boolean;
  /** PDF only: include every page of the document as one multi-page PDF. */
  allPages?: boolean;
}

export interface AgentDirection {
  id: string;
  label: string;
  description: string;
  source: 'byok' | 'local-template';
  previewDataUrl: string | null;
  doc: DesignDocument | null;
  assets: AssetRecord[];
  templateId?: string;
  palette: string[];
  fonts: string[];
}

export interface AgentState {
  open: boolean;
  brief: string;
  scope: 'partial' | 'full';
  ratioId: RatioId;
  reference: ChatAttachment | null;
  consent: boolean;
  palette: PaletteSample[] | null;
  busy: boolean;
  stage: string | null;
  error: string | null;
  usedMode: 'idle' | 'byok' | 'local';
  directions: AgentDirection[];
  info: string | null;
}

export interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
}

export interface ExportResultInfo {
  format: ExportFormat;
  filename: string;
  bytes: number;
  width: number;
  height: number;
  detail: string;
  warnings: string[];
}

export interface ChatAttachment {
  assetId: string;
  name: string;
}

export interface ChatDraftCard {
  id: string;
  label: string;
  previewDataUrl: string | null;
  applied?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  at: string;
  kind?: 'text' | 'edit' | 'drafts' | 'error';
  attachmentNames?: string[];
  drafts?: ChatDraftCard[];
  pending?: boolean;
  needsKey?: boolean;
}

/** Docs for draft cards awaiting the user's pick (assets live in the assets store). */
export interface DraftPayload {
  doc: DesignDocument;
}

export interface AiState {
  apiKey: string;
  sessionOnly: boolean;
  textModel: string;
  imageModel: string;
  /** REV07 — optional generate → render → observe → refine pass (off by default). */
  autoRefine: boolean;
  busy: boolean;
  stage: string | null;
  error: string | null;
  needsKey: boolean;
  attachment: ChatAttachment | null;
  homeChat: ChatMessage[];
  chat: ChatMessage[];
  homeDrafts: Record<string, DraftPayload>;
  chatDrafts: Record<string, DraftPayload>;
}

export interface EditorState {
  ready: boolean;
  fatalError: string | null;
  screen: Screen;
  doc: DesignDocument;
  docRev: number;
  docSource: 'ui' | 'canvas';
  selection: string[];
  history: { past: DesignDocument[]; future: DesignDocument[] };
  projects: ProjectRecord[];
  assets: Record<string, AssetRecord>;
  assetsRev: number;
  brandKits: BrandKit[];
  saveState: 'idle' | 'saving' | 'saved' | 'error';
  saveError: string | null;
  zoom: number;
  zoomMode: 'fit' | 'manual';
  editPanelOpen: boolean;
  editTab: EditTab;
  /** PC only: collapse the conversational panel to give the canvas the whole width. */
  chatCollapsed: boolean;
  mobileChatOpen: boolean;
  exportMenuOpen: boolean;
  settingsOpen: boolean;
  resizeOpen: boolean;
  layoutReviewOpen: boolean;
  agentOpen: boolean;
  campaignOpen: boolean;
  projectsOpen: boolean;
  favorites: string[];
  agent: AgentState;
  /** Shared one-line brief (Home composer ↔ AI Agent ↔ Campaign). */
  brief: string;
  /** Last-used / in-progress campaign set inputs so the dialog never resets. */
  campaignDraft: CampaignDraft;
  toast: Toast | null;
  ai: AiState;
  exporting: boolean;
  lastExport: ExportResultInfo | null;
  /** Template id currently being fetched/opened from the gallery (for the card's busy state). */
  openingTemplate: string | null;
}

const SESSION_KEY = 'hd2-design-ai-session';
const MODELS_KEY = 'hd2-design-ai-models';
const REFINE_KEY = 'hd2-design-ai-refine';
const FAVORITES_KEY = 'hd2-template-favorites';
const CHAT_KEY = (projectId: string): string => `chat:${projectId}`;

const BRIEF_KEY = 'hd2-design-brief';
const CAMPAIGN_DRAFT_KEY = 'hd2-campaign-draft';

/** REV04: one shared brief across Home composer, AI Agent and Campaign so users never retype it. */
export interface CampaignDraft {
  brandName: string;
  headline: string;
  sub: string;
  cta: string;
  kitId: string;
  ratios: RatioId[];
}

export function emptyCampaignDraft(): CampaignDraft {
  return { brandName: '', headline: '', sub: '', cta: '', kitId: '', ratios: ['square', 'portrait', 'wide'] };
}

function readBrief(): string {
  try {
    return localStorage.getItem(BRIEF_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeBrief(value: string): void {
  try {
    localStorage.setItem(BRIEF_KEY, value);
  } catch {
    /* storage unavailable — the brief stays in memory this session */
  }
}

function readCampaignDraft(): CampaignDraft {
  const base = emptyCampaignDraft();
  try {
    const raw = localStorage.getItem(CAMPAIGN_DRAFT_KEY);
    if (!raw) return base;
    const p = JSON.parse(raw) as Partial<CampaignDraft>;
    const ratios = Array.isArray(p.ratios)
      ? p.ratios.filter((r): r is RatioId => r === 'square' || r === 'portrait' || r === 'wide' || r === 'story')
      : [];
    return {
      brandName: typeof p.brandName === 'string' ? p.brandName : '',
      headline: typeof p.headline === 'string' ? p.headline : '',
      sub: typeof p.sub === 'string' ? p.sub : '',
      cta: typeof p.cta === 'string' ? p.cta : '',
      kitId: typeof p.kitId === 'string' ? p.kitId : '',
      ratios: ratios.length ? ratios : base.ratios,
    };
  } catch {
    return base;
  }
}

function writeCampaignDraft(draft: CampaignDraft): void {
  try {
    localStorage.setItem(CAMPAIGN_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* storage unavailable — stay in memory */
  }
}
const MAX_CHAT_MESSAGES = 60;

function readAutoRefine(): boolean {
  try {
    return localStorage.getItem(REFINE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeAutoRefine(value: boolean): void {
  try {
    localStorage.setItem(REFINE_KEY, value ? '1' : '0');
  } catch {
    /* storage unavailable — stays in memory this session */
  }
}

function readFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === 'string').slice(0, 200);
  } catch {
    return [];
  }
}

function writeFavorites(ids: string[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids.slice(0, 200)));
  } catch {
    /* storage unavailable — favorites stay in memory this session */
  }
}

function initialAgentState(): AgentState {
  return {
    open: false,
    brief: '',
    scope: 'full',
    ratioId: 'square',
    reference: null,
    consent: false,
    palette: null,
    busy: false,
    stage: null,
    error: null,
    usedMode: 'idle',
    directions: [],
    info: null,
  };
}

interface StoredChat {
  messages: ChatMessage[];
  drafts: Record<string, DraftPayload>;
}

function placeholderDoc(): DesignDocument {
  return createBlankDocument({ name: '새 디자인', width: 1080, height: 1080, withStarter: false });
}

function initialState(): EditorState {
  return {
    ready: false,
    fatalError: null,
    screen: 'home',
    doc: placeholderDoc(),
    docRev: 0,
    docSource: 'ui',
    selection: [],
    history: { past: [], future: [] },
    projects: [],
    assets: {},
    assetsRev: 0,
    brandKits: [],
    saveState: 'idle',
    saveError: null,
    zoom: 1,
    zoomMode: 'fit',
    editPanelOpen: false,
    editTab: 'layers',
    chatCollapsed: true,
    mobileChatOpen: false,
    exportMenuOpen: false,
    settingsOpen: false,
    resizeOpen: false,
    layoutReviewOpen: false,
    agentOpen: false,
    campaignOpen: false,
    projectsOpen: false,
    favorites: readFavorites(),
    brief: readBrief(),
    campaignDraft: readCampaignDraft(),
    agent: initialAgentState(),
    toast: null,
    ai: {
      apiKey: '',
      sessionOnly: false,
      textModel: DEFAULT_TEXT_MODEL,
      imageModel: DEFAULT_IMAGE_MODEL,
      autoRefine: readAutoRefine(),
      busy: false,
      stage: null,
      error: null,
      needsKey: false,
      attachment: null,
      homeChat: [],
      chat: [],
      homeDrafts: {},
      chatDrafts: {},
    },
    exporting: false,
    lastExport: null,
    openingTemplate: null,
  };
}

function readSessionAi(): { apiKey: string; sessionOnly: boolean } | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { apiKey?: string };
    if (!parsed || typeof parsed.apiKey !== 'string' || !parsed.apiKey) return null;
    return { apiKey: parsed.apiKey, sessionOnly: true };
  } catch {
    return null;
  }
}

function writeSessionAi(apiKey: string, sessionOnly: boolean): void {
  try {
    if (sessionOnly && apiKey) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ apiKey, sessionOnly: true }));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    /* sessionStorage unavailable — key stays in memory only */
  }
}

function readSavedModels(): { textModel: string; imageModel: string } | null {
  try {
    const raw = localStorage.getItem(MODELS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { textModel?: string; imageModel?: string };
    return {
      textModel: typeof parsed.textModel === 'string' && parsed.textModel.trim() ? parsed.textModel.trim() : DEFAULT_TEXT_MODEL,
      imageModel: typeof parsed.imageModel === 'string' && parsed.imageModel.trim() ? parsed.imageModel.trim() : DEFAULT_IMAGE_MODEL,
    };
  } catch {
    return null;
  }
}

function writeSavedModels(textModel: string, imageModel: string): void {
  try {
    localStorage.setItem(MODELS_KEY, JSON.stringify({ textModel, imageModel }));
  } catch {
    /* ignore storage errors */
  }
}

function areSelectionsEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((id) => set.has(id));
}

const MAX_FILE_BYTES = 12_000_000;
const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX_IMAGE_DIMENSION = 3200;

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('파일을 읽지 못했어요.'));
    reader.readAsDataURL(file);
  });
}

async function downscaleDataUrl(dataUrl: string, maxDim: number): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('이미지를 읽지 못했어요.'));
    el.src = dataUrl;
  });
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh) throw new Error('이미지 크기를 확인하지 못했어요.');
  const scale = Math.min(1, maxDim / Math.max(nw, nh));
  if (scale >= 1) return { dataUrl, width: nw, height: nh };
  const w = Math.max(1, Math.round(nw * scale));
  const h = Math.max(1, Math.round(nh * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('이미지를 축소하지 못했어요.');
  ctx.drawImage(img, 0, 0, w, h);
  return { dataUrl: canvas.toDataURL('image/png'), width: w, height: h };
}

/** Render a small PNG preview of a document for chat draft cards / recent project cards. */
export async function renderThumbnail(
  doc: DesignDocument,
  assets: Record<string, AssetRecord>,
  maxDim = 640,
): Promise<string | null> {
  try {
    const maxSide = Math.max(doc.artboard.width, doc.artboard.height);
    const scale = Math.min(1, maxDim / maxSide);
    const res = await exportPng(doc, assets, scale);
    return res.dataUrl;
  } catch {
    return null;
  }
}

function newMessage(role: ChatMessage['role'], text: string, extra: Partial<ChatMessage> = {}): ChatMessage {
  return { id: uid('m'), role, text, at: nowIso(), kind: 'text', ...extra };
}

function replaceMessage(list: ChatMessage[], id: string, next: ChatMessage): ChatMessage[] {
  return list.map((m) => (m.id === id ? next : m));
}

function sanitizeMessagesForSave(messages: ChatMessage[]): ChatMessage[] {
  const trimmed = messages.slice(-MAX_CHAT_MESSAGES).filter((m) => !m.pending);
  const previewCutoff = trimmed.length - 10;
  return trimmed.map((m, index) => {
    if (!m.drafts) return m;
    return {
      ...m,
      drafts: m.drafts.map((d) => ({
        ...d,
        previewDataUrl: index >= previewCutoff ? d.previewDataUrl : null,
      })),
    };
  });
}

function collectPendingDraftIds(messages: ChatMessage[]): Set<string> {
  const ids = new Set<string>();
  for (const m of messages) {
    for (const d of m.drafts ?? []) {
      if (!d.applied) ids.add(d.id);
    }
  }
  return ids;
}

export class EditorStore {
  private state: EditorState = initialState();
  private listeners = new Set<() => void>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private toastSeq = 0;
  private lastCoalesce: { key: string; at: number } | null = null;
  private abortController: AbortController | null = null;
  private initPromise: Promise<void> | null = null;

  getSnapshot = (): EditorState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private set(patch: Partial<EditorState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener();
  }

  private setAi(patch: Partial<AiState>): void {
    this.set({ ai: { ...this.state.ai, ...patch } });
  }

  toast(kind: ToastKind, text: string, ms = 4200): void {
    const id = ++this.toastSeq;
    this.set({ toast: { id, kind, text } });
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      if (this.state.toast?.id === id) this.set({ toast: null });
    }, ms);
  }

  dismissToast(): void {
    this.set({ toast: null });
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */

  init(): Promise<void> {
    if (!this.initPromise) this.initPromise = this.doInit();
    return this.initPromise;
  }

  private async doInit(): Promise<void> {
    const sessionAi = readSessionAi();
    const models = readSavedModels();
    const aiPatch: Partial<AiState> = {};
    if (models) {
      aiPatch.textModel = models.textModel;
      aiPatch.imageModel = models.imageModel;
    }
    if (sessionAi) {
      aiPatch.apiKey = sessionAi.apiKey;
      aiPatch.sessionOnly = true;
    }
    if (Object.keys(aiPatch).length) this.setAi(aiPatch);

    if (!isIndexedDbAvailable()) {
      const kit = createDefaultBrandKit();
      this.set({
        ready: true,
        fatalError: '이 브라우저에서는 자동 저장을 쓸 수 없어요. 작업은 이번 화면을 닫으면 사라져요.',
        brandKits: [kit],
        saveState: 'error',
        saveError: 'IndexedDB를 사용할 수 없어요.',
        screen: 'home',
      });
      return;
    }

    try {
      const snap = await loadWorkspace();
      let brandKits = snap.brandKits;
      const assets: Record<string, AssetRecord> = {};
      for (const a of snap.assets) {
        const checked = AssetSchema.safeParse(a);
        if (checked.success) assets[checked.data.id] = checked.data;
      }
      if (!brandKits.length) {
        const kit = createDefaultBrandKit();
        await putBrandKitRecord(kit);
        brandKits = [kit];
      }
      const projects = snap.projects
        .map((p) => {
          try {
            return { ...p, doc: parseDocument(p.doc) };
          } catch {
            return null;
          }
        })
        .filter((p): p is ProjectRecord => Boolean(p))
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

      this.set({
        ready: true,
        screen: 'home',
        projects,
        assets,
        assetsRev: this.state.assetsRev + 1,
        brandKits,
        saveState: 'saved',
        saveError: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '알 수 없는 오류';
      this.set({
        ready: true,
        screen: 'home',
        fatalError: `저장된 작업을 불러오지 못했어요: ${message}`,
        saveState: 'error',
        saveError: message,
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Document mutations + history                                        */
  /* ------------------------------------------------------------------ */

  updateDoc(
    mutator: (draft: DesignDocument) => boolean | void,
    opts: { history?: boolean; source?: 'ui' | 'canvas'; coalesce?: string } = {},
  ): boolean {
    const s = this.state;
    const draft = cloneDoc(s.doc);
    const changed = mutator(draft);
    if (changed === false) return false;
    // keep the active page mirror in sync with artboard/layers (schema v2)
    syncActivePage(draft);
    touchDoc(draft);

    let past = s.history.past;
    if (opts.history !== false) {
      const now = Date.now();
      const merge =
        Boolean(opts.coalesce) &&
        this.lastCoalesce !== null &&
        this.lastCoalesce.key === opts.coalesce &&
        now - this.lastCoalesce.at < 900;
      if (!merge) past = [...s.history.past, s.doc].slice(-60);
      this.lastCoalesce = { key: opts.coalesce ?? '', at: now };
    } else {
      this.lastCoalesce = null;
    }

    this.set({
      doc: draft,
      docRev: s.docRev + 1,
      docSource: opts.source ?? 'ui',
      history: { past, future: [] },
    });
    this.scheduleSave();
    return true;
  }

  private scheduleSave(): void {
    if (!isIndexedDbAvailable()) {
      this.set({ saveState: 'error', saveError: 'IndexedDB를 사용할 수 없어요.' });
      return;
    }
    this.set({ saveState: 'saving', saveError: null });
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.persistNow();
    }, 320);
  }

  async persistNow(): Promise<boolean> {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    const s = this.state;
    if (s.screen !== 'studio' && !s.projects.some((p) => p.id === s.doc.id)) return false;
    const doc = s.doc;
    const record: ProjectRecord = {
      id: doc.id,
      name: doc.name,
      doc,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
    try {
      await putProject(record);
      const projects = [record, ...s.projects.filter((p) => p.id !== doc.id)].sort((a, b) =>
        a.updatedAt < b.updatedAt ? 1 : -1,
      );
      this.set({ saveState: 'saved', saveError: null, projects });
      await setKv('lastProjectId', doc.id).catch(() => undefined);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : '알 수 없는 오류';
      this.set({ saveState: 'error', saveError: message });
      this.toast('error', `자동 저장에 실패했어요. 이전에 저장된 프로젝트는 그대로 있어요. (${message})`, 7000);
      return false;
    }
  }

  undo(): void {
    const s = this.state;
    if (!s.history.past.length) return;
    const previous = s.history.past[s.history.past.length - 1];
    this.lastCoalesce = null;
    const ids = new Set(previous.layers.map((l) => l.id));
    this.set({
      doc: previous,
      docRev: s.docRev + 1,
      docSource: 'ui',
      selection: s.selection.filter((id) => ids.has(id)),
      history: { past: s.history.past.slice(0, -1), future: [s.doc, ...s.history.future].slice(0, 60) },
    });
    this.scheduleSave();
  }

  redo(): void {
    const s = this.state;
    if (!s.history.future.length) return;
    const next = s.history.future[0];
    this.lastCoalesce = null;
    const ids = new Set(next.layers.map((l) => l.id));
    this.set({
      doc: next,
      docRev: s.docRev + 1,
      docSource: 'ui',
      selection: s.selection.filter((id) => ids.has(id)),
      history: { past: [...s.history.past, s.doc].slice(-60), future: s.history.future.slice(1) },
    });
    this.scheduleSave();
  }

  setDocName(name: string): void {
    const trimmed = name.trim().slice(0, 120);
    if (!trimmed) return;
    this.updateDoc((d) => {
      if (d.name === trimmed) return false;
      d.name = trimmed;
      return true;
    }, { coalesce: 'doc-name' });
  }

  setSelection(ids: string[]): void {
    const valid = ids.filter((id) => this.state.doc.layers.some((l) => l.id === id));
    if (areSelectionsEqual(this.state.selection, valid)) return;
    this.set({ selection: valid });
  }

  commitCanvasGeometry(snapshots: { id: string; patch: LayerPatch }[], selectedIds: string[]): void {
    if (!snapshots.length) return;
    this.updateDoc(
      (draft) => {
        let any = false;
        for (const snap of snapshots) {
          applyLayerPatch(draft, snap.id, snap.patch);
          any = true;
        }
        return any;
      },
      { history: true, source: 'canvas' },
    );
    if (selectedIds.length) this.setSelection(selectedIds);
  }

  commitText(layerId: string, text: string, width?: number, height?: number): void {
    this.updateDoc(
      (draft) => {
        const patch: LayerPatch = { text };
        if (typeof width === 'number') patch.width = width;
        if (typeof height === 'number') patch.height = height;
        applyLayerPatch(draft, layerId, patch);
        return true;
      },
      { history: true, source: 'canvas' },
    );
    this.setSelection([layerId]);
  }

  /* ------------------------------------------------------------------ */
  /* Selection helpers                                                   */
  /* ------------------------------------------------------------------ */

  getActiveBrandKit(): BrandKit | null {
    const s = this.state;
    return s.brandKits.find((k) => k.id === s.doc.brandKitId) ?? null;
  }

  /* ------------------------------------------------------------------ */
  /* Layers                                                              */
  /* ------------------------------------------------------------------ */

  addTextLayer(): void {
    const layer = createTextLayer(this.state.doc, { brand: this.getActiveBrandKit() });
    this.updateDoc((d) => addLayer(d, layer));
    this.setSelection([layer.id]);
    this.set({ editPanelOpen: true, editTab: 'props' });
  }

  addShapeLayer(shape: ShapeKind): void {
    const layer = createShapeLayer(this.state.doc, shape, { brand: this.getActiveBrandKit() });
    this.updateDoc((d) => addLayer(d, layer));
    this.setSelection([layer.id]);
    this.set({ editPanelOpen: true, editTab: 'props' });
  }

  addImageSlot(): void {
    const layer = createImageSlotLayer(this.state.doc);
    this.updateDoc((d) => addLayer(d, layer));
    this.setSelection([layer.id]);
    this.set({ editPanelOpen: true, editTab: 'props' });
  }

  deleteSelected(): void {
    const s = this.state;
    const ids = s.selection.filter((id) => {
      const layer = s.doc.layers.find((l) => l.id === id);
      return layer && !layer.locked;
    });
    if (!ids.length) {
      if (s.selection.length) this.toast('info', '잠긴 레이어는 삭제할 수 없어요. 먼저 잠금을 풀어 주세요.');
      return;
    }
    this.updateDoc((d) => removeLayers(d, ids));
    this.setSelection([]);
  }

  duplicateSelected(): void {
    const s = this.state;
    if (!s.selection.length) return;
    let created: string[] = [];
    this.updateDoc((d) => {
      if (d.layers.length >= MAX_LAYERS) return false;
      created = duplicateLayers(d, s.selection);
      return created.length > 0;
    });
    if (!created.length) {
      this.toast('info', `레이어는 최대 ${MAX_LAYERS}개까지 추가할 수 있어요.`);
      return;
    }
    this.setSelection(created);
  }

  updateLayer(id: string, patch: LayerPatch, opts: { coalesce?: string; history?: boolean } = {}): void {
    this.updateDoc((d) => {
      const layer = d.layers.find((l) => l.id === id);
      if (!layer) return false;
      if (layer.locked && !('locked' in patch)) return false;
      applyLayerPatch(d, id, patch);
      return true;
    }, { coalesce: opts.coalesce, history: opts.history });
  }

  updateSelectedLayers(patch: LayerPatch, opts: { coalesce?: string } = {}): void {
    const s = this.state;
    if (!s.selection.length) return;
    const ids = s.selection;
    this.updateDoc(
      (d) => {
        let any = false;
        for (const id of ids) {
          const layer = d.layers.find((l) => l.id === id);
          if (!layer || layer.locked) continue;
          applyLayerPatch(d, id, patch);
          any = true;
        }
        return any;
      },
      { coalesce: opts.coalesce },
    );
  }

  toggleLock(id: string): void {
    const layer = this.state.doc.layers.find((l) => l.id === id);
    if (!layer) return;
    this.updateLayer(id, { locked: !layer.locked });
    if (!layer.locked) {
      this.setSelection(this.state.selection.filter((sid) => sid !== id));
    }
  }

  toggleVisibility(id: string): void {
    const layer = this.state.doc.layers.find((l) => l.id === id);
    if (!layer) return;
    this.updateLayer(id, { visible: !layer.visible });
  }

  reorderLayer(id: string, kind: ReorderKind): void {
    this.updateDoc((d) => reorderLayer(d, id, kind));
  }

  alignSelected(kind: AlignKind): void {
    const s = this.state;
    if (!s.selection.length) return;
    this.updateDoc((d) => alignLayers(d, s.selection, kind));
  }

  groupSelected(): void {
    const s = this.state;
    if (s.selection.length < 2) {
      this.toast('info', '그룹으로 묶을 레이어를 2개 이상 골라 주세요.');
      return;
    }
    let gid: string | null = null;
    this.updateDoc((d) => {
      gid = groupLayers(d, s.selection);
      return gid !== null;
    });
    if (gid) this.toast('ok', '선택한 레이어를 그룹으로 묶었어요.');
  }

  ungroupSelected(): void {
    const s = this.state;
    if (!s.selection.length) return;
    this.updateDoc((d) => ungroupLayers(d, s.selection));
  }

  deleteLayerById(id: string): void {
    this.updateDoc((d) => removeLayers(d, [id]));
    this.setSelection(this.state.selection.filter((sid) => sid !== id));
  }

  /* ------------------------------------------------------------------ */
  /* Artboard / brand                                                    */
  /* ------------------------------------------------------------------ */

  setArtboardPatch(patch: { background?: string; width?: number; height?: number }): void {
    this.updateDoc((d) => {
      setArtboard(d, patch);
      return true;
    }, { coalesce: patch.background ? 'artboard-bg' : 'artboard-size' });
  }

  setActiveBrandKit(kitId: string | null): void {
    this.updateDoc((d) => {
      d.brandKitId = kitId;
      return true;
    });
  }

  applyBrandKitToSelection(kitId: string): void {
    const kit = this.state.brandKits.find((k) => k.id === kitId);
    if (!kit) return;
    this.updateDoc((d) => applyBrandKitToArtboard(d, kit, 2));
    this.toast('ok', `브랜드 키트 "${kit.name}"을(를) 적용했어요.`);
  }

  insertBrandLogo(kitId: string): void {
    const kit = this.state.brandKits.find((k) => k.id === kitId);
    if (!kit) return;
    if (!kit.logoAssetId) {
      this.toast('info', '이 브랜드 키트에는 로고가 없어요. 로고를 먼저 등록해 주세요.');
      return;
    }
    const layer = brandLogoLayer(this.state.doc, kit, this.state.assets[kit.logoAssetId]);
    if (!layer) return;
    this.updateDoc((d) => addLayer(d, layer));
    this.setSelection([layer.id]);
    this.toast('ok', '브랜드 로고를 추가했어요.');
  }

  applyBrandColorToSelection(color: string): void {
    const s = this.state;
    if (!s.selection.length) return;
    this.updateSelectedLayers({ color, fill: color }, { coalesce: 'brand-color' });
  }

  async createBrandKit(name: string): Promise<string> {
    const kit = createBrandKit({ name: name.trim() || '새 브랜드' });
    await putBrandKitRecord(kit);
    this.set({ brandKits: [...this.state.brandKits, kit] });
    return kit.id;
  }

  async updateBrandKit(
    id: string,
    patch: Partial<Pick<BrandKit, 'name' | 'colors' | 'fonts' | 'logoAssetId' | 'roles' | 'toneNotes'>>,
  ): Promise<void> {
    const current = this.state.brandKits.find((k) => k.id === id);
    if (!current) return;
    const next: BrandKit = {
      ...current,
      ...patch,
      colors: patch.colors ? patch.colors.slice(0, 12) : current.colors,
      updatedAt: nowIso(),
    };
    await putBrandKitRecord(next);
    this.set({ brandKits: this.state.brandKits.map((k) => (k.id === id ? next : k)) });
  }

  /** R2.0 one-click brand kit apply: palette tokens + typography + optional logo slot (single Undo step). */
  applyBrandKit(kitId: string, opts: { insertLogo?: boolean } = {}): BrandApplyResult | null {
    const kit = this.state.brandKits.find((k) => k.id === kitId);
    if (!kit) return null;
    const normalized = normalizeBrandKit(kit);
    let result: BrandApplyResult | null = null;
    const ok = this.updateDoc((d) => {
      result = applyBrandKitToDocument(d, normalized, this.state.assets, opts);
      return true;
    });
    if (ok && result) {
      const r = result as BrandApplyResult;
      this.toast(
        'ok',
        `브랜드 키트 “${kit.name}” 적용 · 색 ${r.paletteChanges}개 · 글꼴 ${r.fontChanges}개${r.logoInserted ? ' · 로고 삽입' : ''} · Undo로 되돌리기`,
      );
    }
    return result;
  }

  async deleteBrandKit(id: string): Promise<void> {
    await deleteBrandKitRecord(id);
    this.set({ brandKits: this.state.brandKits.filter((k) => k.id !== id) });
    if (this.state.doc.brandKitId === id) this.setActiveBrandKit(null);
  }

  /* ------------------------------------------------------------------ */
  /* Assets                                                              */
  /* ------------------------------------------------------------------ */

  async importImageFile(file: File): Promise<AssetRecord> {
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      throw new Error('PNG·JPEG·WebP·GIF 이미지만 쓸 수 있어요.');
    }
    if (file.size > MAX_FILE_BYTES) {
      throw new Error('이미지 파일은 12MB 이하만 쓸 수 있어요.');
    }
    const raw = await readFileAsDataUrl(file);
    const shrunk = await downscaleDataUrl(raw, MAX_IMAGE_DIMENSION);
    const mime = shrunk.dataUrl.slice(5, shrunk.dataUrl.indexOf(';'));
    const asset: AssetRecord = {
      id: uid('as'),
      name: file.name.slice(0, 160) || 'image',
      mime: (ACCEPTED_IMAGE_TYPES.includes(mime) ? mime : 'image/png') as AssetRecord['mime'],
      dataUrl: shrunk.dataUrl,
      width: shrunk.width,
      height: shrunk.height,
      size: shrunk.dataUrl.length,
      createdAt: nowIso(),
    };
    if (asset.size > MAX_ASSET_BYTES) throw new Error('이미지가 너무 커요. 더 작은 이미지를 써 주세요.');
    const checked = AssetSchema.safeParse(asset);
    if (!checked.success) throw new Error('허용된 이미지 형식(PNG·JPEG·WebP·GIF)에 맞지 않아요.');
    await putAssetRecord(checked.data);
    this.set({
      assets: { ...this.state.assets, [checked.data.id]: checked.data },
      assetsRev: this.state.assetsRev + 1,
    });
    return checked.data;
  }

  async addImageLayerFromFile(file: File): Promise<void> {
    try {
      const asset = await this.importImageFile(file);
      const doc = this.state.doc;
      const aw = doc.artboard.width;
      const ah = doc.artboard.height;
      const maxW = aw * 0.62;
      const maxH = ah * 0.62;
      const ratio = asset.width / asset.height;
      let w = maxW;
      let h = w / ratio;
      if (h > maxH) {
        h = maxH;
        w = h * ratio;
      }
      const layer = createImageSlotLayer(doc, {
        name: file.name.replace(/\.[a-z0-9]+$/i, '') || '이미지',
        assetId: asset.id,
        width: Math.round(w),
        height: Math.round(h),
        x: Math.round((aw - w) / 2),
        y: Math.round((ah - h) / 2),
      });
      this.updateDoc((d) => addLayer(d, layer));
      this.setSelection([layer.id]);
      this.set({ editPanelOpen: true, editTab: 'props' });
      this.toast('ok', `이미지 "${asset.name}"을(를) 추가했어요.`);
    } catch (error) {
      this.toast('error', `이미지를 추가하지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  async replaceImageOfLayer(layerId: string, file: File): Promise<void> {
    try {
      const asset = await this.importImageFile(file);
      this.updateDoc((d) => {
        const layer = d.layers.find((l) => l.id === layerId);
        if (!layer || layer.type !== 'image') return false;
        layer.assetId = asset.id;
        layer.crop = { x: 0, y: 0, w: 1, h: 1 };
        return true;
      });
      this.toast('ok', `이미지를 "${asset.name}"(으)로 바꿨어요.`);
    } catch (error) {
      this.toast('error', `이미지를 바꾸지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  async setBrandLogo(kitId: string, file: File): Promise<void> {
    try {
      const asset = await this.importImageFile(file);
      await this.updateBrandKit(kitId, { logoAssetId: asset.id });
      this.toast('ok', `브랜드 로고 "${asset.name}"을(를) 등록했어요.`);
    } catch (error) {
      this.toast('error', `로고를 등록하지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  /* ------------------------------------------------------------------ */
  /* R3.0 local asset library                                            */
  /* ------------------------------------------------------------------ */

  /** Add an existing library asset to the active page as a centred image layer. */
  addAssetToCanvas(assetId: string): void {
    const asset = this.state.assets[assetId];
    if (!asset) return;
    const doc = this.state.doc;
    const aw = doc.artboard.width;
    const ah = doc.artboard.height;
    const maxW = aw * 0.62;
    const maxH = ah * 0.62;
    const ratio = asset.width / asset.height;
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
    const layer = createImageSlotLayer(doc, {
      name: asset.name.replace(/\.[a-z0-9]+$/i, '') || '이미지',
      assetId: asset.id,
      width: Math.round(w),
      height: Math.round(h),
      x: Math.round((aw - w) / 2),
      y: Math.round((ah - h) / 2),
    });
    this.updateDoc((d) => addLayer(d, layer));
    this.setSelection([layer.id]);
    this.set({ editPanelOpen: true, editTab: 'props' });
    this.toast('ok', `에셋 “${asset.name}”을(를) 페이지에 추가했어요.`);
  }

  /** Apply a library asset to the selected image layer (replaces photo, resets crop). */
  applyAssetToSelectedImage(assetId: string): void {
    const asset = this.state.assets[assetId];
    const target = this.state.selection
      .map((id) => this.state.doc.layers.find((l) => l.id === id))
      .find((l): l is Extract<Layer, { type: 'image' }> => Boolean(l && l.type === 'image' && !l.locked));
    if (!asset || !target) return;
    this.updateDoc((d) => {
      const layer = d.layers.find((l) => l.id === target.id);
      if (!layer || layer.type !== 'image' || layer.locked) return false;
      layer.assetId = asset.id;
      layer.crop = { x: 0, y: 0, w: 1, h: 1 };
      return true;
    });
    this.toast('ok', `선택한 이미지 레이어에 “${asset.name}”을(를) 적용했어요.`);
  }

  /** Fetch a bundled library asset once and keep it in the local (IndexedDB) asset store. */
  private async fetchLibraryAssetRecord(entry: LibraryEntry): Promise<AssetRecord> {
    const existing = this.state.assets[entry.assetId];
    if (existing) return existing;
    const { libraryFileUrl } = await import('../library');
    const res = await fetch(libraryFileUrl(entry, 'file'));
    if (!res.ok) throw new Error(`에셋을 불러오지 못했어요 (${entry.name})`);
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('에셋을 변환하지 못했어요.'));
      reader.readAsDataURL(blob);
    });
    const ext = entry.file.split('.').pop()?.toLowerCase();
    const mime =
      blob.type === 'image/png' || ext === 'png'
        ? 'image/png'
        : blob.type === 'image/webp' || ext === 'webp'
          ? 'image/webp'
          : ext === 'gif'
            ? 'image/gif'
            : 'image/jpeg';
    const record: AssetRecord = {
      id: entry.assetId,
      name: entry.name,
      mime,
      dataUrl,
      width: entry.width,
      height: entry.height,
      size: blob.size || entry.bytes,
      createdAt: nowIso(),
    };
    const checked = AssetSchema.safeParse(record);
    if (!checked.success) throw new Error(`에셋 형식이 올바르지 않아요 (${entry.name})`);
    return checked.data;
  }

  /**
   * REV06 reusable library → native image layer.
   *  - insert: fetch the bundled file once (lazy), store it locally, add an editable image layer
   *  - replace: swap the selected unlocked image layer's asset and reset its crop
   */
  async placeLibraryAsset(entryKey: string, mode: 'insert' | 'replace' = 'insert'): Promise<void> {
    const { libraryEntryByKey } = await import('../library');
    const entry = libraryEntryByKey(entryKey);
    if (!entry) {
      this.toast('error', '라이브러리 에셋을 찾지 못했어요.');
      return;
    }
    if (mode === 'replace') {
      const target = this.state.selection
        .map((id) => this.state.doc.layers.find((l) => l.id === id))
        .find((l): l is Extract<Layer, { type: 'image' }> => Boolean(l && l.type === 'image' && !l.locked));
      if (!target) {
        this.toast('info', '교체할 이미지 레이어를 먼저 선택해 주세요.');
        return;
      }
    }
    try {
      const record = await this.fetchLibraryAssetRecord(entry);
      await this.saveAssetsToStore([record]);
      if (mode === 'replace') {
        const target = this.state.selection
          .map((id) => this.state.doc.layers.find((l) => l.id === id))
          .find((l): l is Extract<Layer, { type: 'image' }> => Boolean(l && l.type === 'image' && !l.locked));
        if (!target) return;
        this.updateDoc((d) => {
          const layer = d.layers.find((l) => l.id === target.id);
          if (!layer || layer.type !== 'image' || layer.locked) return false;
          layer.assetId = record.id;
          layer.crop = { x: 0, y: 0, w: 1, h: 1 };
          return true;
        });
        this.toast('ok', `선택한 이미지 레이어에 “${entry.name}”을(를) 적용했어요.`);
        return;
      }
      this.addAssetToCanvas(record.id);
    } catch (error) {
      this.toast('error', `에셋을 불러오지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  /** Remove an asset from the local library when no layer in any project still uses it. */
  async deleteAsset(assetId: string): Promise<void> {
    const asset = this.state.assets[assetId];
    if (!asset) return;
    const usedHere = this.state.doc.pages.some((p) => p.layers.some((l) => l.type === 'image' && l.assetId === assetId));
    const usedElsewhere = this.state.projects.some((p) =>
      p.id !== this.state.doc.id && p.doc.pages.some((pg) => pg.layers.some((l) => l.type === 'image' && l.assetId === assetId)),
    );
    const usedByKit = this.state.brandKits.some((k) => k.logoAssetId === assetId);
    if (usedHere || usedElsewhere || usedByKit) {
      this.toast('info', '이 에셋은 다른 레이어나 브랜드 로고에서 쓰고 있어요. 쓰는 곳을 먼저 바꿔 주세요.');
      return;
    }
    try {
      await deleteAssetRecord(assetId);
      const rest = { ...this.state.assets };
      delete rest[assetId];
      this.set({ assets: rest, assetsRev: this.state.assetsRev + 1 });
      this.toast('ok', `에셋 “${asset.name}”을(를) 라이브러리에서 지웠어요.`);
    } catch (error) {
      this.toast('error', `에셋을 지우지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Projects                                                            */
  /* ------------------------------------------------------------------ */

  private async saveProjectRecord(record: ProjectRecord): Promise<void> {
    await putProject(record);
    const projects = [record, ...this.state.projects.filter((p) => p.id !== record.id)].sort((a, b) =>
      a.updatedAt < b.updatedAt ? 1 : -1,
    );
    this.set({ projects });
  }

  private async loadStoredChat(projectId: string): Promise<StoredChat> {
    try {
      const raw = await getKv<StoredChat | null>(CHAT_KEY(projectId), null);
      if (!raw || !Array.isArray(raw.messages)) return { messages: [], drafts: {} };
      const messages = raw.messages.filter((m) => m && typeof m.id === 'string' && !m.pending);
      const drafts: Record<string, DraftPayload> = {};
      if (raw.drafts && typeof raw.drafts === 'object') {
        for (const [id, payload] of Object.entries(raw.drafts)) {
          try {
            drafts[id] = { doc: parseDocument(payload.doc) };
          } catch {
            /* ignore a corrupt draft */
          }
        }
      }
      return { messages, drafts };
    } catch {
      return { messages: [], drafts: {} };
    }
  }

  private async persistChat(projectId: string, messages: ChatMessage[], drafts: Record<string, DraftPayload>): Promise<void> {
    if (!isIndexedDbAvailable()) return;
    const trimmed = sanitizeMessagesForSave(messages);
    const keep = collectPendingDraftIds(trimmed);
    const keptDrafts: Record<string, DraftPayload> = {};
    for (const id of keep) {
      if (drafts[id]) keptDrafts[id] = drafts[id];
    }
    try {
      await setKv(CHAT_KEY(projectId), { messages: trimmed, drafts: keptDrafts } satisfies StoredChat);
    } catch {
      /* chat persistence is best-effort; the design itself is saved separately */
    }
  }

  async openProject(id: string): Promise<void> {
    const record = this.state.projects.find((p) => p.id === id);
    if (!record) return;
    try {
      if (this.saveTimer) {
        clearTimeout(this.saveTimer);
        this.saveTimer = null;
        await this.persistNow();
      }
      const loaded = parseDocument(record.doc);
      const stored = await this.loadStoredChat(id);
      this.lastCoalesce = null;
      this.abortController?.abort();
      this.set({
        screen: 'studio',
        doc: loaded,
        docRev: this.state.docRev + 1,
        docSource: 'ui',
        selection: [],
        history: { past: [], future: [] },
        saveState: 'saved',
        saveError: null,
        zoomMode: 'fit',
        editPanelOpen: false,
        editTab: 'layers',
        mobileChatOpen: false,
        chatCollapsed: true,
        exportMenuOpen: false,
        settingsOpen: false,
      });
      this.setAi({
        chat: stored.messages,
        chatDrafts: stored.drafts,
        busy: false,
        stage: null,
        error: null,
        needsKey: false,
        attachment: null,
      });
      await setKv('lastProjectId', loaded.id).catch(() => undefined);
    } catch (error) {
      this.toast('error', `프로젝트를 열지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  goHome(): void {
    this.abortController?.abort();
    this.abortController = null;
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
      void this.persistNow();
    }
    this.lastCoalesce = null;
    this.set({
      screen: 'home',
      selection: [],
      editPanelOpen: false,
      mobileChatOpen: false,
      exportMenuOpen: false,
      settingsOpen: false,
      resizeOpen: false,
    layoutReviewOpen: false,
      zoomMode: 'fit',
      openingTemplate: null,
      agentOpen: false,
      campaignOpen: false,
      projectsOpen: false,
    });
    this.setAi({
      homeChat: [],
      homeDrafts: {},
      busy: false,
      stage: null,
      error: null,
      needsKey: false,
      attachment: null,
    });
  }

  async duplicateProject(id?: string): Promise<void> {
    const source = id ? this.state.projects.find((p) => p.id === id) : null;
    const sourceDoc = source ? parseDocument(source.doc) : this.state.doc;
    const copy = cloneDoc(sourceDoc);
    const now = nowIso();
    copy.id = uid('proj');
    copy.name = `${sourceDoc.name} 복사`.slice(0, 120);
    copy.createdAt = now;
    copy.updatedAt = now;
    for (const layer of copy.layers) layer.id = uid('l');
    try {
      await this.saveProjectRecord({ id: copy.id, name: copy.name, doc: copy, createdAt: now, updatedAt: now });
      await setKv('lastProjectId', copy.id).catch(() => undefined);
      this.lastCoalesce = null;
      this.set({
        screen: 'studio',
        doc: copy,
        docRev: this.state.docRev + 1,
        docSource: 'ui',
        selection: [],
        history: { past: [], future: [] },
        saveState: 'saved',
        zoomMode: 'fit',
        editPanelOpen: false,
        mobileChatOpen: false,
        chatCollapsed: true,
      });
      this.setAi({ chat: [], chatDrafts: {}, error: null, needsKey: false, attachment: null });
      this.toast('ok', `복제본 "${copy.name}"을(를) 열었어요. 원본은 그대로 있어요.`);
    } catch (error) {
      this.toast('error', `프로젝트를 복제하지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  async deleteProject(id: string): Promise<void> {
    try {
      await deleteProjectRecord(id);
      await deleteKv(CHAT_KEY(id)).catch(() => undefined);
      const remaining = this.state.projects.filter((p) => p.id !== id);
      this.set({ projects: remaining });
      if (this.state.screen === 'studio' && this.state.doc.id === id) {
        this.goHome();
      }
      this.toast('ok', '프로젝트를 삭제했어요.');
    } catch (error) {
      this.toast('error', `프로젝트를 삭제하지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Templates                                                           */
  /* ------------------------------------------------------------------ */

  /**
   * Fetch one shipped template photo and turn it into the same raster
   * AssetRecord the rest of the app (Fabric canvas, exports, IndexedDB, package
   * import/export) already understands. The photo stays a data URL only after
   * the user actually opens that template — the gallery itself never fetches it.
   */
  private async fetchTemplateAsset(meta: TemplateAsset): Promise<AssetRecord> {
    const res = await fetch(templateAssetUrl(meta));
    if (!res.ok) throw new Error(`사진을 불러오지 못했어요 (${meta.name})`);
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('사진을 변환하지 못했어요.'));
      reader.readAsDataURL(blob);
    });
    const mime = blob.type === 'image/png' ? 'image/png' : blob.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
    return {
      id: meta.id,
      name: meta.name,
      mime,
      dataUrl,
      width: meta.width,
      height: meta.height,
      size: blob.size || meta.bytes,
      createdAt: nowIso(),
    };
  }

  /**
   * Open a gallery template as a fresh editable copy. The library document is
   * never mutated: every layer id is re-issued and the copy is saved as a new
   * project. Works with zero API key and zero credits. The template document is
   * built on demand from the lazy registry (R1.1+) or the static R1.0 module.
   */
  async openTemplate(templateId: string): Promise<void> {
    if (this.state.openingTemplate) return;
    this.set({ openingTemplate: templateId });
    try {
      const template = await loadRegistryTemplate(templateId);
      if (!template) {
        this.set({ openingTemplate: null });
        this.toast('error', '템플릿을 찾지 못했어요.');
        return;
      }
      // Photos arrive as plain files in public/templates/art — fetch them only now.
      const records = await Promise.all(template.assets.map((meta) => this.fetchTemplateAsset(meta)));
      const freshAssets: Record<string, AssetRecord> = {};
      for (const record of records) {
        const checked = AssetSchema.safeParse(record);
        if (!checked.success) throw new Error(`사진 형식이 올바르지 않아요 (${record.name})`);
        freshAssets[checked.data.id] = checked.data;
        if (isIndexedDbAvailable()) await putAssetRecord(checked.data);
      }
      const doc = freshDocumentCopy(template.doc, template.title);
      const now = doc.createdAt;
      const record: ProjectRecord = { id: doc.id, name: doc.name, doc, createdAt: doc.createdAt, updatedAt: doc.updatedAt };
      await this.saveProjectRecord(record);
      const welcome = newMessage(
        'assistant',
        `‘${template.title}’ 템플릿을 열었어요. 글자나 사진을 눌러 바로 고치거나, 아래에 바꿀 내용을 적어 보세요.`,
        { kind: 'text' },
      );
      this.lastCoalesce = null;
      this.set({
        screen: 'studio',
        doc,
        docRev: this.state.docRev + 1,
        docSource: 'ui',
        selection: [],
        history: { past: [], future: [] },
        assets: { ...this.state.assets, ...freshAssets },
        assetsRev: this.state.assetsRev + 1,
        saveState: 'saved',
        saveError: null,
        zoomMode: 'fit',
        editPanelOpen: false,
        editTab: 'layers',
        mobileChatOpen: false,
        chatCollapsed: true,
        exportMenuOpen: false,
        settingsOpen: false,
        openingTemplate: null,
      });
      this.setAi({ chat: [welcome], chatDrafts: {}, busy: false, stage: null, error: null, needsKey: false, attachment: null });
      await setKv('lastProjectId', doc.id).catch(() => undefined);
      await this.persistChat(doc.id, [welcome], {});
      void now;
      void uid;
    } catch (error) {
      this.set({ openingTemplate: null });
      this.toast('error', `템플릿을 열지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Resize                                                              */
  /* ------------------------------------------------------------------ */

  async resizeToCopy(width: number, height: number): Promise<void> {
    const source = this.state.doc;
    const kit = this.getActiveBrandKit() ?? this.state.brandKits[0] ?? null;
    const result = resizeCopy(source, width, height, { brand: kit });
    const doc = result.doc;
    doc.brandKitId = source.brandKitId;
    try {
      await this.saveProjectRecord({
        id: doc.id,
        name: doc.name,
        doc,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
      });
      await setKv('lastProjectId', doc.id).catch(() => undefined);
      this.lastCoalesce = null;
      this.set({
        doc,
        docRev: this.state.docRev + 1,
        docSource: 'ui',
        selection: [],
        history: { past: [], future: [] },
        saveState: 'saved',
        zoomMode: 'fit',
        resizeOpen: false,
    layoutReviewOpen: false,
      });
      this.setAi({ chat: [], chatDrafts: {} });
      this.toast('ok', `복제본(${doc.artboard.width}×${doc.artboard.height})을 만들었어요. 원본은 그대로 있어요.`);
    } catch (error) {
      this.toast('error', `복사본을 저장하지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  /* ------------------------------------------------------------------ */
  /* R2.0 ratio reconfiguration (in-place, keeps layers, undoable)       */
  /* ------------------------------------------------------------------ */

  reconfigureActiveRatio(width: number, height: number): boolean {
    const s = this.state;
    if (s.screen !== 'studio') return false;
    let result: { changed: boolean; layers: number } = { changed: false, layers: 0 };
    const ok = this.updateDoc((d) => {
      const r = reconfigureRatio(d, width, height, this.state.assets);
      result = { changed: r.changed, layers: r.layers };
      return r.changed;
    });
    if (ok) {
      this.set({ resizeOpen: false,
    layoutReviewOpen: false, selection: [] });
      this.toast('ok', `비율을 ${width}×${height}로 재구성했어요 · 레이어 ${result.layers}개 유지 · Undo로 되돌리기`);
    } else {
      this.toast('info', '이미 같은 비율이에요.');
    }
    return ok;
  }

  /* ------------------------------------------------------------------ */
  /* R1.1 design tokens (palette / font pairing / density)               */
  /* ------------------------------------------------------------------ */

  applyPaletteToken(palette: Palette): void {
    let changed = 0;
    const ok = this.updateDoc((d) => {
      changed = applyPalette(d, palette);
      return true;
    });
    if (ok) this.toast('ok', `팔레트 “${palette.name}” 적용 · 색 ${changed}개 바뀜 · Undo로 되돌리기`);
  }

  applyFontPairingToken(pairing: FontPairing): void {
    let changed = 0;
    const ok = this.updateDoc((d) => {
      changed = applyFontPairing(d, pairing);
      return changed > 0;
    });
    if (ok) this.toast('ok', `폰트 페어링 “${pairing.name}” 적용 · 글자 ${changed}개 · Undo로 되돌리기`);
  }

  applySpacingToken(preset: SpacingPreset): void {
    const ok = this.updateDoc((d) => applySpacingPreset(d, preset) > 0);
    if (ok) this.toast('ok', '조판 밀도를 바꿨어요 · Undo로 되돌리기');
  }

  /* ------------------------------------------------------------------ */
  /* R3.0 multi-page operations                                          */
  /* ------------------------------------------------------------------ */

  switchPage(index: number): void {
    if (index === this.state.doc.activePageIndex) return;
    this.updateDoc((d) => switchPage(d, index), { history: false });
    this.setSelection([]);
  }

  addBlankPage(ratioId: RatioId = 'square'): void {
    const spec = RATIOS.find((r) => r.id === ratioId) ?? RATIOS[0];
    let added = false;
    this.updateDoc((d) => {
      const page = addPage(d, {
        name: `페이지 ${d.pages.length + 1}`,
        artboard: { width: spec.width, height: spec.height, background: '#FAFAFD' },
        layers: [],
      });
      added = page !== null;
      return added;
    });
    if (added) this.toast('ok', `빈 페이지를 추가했어요 (${spec.width}×${spec.height})`);
    else this.toast('info', '페이지는 최대 24장까지 만들 수 있어요.');
    this.setSelection([]);
  }

  async addPageFromTemplate(templateId: string): Promise<void> {
    try {
      const template = await loadRegistryTemplate(templateId);
      if (!template) {
        this.toast('error', '템플릿을 찾지 못했어요.');
        return;
      }
      const records = await Promise.all(template.assets.map((meta) => this.fetchTemplateAsset(meta)));
      const freshAssets: Record<string, AssetRecord> = {};
      for (const record of records) {
        const checked = AssetSchema.safeParse(record);
        if (!checked.success) throw new Error(`사진 형식이 올바르지 않아요 (${record.name})`);
        freshAssets[checked.data.id] = checked.data;
        if (isIndexedDbAvailable()) await putAssetRecord(checked.data);
      }
      const copy = freshDocumentCopy(template.doc, template.title);
      const page = copy.pages[0];
      let added = false;
      this.updateDoc((d) => {
        const created = addPage(d, { name: template.title.slice(0, 40), artboard: page.artboard, layers: page.layers });
        added = created !== null;
        return added;
      });
      if (!added) {
        this.toast('info', '페이지는 최대 24장까지 만들 수 있어요.');
        return;
      }
      this.set({ assets: { ...this.state.assets, ...freshAssets }, assetsRev: this.state.assetsRev + 1, selection: [] });
      this.toast('ok', `“${template.title}” 템플릿을 새 페이지로 추가했어요.`);
    } catch (error) {
      this.toast('error', `템플릿 페이지를 추가하지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  duplicatePage(index: number): void {
    let done = false;
    this.updateDoc((d) => {
      done = duplicatePageAt(d, index) !== null;
      return done;
    });
    if (done) {
      this.setSelection([]);
      this.toast('ok', '페이지를 복제했어요.');
    } else this.toast('info', '페이지는 최대 24장까지 만들 수 있어요.');
  }

  movePageOrder(from: number, to: number): void {
    this.updateDoc((d) => movePage(d, from, to), { history: false });
  }

  renamePage(index: number, name: string): void {
    this.updateDoc((d) => renamePage(d, index, name), { coalesce: `page-name:${index}` });
  }

  deletePage(index: number): void {
    let done = false;
    this.updateDoc((d) => {
      done = deletePageAt(d, index);
      return done;
    });
    if (done) {
      this.setSelection([]);
      this.toast('ok', '페이지를 삭제했어요 · Undo로 되돌리기');
    } else this.toast('info', '페이지는 최소 1장은 남아 있어야 해요.');
  }

  /* ------------------------------------------------------------------ */
  /* R1.1 favorites                                                      */
  /* ------------------------------------------------------------------ */

  toggleFavorite(templateId: string): void {
    const has = this.state.favorites.includes(templateId);
    const next = has ? this.state.favorites.filter((id) => id !== templateId) : [...this.state.favorites, templateId];
    writeFavorites(next);
    this.set({ favorites: next });
  }

  /* ------------------------------------------------------------------ */
  /* Export / package                                                    */
  /* ------------------------------------------------------------------ */

  private defaultScaleFor(format: ExportFormat): number {
    const doc = this.state.doc;
    if (format === 'svg') return 1;
    const preferred = 2;
    if (evaluateExportBudget(doc, preferred).allowed) return preferred;
    if (evaluateExportBudget(doc, 1).allowed) return 1;
    return preferred;
  }

  async runExport(format: ExportFormat, options: ExportOptions = {}): Promise<void> {
    if (this.state.exporting) return;
    if (this.state.screen !== 'studio') return;
    this.set({ exporting: true });
    const doc = this.state.doc;
    const assets = this.state.assets;
    const scale = options.scale ?? this.defaultScaleFor(format);
    const transparent = Boolean(options.transparent) && format === 'png';
    try {
      if (format === 'png') {
        const res = await exportPng(doc, assets, scale, { transparent });
        const filename = safeFileName(doc.name, `${res.width}x${res.height}${transparent ? '-transparent' : ''}.png`);
        downloadBlob(res.blob, filename);
        const info: ExportResultInfo = {
          format,
          filename,
          bytes: res.blob.size,
          width: res.width,
          height: res.height,
          detail: `${res.width}×${res.height} px · ${scale}x${transparent ? ' · 투명 배경' : ''}`,
          warnings: transparent ? ['아트보드 배경을 빼고 레이어만 남긴 투명 PNG예요.'] : [],
        };
        this.set({ lastExport: info, exportMenuOpen: false });
        this.toast('ok', `PNG 저장 완료 — ${filename} (${Math.round(res.blob.size / 1024)} KB)`);
      } else if (format === 'svg') {
        const res = exportSvg(doc, assets);
        const blob = new Blob([res.svg], { type: 'image/svg+xml;charset=utf-8' });
        const filename = safeFileName(doc.name, `${doc.artboard.width}x${doc.artboard.height}.svg`);
        downloadBlob(blob, filename);
        const info: ExportResultInfo = {
          format,
          filename,
          bytes: blob.size,
          width: doc.artboard.width,
          height: doc.artboard.height,
          detail: `${doc.artboard.width}×${doc.artboard.height} 벡터 · 현재 페이지`,
          warnings: res.warnings,
        };
        this.set({ lastExport: info, exportMenuOpen: false });
        this.toast(
          'ok',
          `SVG 저장 완료 — ${filename} (${Math.round(blob.size / 1024)} KB)${res.warnings.length ? ` · 참고 ${res.warnings.length}건` : ''}`,
        );
      } else {
        const allPages = Boolean(options.allPages) && doc.pages.length > 1;
        const docs = allPages ? allPageViews(doc) : [doc];
        const bleedMm = options.bleedMm ?? 0;
        const cropMarks = Boolean(options.cropMarks);
        const res = await exportPdf(docs, assets, { scale, bleedMm, cropMarks });
        const filename = safeFileName(
          doc.name,
          `${doc.artboard.width}x${doc.artboard.height}${allPages ? `-${docs.length}p` : ''}${bleedMm ? `-bleed${bleedMm}mm` : ''}.pdf`,
        );
        downloadBlob(res.blob, filename);
        const warnings = ['PDF는 글꼴·이미지를 고해상도 래스터로 포함해요. 글자는 원본 편집 문서에 그대로 있어요.'];
        if (bleedMm) warnings.push(`인쇄 여백 ${bleedMm}mm${cropMarks ? ' · 재단 표시 포함' : ''}`);
        const info: ExportResultInfo = {
          format,
          filename,
          bytes: res.blob.size,
          width: doc.artboard.width,
          height: doc.artboard.height,
          detail: `${docs.length}페이지 · ${res.widthPt}×${res.heightPt} pt (${res.orientation}) · ${scale}x 래스터${bleedMm ? ` · 블리드 ${bleedMm}mm` : ''}`,
          warnings,
        };
        this.set({ lastExport: info, exportMenuOpen: false });
        this.toast('ok', `PDF 저장 완료 — ${filename} (${docs.length}페이지 · ${Math.round(res.blob.size / 1024)} KB)`);
      }
    } catch (error) {
      this.toast(
        'error',
        `내보내지 못했어요: ${error instanceof Error ? error.message : '오류'} — 원본 디자인은 그대로예요.`,
        7000,
      );
    } finally {
      this.set({ exporting: false });
    }
  }

  /** R3.0 batch campaign export: every page → PNG → one standard ZIP (+ manifest.json). */
  async runBatchZip(options: { scale?: number; transparent?: boolean } = {}): Promise<void> {
    if (this.state.exporting) return;
    if (this.state.screen !== 'studio') return;
    this.set({ exporting: true });
    const doc = this.state.doc;
    const assets = this.state.assets;
    const scale = options.scale ?? 1;
    try {
      const docs = allPageViews(doc);
      const res = await exportBatchZip(docs, assets, scale, { transparent: Boolean(options.transparent) });
      const filename = safeFileName(doc.name, `campaign-${docs.length}p-${scale}x.zip`);
      downloadBlob(res.blob, filename);
      const info: ExportResultInfo = {
        format: 'png',
        filename,
        bytes: res.bytes,
        width: doc.artboard.width,
        height: doc.artboard.height,
        detail: `ZIP · 페이지 ${docs.length}장 + manifest.json · ${scale}x`,
        warnings: [],
      };
      this.set({ lastExport: info, exportMenuOpen: false });
      this.toast('ok', `ZIP 저장 완료 — ${filename} (${res.entries.length}개 항목 · ${Math.round(res.bytes / 1024)} KB)`);
    } catch (error) {
      this.toast('error', `ZIP으로 내보내지 못했어요: ${error instanceof Error ? error.message : '오류'}`, 7000);
    } finally {
      this.set({ exporting: false });
    }
  }

  exportPackage(): void {
    if (this.state.screen !== 'studio') return;
    try {
      const pkg = buildPackage(this.state.doc, this.state.brandKits, this.state.assets);
      const blob = new Blob([packageToJson(pkg)], { type: 'application/json' });
      const filename = `${safeFileName(this.state.doc.name, 'design')}.hd2design.json`;
      downloadBlob(blob, filename);
      this.toast(
        'ok',
        `프로젝트 파일을 저장했어요 — ${filename} (이미지 ${pkg.assets.length}개, ${Math.round(blob.size / 1024)} KB)`,
      );
    } catch (error) {
      this.toast('error', `프로젝트 파일을 저장하지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  async importPackageFile(file: File): Promise<void> {
    try {
      const text = await file.text();
      const pkg = parsePackageText(text);
      await verifyPackageAssets(pkg);
      const existing = {
        projects: this.state.projects,
        assets: this.state.assets,
        brandKits: this.state.brandKits,
      };
      const plan = planPackageImport(pkg, existing);
      await writeImportPlan(plan);
      const assets = { ...this.state.assets };
      for (const a of plan.assets) assets[a.id] = a;
      const brandKits = [...this.state.brandKits];
      for (const k of plan.brandKits) {
        const idx = brandKits.findIndex((x) => x.id === k.id);
        if (idx >= 0) brandKits[idx] = k;
        else brandKits.push(k);
      }
      const projects = [plan.project, ...this.state.projects].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
      this.lastCoalesce = null;
      this.set({
        projects,
        assets,
        assetsRev: this.state.assetsRev + 1,
        brandKits,
        screen: 'studio',
        doc: parseDocument(plan.project.doc),
        docRev: this.state.docRev + 1,
        docSource: 'ui',
        selection: [],
        history: { past: [], future: [] },
        saveState: 'saved',
        saveError: null,
        zoomMode: 'fit',
        editPanelOpen: false,
        mobileChatOpen: false,
        chatCollapsed: true,
        settingsOpen: false,
      });
      this.setAi({ chat: [], chatDrafts: {}, busy: false, error: null, needsKey: false, attachment: null });
      await setKv('lastProjectId', plan.project.id).catch(() => undefined);
      this.toast('ok', `프로젝트 파일에서 "${plan.project.name}"을(를) 열었어요.`);
    } catch (error) {
      this.toast(
        'error',
        `프로젝트 파일을 가져오지 못했어요: ${error instanceof Error ? error.message : '오류'} — 기존 데이터는 그대로예요.`,
        7000,
      );
    }
  }

  /* ------------------------------------------------------------------ */
  /* UI state                                                            */
  /* ------------------------------------------------------------------ */

  setZoom(zoom: number, mode: 'fit' | 'manual' = 'manual'): void {
    const clamped = Math.min(4, Math.max(0.05, zoom));
    this.set({ zoom: clamped, zoomMode: mode });
  }

  applyFitZoom(zoom: number): void {
    if (this.state.zoomMode !== 'fit') return;
    const clamped = Math.min(4, Math.max(0.05, zoom));
    if (Math.abs(clamped - this.state.zoom) < 0.002) return;
    this.set({ zoom: clamped });
  }

  zoomBy(factor: number): void {
    this.setZoom(this.state.zoom * factor, 'manual');
  }

  zoomFit(): void {
    this.set({ zoomMode: 'fit' });
  }

  openEditPanel(tab: EditTab = 'layers'): void {
    this.set({ editPanelOpen: true, editTab: tab, mobileChatOpen: false, exportMenuOpen: false });
  }

  closeEditPanel(): void {
    this.set({ editPanelOpen: false });
  }

  setEditTab(tab: EditTab): void {
    this.set({ editTab: tab });
  }

  setMobileChatOpen(open: boolean): void {
    this.set({ mobileChatOpen: open, exportMenuOpen: false });
  }

  toggleChatPanel(): void {
    this.set({ chatCollapsed: !this.state.chatCollapsed });
  }

  setExportMenuOpen(open: boolean): void {
    this.set({ exportMenuOpen: open, mobileChatOpen: false });
  }

  openSettings(): void {
    this.set({ settingsOpen: true, exportMenuOpen: false, mobileChatOpen: false });
  }

  closeSettings(): void {
    this.set({ settingsOpen: false });
  }

  openResize(): void {
    this.set({ resizeOpen: true, exportMenuOpen: false, mobileChatOpen: false });
  }

  openLayoutReview(): void {
    this.set({ layoutReviewOpen: true, exportMenuOpen: false, mobileChatOpen: false, selection: [] });
  }

  closeLayoutReview(): void {
    this.set({ layoutReviewOpen: false });
  }

  /** Apply the bounded, single-pass layout auto-fix to the open document (Undo restores it). */
  applyLayoutAutoFix(): { fixes: number; remaining: number } | null {
    const result = autoFixLayout(this.state.doc, this.state.assets, { measureText: createCanvasTextMeasure() });
    if (!result.fixes.length) return { fixes: 0, remaining: result.remaining.length };
    const active = Math.min(this.state.doc.activePageIndex ?? 0, Math.max(0, result.doc.pages.length - 1));
    this.updateDoc((d) => {
      d.pages = structuredClone(result.doc.pages);
      const page = d.pages[active];
      if (page) {
        d.artboard = { ...page.artboard };
        d.layers = structuredClone(page.layers);
      }
      return true;
    });
    this.toast('ok', `레이아웃 자동 보정 ${result.fixes.length}건을 적용했어요 · 남은 항목 ${result.remaining.length}건`);
    return { fixes: result.fixes.length, remaining: result.remaining.length };
  }

  closeResize(): void {
    this.set({ resizeOpen: false });
  }

  openAgent(): void {
    const agent = this.state.agent;
    const shared = this.state.brief.trim();
    const brief = agent.brief.trim() ? agent.brief : shared;
    this.set({
      agentOpen: true,
      exportMenuOpen: false,
      mobileChatOpen: false,
      agent: { ...agent, open: true, error: null, brief },
    });
  }

  closeAgent(): void {
    this.set({ agentOpen: false, agent: { ...this.state.agent, open: false } });
  }

  setAgentPatch(patch: Partial<AgentState>): void {
    if (patch.brief !== undefined) {
      // REV04: the agent brief doubles as the shared brief (Home · Campaign reuse it as-is).
      const brief = patch.brief.slice(0, 2000);
      writeBrief(brief);
      this.set({ brief, agent: { ...this.state.agent, ...patch } });
      return;
    }
    this.set({ agent: { ...this.state.agent, ...patch } });
  }

  setBrief(text: string): void {
    const brief = text.slice(0, 2000);
    writeBrief(brief);
    this.set({ brief });
  }

  setCampaignDraft(patch: Partial<CampaignDraft>): void {
    const next: CampaignDraft = { ...this.state.campaignDraft, ...patch };
    writeCampaignDraft(next);
    this.set({ campaignDraft: next });
  }

  openCampaign(): void {
    // REV04: reuse the shared brief + Brand Kit + last inputs instead of an empty form.
    const s = this.state;
    const draft = s.campaignDraft;
    const kitValid = draft.kitId && s.brandKits.some((k) => k.id === draft.kitId);
    const kitId = kitValid ? draft.kitId : s.doc.brandKitId ?? s.brandKits[0]?.id ?? '';
    const shared = s.brief.trim();
    const next: CampaignDraft = {
      ...draft,
      kitId,
      headline: draft.headline.trim() ? draft.headline : shared.slice(0, 80),
      ratios: draft.ratios.length ? draft.ratios : ['square', 'portrait', 'wide'],
    };
    writeCampaignDraft(next);
    this.set({ campaignOpen: true, exportMenuOpen: false, mobileChatOpen: false, campaignDraft: next });
  }

  closeCampaign(): void {
    this.set({ campaignOpen: false });
  }

  openProjects(): void {
    this.set({ projectsOpen: true, exportMenuOpen: false });
  }

  closeProjects(): void {
    this.set({ projectsOpen: false });
  }

  /* ------------------------------------------------------------------ */
  /* AI (BYOK)                                                           */
  /* ------------------------------------------------------------------ */

  /** REV07 — opt-in self-review toggle (optional; persists in this browser). */
  setAutoRefine(value: boolean): void {
    writeAutoRefine(value);
    this.setAi({ autoRefine: value });
  }

  setAiConfig(
    patch: Partial<Pick<AiState, 'apiKey' | 'sessionOnly' | 'textModel' | 'imageModel'>>,
  ): void {
    const next: AiState = { ...this.state.ai, ...patch };
    this.setAi(next);
    writeSessionAi(next.apiKey, next.sessionOnly);
    if (patch.textModel !== undefined || patch.imageModel !== undefined) {
      writeSavedModels(next.textModel, next.imageModel);
    }
    if ((patch.apiKey !== undefined && patch.apiKey.trim()) || patch.textModel || patch.imageModel) {
      this.setAi({ error: null, needsKey: false });
    }
  }

  clearApiKey(): void {
    this.setAi({ apiKey: '', error: null, needsKey: false });
    writeSessionAi('', false);
  }

  private geminiConfig(): GeminiConfig {
    const ai = this.state.ai;
    return {
      apiKey: ai.apiKey.trim(),
      textModel: ai.textModel.trim() || DEFAULT_TEXT_MODEL,
      imageModel: ai.imageModel.trim() || DEFAULT_IMAGE_MODEL,
    };
  }

  async attachReference(file: File): Promise<void> {
    try {
      const asset = await this.importImageFile(file);
      this.setAi({ attachment: { assetId: asset.id, name: asset.name }, error: null });
    } catch (error) {
      this.toast('error', error instanceof Error ? error.message : '이미지를 붙이지 못했어요.');
    }
  }

  clearAttachment(): void {
    this.setAi({ attachment: null });
  }

  cancelGeneration(): void {
    this.abortController?.abort();
  }

  private pushKeyRequired(target: 'home' | 'chat'): void {
    const msg = newMessage(
      'assistant',
      'AI로 만들려면 설정에서 Gemini API 키를 한 번만 넣어 주세요. 키는 이 브라우저 밖으로 나가지 않아요.',
      { kind: 'error', needsKey: true },
    );
    if (target === 'home') this.setAi({ homeChat: [...this.state.ai.homeChat, msg], error: msg.text, needsKey: true });
    else this.setAi({ chat: [...this.state.ai.chat, msg], error: msg.text, needsKey: true });
    this.set({ settingsOpen: true });
  }

  private async saveAssetsToStore(assets: AssetRecord[]): Promise<void> {
    if (!assets.length) return;
    if (isIndexedDbAvailable()) {
      for (const a of assets) {
        try {
          await putAssetRecord(a);
        } catch {
          /* keep going: the in-memory asset still renders this session */
        }
      }
    }
    const merged = { ...this.state.assets };
    for (const a of assets) merged[a.id] = a;
    this.set({ assets: merged, assetsRev: this.state.assetsRev + 1 });
  }

  private async buildDraftCards(
    drafts: GeneratedDraft[],
  ): Promise<{ cards: ChatDraftCard[]; payloads: Record<string, DraftPayload> }> {
    const cards: ChatDraftCard[] = [];
    const payloads: Record<string, DraftPayload> = {};
    for (const d of drafts) {
      const preview = await renderThumbnail(d.doc, this.state.assets, 640);
      cards.push({
        id: d.id,
        label: d.label,
        previewDataUrl: preview,
      });
      payloads[d.id] = { doc: d.doc };
    }
    return { cards, payloads };
  }

  /* ---- home generation ---- */

  async generateFromHome(prompt: string, ratioId: RatioId): Promise<void> {
    const s = this.state;
    const text = prompt.trim();
    if (!text || s.ai.busy) return;
    this.setBrief(text);

    const userMsg = newMessage('user', text, {
      attachmentNames: s.ai.attachment ? [s.ai.attachment.name] : undefined,
    });
    if (!s.ai.apiKey.trim()) {
      this.setAi({ homeChat: [...s.ai.homeChat, userMsg] });
      this.pushKeyRequired('home');
      return;
    }

    const attachment = s.ai.attachment ? s.assets[s.ai.attachment.assetId] ?? null : null;
    const ratio = ratioById(ratioId);
    const pending = newMessage('assistant', '디자인을 구상하고 있어요…', { pending: true, kind: 'text' });
    this.abortController = new AbortController();
    const signal = this.abortController.signal;
    this.setAi({
      homeChat: [...s.ai.homeChat, userMsg, pending],
      attachment: null,
      busy: true,
      stage: '디자인 방향을 구상하는 중',
      error: null,
      needsKey: false,
    });

    try {
      const result: GenerationResult = await generateDesigns(
        {
          prompt: text,
          artboard: { width: ratio.width, height: ratio.height },
          reference: attachment,
          name: ratio.name,
          refine: s.ai.autoRefine,
        },
        {
          config: this.geminiConfig(),
          signal,
          decodeImage: measureImageDataUrl,
          renderPreview: (doc, assets) => renderThumbnail(doc, { ...this.state.assets, ...assets }, 720),
          checkFonts: (doc) => browserFontCheck(doc),
          onProgress: (_stage, detail) => this.setAi({ stage: detail ?? (_stage === 'refining' ? 'AI 자가 점검 중' : '만드는 중') }),
        },
      );
      await this.saveAssetsToStore(result.drafts.flatMap((d) => d.assets));
      const { cards, payloads } = await this.buildDraftCards(result.drafts);
      const assistant = newMessage('assistant', result.direction + critiqueSuffix(result.drafts) + warningSuffix(result.warnings), { kind: 'drafts', drafts: cards });
      const fresh = this.state.ai.homeChat;
      this.setAi({
        homeChat: replaceMessage(fresh, pending.id, assistant),
        homeDrafts: { ...this.state.ai.homeDrafts, ...payloads },
        busy: false,
        stage: null,
        error: null,
      });
    } catch (error) {
      const aborted = error instanceof AiError && error.code === 'aborted';
      const message = aborted ? '생성을 취소했어요.' : describeAiError(error);
      const needsKey = error instanceof AiError && (error.code === 'config' || error.code === 'auth');
      const failed = newMessage('assistant', message, { kind: 'error', needsKey });
      this.setAi({
        homeChat: replaceMessage(this.state.ai.homeChat, pending.id, failed),
        busy: false,
        stage: null,
        error: message,
        needsKey,
      });
    } finally {
      this.abortController = null;
    }
  }

  /* ---- studio chat edit ---- */

  async sendChat(textInput: string): Promise<void> {
    const s = this.state;
    if (s.screen !== 'studio' || s.ai.busy) return;
    const attachment = s.ai.attachment ? s.assets[s.ai.attachment.assetId] ?? null : null;
    const text = textInput.trim() || (attachment ? '첨부한 이미지를 디자인에 활용해 주세요.' : '');
    if (!text) return;

    const userMsg = newMessage('user', text, {
      attachmentNames: attachment ? [attachment.name] : undefined,
    });
    if (!s.ai.apiKey.trim()) {
      this.setAi({ chat: [...s.ai.chat, userMsg] });
      this.pushKeyRequired('chat');
      return;
    }

    const history = s.ai.chat
      .filter((m) => !m.pending && !m.needsKey && (m.kind === 'text' || m.kind === 'edit') && m.text.trim())
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));
    const pending = newMessage('assistant', '수정하고 있어요…', { pending: true, kind: 'text' });
    this.abortController = new AbortController();
    const signal = this.abortController.signal;
    this.setAi({
      chat: [...s.ai.chat, userMsg, pending],
      attachment: null,
      busy: true,
      stage: '수정 방향을 정리하는 중',
      error: null,
      needsKey: false,
    });

    const projectId = s.doc.id;
    try {
      const result: EditResult = await editDesign(
        {
          instruction: text,
          doc: s.doc,
          selection: s.selection,
          reference: attachment,
          brandKit: this.getActiveBrandKit(),
          history,
        },
        {
          config: this.geminiConfig(),
          signal,
          decodeImage: measureImageDataUrl,
          onProgress: (_stage, detail) => this.setAi({ stage: detail ?? '만드는 중' }),
        },
      );

      if (result.scope === 'full' && result.drafts?.length) {
        await this.saveAssetsToStore(result.drafts.flatMap((d) => d.assets));
        const { cards, payloads } = await this.buildDraftCards(result.drafts);
        const assistant = newMessage('assistant', result.direction + warningSuffix(result.warnings), { kind: 'drafts', drafts: cards });
        const nextChat = replaceMessage(this.state.ai.chat, pending.id, assistant);
        this.setAi({
          chat: nextChat,
          chatDrafts: { ...this.state.ai.chatDrafts, ...payloads },
          busy: false,
          stage: null,
          error: null,
        });
        this.toast('info', '새 시안을 만들었어요. 마음에 드는 시안을 골라 주세요.');
        await this.persistChat(projectId, nextChat, { ...this.state.ai.chatDrafts });
        return;
      }

      await this.saveAssetsToStore(result.assets);
      let changed = false;
      if (result.doc) {
        changed = this.updateDoc(
          (draft) => {
            if (result.applied === 0) return false;
            draft.layers = result.doc!.layers;
            draft.artboard = result.doc!.artboard;
            return true;
          },
          { history: true, source: 'ui' },
        );
      }
      const assistant = newMessage('assistant', result.direction + warningSuffix(result.warnings), { kind: 'edit' });
      const nextChat = replaceMessage(this.state.ai.chat, pending.id, assistant);
      this.setAi({ chat: nextChat, busy: false, stage: null, error: null });
      if (changed) await this.persistNow();
      await this.persistChat(projectId, nextChat, this.state.ai.chatDrafts);
      if (!changed && result.applied === 0 && result.skipped > 0) {
        this.toast('info', '바꿀 수 있는 레이어를 찾지 못했어요. 잠금 여부를 확인해 주세요.');
      }
    } catch (error) {
      const aborted = error instanceof AiError && error.code === 'aborted';
      const message = aborted ? '수정을 취소했어요. 디자인은 그대로예요.' : describeAiError(error);
      const needsKey = error instanceof AiError && (error.code === 'config' || error.code === 'auth');
      const failed = newMessage('assistant', message, { kind: 'error', needsKey });
      const nextChat = replaceMessage(this.state.ai.chat, pending.id, failed);
      this.setAi({ chat: nextChat, busy: false, stage: null, error: message, needsKey });
      await this.persistChat(projectId, nextChat, this.state.ai.chatDrafts);
    } finally {
      this.abortController = null;
    }
  }

  /** Apply a draft card picked by the user (from home session or studio chat). */
  async pickDraft(draftId: string): Promise<void> {
    const s = this.state;
    const fromHome = s.screen === 'home';
    const payloadMap = fromHome ? s.ai.homeDrafts : s.ai.chatDrafts;
    const messages = fromHome ? s.ai.homeChat : s.ai.chat;
    const payload = payloadMap[draftId];
    if (!payload) {
      this.toast('info', '이 시안의 데이터가 남아 있지 않아요. 다시 만들어 주세요.');
      return;
    }
    let draftDoc: DesignDocument;
    try {
      draftDoc = parseDocument(payload.doc);
    } catch {
      this.toast('error', '시안 데이터를 읽지 못했어요. 다시 만들어 주세요.');
      return;
    }
    const markApplied = (list: ChatMessage[]): ChatMessage[] =>
      list.map((m) =>
        m.drafts ? { ...m, drafts: m.drafts.map((d) => (d.id === draftId ? { ...d, applied: true } : d)) } : m,
      );

    if (fromHome) {
      const now = nowIso();
      const record: ProjectRecord = {
        id: draftDoc.id,
        name: draftDoc.name,
        doc: draftDoc,
        createdAt: draftDoc.createdAt,
        updatedAt: now,
      };
      try {
        if (isIndexedDbAvailable()) await putProject(record);
      } catch {
        /* still continue in memory */
      }
      const nextChat = markApplied(messages);
      const remainingDrafts: Record<string, DraftPayload> = { ...payloadMap };
      delete remainingDrafts[draftId];
      const projects = [record, ...s.projects.filter((p) => p.id !== record.id)].sort((a, b) =>
        a.updatedAt < b.updatedAt ? 1 : -1,
      );
      this.lastCoalesce = null;
      this.set({
        screen: 'studio',
        doc: draftDoc,
        docRev: s.docRev + 1,
        docSource: 'ui',
        selection: [],
        history: { past: [], future: [] },
        projects,
        saveState: isIndexedDbAvailable() ? 'saved' : 'error',
        saveError: null,
        zoomMode: 'fit',
        editPanelOpen: false,
        editTab: 'layers',
        mobileChatOpen: false,
        chatCollapsed: true,
        exportMenuOpen: false,
      });
      this.setAi({
        homeChat: [],
        homeDrafts: {},
        chat: nextChat,
        chatDrafts: remainingDrafts,
        error: null,
        needsKey: false,
        attachment: null,
      });
      await setKv('lastProjectId', draftDoc.id).catch(() => undefined);
      await this.persistChat(draftDoc.id, nextChat, remainingDrafts);
      this.toast('ok', '시안을 열었어요. 채팅으로 고쳐 보세요.');
      return;
    }

    // studio: replace the current design (one undoable step)
    const nextChat = markApplied(messages);
    const remainingDrafts: Record<string, DraftPayload> = { ...payloadMap };
    delete remainingDrafts[draftId];
    const changed = this.updateDoc(
      (draft) => {
        draft.layers = draftDoc.layers;
        draft.artboard = draftDoc.artboard;
        return true;
      },
      { history: true, source: 'ui' },
    );
    this.setAi({ chat: nextChat, chatDrafts: remainingDrafts, error: null, needsKey: false });
    this.setSelection([]);
    if (changed) await this.persistNow();
    await this.persistChat(s.doc.id, nextChat, remainingDrafts);
    this.toast('ok', '시안을 적용했어요. Undo로 이전 디자인을 되돌릴 수 있어요.');
  }

  /** Rename a stored project (and the open document when it is the same one). */
  async renameProject(id: string, name: string): Promise<void> {
    const trimmed = name.trim().slice(0, 120);
    if (!trimmed) return;
    const record = this.state.projects.find((p) => p.id === id);
    if (!record) return;
    const nextDoc = { ...record.doc, name: trimmed };
    const next: ProjectRecord = { ...record, name: trimmed, doc: nextDoc, updatedAt: nowIso() };
    try {
      await putProject(next);
      const projects = [next, ...this.state.projects.filter((p) => p.id !== id)].sort((a, b) =>
        a.updatedAt < b.updatedAt ? 1 : -1,
      );
      this.set({ projects });
      if (this.state.doc.id === id) this.set({ doc: { ...this.state.doc, name: trimmed } });
    } catch (error) {
      this.toast('error', `이름을 바꾸지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  /** Duplicate a stored project without leaving the manager (manager duplicate button). */
  async duplicateProjectRecord(id: string): Promise<string | null> {
    const source = this.state.projects.find((p) => p.id === id);
    if (!source) return null;
    try {
      const copy = freshDocumentCopy(parseDocument(source.doc), `${source.name} 복사`);
      const record: ProjectRecord = { id: copy.id, name: copy.name, doc: copy, createdAt: copy.createdAt, updatedAt: copy.updatedAt };
      await putProject(record);
      const projects = [record, ...this.state.projects].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
      this.set({ projects });
      this.toast('ok', `복제본 “${copy.name}”을(를) 만들었어요.`);
      return record.id;
    } catch (error) {
      this.toast('error', `프로젝트를 복제하지 못했어요: ${error instanceof Error ? error.message : '오류'}`);
      return null;
    }
  }

  /* ------------------------------------------------------------------ */
  /* R2.0 AI Design Agent & campaign set                                 */
  /* ------------------------------------------------------------------ */

  private directionPalette(doc: DesignDocument): string[] {
    const colors = [doc.artboard.background];
    for (const l of doc.layers) {
      if (l.type === 'text') colors.push(l.color);
      else if (l.type === 'shape' && l.fill !== 'transparent') colors.push(l.fill);
      if (colors.length >= 5) break;
    }
    return [...new Set(colors)].slice(0, 5);
  }

  private directionFonts(doc: DesignDocument): string[] {
    return [...new Set(doc.layers.filter((l) => l.type === 'text').map((l) => (l as { fontFamily: string }).fontFamily))].slice(0, 3);
  }

  /** Extract a colour palette from the attached reference image locally (canvas sampling, offline). */
  async extractAgentPalette(): Promise<void> {
    const ref = this.state.agent.reference;
    const asset = ref ? this.state.assets[ref.assetId] : null;
    if (!asset) return;
    try {
      const palette = await extractPaletteFromDataUrl(asset.dataUrl, 5);
      this.setAgentPatch({ palette, error: null });
    } catch (error) {
      this.setAgentPatch({ error: error instanceof Error ? error.message : '팔레트를 추출하지 못했어요.' });
    }
  }

  /** Apply an extracted reference palette to the active page (undoable, locked layers untouched). */
  applyExtractedPalette(): void {
    const pal = this.state.agent.palette;
    if (!pal || pal.length < 3) return;
    const sorted = [...pal.map((p) => p.hex)];
    const token: Palette = {
      id: 'reference',
      name: '참고 이미지 팔레트',
      bg: sorted[0],
      surface: sorted[1],
      text: sorted[sorted.length - 1],
      muted: sorted[Math.max(1, sorted.length - 2)],
      primary: sorted[Math.floor(sorted.length / 2)],
      accent: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length / 2) + 1)],
    };
    this.applyPaletteToken(token);
  }

  /** Attach (or clear) a reference image for the AI agent. Nothing is sent anywhere until consent + live action. */
  async setAgentReference(file: File | null): Promise<void> {
    if (!file) {
      this.setAgentPatch({ reference: null, palette: null, consent: false });
      return;
    }
    try {
      const asset = await this.importImageFile(file);
      this.setAgentPatch({ reference: { assetId: asset.id, name: asset.name }, palette: null, consent: false, error: null });
    } catch (error) {
      this.setAgentPatch({ error: error instanceof Error ? error.message : '참고 이미지를 붙이지 못했어요.' });
    }
  }

  /** Save the extracted palette as a new local Brand Kit. */
  async saveExtractedPaletteAsBrandKit(): Promise<void> {
    const pal = this.state.agent.palette;
    if (!pal || pal.length < 3) return;
    const hexes = pal.map((p) => p.hex);
    const kit = createBrandKit({ name: '참고 이미지 브랜드', colors: hexes });
    kit.roles = { primary: hexes[Math.floor(hexes.length / 2)], secondary: hexes[hexes.length - 1], accent: hexes[Math.max(0, hexes.length - 2)] };
    await putBrandKitRecord(kit);
    this.set({ brandKits: [...this.state.brandKits, kit] });
    this.toast('ok', `추출한 팔레트로 브랜드 키트 “${kit.name}”을(를) 만들었어요.`);
  }

  /** LOCAL (no AI) suggestions: three distinct catalog templates matched by the brief and picked by ratio. */
  async agentSuggestLocal(): Promise<void> {
    const a = this.state.agent;
    if (a.busy) return;
    this.setAgentPatch({ busy: true, stage: '로컬 카탈로그에서 고르는 중', error: null });
    try {
      const brief = a.brief.trim();
      const ratio = ratioById(a.ratioId);
      const { searchTemplates, metaByCategory, loadTemplate } = await import('../templates/registry');
      const picked: string[] = [];
      const push = (ids: string[]) => {
        for (const id of ids) {
          if (picked.length >= 3) break;
          if (!picked.includes(id)) picked.push(id);
        }
      };
      const ratioKey = ratio.ratio as TemplateRatio;
      if (brief) push(searchTemplates(brief, 'all', ratioKey).map((m) => m.id));
      if (picked.length < 3 && brief) push(searchTemplates(brief).map((m) => m.id));
      push(metaByCategory('all').filter((m) => m.ratio === ratioKey).map((m) => m.id));
      push(metaByCategory('all').map((m) => m.id));
      const directions: AgentDirection[] = [];
      for (const id of picked) {
        const t = await loadTemplate(id);
        if (!t) continue;
        const records = await Promise.all(t.assets.map((meta) => this.fetchTemplateAsset(meta)));
        const freshAssets: Record<string, AssetRecord> = {};
        for (const record of records) {
          const checked = AssetSchema.safeParse(record);
          if (checked.success) freshAssets[checked.data.id] = checked.data;
        }
        const doc = freshDocumentCopy(t.doc, t.title);
        await this.saveAssetsToStore(Object.values(freshAssets));
        const preview = await renderThumbnail(doc, this.state.assets, 560);
        directions.push({
          id: uid('dir'),
          label: t.title,
          description: `${t.style} · ${t.prompt}`,
          source: 'local-template',
          previewDataUrl: preview,
          doc,
          assets: [],
          templateId: id,
          palette: this.directionPalette(doc),
          fonts: this.directionFonts(doc),
        });
      }
      this.setAgentPatch({
        busy: false,
        stage: null,
        usedMode: 'local',
        directions,
        info: '로컬 템플릿 카탈로그에서 고른 3안입니다 · AI 미사용(키 없이 오프라인 동작)',
      });
    } catch (error) {
      this.setAgentPatch({ busy: false, stage: null, error: error instanceof Error ? error.message : '로컬 제안에 실패했어요.' });
    }
  }

  /** BYOK Gemini: brief (+ optional consented reference) → 3 directions, or a partial patch on the current design. */
  async agentGenerateLive(): Promise<void> {
    const a = this.state.agent;
    if (a.busy) return;
    const brief = a.brief.trim();
    if (!brief) {
      this.setAgentPatch({ error: '어떤 디자인을 원하는지 한 줄로 적어 주세요.' });
      return;
    }
    if (!this.state.ai.apiKey.trim()) {
      this.setAgentPatch({ error: 'Gemini API 키가 없어 Live AI를 실행할 수 없어요. 설정에서 키를 넣거나, 로컬 카탈로그 제안을 써 주세요.' });
      return;
    }
    const reference = a.reference ? this.state.assets[a.reference.assetId] ?? null : null;
    if (reference && !a.consent) {
      this.setAgentPatch({ error: '참고 이미지를 외부(BYOK Gemini)로 보내려면 동의 체크가 필요해요. 동의 없이는 로컬 팔레트 추출만 동작합니다.' });
      return;
    }
    const kit = this.getActiveBrandKit();
    const ratio = ratioById(a.ratioId);
    this.abortController = new AbortController();
    const signal = this.abortController.signal;
    this.setAgentPatch({ busy: true, stage: '디자인 방향을 구상하는 중', error: null, info: null, directions: [] });
    try {
      const prompt = `${brief}${kit ? `
브랜드: ${kit.name}. 톤/스타일 메모: ${kit.toneNotes ?? ''}` : ''}`.trim();
      if (a.scope === 'partial') {
        const result: EditResult = await editDesign(
          {
            instruction: brief,
            doc: this.state.doc,
            selection: this.state.selection,
            reference,
            brandKit: kit,
            history: [],
          },
          {
            config: this.geminiConfig(),
            signal,
            decodeImage: measureImageDataUrl,
            onProgress: (_stage, detail) => this.setAgentPatch({ stage: detail ?? '부분 수정 중' }),
          },
        );
        await this.saveAssetsToStore(result.assets);
        if (result.scope === 'full' && result.drafts?.length) {
          const directions: AgentDirection[] = [];
          for (const d of result.drafts) {
            await this.saveAssetsToStore(d.assets);
            directions.push({
              id: uid('dir'),
              label: d.label,
              description: result.direction + warningSuffix(result.warnings),
              source: 'byok',
              previewDataUrl: await renderThumbnail(d.doc, this.state.assets, 560),
              doc: d.doc,
              assets: [],
              palette: this.directionPalette(d.doc),
              fonts: this.directionFonts(d.doc),
            });
          }
          this.setAgentPatch({ busy: false, stage: null, usedMode: 'byok', directions, info: 'BYOK Gemini가 새 방향안을 제안했어요.' });
          return;
        }
        let changed = false;
        if (result.doc && result.applied > 0) {
          changed = this.updateDoc(
            (draft) => {
              draft.layers = result.doc!.layers;
              draft.artboard = result.doc!.artboard;
              return true;
            },
            { history: true, source: 'ui' },
          );
        }
        this.setAgentPatch({ busy: false, stage: null, usedMode: 'byok' });
        if (changed) {
          await this.persistNow();
          this.toast('ok', '부분 수정을 적용했어요 · 잠긴 레이어와 나머지는 그대로 · Undo로 되돌리기');
          this.closeAgent();
        } else {
          this.setAgentPatch({ error: '바꿀 수 있는 레이어를 찾지 못했어요. 잠금을 확인하거나 새 방향안을 시도해 보세요.' });
        }
        return;
      }
      const result: GenerationResult = await generateDesigns(
        {
          prompt,
          artboard: { width: ratio.width, height: ratio.height },
          reference,
          brandKit: kit,
          name: ratio.name,
          refine: this.state.ai.autoRefine,
        },
        {
          config: this.geminiConfig(),
          signal,
          decodeImage: measureImageDataUrl,
          renderPreview: (doc, assets) => renderThumbnail(doc, { ...this.state.assets, ...assets }, 720),
          checkFonts: (doc) => browserFontCheck(doc),
          onProgress: (_stage, detail) => this.setAgentPatch({ stage: detail ?? (_stage === 'refining' ? 'AI 자가 점검 중' : '만드는 중') }),
        },
      );
      await this.saveAssetsToStore(result.drafts.flatMap((d) => d.assets));
      const directions: AgentDirection[] = [];
      for (const d of result.drafts) {
        directions.push({
          id: uid('dir'),
          label: d.label,
          description: result.direction + critiqueSuffix([d]) + warningSuffix(result.warnings),
          source: 'byok',
          previewDataUrl: await renderThumbnail(d.doc, this.state.assets, 560),
          doc: d.doc,
          assets: d.assets,
          palette: this.directionPalette(d.doc),
          fonts: this.directionFonts(d.doc),
        });
      }
      this.setAgentPatch({
        busy: false,
        stage: null,
        usedMode: 'byok',
        directions,
        info: `BYOK Gemini가 ${directions.length}가지 방향을 제안했어요. 마음에 드는 방향을 골라 적용해 보세요.`,
      });
    } catch (error) {
      const aborted = error instanceof AiError && error.code === 'aborted';
      const message = aborted ? '생성을 취소했어요. 현재 디자인은 그대로예요.' : describeAiError(error);
      this.setAgentPatch({ busy: false, stage: null, error: message });
    } finally {
      this.abortController = null;
    }
  }

  /** Apply one agent direction onto the active page (one undoable step; project stays the same). */
  async applyAgentDirection(directionId: string): Promise<void> {
    const dir = this.state.agent.directions.find((d) => d.id === directionId);
    if (!dir?.doc) return;
    const source = dir.doc;
    this.updateDoc(
      (draft) => {
        draft.artboard = structuredClone(source.artboard);
        draft.layers = structuredClone(source.layers);
        if (source.brandKitId) draft.brandKitId = source.brandKitId;
        return true;
      },
      { history: true, source: 'ui' },
    );
    this.set({ agentOpen: false, selection: [] });
    this.setAgentPatch({ open: false });
    await this.persistNow();
    this.toast('ok', `“${dir.label}” 방향을 적용했어요 · Undo로 이전 디자인 회복`);
  }

  private async createProjectFromPages(
    name: string,
    pages: Array<{ name: string; artboard: DesignDocument['artboard']; layers: Layer[] }>,
    brandKitId: string | null,
  ): Promise<void> {
    if (!pages.length) return;
    const first = pages[0];
    const doc = createBlankDocument({
      name,
      width: first.artboard.width,
      height: first.artboard.height,
      background: first.artboard.background,
      layers: first.layers,
      brandKitId,
      withStarter: false,
    });
    doc.pages[0] = { id: doc.pages[0].id, name: first.name, artboard: { ...first.artboard }, layers: structuredClone(first.layers) };
    for (let i = 1; i < pages.length; i += 1) {
      addPage(doc, { name: pages[i].name, artboard: pages[i].artboard, layers: pages[i].layers }, { activate: false });
    }
    doc.activePageIndex = 0;
    doc.artboard = structuredClone(doc.pages[0].artboard);
    doc.layers = structuredClone(doc.pages[0].layers);
    const record: ProjectRecord = { id: doc.id, name: doc.name, doc, createdAt: doc.createdAt, updatedAt: doc.updatedAt };
    await this.saveProjectRecord(record);
    this.lastCoalesce = null;
    this.set({
      screen: 'studio',
      doc,
      docRev: this.state.docRev + 1,
      docSource: 'ui',
      selection: [],
      history: { past: [], future: [] },
      saveState: 'saved',
      saveError: null,
      zoomMode: 'fit',
      editPanelOpen: false,
      editTab: 'layers',
      mobileChatOpen: false,
      exportMenuOpen: false,
      chatCollapsed: true,
      campaignOpen: false,
    });
    this.setAi({ chat: [], chatDrafts: {}, busy: false, error: null, needsKey: false, attachment: null });
    await setKv('lastProjectId', doc.id).catch(() => undefined);
  }

  /** R2.0 campaign set: one brief + brand kit → linked multi-ratio pages in one new multi-page project. */
  async createCampaignSet(input: {
    brandName: string;
    headline: string;
    sub: string;
    cta: string;
    kitId: string | null;
    ratios: RatioId[];
    useAi: boolean;
  }): Promise<void> {
    if (!input.ratios.length) {
      this.toast('info', '비율을 한 가지 이상 골라 주세요.');
      return;
    }
    if (input.useAi && !this.state.ai.apiKey.trim()) {
      this.toast('error', 'Gemini API 키가 없어 AI 캠페인 생성을 쓸 수 없어요. 로컬 레이아웃으로 만들거나 설정에서 키를 넣어 주세요.', 7000);
      return;
    }
    const nextDraft: CampaignDraft = {
      brandName: input.brandName,
      headline: input.headline,
      sub: input.sub,
      cta: input.cta,
      kitId: input.kitId ?? '',
      ratios: input.ratios,
    };
    writeCampaignDraft(nextDraft);
    this.set({ campaignDraft: nextDraft });
    if (input.headline.trim()) this.setBrief(input.headline.trim());
    const kit = input.kitId ? this.state.brandKits.find((k) => k.id === input.kitId) ?? null : null;
    const name = input.brandName.trim() || input.headline.trim() || '캠페인 세트';
    try {
      if (!input.useAi) {
        const specs = buildCampaignPages({
          brandName: input.brandName,
          headline: input.headline,
          sub: input.sub,
          cta: input.cta,
          kit: kit ? normalizeBrandKit(kit) : null,
          ratios: input.ratios,
        });
        await this.createProjectFromPages(`${name} 캠페인 세트`, specs, kit?.id ?? null);
        this.toast('ok', `로컬 레이아웃으로 ${specs.length}페이지 캠페인 세트를 만들었어요 (AI 미사용).`);
        return;
      }
      // REV06 Phase 2 — ONE art direction + SHARED visual assets reused and
      // re-framed per ratio (previously: generateDesigns per ratio + discarded drafts).
      this.toast('info', '캠페인 방향과 공용 비주얼을 설계하는 중…', 30000);
      const result = await generateCampaignSet(
        {
          brandName: input.brandName,
          headline: input.headline,
          sub: input.sub,
          cta: input.cta,
          ratios: input.ratios,
          brandKit: kit,
          name,
        },
        { config: this.geminiConfig(), decodeImage: measureImageDataUrl },
      );
      await this.saveAssetsToStore(result.assets);
      const pages: Array<{ name: string; artboard: DesignDocument['artboard']; layers: Layer[] }> = result.pages.map((p) => ({
        name: `${p.ratioLabel} · ${p.name}`,
        artboard: { width: p.artboard.width, height: p.artboard.height, background: p.background },
        layers: p.layers,
      }));
      if (!pages.length) {
        this.toast('error', 'AI가 페이지를 만들지 못했어요. 다시 시도해 주세요.');
        return;
      }
      await this.createProjectFromPages(`${name} 캠페인 세트`, pages, kit?.id ?? null);
      const warnNote = result.warnings.length ? ` · 참고: ${result.warnings[0]}` : '';
      this.toast(
        'ok',
        `BYOK Gemini로 ${pages.length}페이지 캠페인 세트를 만들었어요 · 공용 비주얼 ${result.assets.length}개 재사용${warnNote}`,
        result.warnings.length ? 8000 : undefined,
      );
    } catch (error) {
      this.toast('error', `캠페인 세트를 만들지 못했어요: ${error instanceof Error ? error.message : '오류'} · 기존 프로젝트는 그대로예요.`, 7000);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Test helpers                                                        */
  /* ------------------------------------------------------------------ */

  async __resetForTests(): Promise<void> {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    this.abortController?.abort();
    this.abortController = null;
    await closeDb();
    try {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(MODELS_KEY);
      localStorage.removeItem(FAVORITES_KEY);
    } catch {
      /* ignore */
    }
    this.initPromise = null;
    this.lastCoalesce = null;
    this.state = initialState();
    for (const listener of this.listeners) listener();
  }
}

export function warningSuffix(warnings?: string[]): string {
  return warnings && warnings.length ? `\n\n${warnings.join('\n')}` : '';
}

/** REV07 — append the optional self-review note (per distinct draft summary) to an assistant message. */
export function critiqueSuffix(drafts?: Array<{ critique?: { summary?: string } }>): string {
  const notes = [...new Set((drafts ?? []).map((d) => d.critique?.summary?.trim()).filter((s): s is string => Boolean(s)))];
  return notes.length ? `\n\n${notes.join('\n')}` : '';
}

export const editorStore = new EditorStore();
