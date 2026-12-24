import { useEffect } from 'react';
import { CanvasStage } from './components/CanvasStage';
import {
  AiPreviewModal,
  ExportDialog,
  NewProjectDialog,
  ProjectsDialog,
  ResizeDialog,
  ToastView,
} from './components/Dialogs';
import { HeaderBar } from './components/HeaderBar';
import { LeftPanel } from './components/LeftPanel';
import { RightPanel } from './components/RightPanel';
import { editorStore } from './store/store';
import { useEditor } from './store/useEditor';

export default function App() {
  const state = useEditor();

  useEffect(() => {
    void editorStore.init();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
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
        if (editorStore.getSnapshot().selection.length) {
          event.preventDefault();
          editorStore.deleteSelected();
        }
        return;
      }
      if (event.key === 'Escape') {
        editorStore.setSelection([]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!state.ready) {
    return <div className="boot-screen">HD2Lab AI Design Studio 불러오는 중…</div>;
  }

  return (
    <div className="app-shell">
      <HeaderBar />
      {state.fatalError ? (
        <div className="fatal-banner" role="alert">
          {state.fatalError}
        </div>
      ) : null}
      <main className="app-main">
        <LeftPanel />
        <CanvasStage />
        <RightPanel />
      </main>
      <NewProjectDialog />
      <ProjectsDialog />
      <ResizeDialog />
      <ExportDialog />
      <AiPreviewModal />
      <ToastView />
    </div>
  );
}
