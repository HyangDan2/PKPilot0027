import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BUNDLED_FONTS,
  FONT_CATALOG,
  FONT_FAMILIES,
  KOREAN_FONTS,
  LATIN_FONTS,
  fontStackFor,
  isKnownFontFamily,
} from '../../src/fonts/catalog';
import { FONT_KEYS, fontStack, parseDocument } from '../../src/domain/schema';

const REPO = path.resolve(__dirname, '../..');

function sampleDoc(family: string) {
  const now = '2026-12-26T00:00:00.000Z';
  const layer = {
    id: 'l1',
    type: 'text',
    name: '제목',
    text: '가나다 Aa',
    x: 40,
    y: 40,
    width: 800,
    height: 120,
    rotation: 0,
    opacity: 1,
    locked: false,
    visible: true,
    groupId: null,
    fontFamily: family,
    fontSize: 64,
    fontWeight: 700,
    color: '#111111',
    textAlign: 'left',
    lineHeight: 1.2,
    letterSpacing: 0,
  };
  return {
    schemaVersion: 1,
    id: 'doc_font',
    name: 'font test',
    createdAt: now,
    updatedAt: now,
    brandKitId: null,
    artboard: { width: 1080, height: 1080, background: '#FFFFFF' },
    layers: [layer],
  };
}

describe('REV04 → REV06 font catalog (data registry, lazy OFL families)', () => {
  it('REV06 hits the R1.1 font target: 120 bundled families — 39 Korean-capable + 81 Latin', () => {
    expect(BUNDLED_FONTS.length).toBe(120);
    expect(KOREAN_FONTS.length).toBe(39);
    expect(LATIN_FONTS.length).toBe(81);
    expect(BUNDLED_FONTS.length).toBeGreaterThanOrEqual(100);
    expect(KOREAN_FONTS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(FONT_CATALOG.map((f) => f.family)).size).toBe(FONT_CATALOG.length);
    // every bundled family is a distinct real family (no weight-duplication padding)
    expect(new Set(BUNDLED_FONTS.map((f) => f.id)).size).toBe(BUNDLED_FONTS.length);
    // Noto Sans KR was promoted from a legacy alias to a real bundled OFL family
    const noto = BUNDLED_FONTS.find((f) => f.family === 'Noto Sans KR');
    expect(noto).toBeTruthy();
    expect(noto!.files.length).toBeGreaterThan(0);
    expect(noto!.variable).toBe(true);
    // REV06 additions: all 12 new Korean families + 48 Latin families are bundled
    for (const family of ['Asta Sans', 'Cute Font', 'Diphylleia', 'Gasoek One', 'Grandiflora One', 'Moirai One', 'Orbit', 'Single Day', 'Stylish', 'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Spectral', 'EB Garamond', 'Bungee', 'Dancing Script', 'Space Mono']) {
      expect(BUNDLED_FONTS.some((f) => f.family === family), family).toBe(true);
    }
  });

  it('every bundled family has license + source + hashed local woff2 files that exist on disk', () => {
    for (const font of BUNDLED_FONTS) {
      expect(font.license, font.family).toBe('OFL-1.1');
      expect(font.source, font.family).toMatch(/^https:\/\//);
      expect(font.files.length, font.family).toBeGreaterThan(0);
      expect(font.weights.length, font.family).toBeGreaterThan(0);
      expect(['hangul+latin', 'latin']).toContain(font.subset);
      for (const file of font.files) {
        const abs = path.join(REPO, file.path);
        expect(fs.existsSync(abs), file.path).toBe(true);
        expect(fs.statSync(abs).size, file.path).toBeGreaterThan(5_000);
        expect(file.sha256, file.path).toMatch(/^[0-9a-f]{64}$/);
        expect(file.bytes).toBe(fs.statSync(abs).size);
      }
      const lic = path.join(REPO, font.licenseFile);
      expect(fs.existsSync(lic), font.licenseFile).toBe(true);
    }
  });

  it('every family resolves to a safe stack: the face first and bundled Korean fallback after it', () => {
    for (const font of BUNDLED_FONTS) {
      const stack = fontStackFor(font.family);
      expect(stack.startsWith(`"${font.fontFace}"`), font.family).toBe(true);
      expect(stack, font.family).toMatch(/Pretendard Variable|Noto Serif KR/);
      expect(stack, font.family).toMatch(/sans-serif|serif|monospace/);
    }
    expect(fontStack('Pretendard')).toContain('"Pretendard Variable"');
    expect(fontStack('Noto Sans KR')).toContain('"Pretendard Variable"');
    expect(fontStackFor('Unknown Font')).toBe(fontStackFor('Noto Sans KR'));
  });

  it('legacy keys stay valid in the document schema; unknown families are rejected', () => {
    for (const legacy of ['Noto Sans KR', 'Georgia', 'Arial', 'Pretendard', 'Noto Serif KR', 'Gowun Batang']) {
      expect(isKnownFontFamily(legacy), legacy).toBe(true);
      expect(FONT_KEYS).toContain(legacy);
    }
    expect(parseDocument(sampleDoc('Noto Serif KR')).layers[0]).toMatchObject({ fontFamily: 'Noto Serif KR' });
    expect(() => parseDocument(sampleDoc('Comic Sans'))).toThrow();
    for (const family of ['Nanum Myeongjo', 'IBM Plex Sans KR', 'Instrument Serif', 'Syne', 'Hahmlet']) {
      expect(isKnownFontFamily(family), family).toBe(true);
      expect(FONT_FAMILIES).toContain(family);
      expect(parseDocument(sampleDoc(family)).layers[0]).toMatchObject({ fontFamily: family });
    }
  });
});

describe('REV04–REV07 art catalog scale-up', () => {
  it('holds 77 original plates (21 photos + 3 REV07 photos + 12 R1.1 graphics + 40 REV04 plates + 1 REV05 blueprint) with files on disk', async () => {
    const { ART } = await import('../../src/templates/registry');
    const keys = Object.keys(ART);
    expect(keys.length).toBe(77);
    expect(new Set(Object.values(ART).map((a) => a.id)).size).toBe(77);
    expect(ART['arch-blueprint']).toMatchObject({ file: 'templates/art/gen-arch-blueprint.jpg', width: 1400, height: 1400 });
    expect(ART['rev07-soundbar']).toMatchObject({ file: 'assets/library/ph-tech-soundbar.webp', width: 1422, height: 800 });
    expect(ART['rev07-speaker-sphere']).toMatchObject({ file: 'assets/library/ph-tech-speaker-sphere.webp', width: 1067, height: 800 });
    expect(ART['rev07-interior-living']).toMatchObject({ file: 'assets/library/ph-interior-living.webp', width: 1200, height: 800 });
    for (const [key, a] of Object.entries(ART)) {
      const abs = path.join(REPO, 'public', a.file);
      expect(fs.existsSync(abs), `${key} ${a.file}`).toBe(true);
      expect(fs.statSync(abs).size).toBe(a.bytes);
      expect(Math.min(a.width, a.height)).toBeGreaterThanOrEqual(800);
      expect(Math.max(a.width, a.height)).toBeGreaterThanOrEqual(1000);
    }
  });
});
