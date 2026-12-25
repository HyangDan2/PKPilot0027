import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DB_NAME, type AssetRecord, type BrandKit, type ProjectRecord } from '../domain/schema';
import type { ImportPlan } from '../domain/package';

interface StudioDB extends DBSchema {
  projects: { key: string; value: ProjectRecord };
  assets: { key: string; value: AssetRecord };
  brandKits: { key: string; value: BrandKit };
  kv: { key: string; value: { key: string; value: unknown } };
}

let dbPromise: Promise<IDBPDatabase<StudioDB>> | null = null;

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}

export function getDb(): Promise<IDBPDatabase<StudioDB>> {
  if (!dbPromise) {
    dbPromise = openDB<StudioDB>(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('brandKits')) db.createObjectStore('brandKits', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'key' });
      },
      blocking() {
        // Another tab requested an upgrade: release this connection.
        void dbPromise?.then((db) => db.close());
        dbPromise = null;
      },
      terminated() {
        dbPromise = null;
      },
    });
  }
  return dbPromise;
}

/** Test helper: close the cached connection so a fresh fake-indexeddb can be opened. */
export async function closeDb(): Promise<void> {
  if (!dbPromise) return;
  try {
    const db = await dbPromise;
    db.close();
  } catch {
    /* ignore */
  }
  dbPromise = null;
}

export interface WorkspaceSnapshot {
  projects: ProjectRecord[];
  assets: AssetRecord[];
  brandKits: BrandKit[];
  kv: Record<string, unknown>;
}

export async function loadWorkspace(): Promise<WorkspaceSnapshot> {
  const db = await getDb();
  const [projects, assets, brandKits, kvRows] = await Promise.all([
    db.getAll('projects'),
    db.getAll('assets'),
    db.getAll('brandKits'),
    db.getAll('kv'),
  ]);
  const kv: Record<string, unknown> = {};
  for (const row of kvRows) kv[row.key] = row.value;
  projects.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return { projects, assets, brandKits, kv };
}

export async function putProject(record: ProjectRecord): Promise<void> {
  const db = await getDb();
  await db.put('projects', record);
}

export async function deleteProjectRecord(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('projects', id);
}

export async function putAssetRecord(asset: AssetRecord): Promise<void> {
  const db = await getDb();
  await db.put('assets', asset);
}

export async function deleteAssetRecord(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('assets', id);
}

export async function putBrandKitRecord(kit: BrandKit): Promise<void> {
  const db = await getDb();
  await db.put('brandKits', kit);
}

export async function deleteBrandKitRecord(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('brandKits', id);
}

export async function getKv<T>(key: string, fallback: T): Promise<T> {
  const db = await getDb();
  const row = await db.get('kv', key);
  return (row ? (row.value as T) : fallback);
}

export async function setKv(key: string, value: unknown): Promise<void> {
  const db = await getDb();
  await db.put('kv', { key, value });
}

export async function deleteKv(key: string): Promise<void> {
  const db = await getDb();
  await db.delete('kv', key);
}

/**
 * Write an imported package atomically across projects/assets/brandKits.
 * If any put fails the transaction aborts, so previously stored data stays intact.
 */
export async function writeImportPlan(plan: ImportPlan): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['projects', 'assets', 'brandKits'], 'readwrite');
  try {
    for (const asset of plan.assets) await tx.objectStore('assets').put(asset);
    for (const kit of plan.brandKits) await tx.objectStore('brandKits').put(kit);
    await tx.objectStore('projects').put(plan.project);
    await tx.done;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      /* already aborted */
    }
    // The aborted transaction's done promise also rejects; consume it so it
    // never surfaces as an unhandled rejection.
    await tx.done.catch(() => undefined);
    throw error;
  }
}

/** Save a project together with newly added brand kits/assets in one transaction. */
export async function persistProjectBundle(
  project: ProjectRecord,
  extra: { assets?: AssetRecord[]; brandKits?: BrandKit[] },
): Promise<void> {
  const db = await getDb();
  const stores: Array<'projects' | 'assets' | 'brandKits'> = ['projects'];
  if (extra.assets?.length) stores.push('assets');
  if (extra.brandKits?.length) stores.push('brandKits');
  const tx = db.transaction(stores, 'readwrite');
  for (const a of extra.assets ?? []) await tx.objectStore('assets').put(a);
  for (const k of extra.brandKits ?? []) await tx.objectStore('brandKits').put(k);
  await tx.objectStore('projects').put(project);
  await tx.done;
}
