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

export function HeaderBar() {
  const state = useEditor();
  const { doc, saveState, history, dialogs } = state;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  const anyDialogOpen = Object.values(dialogs).some(Boolean) || state.ai.status === 'preview';

  return (
    <header className="app-header">
      <div className="brand" aria-label="HD2Lab AI Design Studio">
        <span className="mark" aria-hidden="true" />
        <span className="brand-name">HD2Lab</span>
        <em>AI Design Studio</em>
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
          title={state.saveError ?? 'IndexedDB 자동 저장'}
          data-testid="save-state"
        >
          {SAVE_LABEL[saveState] ?? ''}
        </span>
      </div>

      <div className="header-actions">
        <div className="header-group desktop-only">
          <IconButton icon="fileplus" label="새 프로젝트" onClick={() => editorStore.openDialog('newProject')} testId="new-project" />
          <IconButton icon="folder" label="프로젝트 열기" onClick={() => editorStore.openDialog('projects')} testId="open-projects" />
          <IconButton icon="resize" label="크기 변경(복제본)" onClick={() => editorStore.openDialog('resize')} testId="open-resize" />
          <span className="header-divider" aria-hidden="true" />
        </div>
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
        <IconButton
          icon="sparkles"
          label="AI 디자인 생성"
          active={state.rightOpen && state.rightTab === 'ai'}
          onClick={() => editorStore.setPanel({ rightOpen: true, rightTab: 'ai' })}
          testId="open-ai"
        />
        <IconButton
          icon="download"
          label="내보내기 (PNG·SVG·PDF)"
          onClick={() => editorStore.openDialog('export')}
          testId="open-export"
        />
        <div className="header-theme-slot" aria-hidden={anyDialogOpen || undefined}>
          <ThemeSlideToggle />
        </div>
        <div className="header-group mobile-only">
          <IconButton
            icon="panel-left"
            label="도구 패널 열기"
            active={state.leftOpen}
            onClick={() => editorStore.setPanel({ leftOpen: !state.leftOpen })}
            testId="toggle-left"
          />
          <IconButton
            icon="panel-right"
            label="속성 패널 열기"
            active={state.rightOpen}
            onClick={() => editorStore.setPanel({ rightOpen: !state.rightOpen })}
            testId="toggle-right"
          />
        </div>
      </div>
    </header>
  );
}
