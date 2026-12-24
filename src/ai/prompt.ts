import { FONT_KEYS, type BrandKit, type Layer } from '../domain/schema';

export interface GenerationPromptInput {
  prompt: string;
  purpose?: string;
  mode: 'artboard' | 'selection';
  artboard: { width: number; height: number };
  brandKit: BrandKit | null;
  selectedLayers?: Layer[];
}

export function describeRatio(width: number, height: number): string {
  const ratio = width / height;
  if (Math.abs(ratio - 1) < 0.02) return '1:1';
  if (Math.abs(ratio - 16 / 9) < 0.03) return '16:9';
  if (Math.abs(ratio - 4 / 5) < 0.02) return '4:5';
  if (Math.abs(ratio - 9 / 16) < 0.03) return '9:16';
  return `${(Math.round(ratio * 100) / 100).toFixed(2)}:1`;
}

const SYSTEM_PROMPT = `You are the layout planner of "HD2Lab AI Design Studio".
Return ONLY a single JSON object that follows the layout draft contract below. \
Never return HTML, CSS, JavaScript, SVG, markdown code fences, comments or explanations.
The editor renders your data as editable layers; anything outside the contract is rejected.

LAYOUT DRAFT CONTRACT (JSON):
{
  "title": string (optional, short draft title),
  "background": "#RRGGBB" (optional, artboard background),
  "layers": [ layer, ... ]   // 1 to 40 layers, bottom to top (z-order)
}

layer is one of:
1) text layer:
{ "type": "text", "name": string?, "text": string, "x": number, "y": number, "width": number, "height": number,
  "fontSize": number, "fontWeight"?: 400|500|600|700|800|900, "color"?: "#RRGGBB",
  "fontFamily"?: one of ${JSON.stringify(FONT_KEYS)}, "textAlign"?: "left"|"center"|"right",
  "lineHeight"?: number, "letterSpacing"?: number, "opacity"?: number, "rotation"?: number }
2) shape layer:
{ "type": "shape", "shape": "rect"|"ellipse"|"triangle", "name"?: string, "x": number, "y": number, "width": number, "height": number,
  "fill"?: "#RRGGBB"|"transparent", "stroke"?: "#RRGGBB"|"transparent", "strokeWidth"?: number,
  "cornerRadius"?: number, "opacity"?: number, "rotation"?: number }
3) image layer (an empty image slot the user fills with a local image):
{ "type": "image", "name"?: string, "x": number, "y": number, "width": number, "height": number,
  "opacity"?: number, "rotation"?: number }

RULES:
- All x, y, width, height and fontSize values are in artboard pixels; stay inside the artboard.
- Text must be real, readable copy in the user's language, short enough to fit its box.
- Use only the provided brand colours and font names when a brand kit is given.
- Prefer 4-9 layers: a strong headline, supporting copy, an accent shape and one image slot.
- Do not reference external images or URLs. Do not include any executable content.`;

export function buildGenerationPrompt(input: GenerationPromptInput): { system: string; user: string } {
  const { width, height } = input.artboard;
  const brand = input.brandKit;
  const lines: string[] = [];
  lines.push(`요청: ${input.prompt.trim()}`);
  lines.push(`용도: ${(input.purpose ?? '').trim() || '일반 SNS/홍보 디자인'}`);
  lines.push(`아트보드: ${width} × ${height} px (비율 ${describeRatio(width, height)})`);
  if (brand) {
    lines.push(
      `브랜드 키트: 이름="${brand.name}", 색상=${JSON.stringify(brand.colors)}, ` +
        `제목 글꼴="${brand.fonts.heading}", 본문 글꼴="${brand.fonts.body}"`,
    );
  } else {
    lines.push('브랜드 키트: 없음 (중립적인 색과 글꼴 사용)');
  }
  lines.push(`모드: ${input.mode === 'selection' ? '선택 레이어 재디자인' : '아트보드 전체 새 구성'}`);
  if (input.mode === 'selection' && input.selectedLayers?.length) {
    const brief = input.selectedLayers.map((l) => ({
      type: l.type,
      name: l.name,
      x: l.x,
      y: l.y,
      width: l.width,
      height: l.height,
      ...(l.type === 'text' ? { text: l.text, fontSize: l.fontSize, color: l.color } : {}),
      ...(l.type === 'shape' ? { shape: l.shape, fill: l.fill } : {}),
    }));
    lines.push(`선택 레이어(같은 위치·크기 영역을 재디자인): ${JSON.stringify(brief)}`);
    lines.push('응답 layers는 선택 레이어를 대체할 구성만 담으세요.');
  }
  lines.push('위 계약을 만족하는 JSON 객체만 출력하세요.');
  return { system: SYSTEM_PROMPT, user: lines.join('\n') };
}
