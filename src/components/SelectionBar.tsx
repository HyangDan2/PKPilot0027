import { useRef } from 'react';
import type { Layer } from '../domain/schema';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon, type IconName } from './icons';
import { IconButton } from './ui';

const TYPE_ICON: Record<Layer['type'], IconName> = { text: 'text', shape: 'square', image: 'image' };

const ALIGN_BUTTONS: Array<{ kind: 'left' | 'centerX' | 'right' | 'top' | 'middle' | 'bottom'; icon: IconName; label: string }> = [
  { kind: 'left', icon: 'align-left', label: '빠른 왼쪽 정렬' },
  { kind: 'centerX', icon: 'align-center-x', label: '빠른 가로 중앙 정렬' },
  { kind: 'right', icon: 'align-right', label: '빠른 오른쪽 정렬' },
  { kind: 'top', icon: 'align-top', label: '빠른 위쪽 정렬' },
  { kind: 'middle', icon: 'align-middle', label: '빠른 세로 중앙 정렬' },
  { kind: 'bottom', icon: 'align-bottom', label: '빠른 아래쪽 정렬' },
];

/**
 * Contextual controls for the object that is selected on the canvas.
 * Only what that object needs: inline text edit, image replace, duplicate,
 * delete, and a shortcut to the full properties panel when asked.
 * The heavier layer / property / brand panels stay collapsed until requested.
 */
export function SelectionBar({ variant = 'floating' }: { variant?: 'floating' | 'mobile' }) {
  const state = useEditor();
  const { selection, doc } = state;
  const selected = selection
    .map((id) => doc.layers.find((l) => l.id === id))
    .filter((l): l is Layer => Boolean(l));
  const single = selected.length === 1 ? selected[0] : null;
  const fileRef = useRef<HTMLInputElement>(null);

  if (!selected.length) {
    if (variant === 'mobile') return null;
    return (
      <div className="selection-hint" data-testid="selection-hint" aria-hidden="true">
        요소를 눌러 선택하세요 · 두 번 누르면 글자를 바로 고칠 수 있어요
      </div>
    );
  }

  const locked = selected.some((l) => l.locked);

  return (
    <div
      className={`selection-bar is-${variant}`}
      data-testid="selection-bar"
      role="toolbar"
      aria-label="선택한 요소 편집"
    >
      <span className="selection-kind" aria-hidden="true">
        <Icon name={single ? TYPE_ICON[single.type] : 'layers'} size={16} />
      </span>

      {single?.type === 'text' ? (
        <label className="selection-text">
          <span className="visually-hidden">{single.name} 글자 고치기</span>
          <textarea
            rows={Math.min(3, Math.max(1, single.text.split('\n').length))}
            value={single.text}
            data-testid="selection-text-input"
            aria-label={`${single.name} 내용`}
            spellCheck={false}
            onChange={(e) =>
              editorStore.updateLayer(single.id, { text: e.target.value }, { coalesce: `sel-text:${single.id}` })
            }
          />
        </label>
      ) : single?.type === 'image' ? (
        <>
          <span className="selection-name">{single.name}</span>
          <button
            type="button"
            className="selection-action"
            data-testid="selection-replace-image"
            onClick={() => fileRef.current?.click()}
          >
            <Icon name="upload" size={15} />
            <span>이미지 바꾸기</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="visually-hidden"
            data-testid="selection-replace-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void editorStore.replaceImageOfLayer(single.id, file);
            }}
          />
        </>
      ) : single ? (
        <span className="selection-name">{single.name}</span>
      ) : (
        <span className="selection-name">여러 요소 선택됨</span>
      )}

      <span className="selection-spacer" />

      {!locked && variant === 'floating' ? (
        <div className="selection-aligns" role="group" aria-label="빠른 정렬">
          {ALIGN_BUTTONS.map((btn) => (
            <button
              key={btn.kind}
              type="button"
              className="selection-action selection-align-btn"
              data-testid={`quick-align-${btn.kind}`}
              title={`${btn.label} (선택 영역 기준)`}
              aria-label={btn.label}
              onClick={() => editorStore.alignSelected(btn.kind)}
            >
              <Icon name={btn.icon} size={15} />
            </button>
          ))}
        </div>
      ) : null}

      {single && !locked ? (
        <button
          type="button"
          className="selection-action"
          data-testid="selection-props"
          onClick={() => editorStore.openEditPanel('props')}
        >
          <Icon name="sliders" size={15} />
          <span>속성</span>
        </button>
      ) : null}
      <IconButton
        icon="copy"
        label="복제"
        size={16}
        disabled={locked}
        onClick={() => editorStore.duplicateSelected()}
        testId="selection-duplicate"
      />
      <IconButton
        icon="trash"
        label="삭제"
        size={16}
        disabled={locked}
        onClick={() => editorStore.deleteSelected()}
        testId="selection-delete"
      />
    </div>
  );
}
