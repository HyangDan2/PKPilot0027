import { useEffect, useState } from 'react';
import { evaluateExportBudget } from '../editor/exporters';
import { editorStore, type ExportFormat } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, Modal } from './ui';

const FORMATS: Array<{ id: ExportFormat; label: string; hint: string }> = [
  { id: 'png', label: 'PNG', hint: '이미지' },
  { id: 'pdf', label: 'PDF', hint: '인쇄·문서' },
  { id: 'svg', label: 'SVG', hint: '벡터' },
];

const SCALES: Array<1 | 2 | 3> = [1, 2, 3];

/**
 * R3.0 export dialog: format, resolution scale, transparent PNG, multi-page
 * PDF with print bleed + crop marks, and a batch ZIP of every page.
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
  const budget = evaluateExportBudget(doc, scale);
  const activeW = Math.round(doc.artboard.width * scale);
  const activeH = Math.round(doc.artboard.height * scale);
  const last = state.lastExport;
  const effectiveFormat: ExportFormat = format;

  return (
    <Modal
      title="다운로드"
      width={600}
      onClose={() => editorStore.setExportMenuOpen(false)}
      testId="export-menu"
      footer={
        <>
          <Button variant="ghost" onClick={() => editorStore.setExportMenuOpen(false)}>
            닫기
          </Button>
          <Button
            variant="secondary"
            icon="folder"
            data-testid="export-zip"
            disabled={state.exporting}
            onClick={() => void editorStore.runBatchZip({ scale, transparent })}
          >
            전체 페이지 ZIP ({pageCount}장 + manifest)
          </Button>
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
        <div className="export-section">
          <span className="field-label">형식</span>
          <div className="segmented export-format-tabs" role="group" aria-label="내보내기 형식">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                type="button"
                data-testid={`export-format-${f.id}`}
                aria-pressed={format === f.id}
                className={format === f.id ? 'is-active' : ''}
                onClick={() => setFormat(f.id)}
              >
                {f.label} <small>{f.hint}</small>
              </button>
            ))}
          </div>
        </div>

        {format !== 'svg' ? (
          <div className="export-section">
            <span className="field-label">해상도 배율</span>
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
                    <small>
                      {b.width}×{b.height}
                    </small>
                  </button>
                );
              })}
            </div>
            {!budget.allowed ? (
              <p className="export-warn" role="alert">
                {budget.reason} — 배율을 낮추거나 아트보드를 줄여 주세요.
              </p>
            ) : (
              <p className="field-hint">
                현재 페이지 출력: <strong data-testid="export-output-size">{activeW}×{activeH}px</strong> · 프로젝트 {pageCount}페이지
              </p>
            )}
          </div>
        ) : (
          <p className="field-hint">SVG는 글자·도형이 편집 가능한 벡터로 현재 페이지만 내보내요. 여러 페이지는 페이지별로 저장해 주세요.</p>
        )}

        {format === 'png' ? (
          <div className="export-section">
            <label className="check-row">
              <input
                type="checkbox"
                checked={transparent}
                data-testid="export-transparent"
                onChange={(e) => setTransparent(e.target.checked)}
              />
              <span>투명 배경으로 저장 (아트보드 배경을 빼고 레이어만 남겨요)</span>
            </label>
          </div>
        ) : null}

        {format === 'pdf' ? (
          <div className="export-section">
            <label className="check-row">
              <input
                type="checkbox"
                checked={allPages}
                disabled={pageCount <= 1}
                data-testid="export-all-pages"
                onChange={(e) => setAllPages(e.target.checked)}
              />
              <span>
                모든 페이지를 하나의 PDF로 ({pageCount}페이지{pageCount <= 1 ? ' · 페이지가 1장이에요' : ''})
              </span>
            </label>
            <div className="export-inline">
              <label className="field field-inline">
                <span className="field-label">인쇄 여백(블리드)</span>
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
                <span>재단 표시(크롭 마크)</span>
              </label>
            </div>
            <p className="field-hint">
              페이지마다 자기 규격(1:1 · 4:5 · 16:9 · 9:16) 그대로 PDF 페이지가 만들어져요.
            </p>
          </div>
        ) : null}

        <div className="export-section export-zip-note">
          <p className="field-hint">
            ZIP 일괄 내보내기: 모든 페이지를 {scale}× PNG로 렌더링해 <code>01-….png</code>, <code>manifest.json</code>과 함께 표준 ZIP으로
            묶어요. (현재 {pageCount + 1}개 항목)
          </p>
        </div>

        {last ? (
          <p className="export-last" data-testid="export-last">
            마지막 저장: {last.filename} · {Math.round(last.bytes / 1024)} KB · {last.detail}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
