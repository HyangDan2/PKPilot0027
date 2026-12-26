import { useEffect, useRef, useState } from 'react';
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

const MOBILE_QUERY = '(max-width: 1023px)';

/**
 * On-demand edit panel: layers, properties, style tokens, brand kit, asset library.
 *
 * Desktop: a side panel alongside the always-visible canvas.
 * Mobile: a compact bottom sheet (~200–240px) that shows the active contextual
 * controls while keeping the artwork visible above it. The handle is a real
 * button (tap or drag up/down to expand/collapse; Escape collapses, then closes).
 */
export function EditDrawer() {
  const state = useEditor();
  const open = state.editPanelOpen;
  const [expanded, setExpanded] = useState(false);
  const dragRef = useRef<{ y: number; moved: boolean } | null>(null);
  const skipClickRef = useRef(false);

  useEffect(() => {
    if (!open) setExpanded(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (!window.matchMedia(MOBILE_QUERY).matches) return;
      if (expanded) setExpanded(false);
      else editorStore.closeEditPanel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, expanded]);

  if (!open) return null;

  const onHandleClick = () => {
    if (skipClickRef.current) {
      skipClickRef.current = false;
      return;
    }
    setExpanded((v) => !v);
  };

  return (
    <aside
      className={`edit-drawer${expanded ? ' is-expanded' : ' is-compact'}`}
      id="edit-drawer"
      data-testid="edit-drawer"
      data-expanded={expanded ? 'true' : 'false'}
      aria-label="편집 패널"
    >
      <button
        type="button"
        className="drawer-handle-btn"
        data-testid="edit-drawer-handle"
        aria-expanded={expanded}
        aria-label={expanded ? '편집 패널 접기' : '편집 패널 펼치기'}
        title={expanded ? '접기' : '펼치기'}
        onClick={onHandleClick}
        onPointerDown={(e) => {
          dragRef.current = { y: e.clientY, moved: false };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* pointer capture is best-effort */
          }
        }}
        onPointerMove={(e) => {
          const drag = dragRef.current;
          if (!drag) return;
          const dy = e.clientY - drag.y;
          if (dy < -26) {
            drag.moved = true;
            setExpanded(true);
          } else if (dy > 26) {
            drag.moved = true;
            setExpanded(false);
          }
        }}
        onPointerUp={() => {
          if (dragRef.current?.moved) {
            skipClickRef.current = true;
            requestAnimationFrame(() => {
              skipClickRef.current = false;
            });
          }
          dragRef.current = null;
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
      >
        <span className="drawer-handle" aria-hidden="true" />
        <span className="drawer-handle-label" aria-hidden="true">
          {expanded ? '접기' : '펼치기'}
        </span>
      </button>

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
