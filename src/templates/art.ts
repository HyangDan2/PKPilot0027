import type { TemplateAsset } from './types';

/**
 * R1.1–R3.0 template art catalog.
 *
 * 21 self-created photographic/artistic plates from R1.0 (`brew` … `sculpture`)
 * plus 12 self-made abstract editorial graphics (`gen-*`, drawn by
 * tools/assets/gen-editorial-assets.mjs with the Canvas 2D API). All assets are
 * HD2Lab originals — provenance in docs/EXAMPLE_ASSETS.md. Templates reference
 * them by key; the actual file is only fetched when a template is opened.
 */
export const ART: Record<string, TemplateAsset> = {
  'brew': { id: 'as_t01_brew', name: 'morning-brew-art.jpg', file: 'templates/art/brew.jpg', width: 1080, height: 1080, bytes: 201431 },
  'bloom': { id: 'as_t02_bloom', name: 'bloom-class-art.jpg', file: 'templates/art/bloom.jpg', width: 1080, height: 1080, bytes: 153847 },
  'run': { id: 'as_t03_run', name: 'run-club-art.jpg', file: 'templates/art/run.jpg', width: 1080, height: 1080, bytes: 222171 },
  'layer-bw': { id: 'as_t04_layer', name: 'layer-exhibition-art.jpg', file: 'templates/art/layer-bw.jpg', width: 1080, height: 1080, bytes: 278167 },
  'aurora': { id: 'as_t05_aurora', name: 'aurora-poster-art.jpg', file: 'templates/art/aurora.jpg', width: 1080, height: 1350, bytes: 102246 },
  'jazz': { id: 'as_t06_jazz', name: 'jazz-week-art.jpg', file: 'templates/art/jazz.jpg', width: 1080, height: 1350, bytes: 210599 },
  'books': { id: 'as_t07_books', name: 'book-talk-art.jpg', file: 'templates/art/books.jpg', width: 1080, height: 1350, bytes: 204331 },
  'vintage': { id: 'as_t08_vintage', name: 'vintage-market-art.jpg', file: 'templates/art/vintage.jpg', width: 1080, height: 1350, bytes: 255556 },
  'serum': { id: 'as_t09_serum', name: 'serum-ad-art.jpg', file: 'templates/art/serum.jpg', width: 1080, height: 1350, bytes: 124114 },
  'cacao': { id: 'as_t10_cacao', name: 'cacao-ad-art.jpg', file: 'templates/art/cacao.jpg', width: 1080, height: 1350, bytes: 215380 },
  'candle': { id: 'as_t11_candle', name: 'candle-ad-art.jpg', file: 'templates/art/candle.jpg', width: 1080, height: 1350, bytes: 182015 },
  'sneaker': { id: 'as_t12_sneaker', name: 'sneaker-ad-art.jpg', file: 'templates/art/sneaker.jpg', width: 1080, height: 1350, bytes: 153291 },
  'buds': { id: 'as_t13_buds', name: 'nova-buds-art.jpg', file: 'templates/art/buds.jpg', width: 1600, height: 900, bytes: 67816 },
  'summer': { id: 'as_t14_summer', name: 'summer-sale-art.jpg', file: 'templates/art/summer.jpg', width: 1600, height: 900, bytes: 147100 },
  'desk': { id: 'as_t15_desk', name: 'design-class-art.jpg', file: 'templates/art/desk.jpg', width: 1600, height: 900, bytes: 118424 },
  'pasta': { id: 'as_t16_pasta', name: 'pasta-banner-art.jpg', file: 'templates/art/pasta.jpg', width: 1600, height: 900, bytes: 333069 },
  'outlook': { id: 'as_t18_outlook', name: 'outlook-cover-art.jpg', file: 'templates/art/outlook.jpg', width: 1600, height: 900, bytes: 178215 },
  'arch': { id: 'as_t19_arch', name: 'architecture-cover-art.jpg', file: 'templates/art/arch.jpg', width: 1600, height: 900, bytes: 205084 },
  'wedding': { id: 'as_t21_wedding', name: 'wedding-invite-art.jpg', file: 'templates/art/wedding.jpg', width: 1080, height: 1350, bytes: 164336 },
  'studio': { id: 'as_t22_studio', name: 'open-house-art.jpg', file: 'templates/art/studio.jpg', width: 1080, height: 1350, bytes: 180546 },
  'sculpture': { id: 'as_t24_sculpture', name: 'exhibition-guide-art.jpg', file: 'templates/art/sculpture.jpg', width: 1080, height: 1350, bytes: 142527 },
  'mesh-warm': { id: 'as_gen_mesh_warm', name: 'warm-mesh-gradient.jpg', file: 'templates/art/gen-mesh-warm.jpg', width: 1400, height: 1400, bytes: 40146 },
  'mesh-ocean': { id: 'as_gen_mesh_ocean', name: 'ocean-mesh-gradient.jpg', file: 'templates/art/gen-mesh-ocean.jpg', width: 1400, height: 1400, bytes: 45907 },
  'mesh-iris': { id: 'as_gen_mesh_iris', name: 'iris-mesh-gradient.jpg', file: 'templates/art/gen-mesh-iris.jpg', width: 1400, height: 1400, bytes: 42084 },
  'mesh-sage': { id: 'as_gen_mesh_sage', name: 'sage-mesh-gradient.jpg', file: 'templates/art/gen-mesh-sage.jpg', width: 1400, height: 1400, bytes: 43532 },
  'bauhaus': { id: 'as_gen_bauhaus', name: 'bauhaus-geometry.jpg', file: 'templates/art/gen-bauhaus.jpg', width: 1400, height: 1400, bytes: 43462 },
  'sunrise': { id: 'as_gen_sunrise', name: 'sunrise-horizon.jpg', file: 'templates/art/gen-sunrise.jpg', width: 1400, height: 1400, bytes: 83163 },
  'halftone': { id: 'as_gen_halftone', name: 'halftone-wave.jpg', file: 'templates/art/gen-halftone.jpg', width: 1400, height: 1400, bytes: 305660 },
  'riso': { id: 'as_gen_riso', name: 'riso-shapes.jpg', file: 'templates/art/gen-riso.jpg', width: 1400, height: 1400, bytes: 49216 },
  'grid-paper': { id: 'as_gen_grid_paper', name: 'grid-paper-blocks.jpg', file: 'templates/art/gen-grid-paper.jpg', width: 1400, height: 1400, bytes: 80838 },
  'aurora-ribbon': { id: 'as_gen_aurora_ribbon', name: 'aurora-ribbon.jpg', file: 'templates/art/gen-aurora-ribbon.jpg', width: 1400, height: 1400, bytes: 70374 },
  'ink-brush': { id: 'as_gen_ink_brush', name: 'ink-brush-strokes.jpg', file: 'templates/art/gen-ink-brush.jpg', width: 1400, height: 1400, bytes: 48635 },
  'checker-pop': { id: 'as_gen_checker_pop', name: 'checker-pop.jpg', file: 'templates/art/gen-checker-pop.jpg', width: 1400, height: 1400, bytes: 52725 },
};

export function artOf(key: string): TemplateAsset {
  const hit = ART[key];
  if (!hit) throw new Error(`unknown art asset: ${key}`);
  return hit;
}
