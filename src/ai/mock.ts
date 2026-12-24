import { boundsOf } from '../domain/documentOps';
import { LayoutDraftSchema, type BrandKit, type DraftLayer, type Layer, type LayoutDraft } from '../domain/schema';

export interface MockInput {
  prompt: string;
  purpose?: string;
  artboard: { width: number; height: number };
  brandKit: BrandKit | null;
  mode: 'artboard' | 'selection';
  selectedLayers?: Layer[];
}

function r(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * Deterministic offline layout generator used ONLY for development and
 * automated tests. It never touches the network and the UI labels it "Mock".
 */
export function buildMockDraft(input: MockInput): LayoutDraft {
  const { width: aw, height: ah } = input.artboard;
  const unit = Math.min(aw, ah);
  const brand = input.brandKit;
  const accent = brand?.colors[0] ?? '#6B4CD6';
  const dark = brand?.colors[1] ?? '#1D192B';
  const bg = brand?.colors[2] ?? '#FAFAFD';
  const soft = brand?.colors[3] ?? '#A78BFA';
  const heading = brand?.fonts.heading ?? 'Noto Sans KR';
  const body = brand?.fonts.body ?? 'Noto Sans KR';

  const cleanPrompt = input.prompt.replace(/\s+/g, ' ').trim();
  const titleText = cleanPrompt ? cleanPrompt.slice(0, 12) : ' 새로운 시작';
  const subtitleText =
    cleanPrompt.length > 12 ? cleanPrompt.slice(12, 64) : '브랜드 키트로 만든 편집 가능한 초안입니다.';
  const eyebrowText = (input.purpose ?? '').trim() || 'HD2LAB DESIGN';

  if (input.mode === 'selection' && input.selectedLayers?.length) {
    const b = boundsOf(input.selectedLayers) ?? { x: 0, y: 0, width: aw, height: ah };
    const size = Math.max(8, Math.min(120, b.height * 0.22));
    const layers: DraftLayer[] = [
      {
        type: 'shape',
        shape: 'rect',
        name: '재디자인 배경',
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
        fill: accent,
        cornerRadius: Math.min(28, b.height * 0.08),
        opacity: 0.92,
      },
      {
        type: 'text',
        name: '재디자인 제목',
        text: cleanPrompt.slice(0, 24) || '재디자인',
        x: b.x + b.width * 0.08,
        y: b.y + b.height * 0.22,
        width: b.width * 0.84,
        height: b.height * 0.3,
        fontSize: size,
        fontWeight: 800,
        color: '#FFFFFF',
        fontFamily: heading,
        textAlign: 'center',
      },
      {
        type: 'text',
        name: '재디자인 부제',
        text: '선택 영역을 새 구성으로 바꿉니다.',
        x: b.x + b.width * 0.08,
        y: b.y + b.height * 0.58,
        width: b.width * 0.84,
        height: b.height * 0.16,
        fontSize: Math.max(8, size * 0.4),
        fontWeight: 500,
        color: '#F1ECFE',
        fontFamily: body,
        textAlign: 'center',
      },
    ];
    return LayoutDraftSchema.parse({ title: '선택 레이어 재디자인 (Mock)', layers });
  }

  const ratio = aw / ah;
  const wide = ratio >= 1.25;
  const tall = ratio < 0.85;

  const titleSize = Math.round(Math.min(200, Math.max(18, unit * (wide ? 0.095 : 0.088))));
  const eyebrowSize = Math.round(Math.max(12, unit * 0.026));
  const subtitleSize = Math.round(Math.max(12, unit * 0.032));
  const ctaSize = Math.round(Math.max(12, unit * 0.027));

  const layers: DraftLayer[] = [];

  if (wide) {
    layers.push(
      {
        type: 'shape',
        shape: 'ellipse',
        name: '강조 원',
        x: r(aw * 0.56),
        y: r(ah * 0.08),
        width: r(aw * 0.36),
        height: r(ah * 0.84),
        fill: soft,
        opacity: 0.32,
      },
      {
        type: 'image',
        name: '메인 이미지 슬롯',
        x: r(aw * 0.57),
        y: r(ah * 0.14),
        width: r(aw * 0.35),
        height: r(ah * 0.72),
      },
      {
        type: 'shape',
        shape: 'rect',
        name: 'CTA 버튼',
        x: r(aw * 0.06),
        y: r(ah * 0.77),
        width: r(aw * 0.2),
        height: r(ah * 0.095),
        fill: accent,
        cornerRadius: r(ah * 0.028),
      },
      {
        type: 'text',
        name: '아이브로우',
        text: eyebrowText.toUpperCase().slice(0, 40),
        x: r(aw * 0.06),
        y: r(ah * 0.16),
        width: r(aw * 0.44),
        height: r(ah * 0.06),
        fontSize: eyebrowSize,
        fontWeight: 700,
        color: accent,
        fontFamily: body,
        letterSpacing: 2,
      },
      {
        type: 'text',
        name: '제목',
        text: titleText,
        x: r(aw * 0.06),
        y: r(ah * 0.24),
        width: r(aw * 0.46),
        height: r(ah * 0.34),
        fontSize: titleSize,
        fontWeight: 800,
        color: dark,
        fontFamily: heading,
        lineHeight: 1.15,
      },
      {
        type: 'text',
        name: '부제',
        text: subtitleText,
        x: r(aw * 0.06),
        y: r(ah * 0.61),
        width: r(aw * 0.44),
        height: r(ah * 0.12),
        fontSize: subtitleSize,
        fontWeight: 500,
        color: '#544E68',
        fontFamily: body,
        lineHeight: 1.4,
      },
      {
        type: 'text',
        name: 'CTA 문구',
        text: '자세히 보기',
        x: r(aw * 0.06),
        y: r(ah * 0.785),
        width: r(aw * 0.2),
        height: r(ah * 0.06),
        fontSize: ctaSize,
        fontWeight: 700,
        color: '#FFFFFF',
        fontFamily: body,
        textAlign: 'center',
      },
    );
  } else {
    const slotY = tall ? 0.46 : 0.54;
    const slotH = tall ? 0.4 : 0.34;
    layers.push(
      {
        type: 'shape',
        shape: 'ellipse',
        name: '강조 원',
        x: r(aw * 0.66),
        y: r(ah * 0.055),
        width: r(unit * 0.3),
        height: r(unit * 0.3),
        fill: soft,
        opacity: 0.35,
      },
      {
        type: 'image',
        name: '메인 이미지 슬롯',
        x: r(aw * 0.08),
        y: r(ah * slotY),
        width: r(aw * 0.84),
        height: r(ah * slotH),
      },
      {
        type: 'shape',
        shape: 'rect',
        name: 'CTA 버튼',
        x: r(aw * 0.08),
        y: r(ah * 0.9),
        width: r(aw * 0.36),
        height: r(unit * 0.075),
        fill: accent,
        cornerRadius: r(unit * 0.03),
      },
      {
        type: 'text',
        name: '아이브로우',
        text: eyebrowText.toUpperCase().slice(0, 40),
        x: r(aw * 0.08),
        y: r(ah * 0.1),
        width: r(aw * 0.6),
        height: r(unit * 0.06),
        fontSize: eyebrowSize,
        fontWeight: 700,
        color: accent,
        fontFamily: body,
        letterSpacing: 2,
      },
      {
        type: 'text',
        name: '제목',
        text: titleText,
        x: r(aw * 0.08),
        y: r(ah * 0.17),
        width: r(aw * 0.82),
        height: r(unit * 0.24),
        fontSize: titleSize,
        fontWeight: 800,
        color: dark,
        fontFamily: heading,
        lineHeight: 1.15,
      },
      {
        type: 'text',
        name: '부제',
        text: subtitleText,
        x: r(aw * 0.08),
        y: r(ah * 0.36),
        width: r(aw * 0.8),
        height: r(unit * 0.1),
        fontSize: subtitleSize,
        fontWeight: 500,
        color: '#544E68',
        fontFamily: body,
        lineHeight: 1.4,
      },
      {
        type: 'text',
        name: 'CTA 문구',
        text: '자세히 보기',
        x: r(aw * 0.08),
        y: r(ah * 0.9 + unit * 0.012),
        width: r(aw * 0.36),
        height: r(unit * 0.06),
        fontSize: ctaSize,
        fontWeight: 700,
        color: '#FFFFFF',
        fontFamily: body,
        textAlign: 'center',
      },
    );
  }

  const draft: LayoutDraft = {
    title: titleText.slice(0, 40),
    background: bg,
    layers,
  };
  return LayoutDraftSchema.parse(draft);
}
