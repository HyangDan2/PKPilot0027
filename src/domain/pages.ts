import { nowIso, uid } from './ids';
import {
  ARTBOARD_MAX,
  ARTBOARD_MIN,
  MAX_LAYERS,
  MAX_PAGES,
  SCHEMA_VERSION,
  type Artboard,
  type DesignDocument,
  type Layer,
  type Page,
} from './schema';

/**
 * Multi-page document engine (schemaVersion 2).
 *
 * The document keeps a single active page mirrored in `doc.artboard` /
 * `doc.layers` so every existing renderer, exporter and AI path keeps reading
 * one contract. `doc.pages[]` stores every page; `syncActivePage()` writes the
 * active page back after a mutation (the store calls it once per updateDoc).
 */

export function makePage(
  artboard: Artboard,
  layers: Layer[] = [],
  name = '페이지 1',
  id: string = uid('pg'),
): Page {
  return {
    id,
    name: name.slice(0, 80) || '페이지 1',
    artboard: { width: artboard.width, height: artboard.height, background: artboard.background },
    layers,
  };
}

/** Deep-clone a layer list and give every layer a fresh id (group ids too). */
export function reissueLayerIds(layers: Layer[]): Layer[] {
  const groupMap = new Map<string, string>();
  return layers.map((layer) => {
    const copy = structuredClone(layer) as Layer;
    copy.id = uid('l');
    if (copy.groupId) {
      const mapped = groupMap.get(copy.groupId);
      if (mapped) copy.groupId = mapped;
      else {
        const next = uid('g');
        groupMap.set(copy.groupId, next);
        copy.groupId = next;
      }
    }
    return copy;
  });
}

export function clampArtboard(artboard: Pick<Artboard, 'width' | 'height' | 'background'>): Artboard {
  const w = Math.round(Math.min(ARTBOARD_MAX, Math.max(ARTBOARD_MIN, artboard.width)));
  const h = Math.round(Math.min(ARTBOARD_MAX, Math.max(ARTBOARD_MIN, artboard.height)));
  return { width: w, height: h, background: artboard.background };
}

/** Write the active artboard/layers mirror back into `doc.pages[activePageIndex]`. */
export function syncActivePage(doc: DesignDocument): void {
  const page = doc.pages[doc.activePageIndex];
  if (!page) return;
  page.artboard = structuredClone(doc.artboard);
  page.layers = structuredClone(doc.layers);
}

/** Load `doc.pages[index]` into the active artboard/layers mirror. */
export function switchPage(doc: DesignDocument, index: number): boolean {
  if (index < 0 || index >= doc.pages.length || index === doc.activePageIndex) return false;
  syncActivePage(doc);
  const target = doc.pages[index];
  doc.activePageIndex = index;
  doc.artboard = structuredClone(target.artboard);
  doc.layers = structuredClone(target.layers);
  return true;
}

export interface NewPageSpec {
  name?: string;
  artboard: Artboard;
  layers?: Layer[];
}

/** Append a page. Activates it unless `activate` is false. */
export function addPage(doc: DesignDocument, spec: NewPageSpec, opts: { activate?: boolean } = {}): Page | null {
  if (doc.pages.length >= MAX_PAGES) return null;
  syncActivePage(doc);
  const page = makePage(
    clampArtboard(spec.artboard),
    (spec.layers ?? []).slice(0, MAX_LAYERS),
    spec.name ?? `페이지 ${doc.pages.length + 1}`,
  );
  doc.pages.push(page);
  if (opts.activate !== false) {
    doc.activePageIndex = doc.pages.length - 1;
    doc.artboard = structuredClone(page.artboard);
    doc.layers = structuredClone(page.layers);
  }
  return page;
}

/** Append several pages (campaign sets) and activate one of them. */
export function addPages(
  doc: DesignDocument,
  specs: NewPageSpec[],
  opts: { activateIndex?: number } = {},
): Page[] {
  syncActivePage(doc);
  const added: Page[] = [];
  for (const spec of specs) {
    if (doc.pages.length >= MAX_PAGES) break;
    const page = makePage(
      clampArtboard(spec.artboard),
      (spec.layers ?? []).slice(0, MAX_LAYERS),
      spec.name ?? `페이지 ${doc.pages.length + 1}`,
    );
    doc.pages.push(page);
    added.push(page);
  }
  if (added.length) {
    const target = opts.activateIndex ?? doc.pages.length - added.length;
    const index = Math.min(doc.pages.length - 1, Math.max(0, target));
    doc.activePageIndex = index;
    doc.artboard = structuredClone(doc.pages[index].artboard);
    doc.layers = structuredClone(doc.pages[index].layers);
  }
  return added;
}

/** Duplicate page `index` right after itself (fresh page + layer ids). */
export function duplicatePageAt(doc: DesignDocument, index: number): Page | null {
  if (index < 0 || index >= doc.pages.length || doc.pages.length >= MAX_PAGES) return null;
  syncActivePage(doc);
  const source = doc.pages[index];
  const copy: Page = {
    id: uid('pg'),
    name: `${source.name} 복사`.slice(0, 80),
    artboard: structuredClone(source.artboard),
    layers: reissueLayerIds(source.layers),
  };
  doc.pages.splice(index + 1, 0, copy);
  doc.activePageIndex = index + 1;
  doc.artboard = structuredClone(copy.artboard);
  doc.layers = structuredClone(copy.layers);
  return copy;
}

/** Move a page to a new index. The active page stays the same page. */
export function movePage(doc: DesignDocument, from: number, to: number): boolean {
  if (from < 0 || from >= doc.pages.length) return false;
  const target = Math.min(doc.pages.length - 1, Math.max(0, to));
  if (target === from) return false;
  syncActivePage(doc);
  const activeId = doc.pages[doc.activePageIndex]?.id;
  const [page] = doc.pages.splice(from, 1);
  doc.pages.splice(target, 0, page);
  if (activeId) {
    const nextIndex = doc.pages.findIndex((p) => p.id === activeId);
    if (nextIndex >= 0) doc.activePageIndex = nextIndex;
  }
  return true;
}

export function renamePage(doc: DesignDocument, index: number, name: string): boolean {
  const page = doc.pages[index];
  if (!page) return false;
  const trimmed = name.trim().slice(0, 80);
  if (!trimmed || trimmed === page.name) return false;
  page.name = trimmed;
  return true;
}

/** Delete a page. The document always keeps at least one page. */
export function deletePageAt(doc: DesignDocument, index: number): boolean {
  if (doc.pages.length <= 1 || index < 0 || index >= doc.pages.length) return false;
  syncActivePage(doc);
  const wasActive = index === doc.activePageIndex;
  doc.pages.splice(index, 1);
  if (wasActive) {
    const next = Math.min(doc.pages.length - 1, Math.max(0, index === 0 ? 0 : index - 1));
    doc.activePageIndex = next;
    doc.artboard = structuredClone(doc.pages[next].artboard);
    doc.layers = structuredClone(doc.pages[next].layers);
  } else if (index < doc.activePageIndex) {
    doc.activePageIndex -= 1;
  }
  return true;
}

/** A single-page DesignDocument view of `pages[index]` for rendering/exporting. */
export function pageDocumentView(doc: DesignDocument, index: number): DesignDocument {
  const pageIndex = Math.min(doc.pages.length - 1, Math.max(0, index));
  if (pageIndex === doc.activePageIndex) {
    syncActivePage(doc);
  }
  const page = doc.pages[pageIndex];
  const view: DesignDocument = {
    schemaVersion: SCHEMA_VERSION,
    id: doc.id,
    name: `${doc.name} — ${page.name}`.slice(0, 120),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    artboard: structuredClone(page.artboard),
    layers: structuredClone(page.layers),
    pages: [structuredClone(page)],
    activePageIndex: 0,
    brandKitId: doc.brandKitId,
  };
  return view;
}

/** Every page as a single-page view, in page order. */
export function allPageViews(doc: DesignDocument): DesignDocument[] {
  syncActivePage(doc);
  return doc.pages.map((_, index) => pageDocumentView(doc, index));
}

/** Build a fresh v2 document from a single artboard + layers. */
export function buildSinglePageDocument(input: {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  artboard: Artboard;
  layers: Layer[];
  brandKitId: string | null;
  pageName?: string;
  pageId?: string;
}): DesignDocument {
  const artboard = clampArtboard(input.artboard);
  const layers = input.layers;
  return {
    schemaVersion: SCHEMA_VERSION,
    id: input.id,
    name: input.name,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
    artboard,
    layers,
    pages: [makePage(artboard, layers, input.pageName ?? '페이지 1', input.pageId ?? uid('pg'))],
    activePageIndex: 0,
    brandKitId: input.brandKitId,
  };
}

export function pageCount(doc: DesignDocument): number {
  return doc.pages.length;
}

export function pageSummary(doc: DesignDocument): Array<{ id: string; name: string; width: number; height: number; layers: number; active: boolean }> {
  syncActivePage(doc);
  return doc.pages.map((p, index) => ({
    id: p.id,
    name: p.name,
    width: p.artboard.width,
    height: p.artboard.height,
    layers: p.layers.length,
    active: index === doc.activePageIndex,
  }));
}

/** Re-issue ids for every layer in the document and reset timestamps (copy/open). */
export function freshDocumentCopy(source: DesignDocument, name?: string): DesignDocument {
  const copy = structuredClone(source);
  const now = nowIso();
  copy.id = uid('proj');
  copy.name = (name ?? source.name).slice(0, 120);
  copy.createdAt = now;
  copy.updatedAt = now;
  const groupMap = new Map<string, string>();
  for (const page of copy.pages) {
    page.id = uid('pg');
    page.layers = page.layers.map((layer) => {
      layer.id = uid('l');
      if (layer.groupId) {
        const mapped = groupMap.get(layer.groupId);
        if (mapped) layer.groupId = mapped;
        else {
          const next = uid('g');
          groupMap.set(layer.groupId, next);
          layer.groupId = next;
        }
      }
      return layer;
    });
  }
  const active = copy.pages[copy.activePageIndex] ?? copy.pages[0];
  copy.artboard = structuredClone(active.artboard);
  copy.layers = structuredClone(active.layers);
  return copy;
}
