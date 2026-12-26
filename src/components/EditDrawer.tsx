import { useRef } from 'react';
import type { EditTab } from '../store/store';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { AssetsPanel } from './AssetsPanel';
import { BrandPanel } from './BrandPanel';
import { LayersPanel } from './LayersPanel';
import { PropertiesPanel } from './PropertiesPanel';
import { TokensPanel } from './TokensPanel';
import { Icon, type IconName } from './icons';
import { IconButton } from './ui';

const TABS: Array<{ id: EditTab; label: string; icon: IconName }> = [
  { id: 'layers', label: '레이어', icon: 'layers' },
  { id: 'props', label: '속성', icon: 'sliders' },
  { id: 'tokens', label: '스타일', icon: 'palette' },
  { id: 'brand', label: '브랜드', icon: 'sparkles' },
  { id: 'assets', label: '에셋', icon: 'image' },
];

const ADD_TOOLS: Array<{ id: string; label: string; icon: IconName; action: () => void }> = [
  { id: 'add-text', label: '텍스트', icon: 'text', action: () => editorStore.addTextLayer() },
  { id: 'add-rect', label: '사각형', icon: 'square', action: () => editorStore.addShapeLayer('rect') },
  { id: 'add-ellipse', label: '원', icon: 'circle', action: () => editorStore.addShapeLayer('ellipse') },
];

/** On-demand edit panel: layers, properties, style tokens, brand kit, asset library + quick add tools. */
export function EditDrawer() {
  const state = useEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  if (!state.editPanelOpen) return null;

  return (
    <aside className="edit-drawer" id="edit-drawer" data-testid="edit-drawer" aria-label="편집 패널">
      <div className="drawer-handle" aria-hidden="true" />
      <div className="right-tabs" role="tablist" aria-label="편집 패널 탭">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={state.editTab === tab.id}
            className={state.editTab === tab.id ? 'is-active' : ''}
            data-testid={`tab-${tab.id}`}
            onClick={() => editorStore.setEditTab(tab.id)}
          >
            <Icon name={tab.icon} size={15} />
            <span>{tab.label}</span>
            {tab.id === 'layers' ? <em>{state.doc.layers.length}</em> : null}
          </button>
        ))}
        <IconButton
          icon="x"
          label="편집 패널 닫기"
          className="right-close"
          onClick={() => editorStore.closeEditPanel()}
          testId="close-edit"
        />
      </div>

      <div className="add-bar" role="group" aria-label="레이어 추가">
        {ADD_TOOLS.map((tool) => (
          <button
            key={tool.id}
            type="button"
            className="add-tool"
            data-testid={tool.id}
            title={tool.label}
            aria-label={`${tool.label} 추가`}
            onClick={tool.action}
          >
            <Icon name={tool.icon} size={17} />
            <span>{tool.label}</span>
          </button>
        ))}
        <button
          type="button"
          className="add-tool"
          data-testid="add-image-file"
          title="이미지 추가"
          aria-label="이미지 파일 추가"
          onClick={() => fileRef.current?.click()}
        >
          <Icon name="upload" size={17} />
          <span>이미지</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="visually-hidden"
          data-testid="add-image-input"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void editorStore.addImageLayerFromFile(file);
          }}
        />
      </div>

      <div className="panel-scroll right-content" role="tabpanel">
        {state.editTab === 'layers' ? <LayersPanel /> : null}
        {state.editTab === 'props' ? <PropertiesPanel /> : null}
        {state.editTab === 'tokens' ? <TokensPanel /> : null}
        {state.editTab === 'brand' ? <BrandPanel /> : null}
        {state.editTab === 'assets' ? <AssetsPanel /> : null}
      </div>
    </aside>
  );
}
