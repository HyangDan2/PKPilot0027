import existingRaw from './existing.json';
import generatedRaw from './generated.json';
import rev07PhotosRaw from './rev07-photos.json';
import rev07ChartsRaw from './rev07-charts.json';

/**
 * Reusable asset library catalog (REV07: 364 HD2Lab original assets).
 *
 * 74 existing R1.0–REV05 plates + 240 REV06 procedural plates + 30 REV07
 * photography plates (8 industries: gastronomy/cafe, skincare/cosmetics,
 * fashion/apparel, electronics/workspace, interior/architecture,
 * travel/nature, fitness/wellness, stationery/books/floral; built by
 * tools/assets/build_rev07_library.py) + 12 REV07 vector-style chart
 * components and 8 business icons (tools/assets/gen-rev07-charts.mjs).
 *
 * Every entry is bundled locally under public/ — nothing is fetched from a
 * CDN. Files are loaded lazily only when a thumbnail scrolls into view or the
 * asset is placed on the canvas. Licenses: HD2Lab original, CC0-1.0 dedication
 * (docs/EXAMPLE_ASSETS.md §9·§11, THIRD_PARTY_NOTICES.md).
 */

export type LibraryCategory =
  | 'photo'
  | 'background'
  | 'texture'
  | 'pattern'
  | 'illustration'
  | 'icon'
  | 'chart'
  | 'frame'
  | 'badge'
  | 'decor';

export interface LibraryEntry {
  key: string;
  /** Stable asset record id used by document image layers (native schema). */
  assetId: string;
  name: string;
  category: LibraryCategory;
  categoryLabel: string;
  tags: string[];
  family: string;
  /** Path relative to public/ (bundled local file). */
  file: string;
  thumb: string;
  width: number;
  height: number;
  bytes: number;
  thumbBytes: number;
  sha256: string;
  license: string;
  source: string;
  origin: string;
}

export interface LibraryCategoryDef {
  id: LibraryCategory | 'all';
  label: string;
}

export const LIBRARY_CATEGORIES: LibraryCategoryDef[] = [
  { id: 'all', label: '전체' },
  { id: 'photo', label: '사진' },
  { id: 'background', label: '배경' },
  { id: 'texture', label: '텍스처' },
  { id: 'pattern', label: '패턴' },
  { id: 'illustration', label: '일러스트' },
  { id: 'icon', label: '아이콘' },
  { id: 'chart', label: '차트' },
  { id: 'frame', label: '프레임' },
  { id: 'badge', label: '배지' },
  { id: 'decor', label: '편집 요소' },
];

const CATEGORY_ORDER: Record<LibraryCategory, number> = {
  photo: 0,
  background: 1,
  texture: 2,
  pattern: 3,
  illustration: 4,
  icon: 5,
  chart: 6,
  frame: 7,
  badge: 8,
  decor: 9,
};

const EXISTING = existingRaw as unknown as LibraryEntry[];
const GENERATED = Object.values(generatedRaw as unknown as Record<string, LibraryEntry>);
const REV07_PHOTOS = rev07PhotosRaw as unknown as LibraryEntry[];
const REV07_CHARTS = Object.values(rev07ChartsRaw as unknown as Record<string, LibraryEntry>);

export const LIBRARY: LibraryEntry[] = [...EXISTING, ...GENERATED, ...REV07_PHOTOS, ...REV07_CHARTS].sort(
  (a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] || a.key.localeCompare(b.key),
);

const BY_KEY = new Map(LIBRARY.map((e) => [e.key, e]));
const BY_ASSET_ID = new Map(LIBRARY.map((e) => [e.assetId, e]));

export function libraryEntryByKey(key: string): LibraryEntry | undefined {
  return BY_KEY.get(key);
}

export function libraryEntryByAssetId(assetId: string): LibraryEntry | undefined {
  return BY_ASSET_ID.get(assetId);
}

/** Absolute app URL for a bundled library file (respects Vite's relative base). */
export function libraryFileUrl(entry: Pick<LibraryEntry, 'file' | 'thumb'>, kind: 'file' | 'thumb' = 'file'): string {
  return `${import.meta.env.BASE_URL}${kind === 'thumb' ? entry.thumb : entry.file}`;
}

/** Category counts (for filter chips). */
export function libraryCategoryCounts(): Record<string, number> {
  const counts: Record<string, number> = { all: LIBRARY.length };
  for (const e of LIBRARY) counts[e.category] = (counts[e.category] ?? 0) + 1;
  return counts;
}

/**
 * Case-insensitive AND search over the Korean name, keywords/tags, category
 * label, asset key and source family. Optional category filter.
 */
export function searchLibrary(query: string, category: LibraryCategory | 'all' = 'all'): LibraryEntry[] {
  let pool = category === 'all' ? LIBRARY : LIBRARY.filter((e) => e.category === category);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return pool;
  return pool.filter((e) => {
    const haystack = [e.name, e.categoryLabel, e.key, e.family, ...e.tags].join(' ').toLowerCase();
    return terms.every((t) => haystack.includes(t));
  });
}
