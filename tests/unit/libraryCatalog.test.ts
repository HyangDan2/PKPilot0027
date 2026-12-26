import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LIBRARY,
  LIBRARY_CATEGORIES,
  libraryCategoryCounts,
  libraryEntryByAssetId,
  libraryEntryByKey,
  searchLibrary,
} from '../../src/library';

const REPO = path.resolve(__dirname, '../..');

describe('REV06 reusable asset library (314 HD2Lab originals)', () => {
  it('holds 314 reusable assets across 9 shelves (74 existing + 240 new) — R1.1 300+ target met', () => {
    expect(LIBRARY).toHaveLength(314);
    expect(new Set(LIBRARY.map((e) => e.key)).size).toBe(314);
    expect(new Set(LIBRARY.map((e) => e.assetId)).size).toBe(314);
    expect(LIBRARY_CATEGORIES).toHaveLength(10); // all + 9 shelves
    const counts = libraryCategoryCounts();
    expect(counts).toMatchObject({
      all: 314,
      photo: 21,
      background: 51,
      texture: 34,
      pattern: 39,
      illustration: 54,
      icon: 50,
      frame: 17,
      badge: 17,
      decor: 31,
    });
    // 240 REV06 additions alone
    expect(LIBRARY.filter((e) => e.family !== 'r10-art')).toHaveLength(240);
  });

  it('every asset is bundled locally with matching bytes + SHA-256, a thumbnail, CC0-1.0 license and source record', () => {
    for (const entry of LIBRARY) {
      expect(entry.key, entry.key).toMatch(/^[a-z0-9-]+$/);
      expect(entry.assetId, entry.key).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
      expect(['assets/library/', 'templates/art/'].some((p) => entry.file.startsWith(p)), entry.file).toBe(true);
      expect(entry.file, entry.key).not.toMatch(/^https?:/);
      const abs = path.join(REPO, 'public', entry.file);
      expect(fs.existsSync(abs), entry.file).toBe(true);
      const buf = fs.readFileSync(abs);
      expect(buf.length, entry.key).toBe(entry.bytes);
      expect(crypto.createHash('sha256').update(buf).digest('hex'), entry.key).toBe(entry.sha256);
      const thumb = path.join(REPO, 'public', entry.thumb);
      expect(fs.existsSync(thumb), entry.thumb).toBe(true);
      expect(fs.statSync(thumb).size, entry.thumb).toBeGreaterThan(300);
      expect(entry.width).toBeGreaterThanOrEqual(800);
      expect(entry.height).toBeGreaterThanOrEqual(800);
      expect(entry.license, entry.key).toBe('CC0-1.0');
      expect(entry.source, entry.key).toMatch(/HD2Lab original/);
      expect(entry.tags.length, entry.key).toBeGreaterThanOrEqual(2);
      expect(entry.name.trim().length, entry.key).toBeGreaterThan(0);
    }
  });

  it('search + category filters work for Korean names, tags, English keys and empty states', () => {
    const coffee = searchLibrary('커피');
    expect(coffee.map((e) => e.key)).toEqual(expect.arrayContaining(['art-brew', 'ic-coffee']));
    expect(searchLibrary('', 'icon')).toHaveLength(50);
    expect(searchLibrary('', 'icon').every((e) => e.category === 'icon')).toBe(true);
    expect(searchLibrary('배경', 'background').length).toBeGreaterThanOrEqual(30);
    expect(searchLibrary('eucalyptus').map((e) => e.key)).toEqual(['ill-botanical-eucalyptus']);
    expect(searchLibrary('없는검색어xyz')).toHaveLength(0);
    expect(libraryEntryByKey('bg-aurora-mist')?.category).toBe('background');
    expect(libraryEntryByAssetId('as_t01_brew')?.category).toBe('photo');
    expect(libraryEntryByKey('nope')).toBeUndefined();
  });

  it('lazy loading contract: generated plates are 1200² WebP (opaque) or 800² transparent PNG (cut-outs), small per-file size', () => {
    const generated = LIBRARY.filter((e) => e.family !== 'r10-art');
    for (const e of generated) {
      const cutout = ['icon', 'frame', 'badge', 'decor'].includes(e.category);
      expect(e.file.endsWith(cutout ? '.png' : '.webp'), e.key).toBe(true);
      expect(e.width).toBe(cutout ? 800 : 1200);
      expect(e.height).toBe(cutout ? 800 : 1200);
      expect(e.bytes, e.key).toBeLessThan(700_000);
    }
    // all library thumbnails are small webp files — initial page load fetches none of them
    const maxThumb = Math.max(...LIBRARY.map((e) => e.thumbBytes));
    expect(maxThumb).toBeLessThan(80_000);
  });
});
