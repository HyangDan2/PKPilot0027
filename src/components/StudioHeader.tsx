import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { ThemeSlideToggle } from './ThemeSlideToggle';
import { IconButton } from './ui';

const SAVE_LABEL: Record<string, string> = {
  idle: '',
  saving: '저장 중…',
  saved: '저장됨',
  error: '저장 실패',
};

export function StudioHeader() {
  const state = useEditor();
  const { doc, saveState, history, editPanelOpen, exportMenuOpen, mobileChatOpen } = state;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  return (
    <header className="app-header studio-header" data-testid="studio-header">
      <div className="header-left">
        <IconButton icon="home" label="홈으로" onClick={() => editorStore.goHome()} testId="home-button" />
        <div className="brand brand-compact desktop-only" aria-label="HD2Lab AI Design Studio">
          <span className="mark" aria-hidden="true" />
          <span className="brand-name">HD2Lab</span>
        </div>
        <div className="doc-title-wrap">
          <input
            className="doc-name"
            aria-label="프로젝트 이름"
            value={doc.name}
            maxLength={120}
            onChange={(e) => editorStore.setDocName(e.target.value)}
            data-testid="doc-name"
          />
          <span
            className={`save-state save-${saveState}`}
            role="status"
            title={state.saveError ?? '이 브라우저에 자동 저장'}
            data-testid="save-state"
          >
            {SAVE_LABEL[saveState] ?? ''}
          </span>
        </div>
      </div>

      <div className="header-actions">
        <IconButton
          icon="undo"
          label="실행 취소 (Ctrl+Z)"
          disabled={!canUndo}
          onClick={() => editorStore.undo()}
          testId="undo"
        />
        <IconButton
          icon="redo"
          label="다시 실행 (Ctrl+Shift+Z)"
          disabled={!canRedo}
          onClick={() => editorStore.redo()}
          testId="redo"
        />
        <span className="header-divider" aria-hidden="true" />
        <IconButton
          icon="message"
          label="대화 기록"
          active={mobileChatOpen}
          className="mobile-only"
          onClick={() => editorStore.setMobileChatOpen(!mobileChatOpen)}
          testId="open-chat"
        />
        <IconButton
          icon="sliders"
          label="편집 패널"
          active={editPanelOpen}
          onClick={() => (editPanelOpen ? editorStore.closeEditPanel() : editorStore.openEditPanel('layers'))}
          testId="edit-toggle"
        />
        <IconButton
          icon="download"
          label="다운로드 (PNG·PDF·SVG)"
          active={exportMenuOpen}
          onClick={() => editorStore.setExportMenuOpen(!exportMenuOpen)}
          testId="open-export"
        />
        <div className="header-theme-slot desktop-only">
          <ThemeSlideToggle />
        </div>
        <IconButton icon="settings" label="설정" onClick={() => editorStore.openSettings()} testId="open-settings" />
      </div>
    </header>
  );
}
