import type { EditTab } from '../store/store';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { AssetsPanel } from './AssetsPanel';
import { AddElementButton } from './AddElementMenu';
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

/** On-demand edit panel: layers, properties, style tokens, brand kit, asset library. */
export function EditDrawer() {
  const state = useEditor();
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
            aria-label={tab.label}
            title={tab.label}
            className={state.editTab === tab.id ? 'is-active' : ''}
            data-testid={`tab-${tab.id}`}
            onClick={() => editorStore.setEditTab(tab.id)}
          >
            <Icon name={tab.icon} size={16} />
            <span className="tab-label">{tab.label}</span>
            {tab.id === 'layers' ? <em className="tab-count">{state.doc.layers.length}</em> : null}
          </button>
        ))}
        <AddElementButton testId="open-add-drawer" />
        <IconButton icon="x" label="편집 패널 닫기" className="right-close" onClick={() => editorStore.closeEditPanel()} testId="close-edit" />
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
