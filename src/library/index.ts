import existingRaw from './existing.json';
import generatedRaw from './generated.json';

/**
 * REV06 — reusable asset library catalog (314 HD2Lab original assets).
 *
 * 74 existing R1.0–REV05 plates (photos / backgrounds / textures / patterns /
 * illustrations / frames / badges / decor) + 240 REV06 original plates drawn
 * with the Canvas 2D API (tools/assets/gen-rev06-library.mjs):
 * 32 backgrounds, 26 textures, 30 patterns, 40 illustrations, 50 icons,
 * 16 frames, 16 badges and 30 editable decor elements.
 *
 * Every entry is bundled locally under public/ — nothing is fetched from a
 * CDN. Files are loaded lazily only when a thumbnail scrolls into view or the
 * asset is placed on the canvas. Licenses: HD2Lab original, CC0-1.0 dedication
 * (docs/EXAMPLE_ASSETS.md §9, THIRD_PARTY_NOTICES.md).
 */

export type LibraryCategory =
  | 'photo'
  | 'background'
  | 'texture'
  | 'pattern'
  | 'illustration'
  | 'icon'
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
  frame: 6,
  badge: 7,
  decor: 8,
};

const EXISTING = existingRaw as unknown as LibraryEntry[];
const GENERATED = Object.values(generatedRaw as unknown as Record<string, LibraryEntry>);

export const LIBRARY: LibraryEntry[] = [...EXISTING, ...GENERATED].sort(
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
