import type { DesignDocument } from '../domain/schema';

/** The six template shelves shown on the home gallery. Four templates each = 24. */
export type TemplateCategoryId = 'sns' | 'poster' | 'product' | 'banner' | 'cover' | 'invite';

export interface TemplateCategory {
  id: TemplateCategoryId;
  label: string;
  blurb: string;
}

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  { id: 'sns', label: 'SNS/홍보 카드', blurb: '정사각 피드에서 시선을 잡는 카드' },
  { id: 'poster', label: '포스터/행사', blurb: '공연·전시·모임을 알리는 4:5 포스터' },
  { id: 'product', label: '상품·브랜드 광고', blurb: '제품의 분위기를 담은 매거진 광고' },
  { id: 'banner', label: '배너', blurb: '웹·숍·SNS 상단을 채우는 16:9 배너' },
  { id: 'cover', label: '프레젠테이션 표지', blurb: '제안서·리포트의 첫 장을 여는 표지' },
  { id: 'invite', label: '초대·안내 카드', blurb: '초대와 안내를 정성껏 전하는 카드' },
];

export function categoryById(id: TemplateCategoryId): TemplateCategory {
  return TEMPLATE_CATEGORIES.find((c) => c.id === id) ?? TEMPLATE_CATEGORIES[0];
}

/**
 * A static sample photograph shipped in `public/templates/art/`. It is kept out
 * of the JS bundle (lazy fetched as a data URL only when a template is opened)
 * and is a self-created HD2Lab asset — see docs/EXAMPLE_ASSETS.md.
 */
export interface TemplateAsset {
  id: string;
  name: string;
  /** Path relative to the app base (e.g. `templates/art/brew.jpg`). */
  file: string;
  width: number;
  height: number;
  /** Byte size of the shipped JPEG file. */
  bytes: number;
}

export interface TemplateDesign {
  id: string;
  title: string;
  category: TemplateCategoryId;
  /** Design language tag shown on the card and used by search (e.g. 럭셔리, 에디토리얼). */
  style: string;
  /** Artboard ratio label: 1:1 · 4:5 · 16:9. */
  ratio: '1:1' | '4:5' | '16:9';
  width: number;
  height: number;
  /** One-line brief a user could type to ask for something like this. */
  prompt: string;
  /** Extra search keywords (purpose, mood, palette, Korean/English). */
  keywords: string[];
  /** The curated top-row showcase templates on the home gallery. */
  featured?: boolean;
  assets: TemplateAsset[];
  doc: DesignDocument;
}

/** Absolute-in-app URL for a template asset (works under the `/PKPilot0027/` Pages sub-path). */
export function templateAssetUrl(asset: TemplateAsset): string {
  return `${import.meta.env.BASE_URL}${asset.file}`;
}

/** Pre-rendered, compressed card thumbnail (produced by tools/thumbs from the exact same doc). */
export function templateThumbUrl(design: Pick<TemplateDesign, 'id'>): string {
  return `${import.meta.env.BASE_URL}templates/thumbs/${design.id}.webp`;
}
