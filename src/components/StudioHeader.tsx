import { useEffect, useRef, useState } from 'react';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { AddElementButton } from './AddElementMenu';
import { ThemeSlideToggle } from './ThemeSlideToggle';
import { Icon, type IconName } from './icons';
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
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreOpen]);

  const moreItems: Array<{ id: string; label: string; icon: IconName; action: () => void }> = [
    { id: 'open-agent', label: 'AI 디자인 에이전트', icon: 'sparkles', action: () => editorStore.openAgent() },
    { id: 'open-campaign', label: '캠페인 세트', icon: 'layers', action: () => editorStore.openCampaign() },
    { id: 'open-resize', label: '크기 변경 · 비율 재구성', icon: 'resize', action: () => editorStore.openResize() },
    { id: 'open-layout-review', label: '레이아웃 진단', icon: 'check', action: () => editorStore.openLayoutReview() },
    { id: 'open-projects', label: '내 프로젝트', icon: 'folder', action: () => editorStore.openProjects() },
    { id: 'open-settings', label: '설정', icon: 'settings', action: () => editorStore.openSettings() },
  ];

  return (
    <header className="app-header studio-header" data-testid="studio-header">
      <div className="header-left">
        <IconButton icon="home" label="홈으로" onClick={() => editorStore.goHome()} testId="home-button" />
        <div className="brand brand-compact desktop-only" aria-label="HD2Lab AI Design Studio">
          <span className="mark" aria-hidden="true" />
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
        <span className="header-divider desktop-only" aria-hidden="true" />
        <IconButton
          icon="message"
          label={state.chatCollapsed ? '대화로 고치기 열기' : '대화로 고치기 접기'}
          active={!state.chatCollapsed}
          onClick={() => {
            setMoreOpen(false);
            editorStore.toggleChatPanel();
          }}
          testId="toggle-chat"
          className="desktop-only"
        />
        <IconButton
          icon="sliders"
          label="편집 패널"
          active={editPanelOpen}
          onClick={() => {
            setMoreOpen(false);
            if (editPanelOpen) editorStore.closeEditPanel();
            else editorStore.openEditPanel(state.selection.length ? 'props' : 'layers');
          }}
          testId="edit-toggle"
        />
        <AddElementButton testId="open-add" />

        <button
          type="button"
          className={`header-action header-action-primary header-download ${exportMenuOpen ? 'is-active' : ''}`}
          aria-label="다운로드"
          aria-expanded={exportMenuOpen}
          title="다운로드"
          data-testid="open-export"
          onClick={() => {
            setMoreOpen(false);
            editorStore.setExportMenuOpen(!exportMenuOpen);
          }}
        >
          <Icon name="download" size={17} />
          <span className="desktop-only">다운로드</span>
        </button>

        <div className="header-pop-wrap" ref={moreRef}>
          <IconButton
            icon="more"
            label="더보기"
            active={moreOpen}
            onClick={() => setMoreOpen((v) => !v)}
            testId="open-more"
          />
          {moreOpen ? (
            <>
              <div className="pop-backdrop" onClick={() => setMoreOpen(false)} aria-hidden="true" />
              <div className="header-pop more-pop" role="menu" aria-label="더보기" data-testid="more-menu">
                {moreItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    className="header-pop-item"
                    data-testid={item.id}
                    onClick={() => {
                      setMoreOpen(false);
                      item.action();
                    }}
                  >
                    <Icon name={item.icon} size={16} />
                    <span>{item.label}</span>
                  </button>
                ))}
                <div className="header-pop-theme">
                  <span>테마</span>
                  <ThemeSlideToggle />
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
