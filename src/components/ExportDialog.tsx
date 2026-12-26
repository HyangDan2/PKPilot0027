import { useEffect, useState } from 'react';
import { evaluateExportBudget } from '../editor/exporters';
import { editorStore, type ExportFormat } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon, type IconName } from './icons';
import { Button, Modal } from './ui';

const FORMATS: Array<{ id: ExportFormat; label: string; hint: string; icon: IconName }> = [
  { id: 'png', label: 'PNG', hint: '이미지', icon: 'image' },
  { id: 'pdf', label: 'PDF', hint: '인쇄·문서', icon: 'fileplus' },
  { id: 'svg', label: 'SVG', hint: '벡터', icon: 'layers' },
];

const SCALES: Array<1 | 2 | 3> = [1, 2, 3];

/**
 * Export dialog: pick a format → download.
 * Only the options that matter for the chosen format (and page count) appear:
 * scale / transparent for PNG, print options for PDF, ZIP only for multi-page.
 */
export function ExportDialog() {
  const state = useEditor();
  const open = state.exportMenuOpen;
  const [format, setFormat] = useState<ExportFormat>('png');
  const [scale, setScale] = useState<1 | 2 | 3>(2);
  const [transparent, setTransparent] = useState(false);
  const [allPages, setAllPages] = useState(true);
  const [bleedMm, setBleedMm] = useState(0);
  const [cropMarks, setCropMarks] = useState(false);

  useEffect(() => {
    if (!open) return;
    // every time the dialog opens it starts from the safe, most common export: PNG 2×
    setFormat('png');
    setScale(2);
    setTransparent(false);
    setAllPages(true);
    setBleedMm(0);
    setCropMarks(false);
  }, [open]);

  if (!open) return null;
  const doc = state.doc;
  const pageCount = doc.pages.length;
  const multi = pageCount > 1;
  const budget = evaluateExportBudget(doc, scale);
  const activeW = Math.round(doc.artboard.width * scale);
  const activeH = Math.round(doc.artboard.height * scale);
  const last = state.lastExport;
  const effectiveFormat: ExportFormat = format;

  return (
    <Modal
      title="다운로드"
      width={560}
      onClose={() => editorStore.setExportMenuOpen(false)}
      testId="export-menu"
      footer={
        <>
          <Button variant="ghost" onClick={() => editorStore.setExportMenuOpen(false)}>
            닫기
          </Button>
          {multi && format !== 'svg' ? (
            <Button
              variant="secondary"
              icon="folder"
              data-testid="export-zip"
              disabled={state.exporting}
              title="모든 페이지를 PNG로 묶어 ZIP으로 저장"
              onClick={() => void editorStore.runBatchZip({ scale, transparent })}
            >
              전체 페이지 ZIP
            </Button>
          ) : null}
          <Button
            variant="primary"
            icon="download"
            data-testid={`export-${effectiveFormat}`}
            disabled={state.exporting || (effectiveFormat !== 'svg' && !budget.allowed)}
            onClick={() =>
              void editorStore.runExport(effectiveFormat, {
                scale: effectiveFormat === 'svg' ? 1 : scale,
                transparent: effectiveFormat === 'png' ? transparent : false,
                allPages: effectiveFormat === 'pdf' ? allPages : false,
                bleedMm: effectiveFormat === 'pdf' ? bleedMm : 0,
                cropMarks: effectiveFormat === 'pdf' ? cropMarks : false,
              })
            }
          >
            {state.exporting ? '내보내는 중…' : `${effectiveFormat.toUpperCase()}로 저장`}
          </Button>
        </>
      }
    >
      <div className="export-form">
        <div className="export-formats" role="group" aria-label="내보내기 형식">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              type="button"
              data-testid={`export-format-${f.id}`}
              aria-pressed={format === f.id}
              className={`export-format-card${format === f.id ? ' is-active' : ''}`}
              onClick={() => setFormat(f.id)}
            >
              <span className="export-format-icon" aria-hidden="true">
                <Icon name={f.icon} size={20} />
              </span>
              <strong>{f.label}</strong>
              <small>{f.hint}</small>
            </button>
          ))}
        </div>

        {format !== 'svg' ? (
          <div className="export-section export-scale-row">
            <span className="field-label">배율</span>
            <div className="scale-options" role="group" aria-label="해상도 배율">
              {SCALES.map((s) => {
                const b = evaluateExportBudget(doc, s);
                const active = scale === s;
                return (
                  <button
                    key={s}
                    type="button"
                    className={`scale-card${active ? ' is-active' : ''}`}
                    data-testid={`export-scale-${s}`}
                    aria-pressed={active}
                    disabled={!b.allowed}
                    title={b.allowed ? `${b.width}×${b.height} px` : b.reason ?? '상한 초과'}
                    onClick={() => setScale(s)}
                  >
                    <strong>{s}×</strong>
                  </button>
                );
              })}
            </div>
            <span className="export-output-size" data-testid="export-output-size">
              {activeW}×{activeH}px
            </span>
          </div>
        ) : (
          <p className="field-hint">SVG — 글자·도형을 편집 가능한 벡터로 현재 페이지만 저장해요.</p>
        )}

        {format !== 'svg' && !budget.allowed ? (
          <p className="export-warn" role="alert">
            {budget.reason} — 배율을 낮추거나 아트보드를 줄여 주세요.
          </p>
        ) : null}

        {format === 'png' ? (
          <label className="check-row">
            <input
              type="checkbox"
              checked={transparent}
              data-testid="export-transparent"
              onChange={(e) => setTransparent(e.target.checked)}
            />
            <span>투명 배경</span>
          </label>
        ) : null}

        {format === 'pdf' ? (
          <>
            {multi ? (
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={allPages}
                  data-testid="export-all-pages"
                  onChange={(e) => setAllPages(e.target.checked)}
                />
                <span>모든 페이지를 하나의 PDF로 ({pageCount}페이지)</span>
              </label>
            ) : null}
            <p className="field-hint" data-testid="export-pdf-note">
              PDF는 현재 페이지를 고해상도 래스터 이미지로 담아요(한글 글꼴 임베드 없음). 글자·도형을 편집 가능한 벡터로
              받으려면 SVG 내보내기(현재 페이지)를 쓰세요 — 실제 텍스트·벡터 PDF는 향후 로드맵입니다.
            </p>
            <div className="export-inline">
              <label className="field field-inline">
                <span className="field-label">인쇄 여백 (블리드)</span>
                <select value={bleedMm} data-testid="export-bleed" onChange={(e) => setBleedMm(Number(e.target.value))}>
                  <option value={0}>없음</option>
                  <option value={3}>3 mm</option>
                  <option value={5}>5 mm</option>
                </select>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={cropMarks}
                  data-testid="export-crop-marks"
                  onChange={(e) => setCropMarks(e.target.checked)}
                />
                <span>재단 표시</span>
              </label>
            </div>
          </>
        ) : null}

        {multi && format !== 'svg' ? (
          <p className="field-hint">ZIP — 페이지 {pageCount}장을 PNG로 묶어 한 번에 받아요.</p>
        ) : null}

        {last ? (
          <p className="export-last" data-testid="export-last">
            마지막 저장: {last.filename} · {Math.round(last.bytes / 1024)} KB · {last.detail}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
