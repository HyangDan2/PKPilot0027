import type { RightTab } from '../store/store';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { AiPanel } from './AiPanel';
import { BrandPanel } from './BrandPanel';
import { LayersPanel } from './LayersPanel';
import { PropertiesPanel } from './PropertiesPanel';
import { Icon } from './icons';
import { IconButton } from './ui';

const TABS: Array<{ id: RightTab; label: string; icon: 'sliders' | 'layers' | 'palette' | 'sparkles' }> = [
  { id: 'props', label: '속성', icon: 'sliders' },
  { id: 'layers', label: '레이어', icon: 'layers' },
  { id: 'brand', label: '브랜드', icon: 'palette' },
  { id: 'ai', label: 'AI', icon: 'sparkles' },
];

export function RightPanel() {
  const state = useEditor();
  const { rightTab, doc } = state;

  return (
    <aside className={`right-panel ${state.rightOpen ? 'is-open' : ''}`} aria-label="속성 및 레이어 패널">
      <div className="right-tabs" role="tablist" aria-label="오른쪽 패널 탭">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={rightTab === tab.id}
            className={rightTab === tab.id ? 'is-active' : ''}
            data-testid={`tab-${tab.id}`}
            onClick={() => editorStore.setPanel({ rightTab: tab.id, rightOpen: true })}
          >
            <Icon name={tab.icon} size={15} />
            <span>{tab.label}</span>
            {tab.id === 'layers' ? <em>{doc.layers.length}</em> : null}
          </button>
        ))}
        <IconButton
          icon="x"
          label="속성 패널 닫기"
          className="right-close"
          onClick={() => editorStore.setPanel({ rightOpen: false })}
        />
      </div>
      <div className="panel-scroll right-content" role="tabpanel">
        {rightTab === 'props' ? <PropertiesPanel /> : null}
        {rightTab === 'layers' ? <LayersPanel /> : null}
        {rightTab === 'brand' ? <BrandPanel /> : null}
        {rightTab === 'ai' ? <AiPanel /> : null}
      </div>
    </aside>
  );
}
