import type { DesignDocument } from '../domain/schema';
import type { TemplateAsset } from '../examples/types';

export type { TemplateAsset };

/** 11 shelves of the R1.1–R3.0 library (6 inherited from R1.0 + 5 new). */
export type TemplateCategoryId =
  | 'sns'
  | 'story'
  | 'poster'
  | 'product'
  | 'banner'
  | 'menu'
  | 'detail'
  | 'thumb'
  | 'cover'
  | 'invite'
  | 'brand'
  | 'presentation';

export type TemplateRatio = '1:1' | '4:5' | '16:9' | '9:16';

export interface TemplateCategory {
  id: TemplateCategoryId;
  label: string;
  blurb: string;
}

/**
 * Lightweight catalog record — safe to keep in the initial bundle.
 * Layers/documents are built only when a template is actually opened, and art
 * files are fetched only at that moment too.
 */
export interface TemplateMeta {
  id: string;
  title: string;
  category: TemplateCategoryId;
  style: string;
  ratio: TemplateRatio;
  width: number;
  height: number;
  prompt: string;
  keywords: string[];
  featured?: boolean;
  /** 'r1.0' = R1.0 originals; 'r1.1-r3.0' = R1.1–R3.0 first pack (124); 'rev06' = REV06 content pack & presentation decks. */
  source: 'r1.0' | 'r1.1-r3.0' | 'rev06';
  /** Keys into `ART` (src/templates/art.ts). */
  art: string[];
  /** Optional campaign-series label shown on the card (e.g. AURORA 캠페인 01). */
  series?: string;
  /** Campaign-series group key used to group derivatives in Home curation/search. */
  seriesId?: string;
  /** Number of pages (presentation decks; single-page templates leave this undefined). */
  pages?: number;
}

/** A fully materialised template: meta + asset files + editable document. */
export interface TemplateDesign extends TemplateMeta {
  assets: TemplateAsset[];
  doc: DesignDocument;
}

export type TemplateBuilder = (meta: TemplateMeta) => DesignDocument;
