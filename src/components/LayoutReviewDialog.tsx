import { useMemo, useState } from 'react';
import { createCanvasTextMeasure, reviewDocumentLayout, type LayoutIssue } from '../domain/layoutReview';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, Modal } from './ui';

const KIND_LABEL: Record<LayoutIssue['kind'], string> = {
  text_overflow: '글자 넘침',
  out_of_bounds: '아트보드 이탈',
  contrast: '명암 대비',
  low_resolution: '해상도',
  print_dpi: '인쇄 PPI',
};

/**
 * REV06 Phase 2 — render-based layout diagnostic dialog.
 * Reads the current editable document (canvas text measurement in the browser),
 * reports genuine issues and offers ONE bounded auto-fix pass (undoable).
 */
export function LayoutReviewDialog() {
  const state = useEditor();
  const open = state.layoutReviewOpen;
  const [fixNote, setFixNote] = useState<string | null>(null);

  const result = useMemo(() => {
    if (!open) return null;
    return reviewDocumentLayout(state.doc, state.assets, { measureText: createCanvasTextMeasure() });
  }, [open, state.doc, state.assets]);

  if (!open || !result) return null;
  const warnings = result.issues.filter((i) => i.severity === 'warning');
  const infos = result.issues.filter((i) => i.severity === 'info');
  const fixable = warnings.filter((i) => i.autoFixable).length;
  const pageCount = state.doc.pages.length;

  const onAutoFix = () => {
    const res = editorStore.applyLayoutAutoFix();
    if (!res) return;
    setFixNote(
      res.fixes > 0
        ? `자동 보정 ${res.fixes}건을 적용했어요. 남은 항목 ${res.remaining}건은 직접 확인해 주세요.`
        : '자동으로 고칠 수 있는 항목이 없어요.',
    );
  };

  return (
    <Modal
      title="레이아웃 진단"
      width={560}
      onClose={() => {
        setFixNote(null);
        editorStore.closeLayoutReview();
      }}
      testId="layout-review-dialog"
      footer={
        <>
          <Button
            variant="ghost"
            data-testid="layout-review-close"
            onClick={() => {
              setFixNote(null);
              editorStore.closeLayoutReview();
            }}
          >
            닫기
          </Button>
          <Button
            variant="secondary"
            icon="check"
            data-testid="layout-review-autofix"
            disabled={fixable === 0}
            onClick={onAutoFix}
          >
            자동 보정 1회{fixable > 0 ? ` (${fixable}건)` : ''}
          </Button>
        </>
      }
    >
      <div className="layout-review" data-testid="layout-review-body">
        <p className="layout-review-summary" data-testid="layout-review-summary">
          {pageCount > 1 ? `${result.counts.pages}페이지 · ` : ''}글자 {result.counts.texts} · 도형 {result.counts.shapes} · 이미지{' '}
          {result.counts.images}개를 검사했어요.{' '}
          {warnings.length === 0 ? '경고 없음 — 글자 넘침·대비·해상도·아트보드 이탈 문제를 찾지 못했어요.' : `고칠 항목 ${warnings.length}건.`}
        </p>

        {fixNote ? (
          <p className="layout-review-fix-note" role="status" data-testid="layout-review-fix-note">
            {fixNote}
          </p>
        ) : null}

        {warnings.length > 0 ? (
          <ul className="layout-review-list" data-testid="layout-review-list">
            {warnings.map((issue, i) => (
              <li
                key={`${issue.pageIndex}-${issue.layerId}-${issue.kind}-${i}`}
                className="layout-review-item"
                data-testid="layout-review-issue"
                data-issue-kind={issue.kind}
              >
                <span className={`layout-review-kind kind-${issue.kind}`}>{KIND_LABEL[issue.kind]}</span>
                <div className="layout-review-copy">
                  <strong>
                    {issue.layerName}
                    {pageCount > 1 ? <small> · {issue.pageName}</small> : null}
                  </strong>
                  <p>{issue.message}</p>
                </div>
                <span className={`layout-review-fix ${issue.autoFixable ? 'is-auto' : ''}`}>
                  {issue.autoFixable ? '자동 보정 가능' : '직접 수정'}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="layout-review-ok" data-testid="layout-review-ok">
            눈에 띄는 결함이 없어요. 사진 위에 얹은 글자는 의도된 오버레이일 수 있어 대비 검사에서 제외했어요
            {result.counts.contrastSkippedOverImage > 0 ? ` (${result.counts.contrastSkippedOverImage}개)` : ''}.
          </div>
        )}

        {infos.length > 0 ? (
          <details className="layout-review-print" data-testid="layout-review-print">
            <summary>인쇄 참고 {infos.length}건 · 폭 {result.thresholds.printWidthMm}mm 기준 {result.thresholds.minPrintPpi} PPI 권장</summary>
            <ul className="layout-review-list">
              {infos.map((issue, i) => (
                <li key={`${issue.pageIndex}-${issue.layerId}-${issue.kind}-${i}`} className="layout-review-item is-info">
                  <span className="layout-review-kind kind-print_dpi">{KIND_LABEL[issue.kind]}</span>
                  <div className="layout-review-copy">
                    <strong>
                      {issue.layerName}
                      {pageCount > 1 ? <small> · {issue.pageName}</small> : null}
                    </strong>
                    <p>{issue.message}</p>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        ) : null}

        <p className="panel-note layout-review-note">
          겹침과 여백은 의도된 디자인일 수 있어 결함으로 잡지 않아요. 자동 보정은 한 번만 실행되고, 실행 후에도 남는 항목은 위 목록에 그대로 표시되며
          Undo(Ctrl+Z)로 되돌릴 수 있어요. 대비 검사 {result.counts.contrastChecked}개 · 사진 위 글자로 제외{' '}
          {result.counts.contrastSkippedOverImage}개.
        </p>
      </div>
    </Modal>
  );
}
