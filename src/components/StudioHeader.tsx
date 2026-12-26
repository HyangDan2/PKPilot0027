import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { ThemeSlideToggle } from './ThemeSlideToggle';
import { Icon } from './icons';
import { IconButton } from './ui';

const SAVE_LABEL: Record<string, string> = {
  idle: '',
  saving: '저장 중…',
  saved: '저장됨',
  error: '저장 실패',
};

export function StudioHeader() {
  const state = useEditor();
  const { doc, saveState, history, editPanelOpen, exportMenuOpen } = state;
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
          icon="panel-left"
          label={state.chatCollapsed ? '대화 패널 펼치기' : '대화 패널 접기'}
          disabled={false}
          active={!state.chatCollapsed}
          onClick={() => editorStore.toggleChatPanel()}
          testId="toggle-chat"
          className="desktop-only"
        />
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
        <span className="header-divider desktop-only" aria-hidden="true" />
        <button
          type="button"
          className="header-action"
          aria-label="AI 디자인 에이전트"
          title="AI 디자인 에이전트 (브리프 → 3방향 · BYOK Gemini / 로컬 제안)"
          data-testid="open-agent"
          onClick={() => editorStore.openAgent()}
        >
          <Icon name="sparkles" size={17} />
          <span className="desktop-only">AI 에이전트</span>
        </button>
        <button
          type="button"
          className="header-action desktop-only"
          aria-label="캠페인 세트 만들기"
          title="캠페인 세트 — 한 브리프로 1:1 · 4:5 · 16:9 · 9:16 페이지를 한 번에"
          data-testid="open-campaign"
          onClick={() => editorStore.openCampaign()}
        >
          <Icon name="layers" size={17} />
          <span className="desktop-only">캠페인</span>
        </button>
        <button
          type="button"
          className={`header-action ${editPanelOpen ? 'is-active' : ''}`}
          aria-label="편집"
          aria-pressed={editPanelOpen}
          title="직접 편집 패널"
          data-testid="edit-toggle"
          onClick={() => (editPanelOpen ? editorStore.closeEditPanel() : editorStore.openEditPanel('layers'))}
        >
          <Icon name="sliders" size={17} />
          <span className="desktop-only">편집</span>
        </button>
        <button
          type="button"
          className={`header-action header-action-primary ${exportMenuOpen ? 'is-active' : ''}`}
          aria-label="다운로드 (PNG·PDF·SVG)"
          aria-expanded={exportMenuOpen}
          title="다운로드 (PNG·PDF·SVG)"
          data-testid="open-export"
          onClick={() => editorStore.setExportMenuOpen(!exportMenuOpen)}
        >
          <Icon name="download" size={17} />
          <span className="desktop-only">다운로드</span>
        </button>
        <div className="header-theme-slot desktop-only">
          <ThemeSlideToggle />
        </div>
        <IconButton icon="settings" label="설정" onClick={() => editorStore.openSettings()} testId="open-settings" />
      </div>
    </header>
  );
}
