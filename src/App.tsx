import { useEffect } from 'react';
import { AgentDialog } from './components/AgentDialog';
import { CampaignDialog } from './components/CampaignDialog';
import { ResizeDialog, ToastView } from './components/Dialogs';
import { ExportDialog } from './components/ExportDialog';
import { LayoutReviewDialog } from './components/LayoutReviewDialog';
import { HomeScreen } from './components/HomeScreen';
import { ProjectsDialog } from './components/ProjectsDialog';
import { SettingsDialog } from './components/SettingsDialog';
import { Studio } from './components/Studio';
import { editorStore } from './store/store';
import { useEditor } from './store/useEditor';

export default function App() {
  const state = useEditor();

  useEffect(() => {
    void editorStore.init();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const snapshot = editorStore.getSnapshot();
      if (snapshot.screen !== 'studio') return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target?.isContentEditable);
      if (typing) return;
      if (document.querySelector('.modal-backdrop')) return;

      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (mod && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) editorStore.redo();
        else editorStore.undo();
        return;
      }
      if (mod && key === 'y') {
        event.preventDefault();
        editorStore.redo();
        return;
      }
      if (mod && key === 'd') {
        event.preventDefault();
        editorStore.duplicateSelected();
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (snapshot.selection.length) {
          event.preventDefault();
          editorStore.deleteSelected();
        }
        return;
      }
      if (event.key === 'Escape') {
        if (snapshot.exportMenuOpen) editorStore.setExportMenuOpen(false);
        else if (snapshot.mobileChatOpen) editorStore.setMobileChatOpen(false);
        else editorStore.setSelection([]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!state.ready) {
    return (
      <div className="boot-screen" role="status">
        HD2Lab AI Design Studio 준비 중…
      </div>
    );
  }

  return (
    <div className={`app-shell screen-${state.screen}`}>
      {state.fatalError ? (
        <div className="fatal-banner" role="alert">
          {state.fatalError}
        </div>
      ) : null}
      {state.screen === 'home' ? <HomeScreen /> : <Studio />}
      <SettingsDialog />
      <ResizeDialog />
      <ExportDialog />
      <LayoutReviewDialog />
      <AgentDialog />
      <CampaignDialog />
      <ProjectsDialog />
      <ToastView />
    </div>
  );
}
