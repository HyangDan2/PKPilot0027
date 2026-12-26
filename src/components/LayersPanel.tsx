import { groupMemberIds } from '../domain/documentOps';
import type { Layer } from '../domain/schema';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon, type IconName } from './icons';

function layerIcon(layer: Layer): IconName {
  if (layer.type === 'text') return 'text';
  if (layer.type === 'image') return 'image';
  if (layer.shape === 'ellipse') return 'circle';
  if (layer.shape === 'triangle') return 'triangle';
  return 'square';
}

export function LayersPanel() {
  const state = useEditor();
  const { doc, selection } = state;
  const ordered = [...doc.layers].reverse();

  const handleRowClick = (layer: Layer, event: React.MouseEvent) => {
    const multi = event.ctrlKey || event.metaKey || event.shiftKey;
    const members = groupMemberIds(doc, layer.id);
    if (multi) {
      const set = new Set(selection);
      const allSelected = members.every((id) => set.has(id));
      for (const id of members) {
        if (allSelected) set.delete(id);
        else set.add(id);
      }
      editorStore.setSelection([...set]);
    } else {
      editorStore.setSelection(members);
    }
  };

  if (!ordered.length) {
    return (
      <div className="prop-body">
        <p className="prop-hint">레이어가 없습니다. 상단 ＋ 버튼으로 텍스트·도형·이미지를 추가해 보세요.</p>
      </div>
    );
  }

  return (
    <div className="layers-list" role="listbox" aria-label="레이어 목록" aria-multiselectable="true" data-testid="layers-list">
      {ordered.map((layer) => {
        const selected = selection.includes(layer.id);
        const hasGroup = Boolean(layer.groupId);
        return (
          <div
            key={layer.id}
            className={`layer-row ${selected ? 'is-selected' : ''} ${layer.locked ? 'is-locked' : ''}`}
            role="option"
            aria-selected={selected}
            data-testid="layer-row"
            data-layer-id={layer.id}
            data-layer-name={layer.name}
          >
            <button
              type="button"
              className="layer-main"
              onClick={(e) => handleRowClick(layer, e)}
              title={`${layer.name}${hasGroup ? ' (그룹)' : ''}`}
            >
              <Icon name={layerIcon(layer)} size={16} />
              <span className="layer-name">{layer.name}</span>
              {layer.locked ? <Icon name="lock" size={13} className="layer-flag" /> : null}
              {!layer.visible ? <Icon name="eyeoff" size={13} className="layer-flag" /> : null}
              {hasGroup ? (
                <span className="layer-chip" title="그룹">
                  그룹
                </span>
              ) : null}
              {layer.type === 'image' && !layer.assetId ? <span className="layer-chip layer-chip-slot">슬롯</span> : null}
            </button>
            <div className="layer-row-actions">
              <button
                type="button"
                className="layer-icon-btn"
                aria-label={`${layer.name} 앞으로`}
                title="앞으로 (위로)"
                data-testid="layer-up"
                onClick={() => editorStore.reorderLayer(layer.id, 'up')}
              >
                <Icon name="up" size={14} />
              </button>
              <button
                type="button"
                className="layer-icon-btn"
                aria-label={`${layer.name} 뒤로`}
                title="뒤로 (아래로)"
                data-testid="layer-down"
                onClick={() => editorStore.reorderLayer(layer.id, 'down')}
              >
                <Icon name="down" size={14} />
              </button>
              <button
                type="button"
                className="layer-icon-btn"
                aria-label={`${layer.name} 복제`}
                title="복제"
                data-testid="layer-duplicate"
                disabled={layer.locked}
                onClick={() => {
                  editorStore.setSelection([layer.id]);
                  editorStore.duplicateSelected();
                }}
              >
                <Icon name="copy" size={14} />
              </button>
              <button
                type="button"
                className="layer-icon-btn"
                aria-label={`${layer.name} ${layer.visible ? '숨기기' : '보이기'}`}
                title={layer.visible ? '숨기기' : '보이기'}
                data-testid="layer-visibility"
                onClick={() => editorStore.toggleVisibility(layer.id)}
              >
                <Icon name={layer.visible ? 'eye' : 'eyeoff'} size={14} />
              </button>
              <button
                type="button"
                className="layer-icon-btn"
                aria-label={`${layer.name} ${layer.locked ? '잠금 해제' : '잠금'}`}
                title={layer.locked ? '잠금 해제' : '잠금'}
                data-testid="layer-lock"
                onClick={() => editorStore.toggleLock(layer.id)}
              >
                <Icon name={layer.locked ? 'lock' : 'unlock'} size={14} />
              </button>
              <button
                type="button"
                className="layer-icon-btn layer-icon-danger"
                aria-label={`${layer.name} 삭제`}
                title="삭제"
                data-testid="layer-delete"
                disabled={layer.locked}
                onClick={() => editorStore.deleteLayerById(layer.id)}
              >
                <Icon name="trash" size={14} />
              </button>
            </div>
          </div>
        );
      })}
      <p className="panel-note layers-foot">위쪽 레이어가 캔버스 앞(위)에 그려집니다. 레이어를 고르면 조작 버튼이 나타나요.</p>
    </div>
  );
}
