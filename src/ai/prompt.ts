import { FONT_KEYS, type BrandKit, type DesignDocument, type Layer } from '../domain/schema';

/** AI-first prompt builders (text generation of plans + image generation prompts). */

export interface GenerationPromptInput {
  prompt: string;
  artboard: { width: number; height: number };
  hasReference: boolean;
  brandKit: BrandKit | null;
}

export interface EditPromptInput {
  instruction: string;
  doc: DesignDocument;
  selection: string[];
  hasReference: boolean;
  brandKit: BrandKit | null;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
}

export function describeRatio(width: number, height: number): string {
  const ratio = width / height;
  if (Math.abs(ratio - 1) < 0.02) return '1:1';
  if (Math.abs(ratio - 16 / 9) < 0.05) return '16:9';
  if (Math.abs(ratio - 4 / 5) < 0.02) return '4:5';
  if (Math.abs(ratio - 9 / 16) < 0.03) return '9:16';
  return `${(Math.round(ratio * 100) / 100).toFixed(2)}:1`;
}

const LAYER_CONTRACT = `LAYER SHAPES (JSON):
1) text (real, editable copy — ALL readable text must be a text layer, never baked into an image):
{ "type": "text", "name": string?, "text": string (use \\n for line breaks), "x": number, "y": number, "width": number, "height": number,
  "fontSize": number, "fontWeight"?: 400|500|600|700|800|900, "color"?: "#RRGGBB",
  "fontFamily"?: one of ${JSON.stringify(FONT_KEYS)}, "textAlign"?: "left"|"center"|"right",
  "lineHeight"?: number, "letterSpacing"?: number, "rotation"?: number, "opacity"?: number }
2) shape (rectangles, pills, circles, bars, accents):
{ "type": "shape", "shape": "rect"|"ellipse"|"triangle", "name"?: string, "x": number, "y": number, "width": number, "height": number,
  "fill"?: "#RRGGBB"|"transparent", "stroke"?: "#RRGGBB"|"transparent", "strokeWidth"?: number,
  "cornerRadius"?: number, "rotation"?: number, "opacity"?: number }
3) image (AI-generated art or the user's attached reference image — an independent editable layer):
{ "type": "image", "name"?: string, "x": number, "y": number, "width": number, "height": number,
  "source": "generate"|"reference", "prompt"?: string (required for "generate": the visual to create, in English),
  "style"?: "photo"|"illustration"|"graphic"|"texture"|"background", "rotation"?: number, "opacity"?: number }`;

const ART_RULES = `DESIGN QUALITY RULES:
- All x, y, width, height and fontSize values are artboard pixels; every layer stays inside the artboard (x>=0, y>=0, x+width<=W, y+height<=H).
- Respect margins: keep at least 6% of the shorter side free at the artboard edges.
- Pick a clear visual hierarchy: a dominant focal point, 1 strong headline, supporting copy, and only the accents that help.
- Text boxes must be large enough for their content. Korean characters are roughly 1em wide: one line needs about fontSize × character count; wrap with \\n instead of overflowing. Leave generous box height (fontSize × lineHeight × lines × 1.15).
- Do not let text layers overlap each other. Deliberate overlaps with shapes/images are fine (text on top, shapes below).
- Use a cohesive palette with strong contrast between text and its background. Use only hex colors like "#1D192B".
- Choose as many layers as the design needs — NO fixed layer count. A minimal design may use 4~6 layers; a rich poster may use 8~14. Avoid empty filler layers.
- Generated image layers carry the visual art (hero photo, product illustration, background scene, texture). Describe them in English with subject, style, lighting, palette, composition and "leave clean space for typography on the left/right/top". They are complete finished visuals.
- Image prompts must NEVER ask for readable text, letters, numbers, logos or watermarks inside the image.
- Order layers bottom → top (z-order): background art first, then shapes, then text, then foreground accents.
- For photographic, product, poster or banner requests, include at least one "generate" image layer unless the user explicitly wants a text-only/typographic design.
- Use "reference" only when a reference image is attached and the user asks to use it (e.g. "이 사진 넣어줘"); place that image layer where it belongs in the composition.
- Never output HTML, CSS, JavaScript, SVG, URLs, markdown fences or commentary. Return ONLY the JSON object.`;

export const GENERATION_SYSTEM_PROMPT = `You are the art director of "HD2Lab AI Design Studio" (a Korean design app).
A beginner describes what they want to make. You understand the request and produce complete, ready-to-use designs directly — no follow-up questions, no technical jargon.

Return ONLY one JSON object:
{
  "direction": string,   // 1~2 warm Korean sentences describing the design direction you chose
  "drafts": [            // 1 to 3 complete drafts; usually 2 when the request leaves room for directions, 1 when it is very specific
    { "label": string,   // short Korean name for this draft, e.g. "미드나잇 퍼퓱"
      "background": "#RRGGBB",   // artboard background
      "layers": [ layer, ... ] }
  ]
}

${LAYER_CONTRACT}

${ART_RULES}

Write copy in the user's language (normally Korean). Drafts should differ meaningfully (palette, typography, composition), not just recolor the same layout.`;

export const EDIT_SYSTEM_PROMPT = `You are the art director of "HD2Lab AI Design Studio".
The user is refining an existing design by chatting. You receive the current document (all layers with stable ids) and the user's instruction.

Return ONLY one JSON object:
{
  "direction": string,   // 1~2 short Korean sentences telling the user what you changed
  "scope": "patch" | "full",
  "operations"?: [ ... ],  // required when scope="patch"
  "drafts"?: [ ... ]       // required when scope="full" (same shape as generation drafts)
}

WHEN scope = "patch" (default):
Apply ONLY the changes the user asked for. Every untouched layer keeps its id and every property — including manual edits the user made (position, size, text, colors). Never rebuild the whole layout for a small request.
Operation shapes (JSON):
- { "op": "update_layer", "id": string, "patch": { ...only changed fields... } }
    patch may contain: name, text, fontFamily, fontSize, fontWeight, color, textAlign, lineHeight, letterSpacing, shape, fill, stroke, strokeWidth, cornerRadius, x, y, width, height, rotation, opacity, visible, crop {x,y,w,h}
- { "op": "add_layer", "layer": layer, "index"?: number }   // same layer shapes as below
- { "op": "remove_layer", "id": string }
- { "op": "set_background", "background": "#RRGGBB" }
- { "op": "set_artboard", "ratio": "1:1"|"4:5"|"16:9"|"9:16" }   // or width+height; then also update_layer positions/sizes as needed for the new ratio
- { "op": "regenerate_image", "id": string, "prompt": string }   // draw a NEW image for an existing image layer
- { "op": "use_reference_image", "id": string }   // replace an image layer with the attached reference image

Examples of minimal patches:
- "제목을 '봄맞이 특가'로 바꿔줘" → one update_layer changing text (+ fontSize/height if the box needs it).
- "배경을 더 어둡게, 분위기를 시크하게" → set_background + update_layer for the affected text/shape colors only.
- "제목을 더 크게" → update_layer on the headline layer only.
- "이 이미지 분위기 바꿔줘" → regenerate_image on that image layer (plus a new prompt).
- "4:5 비율로 바꿔줘" → set_artboard + update_layer patches that reflow existing layers (preserve their ids and content).
- Selected layers (given as ids) are what "이거/선택한/이 글자" refers to.
- If the instruction is unclear, make the most reasonable small change and say so in "direction"; never ask a question back.

WHEN scope = "full":
Use this ONLY when the user explicitly asks to start over or try a completely new design (e.g. "처음부터 다시", "완전히 다른 분위기로 새로", "전체 다 새로 만들어"). Put 1~3 complete new designs in "drafts" (same shape as generation drafts) and omit operations.

LAYER SHAPES:
${LAYER_CONTRACT}

${ART_RULES}`;

export function buildGenerationPrompt(input: GenerationPromptInput): { system: string; user: string } {
  const { width, height } = input.artboard;
  const brand = input.brandKit;
  const lines: string[] = [];
  lines.push(`요청: ${input.prompt.trim()}`);
  lines.push(`아트보드: ${width} × ${height} px (비율 ${describeRatio(width, height)})`);
  lines.push(`참고 이미지: ${input.hasReference ? '첨부됨 (요청에 맞게 활용 가능)' : '없음'}`);
  if (brand) {
    lines.push(
      `브랜드 키트(선택): 이름="${brand.name}", 색상=${JSON.stringify(brand.colors)}, ` +
        `제목 글꼴="${brand.fonts.heading}", 본문 글꼴="${brand.fonts.body}"`,
    );
  }
  lines.push('위 계약을 만족하는 JSON 객체만 출력하세요.');
  return { system: GENERATION_SYSTEM_PROMPT, user: lines.join('\n') };
}

/** Compact document view for conversational edits: keeps ids and every editable property. */
export function documentForEdit(doc: DesignDocument): Record<string, unknown> {
  return {
    name: doc.name,
    artboard: doc.artboard,
    layers: doc.layers.map((l) => ({ ...l })),
  };
}

function layerBrief(layer: Layer): string {
  if (layer.type === 'text') return `[text] ${layer.name}: "${layer.text.slice(0, 80)}"`;
  if (layer.type === 'image') return `[image] ${layer.name}${layer.assetId ? '' : ' (빈 슬롯)'}`;
  return `[shape ${layer.shape}] ${layer.name}`;
}

export function buildEditPrompt(input: EditPromptInput): { system: string; user: string } {
  const { width, height } = input.doc.artboard;
  const lines: string[] = [];
  lines.push(`사용자 요청: ${input.instruction.trim()}`);
  lines.push(`아트보드: ${width} × ${height} px (비율 ${describeRatio(width, height)})`);
  lines.push(`선택된 레이어 id: ${input.selection.length ? JSON.stringify(input.selection) : '없음'}`);
  lines.push(`참고 이미지: ${input.hasReference ? '첨부됨' : '없음'}`);
  if (input.brandKit) {
    lines.push(
      `브랜드 키트(선택): 이름="${input.brandKit.name}", 색상=${JSON.stringify(input.brandKit.colors)}`,
    );
  }
  if (input.history.length) {
    lines.push('최근 대화:');
    for (const m of input.history.slice(-8)) {
      lines.push(`- ${m.role === 'user' ? '사용자' : '아트디렉터'}: ${m.text.replace(/\s+/g, ' ').slice(0, 160)}`);
    }
  }
  lines.push(`레이어 목록: ${input.doc.layers.map(layerBrief).join(' | ')}`);
  lines.push('현재 문서(JSON):');
  lines.push(JSON.stringify(documentForEdit(input.doc)));
  lines.push('위 계약을 만족하는 JSON 객체만 출력하세요. 필요한 변경만 최소한으로 적용하세요.');
  return { system: EDIT_SYSTEM_PROMPT, user: lines.join('\n') };
}

/* ------------------------------------------------------------------ */
/* Image generation prompt                                             */
/* ------------------------------------------------------------------ */

/** Supported imageConfig.aspectRatio presets (Gemini image models). */
export const GEMINI_ASPECT_RATIOS = ['1:1', '4:5', '3:4', '16:9', '9:16', '4:3', '3:2', '2:3', '5:4', '21:9'] as const;

/** Nearest documented aspect ratio preset for a layer box. */
export function closestAspectRatio(width: number, height: number): string {
  const target = Math.log(Math.max(0.01, width) / Math.max(0.01, height));
  let best: string = '1:1';
  let bestDiff = Infinity;
  for (const preset of GEMINI_ASPECT_RATIOS) {
    const [w, h] = preset.split(':').map(Number);
    const diff = Math.abs(Math.log(w / h) - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = preset;
    }
  }
  return best;
}

export interface ImagePromptInput {
  prompt: string;
  style?: 'photo' | 'illustration' | 'graphic' | 'texture' | 'background';
  palette?: string[];
  layerAspect: string;
  hasReference: boolean;
  /** true for full-bleed background art that sits under text layers */
  asBackground?: boolean;
}

export function buildImagePrompt(input: ImagePromptInput): string {
  const parts: string[] = [];
  parts.push(input.prompt.trim());
  const styleNote: Record<string, string> = {
    photo: 'High-end commercial photography, natural lighting, sharp focus, professional color grading.',
    illustration: 'Premium editorial illustration, clean shapes, refined textures, cohesive color story.',
    graphic: 'Modern graphic design artwork, bold geometric composition, crisp edges, balanced negative space.',
    texture: 'Seamless abstract texture, subtle gradients and grain, elegant and unobtrusive.',
    background: 'Atmospheric background artwork, depth and soft lighting, uncluttered areas for typography.',
  };
  parts.push(styleNote[input.style ?? 'photo']);
  if (input.palette?.length) {
    parts.push(`Color palette: ${input.palette.slice(0, 6).join(', ')}.`);
  }
  parts.push(`Aspect ratio ${input.layerAspect}.`);
  if (input.asBackground) {
    parts.push('Full-bleed background artwork designed to sit behind typography; keep the focal interest in one area and leave calm negative space.');
  }
  if (input.hasReference) {
    parts.push('Use the attached reference image as the subject/style reference and keep the subject consistent.');
  }
  parts.push('Do NOT render any text, letters, numbers, logos, UI elements or watermarks inside the image.');
  return parts.join(' ');
}

/* ------------------------------------------------------------------ */
/* REV06 campaign set — shared art direction + shared visual assets     */
/* ------------------------------------------------------------------ */

export interface CampaignPromptInput {
  brandName: string;
  headline: string;
  sub: string;
  cta: string;
  ratios: Array<{ id: string; label: string; name: string; ratio: string; width: number; height: number }>;
  brandKit: BrandKit | null;
  name?: string;
}

const CAMPAIGN_LAYER_CONTRACT = `CAMPAIGN LAYER SHAPES (JSON):
1) text: { "type": "text", "name"?: string, "text": string, "x": number, "y": number, "width": number, "height": number, "fontSize": number, "fontWeight"?: 400|500|600|700|800|900, "color"?: "#RRGGBB", "fontFamily"?: one of ${JSON.stringify(FONT_KEYS)}, "textAlign"?: "left"|"center"|"right", "lineHeight"?: number, "letterSpacing"?: number }
2) shape: { "type": "shape", "shape": "rect"|"ellipse"|"triangle", "name"?: string, "x": number, "y": number, "width": number, "height": number, "fill"?: "#RRGGBB"|"transparent", "stroke"?: "#RRGGBB"|"transparent", "strokeWidth"?: number, "cornerRadius"?: number, "opacity"?: number }
3) image (ALWAYS references a shared asset key — NEVER carries its own prompt): { "type": "image", "name"?: string, "assetKey": "backdrop"|"product"|..., "x": number, "y": number, "width": number, "height": number, "focus"?: { "x": 0..1, "y": 0..1 }, "zoom"?: 1..2.5, "opacity"?: number }
   - focus sets which point of the shared image stays visible in this crop (e.g. product on the right of a wide banner vs. centered on a portrait poster).
   - zoom > 1 tightens the crop so the same visual can frame tighter on small ratios.`;

export const CAMPAIGN_SYSTEM_PROMPT = `You are the campaign art director of "HD2Lab AI Design Studio" (a Korean design app).
A brand gives one message. You design ONE cohesive campaign that runs across several aspect ratios — like a real agency: one art direction, one shared set of generated visuals, adapted per ratio.

Return ONLY one JSON object:
{
  "direction": string,            // 1~2 warm Korean sentences describing the shared art direction
  "brandNote": string?,           // optional short Korean note on how the look carries across ratios
  "assets": [                     // 1 to 4 SHARED generated visuals reused by the pages (usually a backdrop + a hero/product art)
    { "key": "backdrop", "name": "어두운 플럼 실크 배경", "prompt": string (English visual description), "style": "photo"|"illustration"|"graphic"|"texture"|"background" }
  ],
  "pages": [                      // exactly one page per requested ratio below, in order
    { "ratio": "1:1"|"4:5"|"16:9"|"9:16", "name": string, "background": "#RRGGBB", "layers": [ layer, ... ] }
  ]
}

${CAMPAIGN_LAYER_CONTRACT}

CAMPAIGN RULES:
- Shared visuals: define 1~4 assets in "assets". Every page must reuse these same assetKeys; do NOT invent new assetKeys inside pages. Keep generation efficient: total image calls = assets.length — never more.
- Adapt, don't repeat: each ratio page keeps the same brand, palette, typography and copy hierarchy but re-composes the layout for its shape (1:1 balanced / 4:5 editorial vertical / 16:9 split banner / 9:16 story stack). Use image layer "focus" and "zoom" to reframe the shared art per ratio (e.g. subject focus point shifts to the side that has negative space).
- Every page is real editable layers, 6~14 layers: headline (the given headline text), supporting copy (the given sub text, if any), CTA (the given cta text, if any), 1~3 shapes (button pill, divider, panel, badge), and at least 1 image layer referencing a shared asset. Put a subtle dark/light scrim shape behind text that sits on top of an image so contrast stays at least 4.5:1.
- Geometry: all x, y, width, height, fontSize are artboard pixels for THAT ratio. Every layer must stay inside its artboard (x>=0, y>=0, x+width<=W, y+height<=H). Keep safe margins (>= 6% of the shorter side).
- Text boxes must fit: Korean characters are about 1em wide. Break lines with \\n instead of letting text overflow; box height >= fontSize × lineHeight × lines × 1.15. Use only hex colors (#RRGGBB).
- Image prompts in "assets" describe finished visuals in English (subject, style, lighting, palette, composition with clean negative space for typography) and must NEVER ask for readable text, letters, logos or watermarks.
- Layer order bottom → top: background art → panels/scrims → text → foreground accents.
- Never output HTML, CSS, JavaScript, SVG, URLs, markdown fences or commentary. Return ONLY the JSON object.`;

export function buildCampaignPrompt(input: CampaignPromptInput): { system: string; user: string } {
  const lines: string[] = [];
  lines.push(`캠페인 이름: ${input.name?.trim() || input.brandName.trim() || '캠페인 세트'}`);
  lines.push(`브랜드명: ${input.brandName.trim() || '(없음)'}`);
  lines.push(`헤드라인: ${input.headline.trim() || '(없음)'}`);
  lines.push(`서브 카피: ${input.sub.trim() || '(없음)'}`);
  lines.push(`CTA 문구: ${input.cta.trim() || '(없음)'}`);
  lines.push('요청한 비율 페이지 (정확히 이 순서대로 pages[] 하나씩):');
  for (const r of input.ratios) {
    lines.push(`- ratio="${r.ratio}" · ${r.name} ${r.width} × ${r.height} px (아트보드 ${r.width} × ${r.height} px)`);
  }
  if (input.brandKit) {
    lines.push(
      `브랜드 키트(선택): 이름="${input.brandKit.name}", 색상=${JSON.stringify(input.brandKit.colors)}, ` +
        `제목 글꼴="${input.brandKit.fonts.heading}", 본문 글꼴="${input.brandKit.fonts.body}"`,
    );
  }
  lines.push('공용 비주얼은 assets[]에 1~4개만 정의하고, 모든 페이지가 같은 assetKey를 재사용하세요. 위 계약을 만족하는 JSON 객체만 출력하세요.');
  return { system: CAMPAIGN_SYSTEM_PROMPT, user: lines.join('\n') };
}
