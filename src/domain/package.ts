import { uid, nowIso } from './ids';
import { syncActivePage } from './pages';
import { parsePackage } from './schema';
import {
  APP_NAME,
  PACKAGE_FORMAT,
  PACKAGE_VERSION,
  type AssetRecord,
  type BrandKit,
  type DesignDocument,
  type DesignPackage,
  type ProjectRecord,
} from './schema';

/** Assets referenced by every page of the document and the included brand kit logo. */
export function referencedAssetIds(doc: DesignDocument, kits: BrandKit[]): string[] {
  const ids = new Set<string>();
  const pages = doc.pages?.length ? doc.pages : [{ layers: doc.layers }];
  pages.forEach((page, index) => {
    // the active page mirror (doc.layers) may be ahead of pages[activePageIndex]
    const layers = doc.pages?.length && index === doc.activePageIndex ? doc.layers : page.layers;
    for (const layer of layers) {
      if (layer.type === 'image' && layer.assetId) ids.add(layer.assetId);
    }
  });
  for (const kit of kits) {
    if (kit.logoAssetId) ids.add(kit.logoAssetId);
  }
  return [...ids];
}

export function buildPackage(
  doc: DesignDocument,
  brandKits: BrandKit[],
  assets: Record<string, AssetRecord>,
): DesignPackage {
  const project = structuredClone(doc);
  syncActivePage(project);
  const includedKits = brandKits.filter((k) => k.id === project.brandKitId);
  const assetIds = referencedAssetIds(project, includedKits);
  const includedAssets = assetIds.map((id) => assets[id]).filter((a): a is AssetRecord => Boolean(a));
  const pkg: DesignPackage = {
    format: PACKAGE_FORMAT,
    version: PACKAGE_VERSION,
    exportedAt: nowIso(),
    app: APP_NAME,
    project,
    brandKits: includedKits,
    assets: includedAssets,
  };
  return parsePackage(structuredClone(pkg));
}

export function packageToJson(pkg: DesignPackage): string {
  return JSON.stringify(pkg, null, 2);
}

/** Parse + validate a package file text. Throws a readable error when invalid. */
export function parsePackageText(text: string): DesignPackage {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('패키지 파일이 올바른 JSON이 아닙니다.');
  }
  return parsePackage(raw);
}

export interface ImportPlan {
  project: ProjectRecord;
  brandKits: BrandKit[];
  assets: AssetRecord[];
}

/**
 * Compute the records to write for an imported package without touching
 * stored data. Always issues a new project id (never overwrites an existing
 * project); conflicting asset/brand-kit ids get fresh ids and every reference
 * is remapped so the imported design is self-consistent.
 */
export function planPackageImport(
  pkg: DesignPackage,
  existing: { projects: ProjectRecord[]; assets: Record<string, AssetRecord>; brandKits: BrandKit[] },
): ImportPlan {
  const assetIdMap = new Map<string, string>();
  const assets: AssetRecord[] = [];
  for (const asset of pkg.assets) {
    const existingAsset = existing.assets[asset.id];
    if (existingAsset && existingAsset.dataUrl === asset.dataUrl) {
      assetIdMap.set(asset.id, asset.id);
      continue;
    }
    const nextId = existingAsset ? uid('as') : asset.id;
    assetIdMap.set(asset.id, nextId);
    assets.push({ ...asset, id: nextId });
  }

  const kitIdMap = new Map<string, string>();
  const brandKits: BrandKit[] = [];
  for (const kit of pkg.brandKits) {
    const existingKit = existing.brandKits.find((k) => k.id === kit.id);
    const nextId = existingKit ? uid('bk') : kit.id;
    kitIdMap.set(kit.id, nextId);
    brandKits.push({
      ...kit,
      id: nextId,
      logoAssetId: kit.logoAssetId ? (assetIdMap.get(kit.logoAssetId) ?? kit.logoAssetId) : null,
    });
  }

  const doc: DesignDocument = structuredClone(pkg.project);
  const now = nowIso();
  doc.id = uid('proj');
  doc.createdAt = now;
  doc.updatedAt = now;
  doc.brandKitId = doc.brandKitId ? (kitIdMap.get(doc.brandKitId) ?? null) : null;
  let renamed = false;
  for (const page of doc.pages) {
    for (const layer of page.layers) {
      if (layer.type === 'image' && layer.assetId) {
        const mapped = assetIdMap.get(layer.assetId);
        if (mapped) layer.assetId = mapped;
        else if (!existing.assets[layer.assetId]) {
          layer.assetId = null;
          renamed = true;
        }
      }
    }
  }
  const active = doc.pages[doc.activePageIndex] ?? doc.pages[0];
  doc.artboard = structuredClone(active.artboard);
  doc.layers = structuredClone(active.layers);
  if (renamed) {
    // A referenced asset was missing from the package: keep the slot, make the
    // loss visible instead of silently pointing at nothing.
    doc.name = `${doc.name} (자산 일부 누락)`.slice(0, 120);
  }

  const project: ProjectRecord = {
    id: doc.id,
    name: doc.name,
    doc,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
  return { project, brandKits, assets };
}
