import { describe, expect, it } from 'vitest';
import { createBrandKit, createDefaultBrandKit } from '../../src/domain/defaults';
import { createBlankDocument } from '../../src/domain/defaults';
import { addLayer, createImageSlotLayer } from '../../src/domain/documentOps';
import { buildPackage, packageToJson, parsePackageText, planPackageImport } from '../../src/domain/package';
import type { AssetRecord, ProjectRecord } from '../../src/domain/schema';

function asset(id: string, data = 'iVBORw0KGgo='): AssetRecord {
  return {
    id,
    name: `${id}.png`,
    mime: 'image/png',
    dataUrl: `data:image/png;base64,${data}`,
    width: 100,
    height: 80,
    size: 20,
    createdAt: new Date().toISOString(),
  };
}

function projectWithImage(assetId: string, brandKitId: string | null) {
  const doc = createBlankDocument({ name: '포트폴리오', width: 1080, height: 1080, withStarter: false, brandKitId });
  const slot = createImageSlotLayer(doc, { assetId });
  addLayer(doc, slot);
  return doc;
}

describe('portable design package', () => {
  it('embeds the project JSON, referenced assets and brand kit logo only', () => {
    const kit = createBrandKit({ name: 'K', logoAssetId: 'as_logo' });
    const otherKit = createBrandKit({ name: 'other' });
    const doc = projectWithImage('as_1', kit.id);
    const assets = {
      as_1: asset('as_1'),
      as_logo: asset('as_logo', 'AAAA'),
      as_unused: asset('as_unused', 'BBBB'),
    };
    const pkg = buildPackage(doc, [kit, otherKit], assets);
    expect(pkg.format).toBe('hd2lab.design-package');
    expect(pkg.version).toBe(1);
    expect(pkg.assets.map((a) => a.id).sort()).toEqual(['as_1', 'as_logo']);
    expect(pkg.brandKits.map((k) => k.id)).toEqual([kit.id]);
    expect(packageToJson(pkg)).not.toContain('sk-');
  });

  it('round-trips through JSON and rejects tampered packages', () => {
    const kit = createDefaultBrandKit();
    const doc = projectWithImage('as_1', kit.id);
    const pkg = buildPackage(doc, [kit], { as_1: asset('as_1') });
    const parsed = parsePackageText(packageToJson(pkg));
    expect(parsed.project.layers[0].type).toBe('image');

    expect(() => parsePackageText('{not json')).toThrow(/JSON/);
    const bad = JSON.parse(packageToJson(pkg));
    bad.assets[0].dataUrl = 'data:image/svg+xml;base64,PHN2Zz4=';
    expect(() => parsePackageText(JSON.stringify(bad))).toThrow();
    expect(() => parsePackageText(JSON.stringify({ ...bad, version: 2 }))).toThrow();
  });

  it('imports as a new project with remapped ids and leaves existing data alone', () => {
    const kit = createDefaultBrandKit();
    const doc = projectWithImage('as_1', kit.id);
    const pkg = buildPackage(doc, [kit], { as_1: asset('as_1', 'AAAA') });

    // conflicting asset id (different content) and brand kit id already present
    const existing = {
      projects: [{ id: doc.id, name: doc.name, doc, createdAt: doc.createdAt, updatedAt: doc.updatedAt } as ProjectRecord],
      assets: { as_1: asset('as_1', 'BBBB') },
      brandKits: [kit],
    };
    const plan = planPackageImport(pkg, existing);
    expect(plan.project.id).not.toBe(doc.id);
    expect(plan.project.id).not.toBe(existing.projects[0].id);
    expect(plan.assets).toHaveLength(1);
    const newAssetId = plan.assets[0].id;
    expect(newAssetId).not.toBe('as_1');
    const layer = plan.project.doc.layers[0];
    expect(layer.type).toBe('image');
    if (layer.type === 'image') expect(layer.assetId).toBe(newAssetId);
    expect(plan.brandKits[0].id).not.toBe(kit.id);
    expect(plan.project.doc.brandKitId).toBe(plan.brandKits[0].id);
    // existing records are untouched (plain objects were cloned)
    expect(existing.assets.as_1.dataUrl).toContain('BBBB');
  });

  it('reuses identical existing assets and keeps ids when no conflict exists', () => {
    const kit = createDefaultBrandKit();
    const doc = projectWithImage('as_1', kit.id);
    const pkg = buildPackage(doc, [kit], { as_1: asset('as_1', 'AAAA') });
    const same = planPackageImport(pkg, {
      projects: [],
      assets: { as_1: asset('as_1', 'AAAA') },
      brandKits: [],
    });
    expect(same.assets).toHaveLength(0);
    const layer = same.project.doc.layers[0];
    if (layer.type === 'image') expect(layer.assetId).toBe('as_1');
    expect(same.brandKits[0].id).toBe(kit.id);
  });
});
