import { useSyncExternalStore } from 'react';
import { editorStore, type EditorState } from './store';

export function useEditor(): EditorState {
  return useSyncExternalStore(editorStore.subscribe, editorStore.getSnapshot, editorStore.getSnapshot);
}

export { editorStore };
