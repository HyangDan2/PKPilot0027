import { brandLogoLayer } from './documentOps';
import type { AssetRecord, BrandKit, DesignDocument, FontKey } from './schema';
import {
  applyFontPairing,
  applyPalette,
  contrastRatio,
  relativeLuminance,
  rgbToHex,
  hexToRgb,
  type FontPairing,
  type Palette,
} from './tokens';

/**
 * R2.0 Brand Kit helpers: role normalization, palette derivation and the
 * one-click "apply brand kit" operation (palette tokens + typography + logo).
 * Locked layers are never modified; the store runs this inside updateDoc() so
 * the whole apply is a single Undo step.
 */

export function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

/** Fill the optional R2.0 fields (roles / toneNotes) for legacy kits. */
export function normalizeBrandKit(kit: BrandKit): BrandKit & { roles: { primary: string; secondary: string; accent: string }; toneNotes: string } {
  const colors = kit.colors.length ? kit.colors : ['#6B4CD6', '#1D192B', '#FAFAFD'];
  const byLum = [...colors].sort((a, b) => relativeLuminance(b) - relativeLuminance(a));
  const roles = kit.roles ?? {
    primary: colors[0],
    secondary: byLum[0] ?? colors[1] ?? colors[0],
    accent: colors[2] ?? colors[1] ?? colors[0],
  };
  return { ...kit, roles, toneNotes: kit.toneNotes ?? '' };
}

export function brandPaletteFromKit(kit: BrandKit): Palette {
  const norm = normalizeBrandKit(kit);
  const colors = [...norm.colors].sort((a, b) => relativeLuminance(b) - relativeLuminance(a));
  const lightest = colors[0] ?? '#FAFAFD';
  const darkest = colors[colors.length - 1] ?? '#1D192B';
  const bg = relativeLuminance(lightest) >= 0.72 ? lightest : mixHex(lightest, '#FFFFFF', 0.82);
  const text = relativeLuminance(darkest) <= 0.14 ? darkest : mixHex(darkest, '#000000', 0.55);
  const surface = colors[1] && relativeLuminance(colors[1]) >= 0.55 && colors[1] !== bg ? colors[1] : mixHex(bg, norm.roles.primary, 0.1);
  const muted = mixHex(text, bg, 0.42);
  return {
    id: `brand:${kit.id}`,
    name: kit.name,
    bg,
    surface,
    text,
    muted,
    primary: norm.roles.primary,
    accent: contrastRatio(norm.roles.accent, bg) >= 1.4 ? norm.roles.accent : norm.roles.primary,
  };
}

export function fontPairingFromKit(kit: BrandKit): FontPairing {
  const lightDisplay: FontKey[] = ['Black Han Sans', 'Bebas Neue', 'Nanum Pen Script', 'Playfair Display', 'Gowun Batang', 'Georgia'];
  return {
    id: `brand:${kit.id}`,
    name: kit.name,
    heading: kit.fonts.heading,
    body: kit.fonts.body,
    headingWeight: lightDisplay.includes(kit.fonts.heading) ? 400 : 700,
  };
}

export interface BrandApplyResult {
  paletteChanges: number;
  fontChanges: number;
  logoInserted: boolean;
}

export function applyBrandKitToDocument(
  doc: DesignDocument,
  kit: BrandKit,
  assets: Record<string, AssetRecord>,
  opts: { insertLogo?: boolean } = {},
): BrandApplyResult {
  const palette = brandPaletteFromKit(kit);
  const paletteChanges = applyPalette(doc, palette);
  const fontChanges = applyFontPairing(doc, fontPairingFromKit(kit));
  let logoInserted = false;
  if (opts.insertLogo && kit.logoAssetId) {
    const already = doc.layers.some((l) => l.type === 'image' && l.assetId === kit.logoAssetId);
    const layer = already ? null : brandLogoLayer(doc, kit, assets[kit.logoAssetId]);
    if (layer) {
      doc.layers.push(layer);
      logoInserted = true;
    }
  }
  doc.brandKitId = kit.id;
  return { paletteChanges, fontChanges, logoInserted };
}
