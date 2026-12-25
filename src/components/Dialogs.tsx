import { useState } from 'react';
import { RATIO_PRESETS } from '../domain/defaults';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, IconButton, Modal, NumberField } from './ui';

export function ResizeDialog() {
  const state = useEditor();
  const open = state.resizeOpen;
  const [ratioId, setRatioId] = useState<string>('16:9');
  const [width, setWidth] = useState(1600);
  const [height, setHeight] = useState(900);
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

  return (
    <Modal
      title="크기 변경 — 복제본 만들기"
      onClose={() => editorStore.closeResize()}
      testId="resize-dialog"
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
        현재 아트보드: <strong>{aw} × {ah} px</strong>. 원본은 그대로 두고, 레이어를 비율에 맞춰 가운데로 재배치한{' '}
        <strong>복제본</strong>을 새 프로젝트로 만들어요.
      </p>
      <div className="field">
        <span className="field-label">비율 프리셋</span>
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
      <p className="prop-hint">배율: {Math.round(Math.min(width / aw, height / ah) * 100)}% 균등 스케일 · 가운데 정렬</p>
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
