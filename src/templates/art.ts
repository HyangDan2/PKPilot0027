import type { TemplateAsset } from './types';

/**
 * R1.1–R3.0 template art catalog.
 *
 * 21 self-created photographic/artistic plates from R1.0 (`brew` … `sculpture`)
 * plus 12 self-made abstract editorial graphics (`gen-*`, drawn by
 * tools/assets/gen-editorial-assets.mjs), 40 REV04 original vector-style
 * geometric / pattern / texture / badge / frame plates (drawn by
 * tools/assets/gen-rev04-assets.mjs with the Canvas 2D API) and 1 REV05
 * blueprint elevation plate (tools/assets/gen-rev05-assets.mjs). All assets are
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
  'arch-rose': { id: 'as_gen_arch_rose', name: 'gen-arch-rose.jpg', file: 'templates/art/gen-arch-rose.jpg', width: 1400, height: 1400, bytes: 36832 },
  'arcs-forest': { id: 'as_gen_arcs_forest', name: 'gen-arcs-forest.jpg', file: 'templates/art/gen-arcs-forest.jpg', width: 1400, height: 1400, bytes: 108713 },
  'aurora-soft': { id: 'as_gen_aurora_soft', name: 'gen-aurora-soft.jpg', file: 'templates/art/gen-aurora-soft.jpg', width: 1400, height: 1400, bytes: 56684 },
  'badge-sun': { id: 'as_gen_badge_sun', name: 'gen-badge-sun.jpg', file: 'templates/art/gen-badge-sun.jpg', width: 1400, height: 1400, bytes: 91544 },
  'bamboo-ink': { id: 'as_gen_bamboo_ink', name: 'gen-bamboo-ink.jpg', file: 'templates/art/gen-bamboo-ink.jpg', width: 1400, height: 1400, bytes: 53857 },
  'blob-pastel': { id: 'as_gen_blob_pastel', name: 'gen-blob-pastel.jpg', file: 'templates/art/gen-blob-pastel.jpg', width: 1400, height: 1400, bytes: 45870 },
  'botanical-line': { id: 'as_gen_botanical_line', name: 'gen-botanical-line.jpg', file: 'templates/art/gen-botanical-line.jpg', width: 1400, height: 1400, bytes: 69963 },
  'cafe-tile': { id: 'as_gen_cafe_tile', name: 'gen-cafe-tile.jpg', file: 'templates/art/gen-cafe-tile.jpg', width: 1400, height: 1400, bytes: 63140 },
  'citrus-pop': { id: 'as_gen_citrus_pop', name: 'gen-citrus-pop.jpg', file: 'templates/art/gen-citrus-pop.jpg', width: 1400, height: 1400, bytes: 120080 },
  'coin-gold': { id: 'as_gen_coin_gold', name: 'gen-coin-gold.jpg', file: 'templates/art/gen-coin-gold.jpg', width: 1400, height: 1400, bytes: 42723 },
  'diagonal-ink': { id: 'as_gen_diagonal_ink', name: 'gen-diagonal-ink.jpg', file: 'templates/art/gen-diagonal-ink.jpg', width: 1400, height: 1400, bytes: 75206 },
  'dots-navy': { id: 'as_gen_dots_navy', name: 'gen-dots-navy.jpg', file: 'templates/art/gen-dots-navy.jpg', width: 1400, height: 1400, bytes: 104561 },
  'dunes-warm': { id: 'as_gen_dunes_warm', name: 'gen-dunes-warm.jpg', file: 'templates/art/gen-dunes-warm.jpg', width: 1400, height: 1400, bytes: 26461 },
  'emerald-leaf': { id: 'as_gen_emerald_leaf', name: 'gen-emerald-leaf.jpg', file: 'templates/art/gen-emerald-leaf.jpg', width: 1400, height: 1400, bytes: 41120 },
  'fold-cream': { id: 'as_gen_fold_cream', name: 'gen-fold-cream.jpg', file: 'templates/art/gen-fold-cream.jpg', width: 1400, height: 1400, bytes: 20366 },
  'frame-brass': { id: 'as_gen_frame_brass', name: 'gen-frame-brass.jpg', file: 'templates/art/gen-frame-brass.jpg', width: 1400, height: 1400, bytes: 54501 },
  'grid-mono': { id: 'as_gen_grid_mono', name: 'gen-grid-mono.jpg', file: 'templates/art/gen-grid-mono.jpg', width: 1400, height: 1400, bytes: 73010 },
  'halftone-rose': { id: 'as_gen_halftone_rose', name: 'gen-halftone-rose.jpg', file: 'templates/art/gen-halftone-rose.jpg', width: 1400, height: 1400, bytes: 303575 },
  'ink-ribbon': { id: 'as_gen_ink_ribbon', name: 'gen-ink-ribbon.jpg', file: 'templates/art/gen-ink-ribbon.jpg', width: 1400, height: 1400, bytes: 84372 },
  'kraft-menu': { id: 'as_gen_kraft_menu', name: 'gen-kraft-menu.jpg', file: 'templates/art/gen-kraft-menu.jpg', width: 1400, height: 1400, bytes: 136596 },
  'linen-ivory': { id: 'as_gen_linen_ivory', name: 'gen-linen-ivory.jpg', file: 'templates/art/gen-linen-ivory.jpg', width: 1400, height: 1400, bytes: 179016 },
  'marble-ivory': { id: 'as_gen_marble_ivory', name: 'gen-marble-ivory.jpg', file: 'templates/art/gen-marble-ivory.jpg', width: 1400, height: 1400, bytes: 41219 },
  'noir-glass': { id: 'as_gen_noir_glass', name: 'gen-noir-glass.jpg', file: 'templates/art/gen-noir-glass.jpg', width: 1400, height: 1400, bytes: 40265 },
  'orbit-tech': { id: 'as_gen_orbit_tech', name: 'gen-orbit-tech.jpg', file: 'templates/art/gen-orbit-tech.jpg', width: 1400, height: 1400, bytes: 97530 },
  'paper-cool': { id: 'as_gen_paper_cool', name: 'gen-paper-cool.jpg', file: 'templates/art/gen-paper-cool.jpg', width: 1400, height: 1400, bytes: 115398 },
  'paper-warm': { id: 'as_gen_paper_warm', name: 'gen-paper-warm.jpg', file: 'templates/art/gen-paper-warm.jpg', width: 1400, height: 1400, bytes: 113743 },
  'pastel-grad': { id: 'as_gen_pastel_grad', name: 'gen-pastel-grad.jpg', file: 'templates/art/gen-pastel-grad.jpg', width: 1400, height: 1400, bytes: 18085 },
  'petals-blush': { id: 'as_gen_petals_blush', name: 'gen-petals-blush.jpg', file: 'templates/art/gen-petals-blush.jpg', width: 1400, height: 1400, bytes: 37598 },
  'postmark-ink': { id: 'as_gen_postmark_ink', name: 'gen-postmark-ink.jpg', file: 'templates/art/gen-postmark-ink.jpg', width: 1400, height: 1400, bytes: 55200 },
  'riso-circles': { id: 'as_gen_riso_circles', name: 'gen-riso-circles.jpg', file: 'templates/art/gen-riso-circles.jpg', width: 1400, height: 1400, bytes: 54552 },
  'rust-bauhaus': { id: 'as_gen_rust_bauhaus', name: 'gen-rust-bauhaus.jpg', file: 'templates/art/gen-rust-bauhaus.jpg', width: 1400, height: 1400, bytes: 44726 },
  'stars-night': { id: 'as_gen_stars_night', name: 'gen-stars-night.jpg', file: 'templates/art/gen-stars-night.jpg', width: 1400, height: 1400, bytes: 46229 },
  'stripe-retro': { id: 'as_gen_stripe_retro', name: 'gen-stripe-retro.jpg', file: 'templates/art/gen-stripe-retro.jpg', width: 1400, height: 1400, bytes: 48322 },
  'sunburst-sand': { id: 'as_gen_sunburst_sand', name: 'gen-sunburst-sand.jpg', file: 'templates/art/gen-sunburst-sand.jpg', width: 1400, height: 1400, bytes: 69416 },
  'tartan-forest': { id: 'as_gen_tartan_forest', name: 'gen-tartan-forest.jpg', file: 'templates/art/gen-tartan-forest.jpg', width: 1400, height: 1400, bytes: 70795 },
  'terrazzo-cream': { id: 'as_gen_terrazzo_cream', name: 'gen-terrazzo-cream.jpg', file: 'templates/art/gen-terrazzo-cream.jpg', width: 1400, height: 1400, bytes: 155998 },
  'tide-deep': { id: 'as_gen_tide_deep', name: 'gen-tide-deep.jpg', file: 'templates/art/gen-tide-deep.jpg', width: 1400, height: 1400, bytes: 27885 },
  'velvet-plum': { id: 'as_gen_velvet_plum', name: 'gen-velvet-plum.jpg', file: 'templates/art/gen-velvet-plum.jpg', width: 1400, height: 1400, bytes: 46760 },
  'waves-cobalt': { id: 'as_gen_waves_cobalt', name: 'gen-waves-cobalt.jpg', file: 'templates/art/gen-waves-cobalt.jpg', width: 1400, height: 1400, bytes: 69481 },
  'window-light': { id: 'as_gen_window_light', name: 'gen-window-light.jpg', file: 'templates/art/gen-window-light.jpg', width: 1400, height: 1400, bytes: 31436 },
  // REV05 original plate (tools/assets/gen-rev05-assets.mjs) — architecture proposal blueprint.
  'arch-blueprint': { id: 'as_gen_arch_blueprint', name: 'gen-arch-blueprint.jpg', file: 'templates/art/gen-arch-blueprint.jpg', width: 1400, height: 1400, bytes: 157660 },
  // REV07 original product photography (local images tool → tools/assets/build_rev07_library.py).
  // Reused directly from the bundled library files so template + library share one source.
  'rev07-soundbar': { id: 'as_rev07_soundbar', name: 'soundbar-lounge.webp', file: 'assets/library/ph-tech-soundbar.webp', width: 1422, height: 800, bytes: 70834 },
  'rev07-speaker-sphere': { id: 'as_rev07_speaker_sphere', name: 'speaker-sphere.webp', file: 'assets/library/ph-tech-speaker-sphere.webp', width: 1067, height: 800, bytes: 58012 },
  'rev07-interior-living': { id: 'as_rev07_interior_living', name: 'sunlit-living-room.webp', file: 'assets/library/ph-interior-living.webp', width: 1200, height: 800, bytes: 110182 },
};

export function artOf(key: string): TemplateAsset {
  const hit = ART[key];
  if (!hit) throw new Error(`unknown art asset: ${key}`);
  return hit;
}
