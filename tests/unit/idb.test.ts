import { beforeEach, describe, expect, it } from 'vitest';
import { createBlankDocument, createDefaultBrandKit } from '../../src/domain/defaults';
import { createImageSlotLayer, addLayer } from '../../src/domain/documentOps';
import { buildPackage, planPackageImport } from '../../src/domain/package';
import {
  closeDb,
  deleteProjectRecord,
  getKv,
  loadWorkspace,
  persistProjectBundle,
  putBrandKitRecord,
  putProject,
  setKv,
  writeImportPlan,
} from '../../src/db/idb';
import type { AssetRecord, ProjectRecord } from '../../src/domain/schema';

function resetDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase('hd2-design-studio');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => resolve();
  });
}

beforeEach(async () => {
  await closeDb();
  await resetDatabase();
});

function rec(name = '프로젝트'): ProjectRecord {
  const doc = createBlankDocument({ name, width: 1080, height: 1080 });
  return { id: doc.id, name: doc.name, doc, createdAt: doc.createdAt, updatedAt: doc.updatedAt };
}

const asset: AssetRecord = {
  id: 'as_1',
  name: 'a.png',
  mime: 'image/png',
  dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
  width: 10,
  height: 10,
  size: 10,
  createdAt: new Date().toISOString(),
};

describe('IndexedDB workspace store', () => {
  it('persists and reloads projects, assets, brand kits and kv', async () => {
    const p = rec('첫 번째');
    await putProject(p);
    const kit = createDefaultBrandKit();
    await putBrandKitRecord(kit);
    await persistProjectBundle(p, { assets: [asset] });
    await setKv('lastProjectId', p.id);
    const snap = await loadWorkspace();
    expect(snap.projects.map((x) => x.id)).toEqual([p.id]);
    expect(snap.assets.map((x) => x.id)).toEqual(['as_1']);
    expect(snap.brandKits.map((x) => x.id)).toEqual([kit.id]);
    expect(snap.kv.lastProjectId).toBe(p.id);
    expect(await getKv('missing', 'fallback')).toBe('fallback');
    await deleteProjectRecord(p.id);
    expect((await loadWorkspace()).projects).toHaveLength(0);
  });

  it('writes an import plan atomically across stores', async () => {
    const existing = rec('기존');
    await putProject(existing);
    const doc = createBlankDocument({ name: '가져온 디자인', width: 1080, height: 1080, withStarter: false });
    addLayer(doc, createImageSlotLayer(doc, { assetId: 'as_1' }));
    const pkg = buildPackage(doc, [], { as_1: asset });
    const plan = planPackageImport(pkg, { projects: [existing], assets: {}, brandKits: [] });
    await writeImportPlan(plan);
    const snap = await loadWorkspace();
    expect(snap.projects.map((x) => x.name).sort()).toEqual(['가져온 디자인', '기존']);
    expect(snap.assets).toHaveLength(1);
  });

  it('keeps previously stored data when a write fails', async () => {
    const original = rec('원본');
    await putProject(original);
    // Force the transaction to fail mid-flight with an invalid record (keyPath id missing).
    const brokenPlan = {
      project: { ...rec('망가진') } as unknown as ProjectRecord,
      brandKits: [],
      assets: [],
    };
    delete (brokenPlan.project as unknown as Record<string, unknown>).id;
    await expect(writeImportPlan(brokenPlan)).rejects.toBeTruthy();
    const snap = await loadWorkspace();
    expect(snap.projects.map((x) => x.name)).toEqual(['원본']);
  });
});
