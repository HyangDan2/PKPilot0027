import { fontStack } from '../domain/schema';
import { FONT_PAIRINGS, PALETTES, SPACING_PRESETS, applyPalette } from '../domain/tokens';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';

/**
 * R1.1 design tokens: swap the whole palette, font pairing or typography
 * density in one tap. Every action is a single undoable document step and
 * never touches locked layers.
 */
export function TokensPanel() {
  const state = useEditor();
  const { doc } = state;
  const currentBg = doc.artboard.background.toUpperCase();

  const previewPalette = (paletteId: string) => {
    // Show the change count using the same pure function the store applies (on a clone).
    const palette = PALETTES.find((p) => p.id === paletteId);
    if (!palette) return 0;
    const clone = structuredClone(doc);
    return applyPalette(clone, palette);
  };

  return (
    <div className="prop-body tokens-panel" data-testid="tokens-panel">
      <section className="token-section">
        <div className="token-head">
          <strong>팔레트</strong>
          <small>한 번에 전체 색을 바꿔요</small>
        </div>
        <div className="palette-grid" role="group" aria-label="팔레트 프리셋">
          {PALETTES.map((p) => {
            const active = p.bg.toUpperCase() === currentBg;
            return (
              <button
                key={p.id}
                type="button"
                className={`palette-card${active ? ' is-active' : ''}`}
                data-testid={`palette-${p.id}`}
                aria-label={`${p.name} 팔레트 적용`}
                title={`${p.name} 팔레트 적용`}
                onClick={() => editorStore.applyPaletteToken(p)}
              >
                <span className="palette-swatches" aria-hidden="true">
                  <i style={{ background: p.bg }} />
                  <i style={{ background: p.primary }} />
                  <i style={{ background: p.accent }} />
                  <i style={{ background: p.text }} />
                </span>
                <span className="palette-name">{p.name}</span>
                <em className="palette-count">{previewPalette(p.id)}색</em>
              </button>
            );
          })}
        </div>
      </section>

      <section className="token-section">
        <div className="token-head">
          <strong>폰트 페어링</strong>
          <small>제목과 본문 서체를 함께</small>
        </div>
        <div className="pairing-list" role="group" aria-label="폰트 페어링 프리셋">
          {FONT_PAIRINGS.map((pair) => (
            <button
              key={pair.id}
              type="button"
              className="pairing-card"
              data-testid={`pairing-${pair.id}`}
              onClick={() => editorStore.applyFontPairingToken(pair)}
            >
              <span className="pairing-sample" style={{ fontFamily: fontStack(pair.heading) }} aria-hidden="true">
                Aa 한글
              </span>
              <span className="pairing-text">
                <strong>{pair.name}</strong>
                <small>
                  {pair.heading} · {pair.body}
                </small>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="token-section">
        <div className="token-head">
          <strong>조판 밀도</strong>
          <small>행간과 자간을 조절해요</small>
        </div>
        <div className="segmented token-spacing" role="group" aria-label="조판 밀도">
          {SPACING_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              data-testid={`spacing-${preset.id}`}
              onClick={() => editorStore.applySpacingToken(preset.id)}
            >
              {preset.name}
            </button>
          ))}
        </div>
        <p className="prop-hint">
          지금 문서 점검: 텍스트 {doc.layers.filter((l) => l.type === 'text').length}개 · 도형{' '}
          {doc.layers.filter((l) => l.type === 'shape').length}개 · 이미지 {doc.layers.filter((l) => l.type === 'image').length}개
        </p>
      </section>
    </div>
  );
}
