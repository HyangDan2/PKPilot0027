import { TEMPLATES as LEGACY_TEMPLATES } from '../examples';
import { ART } from './art';
import { NEW_TEMPLATE_META, REV06_TEMPLATE_META, TEMPLATE_CATEGORIES } from './catalog.data';
import type {
  TemplateAsset,
  TemplateBuilder,
  TemplateCategory,
  TemplateCategoryId,
  TemplateDesign,
  TemplateMeta,
  TemplateRatio,
} from './types';

export { ART, TEMPLATE_CATEGORIES };
export type { TemplateAsset, TemplateCategory, TemplateCategoryId, TemplateDesign, TemplateMeta, TemplateRatio };

const ART_KEY_BY_ID: Record<string, string> = Object.fromEntries(Object.entries(ART).map(([key, a]) => [a.id, key]));

/**
 * R1.0 templates join the registry unchanged (same `tpl_*` ids, same layers).
 * They are static modules, so they are resolved synchronously.
 */
const LEGACY_META: TemplateMeta[] = LEGACY_TEMPLATES.map((t) => ({
  id: t.id,
  title: t.title,
  category: t.category as TemplateCategoryId,
  style: t.style,
  ratio: t.ratio as TemplateRatio,
  width: t.width,
  height: t.height,
  prompt: t.prompt,
  keywords: t.keywords,
  ...(t.featured ? { featured: true } : {}),
  source: 'r1.0' as const,
  art: t.assets.map((a) => ART_KEY_BY_ID[a.id]).filter((key): key is string => Boolean(key)),
}));

const LEGACY_BY_ID = new Map(LEGACY_TEMPLATES.map((t) => [t.id, t]));

/**
 * REV05 — deliberate AURORA campaign series (poster → ad → detail).
 * The three templates share one fragrance world on purpose, so the catalog
 * labels them as a numbered series instead of pretending they are unrelated.
 */
const CAMPAIGN_SERIES: Record<string, { label: string; seriesId: string }> = {
  'aurora-poster': { label: 'AURORA 캠페인 01', seriesId: 'aurora' },
  'aurora-edp-perfume-ad': { label: 'AURORA 캠페인 02', seriesId: 'aurora' },
  'aurora-note-detail': { label: 'AURORA 캠페인 03', seriesId: 'aurora' },
  'kori-fragrance-poster': { label: 'KŌRI 캠페인 01', seriesId: 'kori' },
  'kori-fragrance-sns': { label: 'KŌRI 캠페인 02', seriesId: 'kori' },
  'kori-fragrance-detail-ad': { label: 'KŌRI 캠페인 03', seriesId: 'kori' },
};

/** Canonical catalog order: shelf by shelf, R1.0 originals then curated packs. */
export const TEMPLATE_META: TemplateMeta[] = TEMPLATE_CATEGORIES.flatMap((cat) => [
  ...LEGACY_META.filter((m) => m.category === cat.id),
  ...NEW_TEMPLATE_META.filter((m) => m.category === cat.id),
  ...REV06_TEMPLATE_META.filter((m) => m.category === cat.id),
]).map((m) => {
  const series = CAMPAIGN_SERIES[m.id];
  return series ? { ...m, series: series.label, seriesId: series.seriesId } : m;
});

/** Campaign series groups (lead item first) used for Home curation & search grouping. */
export interface TemplateSeriesGroup {
  id: string;
  label: string;
  lead: TemplateMeta;
  items: TemplateMeta[];
}

export const SERIES_GROUPS: TemplateSeriesGroup[] = Object.values(
  TEMPLATE_META.reduce<Record<string, TemplateMeta[]>>((acc, m) => {
    if (m.seriesId) (acc[m.seriesId] ??= []).push(m);
    return acc;
  }, {}),
).map((items) => ({ id: items[0].seriesId as string, label: items[0].series!.replace(/\s*0\d+$/, ''), lead: items[0], items }));

/** Series members in DOM order (series lead first) — used to cluster search results. */
export function groupSeries(items: TemplateMeta[]): Array<{ seriesId: string | null; items: TemplateMeta[] }> {
  const out: Array<{ seriesId: string | null; items: TemplateMeta[] }> = [];
  const bySeries = new Map<string, TemplateMeta[]>();
  for (const item of items) {
    if (!item.seriesId) {
      out.push({ seriesId: null, items: [item] });
      continue;
    }
    let bucket = bySeries.get(item.seriesId);
    if (!bucket) {
      bucket = [];
      bySeries.set(item.seriesId, bucket);
      out.push({ seriesId: item.seriesId, items: bucket });
    }
    bucket.push(item);
  }
  for (const group of out) {
    if (group.seriesId) group.items.sort((a, b) => (a.series ?? '').localeCompare(b.series ?? ''));
  }
  return out;
}

const META_BY_ID = new Map(TEMPLATE_META.map((m) => [m.id, m]));

export function templateAssets(meta: TemplateMeta): TemplateAsset[] {
  return meta.art.map((key) => ART[key]).filter((a): a is TemplateAsset => Boolean(a));
}

export function findTemplateMeta(id: string): TemplateMeta | undefined {
  return META_BY_ID.get(id);
}

export function metaByCategory(category: TemplateCategoryId | 'all'): TemplateMeta[] {
  return category === 'all' ? TEMPLATE_META : TEMPLATE_META.filter((m) => m.category === category);
}

export function categoryById(id: TemplateCategoryId): TemplateCategory {
  return TEMPLATE_CATEGORIES.find((c) => c.id === id) ?? TEMPLATE_CATEGORIES[0];
}

/** 1-based canonical number (t001…) — stable evidence / contact-sheet naming. */
export function templateIndex(id: string): number {
  return TEMPLATE_META.findIndex((m) => m.id === id) + 1;
}

export function templateThumbUrl(meta: Pick<TemplateMeta, 'id'>): string {
  return `${import.meta.env.BASE_URL}templates/thumbs/${meta.id}.webp`;
}

export function templateAssetUrl(asset: Pick<TemplateAsset, 'file'>): string {
  return `${import.meta.env.BASE_URL}${asset.file}`;
}

/**
 * Case-insensitive AND search over title, style, ratio, prompt, shelf label and
 * keywords. Optional category + aspect-ratio filters.
 */
export function searchTemplates(
  query: string,
  category: TemplateCategoryId | 'all' = 'all',
  ratio: TemplateRatio | 'all' = 'all',
): TemplateMeta[] {
  let pool = metaByCategory(category);
  if (ratio !== 'all') pool = pool.filter((m) => m.ratio === ratio);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return pool;
  return pool.filter((m) => {
    const haystack = [m.title, m.style, m.ratio, m.prompt, categoryById(m.category).label, ...m.keywords]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

/** Available aspect ratios per shelf (for the gallery ratio filter). */
export function ratiosInCatalog(): TemplateRatio[] {
  const order: TemplateRatio[] = ['1:1', '4:5', '16:9', '9:16'];
  const present = new Set(TEMPLATE_META.map((m) => m.ratio));
  return order.filter((r) => present.has(r));
}

/* ------------------------------------------------------------------ */
/* Lazy document loading                                               */
/* ------------------------------------------------------------------ */

type BuilderMap = Record<string, TemplateBuilder>;

const BUILDERS: Record<TemplateCategoryId, () => Promise<BuilderMap>> = {
  sns: () => import('./layouts/sns').then((m) => m.BUILDERS),
  story: () => import('./layouts/story').then((m) => m.BUILDERS),
  poster: () => import('./layouts/poster').then((m) => m.BUILDERS),
  product: () => import('./layouts/product').then((m) => m.BUILDERS),
  banner: () => import('./layouts/banner').then((m) => m.BUILDERS),
  menu: () => import('./layouts/menu').then((m) => m.BUILDERS),
  detail: () => import('./layouts/detail').then((m) => m.BUILDERS),
  thumb: () => import('./layouts/thumb').then((m) => m.BUILDERS),
  cover: () => import('./layouts/cover').then((m) => m.BUILDERS),
  invite: () => import('./layouts/invite').then((m) => m.BUILDERS),
  brand: () => import('./layouts/brand').then((m) => m.BUILDERS),
  presentation: () => import('./layouts/presentation').then((m) => m.BUILDERS),
};

const REV06_BUILDERS: Record<TemplateCategoryId, () => Promise<BuilderMap>> = {
  sns: () => import('./layouts/rev06').then((m) => m.BUILDERS),
  story: () => Promise.resolve({}),
  poster: () => import('./layouts/rev06').then((m) => m.BUILDERS),
  product: () => import('./layouts/rev06').then((m) => m.BUILDERS),
  banner: () => Promise.resolve({}),
  menu: () => Promise.resolve({}),
  detail: () => import('./layouts/rev06').then((m) => m.BUILDERS),
  thumb: () => Promise.resolve({}),
  cover: () => Promise.resolve({}),
  invite: () => import('./layouts/rev06').then((m) => m.BUILDERS),
  brand: () => import('./layouts/rev06').then((m) => m.BUILDERS),
  presentation: () => import('./layouts/presentation').then((m) => m.BUILDERS),
};

const builderCache = new Map<TemplateCategoryId, Promise<BuilderMap>>();
const rev06Cache = new Map<TemplateCategoryId, Promise<BuilderMap>>();

function loadRev06Builder(category: TemplateCategoryId): Promise<BuilderMap> {
  let pending = rev06Cache.get(category);
  if (!pending) {
    pending = REV06_BUILDERS[category]();
    rev06Cache.set(category, pending);
  }
  return pending;
}

function loadBuilders(category: TemplateCategoryId): Promise<BuilderMap> {
  let pending = builderCache.get(category);
  if (!pending) {
    pending = BUILDERS[category]();
    builderCache.set(category, pending);
  }
  return pending;
}

/**
 * Materialise one template: metadata + art files + a fresh editable document.
 * Legacy R1.0 templates come straight from the static module; new layouts are
 * built on demand from a code-split category chunk.
 */
export async function loadTemplate(id: string): Promise<TemplateDesign | null> {
  const meta = META_BY_ID.get(id);
  if (!meta) return null;
  if (meta.source === 'r1.0') {
    const legacy = LEGACY_BY_ID.get(id);
    if (!legacy) return null;
    return { ...meta, assets: legacy.assets, doc: legacy.doc };
  }
  if (meta.source === 'rev06') {
    const rev06 = await loadRev06Builder(meta.category);
    const buildRev06 = rev06[id];
    if (!buildRev06) return null;
    return { ...meta, assets: templateAssets(meta), doc: buildRev06(meta) };
  }
  const builders = await loadBuilders(meta.category);
  const build = builders[id];
  if (!build) return null;
  return { ...meta, assets: templateAssets(meta), doc: build(meta) }; 
}

/** Load every template (unit tests, thumbnail renderer, contact sheets). */
export async function loadAllTemplates(): Promise<TemplateDesign[]> {
  const out: TemplateDesign[] = [];
  for (const meta of TEMPLATE_META) {
    const t = await loadTemplate(meta.id);
    if (t) out.push(t);
  }
  return out;
}
