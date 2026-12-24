import { buildMockDraft } from '../ai/mock';
import { draftToLayers, parseDraft } from '../ai/parse';
import { buildGenerationPrompt } from '../ai/prompt';
import {
  AiError,
  callModel,
  describeAiError,
  providerInfo,
  type AiSettings,
  type ProviderId,
} from '../ai/providers';
import {
  closeDb,
  deleteBrandKitRecord,
  deleteProjectRecord,
  isIndexedDbAvailable,
  loadWorkspace,
  putAssetRecord,
  putBrandKitRecord,
  putProject,
  setKv,
  writeImportPlan,
} from '../db/idb';
import { createBlankDocument, createBrandKit, createDefaultBrandKit } from '../domain/defaults';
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
  normalizeAngle,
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
import {
  AssetSchema,
  MAX_ASSET_BYTES,
  MAX_LAYERS,
  parseDocument,
  type AssetRecord,
  type BrandKit,
  type DesignDocument,
  type Layer,
  type LayoutDraft,
  type ProjectRecord,
  type ShapeKind,
} from '../domain/schema';
import { downloadBlob, exportPdf, exportPng, exportSvg, safeFileName } from '../editor/exporters';
import { renderDocumentPreview } from '../editor/preview';

export type RightTab = 'props' | 'layers' | 'brand' | 'ai';
export type ToastKind = 'ok' | 'error' | 'info';
export interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
}

export interface AiPreview {
  draft: LayoutDraft;
  layers: Layer[];
  background: string | null;
  mode: 'artboard' | 'selection';
  selectedIds: string[];
  title: string;
  imageDataUrl: string;
}

export interface AiState {
  provider: ProviderId;
  model: string;
  baseUrl: string;
  apiKey: string;
  sessionOnly: boolean;
  prompt: string;
  purpose: string;
  mode: 'artboard' | 'selection';
  status: 'idle' | 'loading' | 'preview' | 'error';
  error: string | null;
  preview: AiPreview | null;
  lastRun: { at: string; provider: ProviderId; live: boolean; layerCount: number } | null;
}

export interface ExportResultInfo {
  format: 'png' | 'svg' | 'pdf';
  filename: string;
  bytes: number;
  width: number;
  height: number;
  detail: string;
  warnings: string[];
}

export interface DialogState {
  projects: boolean;
  export: boolean;
  resize: boolean;
  newProject: boolean;
}

export interface EditorState {
  ready: boolean;
  fatalError: string | null;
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
  leftOpen: boolean;
  rightOpen: boolean;
  rightTab: RightTab;
  dialogs: DialogState;
  toast: Toast | null;
  ai: AiState;
  exporting: boolean;
  lastExport: ExportResultInfo | null;
}

const SESSION_KEY = 'hd2-design-ai-session';

function initialState(): EditorState {
  const doc = createBlankDocument({ name: '새 디자인', width: 1080, height: 1080, withStarter: false });
  return {
    ready: false,
    fatalError: null,
    doc,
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
    leftOpen: false,
    rightOpen: false,
    rightTab: 'props',
    dialogs: { projects: false, export: false, resize: false, newProject: false },
    toast: null,
    ai: {
      provider: 'mock',
      model: providerInfo('mock').defaultModel,
      baseUrl: '',
      apiKey: '',
      sessionOnly: false,
      prompt: '',
      purpose: '',
      mode: 'artboard',
      status: 'idle',
      error: null,
      preview: null,
      lastRun: null,
    },
    exporting: false,
    lastExport: null,
  };
}

function readSessionAi(): Partial<AiState> | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { provider?: ProviderId; model?: string; baseUrl?: string; apiKey?: string };
    if (!parsed || typeof parsed.apiKey !== 'string') return null;
    const provider = (parsed.provider && ['mock', 'openai', 'anthropic', 'gemini', 'compatible'].includes(parsed.provider)
      ? parsed.provider
      : 'mock') as ProviderId;
    return {
      provider,
      model: parsed.model ?? providerInfo(provider).defaultModel,
      baseUrl: parsed.baseUrl ?? '',
      apiKey: parsed.apiKey,
      sessionOnly: true,
    };
  } catch {
    return null;
  }
}

function writeSessionAi(ai: AiState): void {
  try {
    if (ai.sessionOnly && ai.provider !== 'mock' && ai.apiKey) {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ provider: ai.provider, model: ai.model, baseUrl: ai.baseUrl, apiKey: ai.apiKey }),
      );
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    /* sessionStorage unavailable — key stays in memory only */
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
    reader.onerror = () => reject(new Error('파일을 읽지 못했습니다.'));
    reader.readAsDataURL(file);
  });
}

async function downscaleDataUrl(dataUrl: string, maxDim: number): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('이미지를 해석하지 못했습니다.'));
    el.src = dataUrl;
  });
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh) throw new Error('이미지 크기를 확인하지 못했습니다.');
  const scale = Math.min(1, maxDim / Math.max(nw, nh));
  if (scale >= 1) return { dataUrl, width: nw, height: nh };
  const w = Math.max(1, Math.round(nw * scale));
  const h = Math.max(1, Math.round(nh * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('이미지를 축소하지 못했습니다.');
  ctx.drawImage(img, 0, 0, w, h);
  return { dataUrl: canvas.toDataURL('image/png'), width: w, height: h };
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

  toast(kind: ToastKind, text: string, ms = 4600): void {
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
    if (sessionAi) this.setAi(sessionAi);

    if (!isIndexedDbAvailable()) {
      // Still usable in memory, but tell the user honestly that saving will fail.
      const kit = createDefaultBrandKit();
      const doc = createBlankDocument({ name: '첫 디자인', width: 1080, height: 1080, brandKitId: kit.id, brand: kit });
      this.set({
        ready: true,
        fatalError: '이 브라우저에서는 IndexedDB를 사용할 수 없어 자동 저장이 동작하지 않습니다.',
        doc,
        brandKits: [kit],
        projects: [{ id: doc.id, name: doc.name, doc, createdAt: doc.createdAt, updatedAt: doc.updatedAt }],
        saveState: 'error',
        saveError: 'IndexedDB를 사용할 수 없습니다.',
      });
      this.toast('error', 'IndexedDB를 사용할 수 없어 이번 세션 편집은 저장되지 않습니다.', 7000);
      return;
    }

    try {
      const snap = await loadWorkspace();
      let brandKits = snap.brandKits;
      let projects = snap.projects;
      const assets: Record<string, AssetRecord> = {};
      // Stored assets pass the same strict raster schema as imported packages;
      // anything that does not is left out of memory instead of being rendered.
      for (const a of snap.assets) {
        const checked = AssetSchema.safeParse(a);
        if (checked.success) assets[checked.data.id] = checked.data;
      }

      if (!brandKits.length) {
        const kit = createDefaultBrandKit();
        await putBrandKitRecord(kit);
        brandKits = [kit];
      }

      let current: ProjectRecord | undefined;
      const lastId = snap.kv['lastProjectId'];
      if (typeof lastId === 'string') current = projects.find((p) => p.id === lastId);
      if (!current) current = projects[0];
      if (!current) {
        const kit = brandKits[0];
        const doc = createBlankDocument({
          name: '첫 디자인',
          width: 1080,
          height: 1080,
          brandKitId: kit.id,
          brand: kit,
        });
        current = { id: doc.id, name: doc.name, doc, createdAt: doc.createdAt, updatedAt: doc.updatedAt };
        await putProject(current);
        projects = [current];
      }

      const doc = parseDocument(current.doc);
      this.set({
        ready: true,
        doc,
        docRev: this.state.docRev + 1,
        docSource: 'ui',
        projects,
        assets,
        assetsRev: this.state.assetsRev + 1,
        brandKits,
        saveState: 'saved',
        saveError: null,
      });
      await setKv('lastProjectId', doc.id).catch(() => undefined);
    } catch (error) {
      const message = error instanceof Error ? error.message : '알 수 없는 오류';
      this.set({
        ready: true,
        fatalError: `저장된 작업을 불러오지 못했습니다: ${message}`,
        saveState: 'error',
        saveError: message,
      });
      this.toast('error', `저장된 작업을 불러오지 못했습니다: ${message}`, 7000);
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
      this.set({ saveState: 'error', saveError: 'IndexedDB를 사용할 수 없습니다.' });
      return;
    }
    this.set({ saveState: 'saving', saveError: null });
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.persistNow();
    }, 350);
  }

  async persistNow(): Promise<boolean> {
    const s = this.state;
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
      this.toast('error', `자동 저장에 실패했습니다. 기존에 저장된 프로젝트는 유지됩니다. (${message})`, 7000);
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
    this.set({ rightOpen: true, rightTab: 'props' });
  }

  addShapeLayer(shape: ShapeKind): void {
    const layer = createShapeLayer(this.state.doc, shape, { brand: this.getActiveBrandKit() });
    this.updateDoc((d) => addLayer(d, layer));
    this.setSelection([layer.id]);
    this.set({ rightOpen: true, rightTab: 'props' });
  }

  addImageSlot(): void {
    const layer = createImageSlotLayer(this.state.doc);
    this.updateDoc((d) => addLayer(d, layer));
    this.setSelection([layer.id]);
    this.set({ rightOpen: true, rightTab: 'props' });
  }

  deleteSelected(): void {
    const s = this.state;
    const ids = s.selection.filter((id) => {
      const layer = s.doc.layers.find((l) => l.id === id);
      return layer && !layer.locked;
    });
    if (!ids.length) {
      if (s.selection.length) this.toast('info', '잠긴 레이어는 삭제할 수 없습니다. 먼저 잠금을 해제해 주세요.');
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
      this.toast('info', `레이어는 최대 ${MAX_LAYERS}개까지 추가할 수 있습니다.`);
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
      this.toast('info', '그룹으로 묶을 레이어를 2개 이상 선택해 주세요.');
      return;
    }
    let gid: string | null = null;
    this.updateDoc((d) => {
      gid = groupLayers(d, s.selection);
      return gid !== null;
    });
    if (gid) this.toast('ok', '선택한 레이어를 그룹으로 묶었습니다.');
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
    this.toast('ok', `브랜드 키트 "${kit.name}"을(를) 적용했습니다.`);
  }

  insertBrandLogo(kitId: string): void {
    const kit = this.state.brandKits.find((k) => k.id === kitId);
    if (!kit) return;
    if (!kit.logoAssetId) {
      this.toast('info', '이 브랜드 키트에는 로고가 없습니다. 브랜드 탭에서 로고를 등록해 주세요.');
      return;
    }
    const layer = brandLogoLayer(this.state.doc, kit, this.state.assets[kit.logoAssetId]);
    if (!layer) return;
    this.updateDoc((d) => addLayer(d, layer));
    this.setSelection([layer.id]);
    this.toast('ok', '브랜드 로고를 캔버스에 추가했습니다.');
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

  async updateBrandKit(id: string, patch: Partial<Pick<BrandKit, 'name' | 'colors' | 'fonts' | 'logoAssetId'>>): Promise<void> {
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
      throw new Error('PNG·JPEG·WebP·GIF 이미지만 사용할 수 있습니다.');
    }
    if (file.size > MAX_FILE_BYTES) {
      throw new Error('이미지 파일은 12MB 이하만 사용할 수 있습니다.');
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
    if (asset.size > MAX_ASSET_BYTES) throw new Error('이미지가 너무 큽니다. 더 작은 이미지를 사용해 주세요.');
    const checked = AssetSchema.safeParse(asset);
    if (!checked.success) throw new Error('이미지 데이터가 허용된 래스터 형식(PNG·JPEG·WebP·GIF)에 맞지 않습니다.');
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
      this.set({ rightOpen: true, rightTab: 'props' });
      this.toast('ok', `이미지 "${asset.name}"을(를) 추가했습니다.`);
    } catch (error) {
      this.toast('error', `이미지를 추가하지 못했습니다: ${error instanceof Error ? error.message : '오류'}`);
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
      this.toast('ok', `이미지를 "${asset.name}"(으)로 교체했습니다.`);
    } catch (error) {
      this.toast('error', `이미지를 교체하지 못했습니다: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  async setBrandLogo(kitId: string, file: File): Promise<void> {
    try {
      const asset = await this.importImageFile(file);
      await this.updateBrandKit(kitId, { logoAssetId: asset.id });
      this.toast('ok', `브랜드 로고 "${asset.name}"을(를) 등록했습니다.`);
    } catch (error) {
      this.toast('error', `로고를 등록하지 못했습니다: ${error instanceof Error ? error.message : '오류'}`);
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

  async newProject(input: { name: string; width: number; height: number; withStarter?: boolean }): Promise<void> {
    const kit = this.getActiveBrandKit() ?? this.state.brandKits[0] ?? null;
    const doc = createBlankDocument({
      name: input.name,
      width: input.width,
      height: input.height,
      withStarter: input.withStarter !== false,
      brandKitId: kit?.id ?? null,
      brand: kit,
    });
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
        saveError: null,
        zoomMode: 'fit',
        dialogs: { ...this.state.dialogs, newProject: false, projects: false },
      });
      this.toast('ok', `새 프로젝트 "${doc.name}"을(를) 만들었습니다.`);
    } catch (error) {
      this.toast('error', `프로젝트를 저장하지 못했습니다: ${error instanceof Error ? error.message : '오류'}`);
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
      this.lastCoalesce = null;
      this.set({
        doc: loaded,
        docRev: this.state.docRev + 1,
        docSource: 'ui',
        selection: [],
        history: { past: [], future: [] },
        saveState: 'saved',
        saveError: null,
        zoomMode: 'fit',
        dialogs: { ...this.state.dialogs, projects: false },
      });
      await setKv('lastProjectId', loaded.id).catch(() => undefined);
    } catch (error) {
      this.toast('error', `프로젝트를 열지 못했습니다: ${error instanceof Error ? error.message : '오류'}`);
    }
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
        doc: copy,
        docRev: this.state.docRev + 1,
        docSource: 'ui',
        selection: [],
        history: { past: [], future: [] },
        saveState: 'saved',
        zoomMode: 'fit',
        dialogs: { ...this.state.dialogs, projects: false },
      });
      this.toast('ok', `복제본 "${copy.name}"을(를) 열었습니다. 원본은 그대로 보존됩니다.`);
    } catch (error) {
      this.toast('error', `프로젝트를 복제하지 못했습니다: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  async deleteProject(id: string): Promise<void> {
    if (this.state.projects.length <= 1) {
      this.toast('info', '마지막 프로젝트는 삭제할 수 없습니다.');
      return;
    }
    try {
      await deleteProjectRecord(id);
      const remaining = this.state.projects.filter((p) => p.id !== id);
      this.set({ projects: remaining });
      if (this.state.doc.id === id) {
        const next = remaining[0];
        const loaded = parseDocument(next.doc);
        this.lastCoalesce = null;
        this.set({
          doc: loaded,
          docRev: this.state.docRev + 1,
          docSource: 'ui',
          selection: [],
          history: { past: [], future: [] },
          zoomMode: 'fit',
        });
        await setKv('lastProjectId', loaded.id).catch(() => undefined);
      }
      this.toast('ok', '프로젝트를 삭제했습니다.');
    } catch (error) {
      this.toast('error', `프로젝트를 삭제하지 못했습니다: ${error instanceof Error ? error.message : '오류'}`);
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
        dialogs: { ...this.state.dialogs, resize: false },
      });
      this.toast(
        'ok',
        `복제본(${doc.artboard.width}×${doc.artboard.height})을 만들었습니다. 원본은 그대로 보존됩니다.`,
      );
    } catch (error) {
      this.toast('error', `복사본을 저장하지 못했습니다: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Export / package                                                    */
  /* ------------------------------------------------------------------ */

  async runExport(format: 'png' | 'svg' | 'pdf', scale: number): Promise<void> {
    if (this.state.exporting) return;
    this.set({ exporting: true });
    const doc = this.state.doc;
    const assets = this.state.assets;
    try {
      if (format === 'png') {
        const res = await exportPng(doc, assets, scale);
        const filename = safeFileName(doc.name, `${res.width}x${res.height}.png`);
        downloadBlob(res.blob, filename);
        const info: ExportResultInfo = {
          format,
          filename,
          bytes: res.blob.size,
          width: res.width,
          height: res.height,
          detail: `${res.width}×${res.height} px · ${scale}x`,
          warnings: [],
        };
        this.set({ lastExport: info });
        this.toast('ok', `PNG 내보내기 완료 — ${filename} (${res.width}×${res.height} px, ${Math.round(res.blob.size / 1024)} KB)`);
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
          detail: `${doc.artboard.width}×${doc.artboard.height} 벡터`,
          warnings: res.warnings,
        };
        this.set({ lastExport: info });
        this.toast(
          'ok',
          `SVG 내보내기 완료 — ${filename} (${Math.round(blob.size / 1024)} KB)${res.warnings.length ? ` · 참고 ${res.warnings.length}건` : ''}`,
        );
      } else {
        const res = await exportPdf(doc, assets, scale);
        const filename = safeFileName(doc.name, `${doc.artboard.width}x${doc.artboard.height}.pdf`);
        downloadBlob(res.blob, filename);
        const info: ExportResultInfo = {
          format,
          filename,
          bytes: res.blob.size,
          width: doc.artboard.width,
          height: doc.artboard.height,
          detail: `${res.widthPt}×${res.heightPt} pt (${res.orientation}) · ${scale}x 래스터`,
          warnings: ['PDF는 글꼴·이미지를 고해상도 래스터로 포함합니다. 벡터가 필요하면 SVG를 사용하세요.'],
        };
        this.set({ lastExport: info });
        this.toast('ok', `PDF 내보내기 완료 — ${filename} (${res.widthPt}×${res.heightPt} pt, ${Math.round(res.blob.size / 1024)} KB)`);
      }
    } catch (error) {
      this.toast(
        'error',
        `내보내기에 실패했습니다: ${error instanceof Error ? error.message : '오류'} — 원본 디자인은 그대로 유지됩니다.`,
        7000,
      );
    } finally {
      this.set({ exporting: false });
    }
  }

  exportPackage(): void {
    try {
      const pkg = buildPackage(this.state.doc, this.state.brandKits, this.state.assets);
      const blob = new Blob([packageToJson(pkg)], { type: 'application/json' });
      const filename = `${safeFileName(this.state.doc.name, 'design')}.hd2design.json`;
      downloadBlob(blob, filename);
      this.toast(
        'ok',
        `프로젝트 패키지를 내보냈습니다 — ${filename} (자산 ${pkg.assets.length}개, ${Math.round(blob.size / 1024)} KB)`,
      );
    } catch (error) {
      this.toast('error', `패키지를 내보내지 못했습니다: ${error instanceof Error ? error.message : '오류'}`);
    }
  }

  async importPackageFile(file: File): Promise<void> {
    try {
      const text = await file.text();
      // 1) Synchronous strict schema: format/version/document, asset data URL
      //    structure, canonical base64, MIME magic and byte ceiling.
      const pkg = parsePackageText(text);
      // 2) Real raster decode of every embedded image BEFORE any write. A bad
      //    package must never touch existing projects/assets/brand kits.
      await verifyPackageAssets(pkg);
      const existing = {
        projects: this.state.projects,
        assets: this.state.assets,
        brandKits: this.state.brandKits,
      };
      const plan = planPackageImport(pkg, existing);
      // 3) Single IndexedDB transaction; aborts as a whole on failure.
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
        doc: plan.project.doc,
        docRev: this.state.docRev + 1,
        docSource: 'ui',
        selection: [],
        history: { past: [], future: [] },
        saveState: 'saved',
        saveError: null,
        zoomMode: 'fit',
      });
      await setKv('lastProjectId', plan.project.id).catch(() => undefined);
      this.toast('ok', `패키지에서 프로젝트 "${plan.project.name}"을(를) 가져왔습니다.`);
    } catch (error) {
      this.toast(
        'error',
        `패키지를 가져오지 못했습니다: ${error instanceof Error ? error.message : '오류'} — 기존 데이터는 그대로 유지됩니다.`,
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

  setPanel(patch: Partial<Pick<EditorState, 'leftOpen' | 'rightOpen' | 'rightTab'>>): void {
    this.set(patch);
  }

  openDialog(name: keyof DialogState): void {
    this.set({ dialogs: { ...this.state.dialogs, [name]: true } });
  }

  closeDialog(name: keyof DialogState): void {
    this.set({ dialogs: { ...this.state.dialogs, [name]: false } });
  }

  /* ------------------------------------------------------------------ */
  /* AI (BYOK)                                                           */
  /* ------------------------------------------------------------------ */

  setAiConfig(patch: Partial<Pick<AiState, 'provider' | 'model' | 'baseUrl' | 'apiKey' | 'sessionOnly' | 'prompt' | 'purpose' | 'mode'>>): void {
    const next: AiState = { ...this.state.ai, ...patch };
    if (patch.provider && patch.provider !== this.state.ai.provider) {
      next.model = providerInfo(patch.provider).defaultModel;
      next.baseUrl = patch.provider === 'compatible' ? this.state.ai.baseUrl : '';
      next.error = null;
    }
    this.setAi(next);
    writeSessionAi(next);
  }

  aiClearError(): void {
    this.setAi({ error: null, status: this.state.ai.status === 'error' ? 'idle' : this.state.ai.status });
  }

  aiCancelRequest(): void {
    this.abortController?.abort();
  }

  aiCancelPreview(): void {
    this.setAi({ preview: null, status: 'idle', error: null });
  }

  async aiGenerate(): Promise<void> {
    const s = this.state;
    const ai = s.ai;
    if (ai.status === 'loading') return;
    const prompt = ai.prompt.trim();
    if (!prompt) {
      this.setAi({ error: '프롬프트를 입력해 주세요.', status: 'error' });
      return;
    }
    const info = providerInfo(ai.provider);
    const doc = s.doc;
    const brandKit = this.getActiveBrandKit();
    const selectedLayers = doc.layers.filter((l) => s.selection.includes(l.id));
    const mode: 'artboard' | 'selection' = ai.mode === 'selection' && selectedLayers.length > 0 ? 'selection' : 'artboard';
    const input = {
      prompt,
      purpose: ai.purpose,
      mode,
      artboard: { width: doc.artboard.width, height: doc.artboard.height },
      brandKit,
      selectedLayers,
    };

    this.abortController = new AbortController();
    const signal = this.abortController.signal;
    this.setAi({ status: 'loading', error: null, preview: null });

    try {
      let raw: unknown;
      if (ai.provider === 'mock') {
        raw = buildMockDraft(input);
      } else {
        const { system, user } = buildGenerationPrompt(input);
        const settings: AiSettings = {
          provider: ai.provider,
          model: ai.model,
          baseUrl: ai.baseUrl,
          apiKey: ai.apiKey,
        };
        raw = await callModel(settings, { system, user, signal });
      }

      const draft = parseDraft(raw);
      const layers = draftToLayers(draft, doc, brandKit);
      if (!layers.length) {
        throw new AiError('schema', '초안에 반영할 수 있는 레이어가 없습니다.');
      }

      // Build the hypothetical next document only for a preview image — the live
      // document is untouched until the user presses "적용".
      const previewDoc = cloneDoc(doc);
      if (mode === 'artboard') {
        previewDoc.layers = layers.map((l) => structuredClone(l));
        if (draft.background) previewDoc.artboard.background = draft.background;
      } else {
        const selectedSet = new Set(s.selection);
        const firstIndex = previewDoc.layers.findIndex((l) => selectedSet.has(l.id));
        previewDoc.layers = previewDoc.layers.filter((l) => !selectedSet.has(l.id));
        const insertAt = firstIndex < 0 ? previewDoc.layers.length : Math.min(firstIndex, previewDoc.layers.length);
        previewDoc.layers.splice(insertAt, 0, ...layers.map((l) => structuredClone(l)));
      }
      const imageDataUrl = await renderDocumentPreview(previewDoc, s.assets);

      this.setAi({
        status: 'preview',
        error: null,
        preview: {
          draft,
          layers,
          background: mode === 'artboard' ? (draft.background ?? null) : null,
          mode,
          selectedIds: mode === 'selection' ? s.selection.slice() : [],
          title: draft.title?.trim() || 'AI 초안',
          imageDataUrl,
        },
      });
      this.set({ rightOpen: true, rightTab: 'ai' });
    } catch (error) {
      if (error instanceof AiError && error.code === 'aborted') {
        this.setAi({ status: 'idle', error: null });
        this.toast('info', '생성을 취소했습니다. 기존 디자인은 그대로 유지됩니다.');
      } else {
        const message = describeAiError(error);
        this.setAi({ status: 'error', error: message, preview: null });
        this.toast('error', `AI 초안 생성 실패: ${message}`, 7000);
      }
    } finally {
      this.abortController = null;
      void info;
    }
  }

  aiApplyPreview(): void {
    const s = this.state;
    const preview = s.ai.preview;
    if (!preview) return;
    this.updateDoc(
      (draft) => {
        if (preview.mode === 'artboard') {
          draft.layers = preview.layers.map((l) => structuredClone(l));
          if (preview.background) draft.artboard.background = preview.background;
        } else {
          const selectedSet = new Set(preview.selectedIds);
          const firstIndex = draft.layers.findIndex((l) => selectedSet.has(l.id));
          draft.layers = draft.layers.filter((l) => !selectedSet.has(l.id));
          const insertAt = firstIndex < 0 ? draft.layers.length : Math.min(firstIndex, draft.layers.length);
          draft.layers.splice(insertAt, 0, ...preview.layers.map((l) => structuredClone(l)));
        }
        return true;
      },
      { history: true, source: 'ui' },
    );
    const info = providerInfo(s.ai.provider);
    this.setSelection(preview.layers.map((l) => l.id).slice(0, MAX_LAYERS));
    this.setAi({
      status: 'idle',
      error: null,
      preview: null,
      lastRun: { at: nowIso(), provider: s.ai.provider, live: info.live, layerCount: preview.layers.length },
    });
    this.toast('ok', 'AI 초안을 적용했습니다. Undo(Ctrl+Z)로 이전 상태를 되돌릴 수 있습니다.');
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
    } catch {
      /* ignore */
    }
    this.initPromise = null;
    this.lastCoalesce = null;
    this.state = initialState();
    for (const listener of this.listeners) listener();
  }
}

export const editorStore = new EditorStore();

export function normalizeRotation(angle: number): number {
  return normalizeAngle(angle);
}
