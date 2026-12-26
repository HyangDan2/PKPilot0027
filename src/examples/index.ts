import { BANNER_TEMPLATES } from './templates/banner';
import { COVER_TEMPLATES } from './templates/cover';
import { INVITE_TEMPLATES } from './templates/invite';
import { POSTER_TEMPLATES } from './templates/poster';
import { PRODUCT_TEMPLATES } from './templates/product';
import { SNS_TEMPLATES } from './templates/sns';
import {
  categoryById,
  TEMPLATE_CATEGORIES,
  templateAssetUrl,
  templateThumbUrl,
  type TemplateCategoryId,
  type TemplateDesign,
} from './types';

export { TEMPLATE_CATEGORIES, categoryById, templateAssetUrl, templateThumbUrl };
export type { TemplateAsset, TemplateCategory, TemplateCategoryId, TemplateDesign } from './types';

/**
 * The 24-template studio library: 6 shelves × 4 genuinely different design
 * languages. Order here is the canonical t01…t24 order (gallery + evidence).
 * Every item is a normal editable schemaVersion 1 document; opening one makes
 * a fresh copy in IndexedDB and never mutates the library entry.
 */
export const TEMPLATES: TemplateDesign[] = [
  ...SNS_TEMPLATES,
  ...POSTER_TEMPLATES,
  ...PRODUCT_TEMPLATES,
  ...BANNER_TEMPLATES,
  ...COVER_TEMPLATES,
  ...INVITE_TEMPLATES,
];

export function findTemplate(id: string): TemplateDesign | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

/** 1-based template number (t01…t24) used for predictable evidence file names. */
export function templateNumber(id: string): number {
  return TEMPLATES.findIndex((t) => t.id === id) + 1;
}

export function templatesByCategory(category: TemplateCategoryId | 'all'): TemplateDesign[] {
  if (category === 'all') return TEMPLATES;
  return TEMPLATES.filter((t) => t.category === category);
}

export function isTemplateCategoryId(value: string): value is TemplateCategoryId {
  return TEMPLATE_CATEGORIES.some((c) => c.id === value);
}

/**
 * Case-insensitive AND search over title, design-language tag, keywords,
 * shelf label, ratio and the sample brief. Multiple words narrow the result.
 */
export function searchTemplates(query: string, category: TemplateCategoryId | 'all' = 'all'): TemplateDesign[] {
  const pool = templatesByCategory(category);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return pool;
  return pool.filter((t) => {
    const haystack = [
      t.title,
      t.style,
      t.ratio,
      t.prompt,
      categoryById(t.category).label,
      ...t.keywords,
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
