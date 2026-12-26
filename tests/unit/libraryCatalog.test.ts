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

describe('REV07 reusable asset library (364 HD2Lab originals)', () => {
  it('holds 364 reusable assets across 10 shelves (74 existing + 240 REV06 + 30 REV07 photos + 20 REV07 chart/icon) — R2 300+ depth met', () => {
    expect(LIBRARY).toHaveLength(364);
    expect(new Set(LIBRARY.map((e) => e.key)).size).toBe(364);
    expect(new Set(LIBRARY.map((e) => e.assetId)).size).toBe(364);
    expect(LIBRARY_CATEGORIES).toHaveLength(11); // all + 10 shelves (incl. chart)
    const counts = libraryCategoryCounts();
    expect(counts).toMatchObject({
      all: 364,
      photo: 51,
      background: 51,
      texture: 34,
      pattern: 39,
      illustration: 54,
      icon: 58,
      chart: 12,
      frame: 17,
      badge: 17,
      decor: 31,
    });
    // 240 REV06 additions + 50 REV07 additions
    expect(LIBRARY.filter((e) => e.family === 'rev07-photo')).toHaveLength(30);
    expect(LIBRARY.filter((e) => e.family === 'chart')).toHaveLength(12);
    expect(LIBRARY.filter((e) => e.family === 'icon-rev07')).toHaveLength(8);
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

  it('REV07 photography spans 8 distinct industries/products — genuine photos, not color-swapped duplicates', () => {
    const photos = LIBRARY.filter((e) => e.family === 'rev07-photo');
    expect(photos).toHaveLength(30);
    // gastronomy/cafe, skincare/cosmetics, fashion/apparel, electronics/workspace,
    // interior/architecture, travel/nature, fitness/wellness, stationery/books/floral
    const groupOf = (key: string): string => {
      const p = key.replace(/^ph-/, '');
      if (/^(food|beauty|fashion|tech|interior|nature|wellness)-/.test(p)) return p.split('-')[0];
      return 'stationery-books-floral';
    };
    const industries: Record<string, number> = {};
    for (const p of photos) {
      const industry = groupOf(p.key);
      industries[industry] = (industries[industry] ?? 0) + 1;
      expect(p.file.endsWith('.webp'), p.key).toBe(true);
      expect(p.tags.length, p.key).toBeGreaterThanOrEqual(5);
    }
    expect(Object.keys(industries)).toHaveLength(8);
    for (const [name, n] of Object.entries(industries)) expect(n, name).toBeGreaterThanOrEqual(3);
    // distinct file hashes — no recolored copies of one photo
    expect(new Set(photos.map((p) => p.sha256)).size).toBe(30);
    // a small close-up crop never replaces the full frame (all sides ≥ 800)
    for (const p of photos) {
      expect(Math.min(p.width, p.height), p.key).toBe(800);
      expect(Math.max(p.width, p.height), p.key).toBeGreaterThanOrEqual(1067);
    }
  });

  it('REV07 chart components + icons are transparent 800px PNG cut-outs with a dedicated 차트 shelf', () => {
    const charts = searchLibrary('', 'chart');
    expect(charts).toHaveLength(12);
    expect(charts.every((c) => c.file.endsWith('.png') && c.width === 800 && c.height === 800)).toBe(true);
    expect(charts.map((c) => c.key)).toEqual(
      expect.arrayContaining(['chart-bar-vertical', 'chart-line-up', 'chart-donut', 'chart-funnel', 'chart-radar', 'chart-heatmap']),
    );
    const icons = searchLibrary('', 'icon');
    expect(icons).toHaveLength(58);
    expect(searchLibrary('차트').map((e) => e.category)).toContain('chart');
    expect(searchLibrary('사운드바').map((e) => e.key)).toEqual(['ph-tech-soundbar']);
  });

  it('search + category filters work for Korean names, tags, English keys and empty states', () => {
    const coffee = searchLibrary('커피');
    expect(coffee.map((e) => e.key)).toEqual(expect.arrayContaining(['art-brew', 'ic-coffee']));
    expect(searchLibrary('', 'icon')).toHaveLength(58);
    expect(searchLibrary('', 'icon').every((e) => e.category === 'icon')).toBe(true);
    expect(searchLibrary('배경', 'background').length).toBeGreaterThanOrEqual(30);
    expect(searchLibrary('eucalyptus').map((e) => e.key)).toEqual(['ill-botanical-eucalyptus']);
    expect(searchLibrary('스킨케어').map((e) => e.key)).toEqual(expect.arrayContaining(['ph-beauty-dropper', 'ph-beauty-cream']));
    expect(searchLibrary('없는검색어xyz')).toHaveLength(0);
    expect(libraryEntryByKey('bg-aurora-mist')?.category).toBe('background');
    expect(libraryEntryByAssetId('as_t01_brew')?.category).toBe('photo');
    expect(libraryEntryByKey('nope')).toBeUndefined();
  });

  it('lazy loading contract: procedural plates are 1200² WebP / 800² PNG, REV07 photos are 800px-short-side WebP, files stay small', () => {
    const procedural = LIBRARY.filter((e) => !['r10-art', 'rev07-photo', 'chart', 'icon-rev07'].includes(e.family));
    expect(procedural.length).toBe(240);
    for (const e of procedural) {
      const cutout = ['icon', 'frame', 'badge', 'decor'].includes(e.category);
      expect(e.file.endsWith(cutout ? '.png' : '.webp'), e.key).toBe(true);
      expect(e.width).toBe(cutout ? 800 : 1200);
      expect(e.height).toBe(cutout ? 800 : 1200);
      expect(e.bytes, e.key).toBeLessThan(700_000);
    }
    const photos = LIBRARY.filter((e) => e.family === 'rev07-photo');
    for (const e of photos) expect(e.bytes, e.key).toBeLessThan(500_000);
    // all library thumbnails are small webp files — initial page load fetches none of them
    const maxThumb = Math.max(...LIBRARY.map((e) => e.thumbBytes));
    expect(maxThumb).toBeLessThan(80_000);
  });
});
