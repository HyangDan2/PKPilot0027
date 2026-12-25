import { editorStore, type ExportFormat } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon, type IconName } from './icons';
import { IconButton } from './ui';

const ITEMS: Array<{ format: ExportFormat; label: string; hint: string; icon: IconName; testId: string }> = [
  { format: 'png', label: 'PNG', hint: '고해상도 이미지', icon: 'image', testId: 'export-png' },
  { format: 'pdf', label: 'PDF', hint: '인쇄·문서용', icon: 'download', testId: 'export-pdf' },
  { format: 'svg', label: 'SVG', hint: '벡터 파일', icon: 'sparkles', testId: 'export-svg' },
];

export function ExportMenu() {
  const state = useEditor();
  if (!state.exportMenuOpen) return null;
  const close = () => editorStore.setExportMenuOpen(false);
  const last = state.lastExport;

  return (
    <>
      <div className="menu-backdrop" onClick={close} aria-hidden="true" />
      <div className="export-menu" role="menu" aria-label="다운로드 형식" data-testid="export-menu">
        <div className="export-menu-head">
          <strong>다운로드</strong>
          <IconButton icon="x" label="다운로드 메뉴 닫기" onClick={close} size={16} />
        </div>
        {ITEMS.map((item) => (
          <button
            key={item.format}
            type="button"
            role="menuitem"
            className="export-item"
            data-testid={item.testId}
            disabled={state.exporting}
            onClick={() => void editorStore.runExport(item.format)}
          >
            <span className="export-item-icon" aria-hidden="true">
              <Icon name={item.icon} size={17} />
            </span>
            <span className="export-item-text">
              <strong>{item.label}</strong>
              <small>{item.hint}</small>
            </span>
          </button>
        ))}
        {last ? (
          <p className="export-last" data-testid="export-last">
            마지막 저장: {last.filename} · {Math.round(last.bytes / 1024)} KB
          </p>
        ) : null}
      </div>
    </>
  );
}
