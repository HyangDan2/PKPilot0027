import { useState } from 'react';
import { RATIO_PRESETS, RATIOS } from '../domain/defaults';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, IconButton, Modal, NumberField } from './ui';

export function ResizeDialog() {
  const state = useEditor();
  const open = state.resizeOpen;
  const [ratioId, setRatioId] = useState<string>('16:9');
  const [width, setWidth] = useState(1600);
  const [height, setHeight] = useState(900);
  const [reconfigId, setReconfigId] = useState<string>(() => {
    const hit = RATIOS.find((r) => r.width === state.doc.artboard.width && r.height === state.doc.artboard.height);
    return hit?.id ?? 'wide';
  });
  if (!open) return null;

  const { width: aw, height: ah } = state.doc.artboard;
  const chooseRatio = (id: string) => {
    setRatioId(id);
    const preset = RATIO_PRESETS.find((p) => p.id === id);
    if (preset) {
      setWidth(preset.width);
      setHeight(preset.height);
    }
  };
  const reconfigSpec = RATIOS.find((r) => r.id === reconfigId) ?? RATIOS[0];

  return (
    <Modal
      title="크기 변경 · 비율 재구성"
      onClose={() => editorStore.closeResize()}
      testId="resize-dialog"
      width={560}
      footer={
        <>
          <Button variant="ghost" onClick={() => editorStore.closeResize()}>
            취소
          </Button>
          <Button
            variant="primary"
            icon="resize"
            data-testid="resize-apply"
            onClick={() => void editorStore.resizeToCopy(width, height)}
          >
            복제본 만들기 ({width}×{height})
          </Button>
        </>
      }
    >
      <p className="dialog-lead">
        현재 아트보드: <strong>{aw} × {ah} px</strong>. 두 가지 방법 중에서 골라요.
      </p>

      <section className="reconfig-section" data-testid="reconfig-section">
        <div className="field">
          <span className="field-label">① 이 디자인을 다른 비율로 재구성 (같은 페이지 · 레이어 유지 · Undo 가능)</span>
          <div className="preset-grid">
            {RATIOS.map((r) => (
              <button
                key={r.id}
                type="button"
                data-testid={`reconfig-preset-${r.ratio.replace(':', 'x')}`}
                className={`preset-card ${reconfigId === r.id ? 'is-active' : ''}`}
                onClick={() => setReconfigId(r.id)}
              >
                <strong>{r.ratio}</strong>
                <small>
                  {r.width}×{r.height}
                </small>
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            icon="resize"
            data-testid="reconfig-apply"
            disabled={reconfigSpec.width === aw && reconfigSpec.height === ah}
            onClick={() => editorStore.reconfigureActiveRatio(reconfigSpec.width, reconfigSpec.height)}
          >
            {reconfigSpec.ratio} ({reconfigSpec.width}×{reconfigSpec.height})로 재구성
          </Button>
          <p className="prop-hint">
            모든 레이어를 편집 가능한 상태로 두고 비율에 맞게 재배치해요. 꽉 찬 사진은 새 비율에 맞게 다시 잘라(크롭) 늘어나지 않게 하고,
            제목 글자 크기는 두 축 배율의 균형으로 조정합니다. 잠긴 레이어도 함께 재배치되며 Undo 한 번으로 되돌아가요.
          </p>
        </div>
      </section>

      <section className="copy-resize-section">
        <div className="field">
          <span className="field-label">② 원본은 그대로 두고 복제본을 새 프로젝트로 만들기</span>
          <div className="preset-grid">
            {RATIO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-testid={`resize-preset-${preset.id.replace(':', 'x')}`}
                className={`preset-card ${ratioId === preset.id ? 'is-active' : ''}`}
                onClick={() => chooseRatio(preset.id)}
              >
                <strong>{preset.label}</strong>
                <small>
                  {preset.width}×{preset.height}
                </small>
              </button>
            ))}
            <button
              type="button"
              className={`preset-card ${ratioId === 'custom' ? 'is-active' : ''}`}
              onClick={() => setRatioId('custom')}
            >
              <strong>사용자 지정</strong>
              <small>직접 입력</small>
            </button>
          </div>
        </div>
        <div className="field-grid-2">
          <NumberField label="너비" suffix="px" min={16} max={6000} value={width} onChange={setWidth} testId="resize-width" />
          <NumberField label="높이" suffix="px" min={16} max={6000} value={height} onChange={setHeight} testId="resize-height" />
        </div>
        <p className="prop-hint">
          배율: {Math.round(Math.min(width / aw, height / ah) * 100)}% 균등 스케일 · 가운데 정렬 · 새 프로젝트로 열림
        </p>
      </section>
    </Modal>
  );
}

export function ToastView() {
  const state = useEditor();
  if (!state.toast) return null;
  const { kind, text } = state.toast;
  return (
    <div className={`toast toast-${kind}`} role={kind === 'error' ? 'alert' : 'status'} data-testid="toast">
      <span>{text}</span>
      <IconButton icon="x" label="알림 닫기" onClick={() => editorStore.dismissToast()} size={15} />
    </div>
  );
}
