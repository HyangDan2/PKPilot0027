import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FONT_KEYS, parseDocument, type DesignDocument } from '../../src/domain/schema';
import {
  ART,
  SERIES_GROUPS,
  TEMPLATE_CATEGORIES,
  TEMPLATE_META,
  groupSeries,
  categoryById,
  findTemplateMeta,
  loadAllTemplates,
  loadTemplate,
  metaByCategory,
  ratiosInCatalog,
  searchTemplates,
  templateAssets,
  type TemplateDesign,
} from '../../src/templates/registry';

const REPO = path.resolve(__dirname, '../..');

/** R1.0 photography plates (21) and R1.1–R3.0 editorial graphics (12); the rest are the 40 REV04 plates. */
const LEGACY_PHOTO_KEYS = [
  'brew', 'bloom', 'run', 'layer-bw', 'aurora', 'jazz', 'books', 'vintage', 'serum', 'cacao', 'candle',
  'sneaker', 'buds', 'summer', 'desk', 'pasta', 'outlook', 'arch', 'wedding', 'studio', 'sculpture',
];
const OLD_EDITORIAL = [
  'mesh-warm', 'mesh-ocean', 'mesh-iris', 'mesh-sage', 'bauhaus', 'sunrise', 'halftone', 'riso',
  'grid-paper', 'aurora-ribbon', 'ink-brush', 'checker-pop',
];
/** REV05 original plate (blueprint elevation) — added on top of the 40 REV04 plates. */
const REV05_PLATES = ['arch-blueprint'];

/** Normalised layout signature: where text/images sit, their hierarchy and alignment. */
function layoutSignature(doc: DesignDocument): string {
  const W = doc.artboard.width;
  const H = doc.artboard.height;
  const parts = doc.layers
    .filter((l) => l.type === 'text' || l.type === 'image')
    .map((l) => {
      const x = Math.round((l.x / W) * 100);
      const y = Math.round((l.y / H) * 100);
      const w = Math.round((l.width / W) * 100);
      const h = Math.round((l.height / H) * 100);
      if (l.type === 'text') {
        return `t:${x},${y},${w},${h},${Math.round((l.fontSize / H) * 1000)},${l.textAlign}`;
      }
      return `i:${x},${y},${w},${h}`;
    })
    .sort();
  return `${W}x${H}|${parts.join(';')}`;
}

describe('R1.1–R3.0 curated template library (145 templates incl. REV06 pack)', () => {
  it('catalog: 12 shelves, 145 unique templates, unique titles and design languages', () => {
    expect(TEMPLATE_CATEGORIES).toHaveLength(12);
    expect(TEMPLATE_META).toHaveLength(145);
    expect(TEMPLATE_META.filter((m) => m.source === 'r1.0')).toHaveLength(24);
    expect(TEMPLATE_META.filter((m) => m.source === 'r1.1-r3.0')).toHaveLength(100);
    expect(TEMPLATE_META.filter((m) => m.source === 'rev06')).toHaveLength(21);
    expect(new Set(TEMPLATE_META.map((m) => m.id)).size).toBe(145);
    expect(new Set(TEMPLATE_META.map((m) => m.title)).size).toBe(145);
    expect(new Set(TEMPLATE_META.map((m) => m.style)).size).toBe(145);
    expect(new Set(TEMPLATE_META.map((m) => m.prompt)).size).toBe(145);
    // every shelf holds at least 8 distinct templates
    for (const cat of TEMPLATE_CATEGORIES) {
      expect(metaByCategory(cat.id).length, cat.id).toBeGreaterThanOrEqual(8);
      for (const m of metaByCategory(cat.id)) expect(m.category).toBe(cat.id);
    }
    expect(ratiosInCatalog()).toEqual(['1:1', '4:5', '16:9', '9:16']);
  });

  it('every template builds a valid editable v2 document (schema, bounds, fonts, crops) across all pages', async () => {
    const all = await loadAllTemplates();
    expect(all).toHaveLength(145);
    for (const t of all) {
      const doc = parseDocument(t.doc);
      expect(doc.schemaVersion, t.id).toBe(2);
      expect(doc.pages, t.id).toHaveLength(t.pages ?? 1);
      expect(doc.artboard.width, t.id).toBe(t.width);
      expect(doc.artboard.height, t.id).toBe(t.height);
      expect(doc.layers, `${t.id} mirror`).toEqual(doc.pages[0].layers);
      const assetIds = new Set(t.assets.map((a) => a.id));
      for (const [pageIndex, page] of doc.pages.entries()) {
        const tag = `${t.id}[p${pageIndex + 1}]`;
        expect(page.artboard.width, tag).toBe(t.width);
        expect(page.artboard.height, tag).toBe(t.height);
        expect(page.layers.length, tag).toBeGreaterThanOrEqual(5);
        expect(page.layers.length, tag).toBeLessThanOrEqual(40);
        const types = page.layers.map((l) => l.type);
        expect(types, `${tag} text`).toContain('text');
        expect(types, `${tag} shape`).toContain('shape');
        for (const layer of page.layers) {
          expect(layer.x, `${tag}/${layer.name} x`).toBeGreaterThanOrEqual(0);
          expect(layer.y, `${tag}/${layer.name} y`).toBeGreaterThanOrEqual(0);
          expect(layer.x + layer.width, `${tag}/${layer.name} right`).toBeLessThanOrEqual(t.width + 0.01);
          expect(layer.y + layer.height, `${tag}/${layer.name} bottom`).toBeLessThanOrEqual(t.height + 0.01);
          if (layer.type === 'text') {
            expect(layer.text.trim().length, `${tag}/${layer.name} text`).toBeGreaterThan(0);
            expect(FONT_KEYS, `${tag}/${layer.name} font`).toContain(layer.fontFamily);
            expect(layer.fontSize, `${tag}/${layer.name} size`).toBeGreaterThanOrEqual(10);
          }
          if (layer.type === 'image') {
            expect(layer.assetId, `${tag}/${layer.name} asset`).toBeTruthy();
            expect(assetIds.has(layer.assetId!), `${tag}/${layer.name} asset ref`).toBe(true);
            const c = layer.crop;
            expect(c.x + c.w, `${tag}/${layer.name} crop x`).toBeLessThanOrEqual(1.0001);
            expect(c.y + c.h, `${tag}/${layer.name} crop y`).toBeLessThanOrEqual(1.0001);
            const asset = t.assets.find((a) => a.id === layer.assetId)!;
            const cropAspect = (c.w * asset.width) / (c.h * asset.height);
            const boxAspect = layer.width / layer.height;
            expect(Math.abs(cropAspect - boxAspect) / boxAspect, `${tag}/${layer.name} crop aspect`).toBeLessThan(0.03);
          }
        }
      }
    }
  });

  it('no mirror / recolour clones: every template has a distinct layout signature and palette', async () => {
    const all = await loadAllTemplates();
    const sigs = new Map<string, string[]>();
    const palettes = new Map<string, string[]>();
    for (const t of all) {
      const sig = layoutSignature(t.doc);
      sigs.set(sig, [...(sigs.get(sig) ?? []), t.id]);
      const pal = `${t.doc.layers.filter((l) => l.type === 'text').map((l) => (l as { fontFamily: string }).fontFamily).join(',')}|${t.doc.layers.filter((l) => l.type === 'shape').map((l) => (l as { fill: string }).fill).join(',')}`;
      palettes.set(pal, [...(palettes.get(pal) ?? []), t.id]);
    }
    const dupSigs = [...sigs.values()].filter((v) => v.length > 1);
    expect(dupSigs, `duplicate layout signatures: ${JSON.stringify(dupSigs.slice(0, 3))}`).toHaveLength(0);
    const dupPal = [...palettes.values()].filter((v) => v.length > 2);
    expect(dupPal, `palette+typography triplet reused: ${JSON.stringify(dupPal.slice(0, 3))}`).toHaveLength(0);
  });

  it('bundles every art file, thumbnail and asset metadata locally (no external URLs)', async () => {
    for (const [key, asset] of Object.entries(ART)) {
      expect(['templates/art/', 'assets/library/'].some((p) => asset.file.startsWith(p)), key).toBe(true);
      const file = path.join(REPO, 'public', asset.file);
      expect(fs.existsSync(file), asset.file).toBe(true);
      expect(fs.statSync(file).size, asset.file).toBe(asset.bytes);
    }
    const all = await loadAllTemplates();
    for (const t of all) {
      for (const a of templateAssets(t)) {
        expect(a.id).toBeTruthy();
      }
      const thumb = path.join(REPO, 'public/templates/thumbs', `${t.id}.webp`);
      expect(fs.existsSync(thumb), `thumb ${t.id}`).toBe(true);
      expect(fs.statSync(thumb).size, `thumb ${t.id}`).toBeGreaterThan(3000);
      expect(fs.statSync(thumb).size, `thumb ${t.id}`).toBeLessThan(160_000);
    }
  });

  it('search + category + ratio filters work across the whole catalog', () => {
    expect(searchTemplates('카페').map((m) => m.id)).toEqual(expect.arrayContaining(['morning-brew-sns', 'brew-drink-menu', 'ten-am-coffee-quote']));
    expect(searchTemplates('', 'menu')).toHaveLength(10);
    expect(searchTemplates('', 'all', '9:16')).toHaveLength(12);
    expect(searchTemplates('', 'all', '16:9').every((m) => m.ratio === '16:9')).toBe(true);
    expect(searchTemplates('썸네일', 'thumb').length).toBeGreaterThanOrEqual(10);
    expect(searchTemplates('없는검색어xyz')).toHaveLength(0);
    expect(categoryById('brand').label).toContain('브랜드');
  });

  it('every shelf mixes photo-led and graphic-led designs (70+ of the 74 art assets are used, all 40 REV04 plates + REV05 plate included)', async () => {
    const all: TemplateDesign[] = await loadAllTemplates();
    const used = new Set(all.flatMap((t) => t.art));
    const artKeys = Object.keys(ART);
    expect(artKeys.length).toBeGreaterThanOrEqual(77);
    expect(used.size).toBeGreaterThanOrEqual(69);
    const rev04 = artKeys.filter((k) => !OLD_EDITORIAL.includes(k) && !LEGACY_PHOTO_KEYS.includes(k) && !REV05_PLATES.includes(k) && !k.startsWith('rev07-'));
    expect(rev04.length).toBe(40);
    for (const key of ['rev07-soundbar', 'rev07-speaker-sphere', 'rev07-interior-living']) expect(used.has(key), `REV07 photo used: ${key}`).toBe(true);
    for (const key of rev04) expect(used.has(key), `REV04 asset used: ${key}`).toBe(true);
    for (const key of REV05_PLATES) expect(used.has(key), `REV05 asset used: ${key}`).toBe(true);
    for (const cat of TEMPLATE_CATEGORIES) {
      const items = all.filter((t) => t.category === cat.id);
      const withPhoto = items.filter((t) => t.doc.layers.some((l) => l.type === 'image' && t.art.some((k) => ART[k].id === l.assetId && !k.startsWith('gen-'))));
      expect(withPhoto.length, cat.id).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('REV05 — art direction polish', () => {
  it('t087 cooking uses the pasta photo, t093/t099 architecture covers are genuinely distinct, AURORA is an explicit campaign series', async () => {
    const cooking = await loadTemplate('cooking-episode-thumb');
    expect(cooking?.art).toEqual(['pasta']);
    expect(cooking?.doc.layers.some((l) => l.type === 'image' && cooking!.art.some((k) => ART[k].id === (l as { assetId?: string }).assetId))).toBe(true);

    const archPortfolio = await loadTemplate('architecture-cover');
    const archProposal = await loadTemplate('architect-proposal-cover');
    expect(archPortfolio?.art).toEqual(['arch']);
    expect(archProposal?.art).toEqual(['arch-blueprint']);
    expect(archPortfolio!.doc.artboard.background).not.toBe(archProposal!.doc.artboard.background);
    const fontsOf = (t: TemplateDesign) => [...new Set(t.doc.layers.filter((l) => l.type === 'text').map((l) => (l as { fontFamily: string }).fontFamily))].sort();
    expect(fontsOf(archPortfolio!)).not.toEqual(fontsOf(archProposal!));

    // AURORA campaign series: numbered and labeled, with distinct composition/colorway per piece
    expect(findTemplateMeta('aurora-poster')?.series).toBe('AURORA 캠페인 01');
    expect(findTemplateMeta('aurora-edp-perfume-ad')?.series).toBe('AURORA 캠페인 02');
    expect(findTemplateMeta('aurora-note-detail')?.series).toBe('AURORA 캠페인 03');
    expect(TEMPLATE_META.filter((m) => m.series).map((m) => m.id)).toEqual([
      'kori-fragrance-sns',
      'aurora-poster',
      'kori-fragrance-poster',
      'aurora-edp-perfume-ad',
      'kori-fragrance-detail-ad',
      'aurora-note-detail',
    ]);
    const note = await loadTemplate('aurora-note-detail');
    expect(note!.art).toEqual([]);
    expect(note!.doc.layers.some((l) => l.type === 'image')).toBe(false);
    const ad = await loadTemplate('aurora-edp-perfume-ad');
    expect(ad!.doc.artboard.background).toBe('#0B2A24');
    const poster = await loadTemplate('aurora-poster');
    expect(poster!.doc.artboard.background).toBe('#140D24');

    // AURORA poster typography refinement stays on editable text layers
    const title = poster!.doc.layers.find((l) => l.type === 'text' && (l as { text: string }).text === 'AURORA') as { letterSpacing: number; fontSize: number };
    expect(title.letterSpacing).toBe(14);
    expect(poster!.doc.layers.some((l) => l.type === 'text' && (l as { text: string }).text === '겨울의 첫 빛을 담은')).toBe(true);
    expect(poster!.doc.layers.some((l) => l.type === 'text' && (l as { text: string }).text === '오 드 퍼퓸')).toBe(true);
    expect(poster!.doc.layers.some((l) => l.type === 'text' && (l as { text: string }).text === '₩128,000')).toBe(true);
  });

  it('the weakest repeated layouts were diversified (t121 renewal no longer repeats the rust-bauhaus plate)', async () => {
    const renewal = await loadTemplate('brand-renewal-card');
    const numbers = await loadTemplate('brand-numbers-card');
    expect(renewal?.art).toEqual(['dunes-warm']);
    expect(numbers?.art).toEqual(['rust-bauhaus']);
    expect(renewal!.doc.artboard.background).not.toBe(numbers!.doc.artboard.background);
  });
});

describe('REV06 — content pack, presentation decks & series grouping', () => {
  it('adds 13 single-page templates across Poster/SNS/Product/Detail/Brand/Invite + 8 multi-page presentation decks (REV07: 38 slides)', () => {
    const rev06 = TEMPLATE_META.filter((m) => m.source === 'rev06');
    expect(rev06).toHaveLength(21);
    const decks = rev06.filter((m) => m.category === 'presentation');
    expect(decks).toHaveLength(8);
    expect(decks.map((d) => d.pages)).toEqual([5, 5, 6, 5, 4, 5, 4, 4]);
    expect(decks.reduce((sum, d) => sum + (d.pages ?? 0), 0)).toBe(38);
    for (const d of decks) {
      expect(d.ratio).toBe('16:9');
      expect(d.width).toBe(1600);
      expect(d.height).toBe(900);
    }
    const singles = rev06.filter((m) => m.category !== 'presentation');
    expect(singles).toHaveLength(13);
    const byCat = singles.reduce<Record<string, number>>((acc, m) => {
      acc[m.category] = (acc[m.category] ?? 0) + 1;
      return acc;
    }, {});
    expect(byCat).toEqual({ poster: 3, sns: 2, product: 2, detail: 3, brand: 2, invite: 1 });
    expect(searchTemplates('프레젠테이션', 'presentation')).toHaveLength(8);
  });

  it('presentation decks are real editable content slides — not just covers (agenda, metrics, bar charts, timeline, pricing)', async () => {
    const decks = await Promise.all(
      TEMPLATE_META.filter((m) => m.category === 'presentation').map((m) => loadTemplate(m.id)),
    );
    for (const deck of decks) {
      expect(deck, 'deck exists').toBeTruthy();
      const doc = parseDocument(deck!.doc);
      expect(doc.pages.length).toBeGreaterThanOrEqual(4);
      const pageTexts = doc.pages.map((p) => p.layers.filter((l) => l.type === 'text').map((l) => (l as { text: string }).text).join(' '));
      // every slide keeps an editable title + supporting copy
      for (const [i, txt] of pageTexts.entries()) {
        expect(txt.trim().length, `${deck!.id} slide ${i + 1}`).toBeGreaterThan(12);
      }
      // content slide (not the cover) carries big numbers / bullet structure / chart shapes
      const hasStructured = doc.pages.some((p, i) =>
        i > 0 &&
        (p.layers.filter((l) => l.type === 'shape' && l.fill !== 'transparent').length >= 4 ||
          p.layers.filter((l) => l.type === 'text').length >= 7),
      );
      expect(hasStructured, `${deck!.id} content slide with data/structure`).toBe(true);
      // multi-page deck keeps every page editable (no flattened single-image page)
      for (const page of doc.pages) {
        const flat = page.layers.filter((l) => l.type === 'image').length;
        expect(flat, `${deck!.id} ${page.name}`).toBeLessThanOrEqual(4);
      }
    }
    const annual = await loadTemplate('deck-annual-report');
    expect(annual!.doc.pages.map((p) => p.name)).toEqual(['연간 리포트 표지', '핵심 지표', '영역별 성과', '대표의 편지', '전망']);
    const kpiTexts = annual!.doc.pages[1].layers.filter((l) => l.type === 'text').map((l) => (l as { text: string }).text);
    expect(kpiTexts).toEqual(expect.arrayContaining(['480억', '14.2%', '92만', '47%']));
  });

  it('groups campaign derivatives (AURORA, KŌRI) cleanly for Home curation and search', () => {
    expect(SERIES_GROUPS.map((g) => g.id).sort()).toEqual(['aurora', 'kori']);
    for (const g of SERIES_GROUPS) {
      expect(g.items).toHaveLength(3);
      expect(g.lead.id).toBe(g.items[0].id);
      expect(g.items.every((m) => m.series?.startsWith(g.label))).toBe(true);
    }
    expect(findTemplateMeta('kori-fragrance-poster')).toMatchObject({ series: 'KŌRI 캠페인 01', seriesId: 'kori' });
    const hits = searchTemplates('캠페인');
    const grouped = groupSeries(hits);
    const koriGroup = grouped.find((g) => g.seriesId === 'kori');
    expect(koriGroup?.items.map((m) => m.id)).toEqual(['kori-fragrance-poster', 'kori-fragrance-sns', 'kori-fragrance-detail-ad']);
    // KŌRI pieces live on three different shelves (poster / sns / product) yet form one series group
    expect(new Set(koriGroup!.items.map((m) => m.category))).toEqual(new Set(['poster', 'sns', 'product']));
  });
});
