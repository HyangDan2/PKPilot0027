import { useEffect, useRef, useState } from 'react';
import { editorStore } from '../store/store';
import { Icon, type IconName } from './icons';
import { IconButton } from './ui';

const ADD_TOOLS: Array<{ id: string; label: string; icon: IconName; action: () => void }> = [
  { id: 'add-text', label: '텍스트', icon: 'text', action: () => editorStore.addTextLayer() },
  { id: 'add-rect', label: '사각형', icon: 'square', action: () => editorStore.addShapeLayer('rect') },
  { id: 'add-ellipse', label: '원', icon: 'circle', action: () => editorStore.addShapeLayer('ellipse') },
];

/**
 * REV04: one ＋ popover holds every add-element tool (text / shape / image).
 * Rendered in the studio top bar and inside the edit drawer (so it stays
 * reachable while the drawer bottom-sheet is open on mobile).
 */
export function AddElementButton({ testId = 'open-add' }: { testId?: string }) {
  const [open, setOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="header-pop-wrap add-pop-wrap">
      <IconButton
        icon="plus"
        label="요소 추가"
        active={open}
        onClick={() => setOpen((v) => !v)}
        testId={testId}
      />
      {open ? (
        <>
          <div className="pop-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="header-pop add-pop" role="menu" aria-label="요소 추가" data-testid="add-popover">
            {ADD_TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                role="menuitem"
                className="header-pop-item"
                data-testid={tool.id}
                onClick={() => {
                  tool.action();
                  setOpen(false);
                }}
              >
                <Icon name={tool.icon} size={16} />
                <span>{tool.label}</span>
              </button>
            ))}
            <button
              type="button"
              role="menuitem"
              className="header-pop-item"
              data-testid="add-image-file"
              onClick={() => fileRef.current?.click()}
            >
              <Icon name="upload" size={16} />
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
                setOpen(false);
                if (file) void editorStore.addImageLayerFromFile(file);
              }}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
