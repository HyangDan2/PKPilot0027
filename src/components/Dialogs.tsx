import { useMemo, useState } from 'react';
import { providerInfo } from '../ai/providers';
import { PRESETS, RATIO_PRESETS } from '../domain/defaults';
import { editorStore } from '../store/store';
import { evaluateExportBudget, MAX_EXPORT_PIXELS, MAX_EXPORT_SIDE } from '../editor/exporters';
import { useEditor } from '../store/useEditor';
import { Button, IconButton, Modal, NumberField, Segmented } from './ui';

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

export function NewProjectDialog() {
  const state = useEditor();
  const open = state.dialogs.newProject;
  const [name, setName] = useState('새 디자인');
  const [presetId, setPresetId] = useState<string>('square');
  const [width, setWidth] = useState(1080);
  const [height, setHeight] = useState(1080);
  const [starter, setStarter] = useState(true);
  if (!open) return null;

  const choosePreset = (id: string) => {
    setPresetId(id);
    const preset = PRESETS.find((p) => p.id === id);
    if (preset) {
      setWidth(preset.width);
      setHeight(preset.height);
    }
  };

  return (
    <Modal
      title="새 프로젝트"
      onClose={() => editorStore.closeDialog('newProject')}
      testId="new-project-dialog"
      footer={
        <>
          <Button variant="ghost" onClick={() => editorStore.closeDialog('newProject')}>
            취소
          </Button>
          <Button
            variant="primary"
            icon="check"
            data-testid="new-project-create"
            onClick={() => {
              const preset = PRESETS.find((p) => p.id === presetId);
              const w = presetId === 'custom' ? width : (preset?.width ?? width);
              const h = presetId === 'custom' ? height : (preset?.height ?? height);
              void editorStore.newProject({ name, width: w, height: h, withStarter: starter });
            }}
          >
            만들기
          </Button>
        </>
      }
    >
      <label className="field">
        <span className="field-label">프로젝트 이름</span>
        <input type="text" value={name} maxLength={120} data-testid="new-project-name" onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="field">
        <span className="field-label">크기 프리셋</span>
        <div className="preset-grid">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`preset-card ${presetId === preset.id ? 'is-active' : ''}`}
              onClick={() => choosePreset(preset.id)}
            >
              <strong>{preset.label}</strong>
              <small>
                {preset.width}×{preset.height}
              </small>
            </button>
          ))}
          <button
            type="button"
            className={`preset-card ${presetId === 'custom' ? 'is-active' : ''}`}
            onClick={() => setPresetId('custom')}
          >
            <strong>사용자 지정</strong>
            <small>직접 입력</small>
          </button>
        </div>
      </div>
      {presetId === 'custom' ? (
        <div className="field-grid-2">
          <NumberField label="너비" suffix="px" min={16} max={6000} value={width} onChange={setWidth} testId="new-project-width" />
          <NumberField label="높이" suffix="px" min={16} max={6000} value={height} onChange={setHeight} testId="new-project-height" />
        </div>
      ) : null}
      <label className="check-row">
        <input type="checkbox" checked={starter} onChange={(e) => setStarter(e.target.checked)} />
        <span>스타터 레이아웃 포함(제목·부제·이미지 슬롯·도형)</span>
      </label>
    </Modal>
  );
}

export function ProjectsDialog() {
  const state = useEditor();
  if (!state.dialogs.projects) return null;
  return (
    <Modal
      title="프로젝트"
      width={600}
      onClose={() => editorStore.closeDialog('projects')}
      testId="projects-dialog"
      footer={
        <>
          <Button variant="secondary" icon="fileplus" onClick={() => editorStore.openDialog('newProject')}>
            새 프로젝트
          </Button>
          <Button variant="primary" onClick={() => editorStore.closeDialog('projects')}>
            닫기
          </Button>
        </>
      }
    >
      <div className="project-list" data-testid="projects-list">
        {state.projects.map((project) => {
          const current = project.id === state.doc.id;
          const size = project.doc?.artboard;
          return (
            <div key={project.id} className={`project-row ${current ? 'is-current' : ''}`} data-testid="project-row">
              <div className="project-info">
                <strong>
                  {project.name} {current ? <em className="current-chip">현재</em> : null}
                </strong>
                <small>
                  {size ? `${size.width}×${size.height}px · 레이어 ${project.doc.layers.length}개 · ` : ''}
                  {formatTime(project.updatedAt)}
                </small>
              </div>
              <div className="project-actions">
                <Button
                  variant="secondary"
                  data-testid="project-open"
                  disabled={current}
                  onClick={() => void editorStore.openProject(project.id)}
                >
                  열기
                </Button>
                <Button variant="ghost" data-testid="project-duplicate" onClick={() => void editorStore.duplicateProject(project.id)}>
                  복제
                </Button>
                <Button
                  variant="ghost"
                  data-testid="project-delete"
                  disabled={state.projects.length <= 1}
                  onClick={() => {
                    if (window.confirm(`"${project.name}" 프로젝트를 삭제할까요?`)) void editorStore.deleteProject(project.id);
                  }}
                >
                  삭제
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="prop-hint">
        프로젝트는 이 브라우저의 IndexedDB에 저장됩니다. 패키지(.hd2design.json)로 내보내 다른 기기로 옮길 수 있습니다.
      </p>
    </Modal>
  );
}

export function ResizeDialog() {
  const state = useEditor();
  const open = state.dialogs.resize;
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
      title="크기 변경 — 복제본으로 재배치"
      onClose={() => editorStore.closeDialog('resize')}
      testId="resize-dialog"
      footer={
        <>
          <Button variant="ghost" onClick={() => editorStore.closeDialog('resize')}>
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
        현재 아트보드: <strong>{aw} × {ah} px</strong>. 원본은 그대로 보존되고, 모든 레이어를 균등 비율(contain)로
        줄이거나 늘린 뒤 가운데로 재배치한 <strong>복제본</strong>을 새 프로젝트로 만듭니다. 텍스트 왜곡이나
        무조건 늘이기는 하지 않으며, 복제본에서 수동으로 다시 보정할 수 있습니다.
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

export function ExportDialog() {
  const state = useEditor();
  const [format, setFormat] = useState<'png' | 'svg' | 'pdf'>('png');
  const [scale, setScale] = useState<number>(2);
  if (!state.dialogs.export) return null;
  const { width: aw, height: ah } = state.doc.artboard;
  const px = { width: Math.round(aw * scale), height: Math.round(ah * scale) };
  const pt = { width: Math.round(aw * 0.75 * 100) / 100, height: Math.round(ah * 0.75 * 100) / 100 };
  const orientation = aw >= ah ? 'landscape' : 'portrait';
  const result = state.lastExport;
  // REV01 P2: raster export budget (PNG/PDF) is checked before any canvas allocation.
  const budget = format === 'svg' ? null : evaluateExportBudget(state.doc, scale);
  const overLimit = budget !== null && !budget.allowed;
  const estimateMb = budget ? Math.round(budget.rgbaBytes / (1024 * 1024)) : 0;

  return (
    <Modal
      title="내보내기"
      width={560}
      onClose={() => editorStore.closeDialog('export')}
      testId="export-dialog"
      footer={
        <>
          <Button variant="ghost" onClick={() => editorStore.closeDialog('export')}>
            닫기
          </Button>
          <Button
            variant="primary"
            icon="download"
            data-testid="export-run"
            disabled={state.exporting || overLimit}
            onClick={() => void editorStore.runExport(format, scale)}
          >
            {state.exporting ? '내보내는 중…' : `${format.toUpperCase()} 내보내기`}
          </Button>
        </>
      }
    >
      <div className="field">
        <span className="field-label">형식</span>
        <Segmented<'png' | 'svg' | 'pdf'>
          label="내보내기 형식"
          value={format}
          options={[
            { value: 'png', label: 'PNG 고해상도' },
            { value: 'svg', label: 'SVG 벡터' },
            { value: 'pdf', label: 'PDF' },
          ]}
          onChange={setFormat}
        />
      </div>

      {format !== 'svg' ? (
        <div className="field">
          <span className="field-label">해상도 배율</span>
          <Segmented<string>
            label="해상도 배율"
            value={String(scale)}
            options={[1, 2, 3, 4].map((s) => ({ value: String(s), label: `${s}x` }))}
            onChange={(v) => setScale(Number(v))}
          />
        </div>
      ) : null}

      <div className="export-summary" data-testid="export-summary">
        {format === 'png' ? (
          <>
            <strong>
              {px.width} × {px.height} px
            </strong>
            <span>
              PNG · {scale}x · 아트보드 전체(UI·선택 핸들·줌 제외)
              {budget ? ` · 추정 RGBA 약 ${estimateMb} MB` : ''}
            </span>
            <code data-testid="export-px">
              {px.width}×{px.height}
            </code>
          </>
        ) : null}
        {format === 'pdf' ? (
          <>
            <strong>
              {pt.width} × {pt.height} pt ({orientation})
            </strong>
            <span>
              PDF · 96dpi 기준 정확한 페이지 크기·방향 · {scale}x 해상도 래스터 포함
              {budget ? ` · 추정 RGBA 약 ${estimateMb} MB` : ''}
            </span>
            <code>
              {aw}×{ah}px → {pt.width}×{pt.height}pt
            </code>
          </>
        ) : null}
        {format === 'svg' ? (
          <>
            <strong>
              {aw} × {ah} (viewBox 0 0 {aw} {ah})
            </strong>
            <span>SVG · 도형·텍스트는 실제 벡터, 이미지는 원본 데이터를 포함</span>
            <small>
              글꼴은 시스템 글꼴을 참조하므로 다른 뷰어에서 대체될 수 있고, 이미지 슬롯·잘린 레이어처럼 SVG로
              표현하지 못하는 부분은 결과에 경고로 표기됩니다.
            </small>
          </>
        ) : null}
      </div>

      {overLimit && budget ? (
        <div className="export-limit" role="alert" data-testid="export-limit-warning">
          <strong>
            내보내기 상한 초과 — {budget.width} × {budget.height} px ({budget.pixels.toLocaleString('ko-KR')} px · RGBA 약{' '}
            {estimateMb} MB)
          </strong>
          <span>
            이 앱은 한 번에 {MAX_EXPORT_PIXELS.toLocaleString('ko-KR')} px · 축당 {MAX_EXPORT_SIDE} px까지 렌더링합니다.
            상한을 넘는 출력은 canvas를 할당하기 전에 차단되며 원본 디자인은 변경되지 않습니다.
          </span>
          {budget.recommendedScale >= 1 ? (
            <Button
              variant="secondary"
              icon="check"
              data-testid="export-apply-recommended"
              onClick={() => setScale(budget.recommendedScale)}
            >
              권장 배율 {budget.recommendedScale}x 적용 ({Math.round(aw * budget.recommendedScale)}×{Math.round(ah * budget.recommendedScale)})
            </Button>
          ) : (
            <span>
              1x도 상한을 넘습니다. 크기 변경(복제본)으로 아트보드를 줄인 뒤 내보내 주세요.
            </span>
          )}
        </div>
      ) : null}

      {result ? (
        <div className="export-result" data-testid="export-result" role="status">
          <strong>마지막 결과: {result.filename}</strong>
          <span>
            {result.detail} · {Math.round(result.bytes / 1024)} KB
          </span>
          {result.warnings.length ? (
            <ul>
              {result.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <p className="prop-hint">
        내보내기는 별도 화면 없이 브라우저에서만 수행되며, 모델 호출이나 외부 전송이 없습니다. 실패하더라도 원본
        디자인은 변경되지 않습니다.
      </p>
    </Modal>
  );
}

export function AiPreviewModal() {
  const state = useEditor();
  const ai = state.ai;
  const preview = ai.preview;
  const layers = useMemo(() => preview?.layers ?? [], [preview]);
  if (ai.status !== 'preview' || !preview) return null;
  const info = providerInfo(ai.provider);

  return (
    <Modal
      title="AI 초안 미리보기"
      width={780}
      onClose={() => editorStore.aiCancelPreview()}
      testId="ai-preview-dialog"
      footer={
        <>
          <Button variant="ghost" data-testid="preview-cancel" onClick={() => editorStore.aiCancelPreview()}>
            취소
          </Button>
          <Button variant="primary" icon="check" data-testid="preview-apply" onClick={() => editorStore.aiApplyPreview()}>
            적용 (Undo로 되돌리기 가능)
          </Button>
        </>
      }
    >
      <div className="preview-head">
        <span className={`ai-badge ${info.live ? 'is-live' : 'is-mock'}`} data-testid="preview-mode-badge">
          {info.live ? `Live · ${info.short}` : 'Mock · 개발/테스트 전용'}
        </span>
        <strong>{preview.title}</strong>
        <span className="preview-scope">
          {preview.mode === 'artboard' ? '아트보드 전체 새 구성' : `선택 레이어 ${preview.selectedIds.length}개 재디자인`}
        </span>
      </div>
      <div className="preview-grid">
        <div className="preview-image-wrap">
          <img src={preview.imageDataUrl} alt="AI 초안 미리보기" data-testid="ai-preview-image" />
        </div>
        <div className="preview-layers">
          <h4>초안 레이어 {layers.length}개</h4>
          <ul>
            {layers.map((layer) => (
              <li key={layer.id}>
                <span className="preview-type">{layer.type === 'text' ? 'T' : layer.type === 'shape' ? '■' : '▣'}</span>
                <span className="preview-name">{layer.name}</span>
                {layer.type === 'text' ? <span className="preview-meta">{layer.text.slice(0, 28)}</span> : null}
                {layer.type === 'image' ? <span className="preview-meta">이미지 슬롯</span> : null}
              </li>
            ))}
          </ul>
          <p className="prop-hint">
            아직 현재 디자인에는 반영되지 않았습니다. <strong>적용</strong>을 누르면 반영되고, Undo(Ctrl+Z)로 이전 상태를
            되돌릴 수 있습니다.
          </p>
        </div>
      </div>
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
