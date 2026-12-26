import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon } from './icons';

const MAX_HEIGHT = 120;
const MAX_HEIGHT_COMPACT = 84;

/**
 * Shared one-line composer for the first screen and the studio.
 * Single compact row: attach icon · one-line input · send icon.
 */
export function Composer({
  prefix,
  placeholder,
  submitLabel,
  compact = false,
  onSubmit,
}: {
  prefix: 'home' | 'chat' | 'sheet';
  placeholder: string;
  submitLabel: string;
  compact?: boolean;
  onSubmit: (text: string) => void | Promise<void>;
}) {
  const state = useEditor();
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const busy = state.ai.busy;
  const attachment = state.ai.attachment;
  const attachmentAsset = attachment ? state.assets[attachment.assetId] : undefined;

  const autoSize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    const max = compact ? MAX_HEIGHT_COMPACT : MAX_HEIGHT;
    el.style.height = 'auto';
    const next = Math.min(max, Math.max(compact ? 24 : 26, el.scrollHeight));
    el.style.height = `${next}px`;
    // Natural stop at the max height, then internal scroll (no clipped text).
    el.style.overflowY = el.scrollHeight > max + 1 ? 'auto' : 'hidden';
  }, [compact]);

  // Size with the current text after every render of `text` (typing, clearing on submit).
  useLayoutEffect(() => {
    autoSize();
  }, [text, autoSize]);

  // Keyboard open/close (visualViewport) and window resize re-measure the field
  // and keep the focused input visible above the on-screen keyboard.
  useEffect(() => {
    const onResize = () => {
      autoSize();
      const el = textareaRef.current;
      if (el && document.activeElement === el) {
        requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' }));
      }
    };
    window.addEventListener('resize', onResize);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', onResize);
    vv?.addEventListener('scroll', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      vv?.removeEventListener('resize', onResize);
      vv?.removeEventListener('scroll', onResize);
    };
  }, [autoSize]);

  const submit = async () => {
    if (busy || submitting) return;
    const trimmed = text.trim();
    if (!trimmed && !attachment) return;
    setSubmitting(true);
    try {
      await onSubmit(trimmed);
      setText('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`composer ${compact ? 'composer-compact' : ''}`} data-testid={`${prefix}-composer`}>
      {attachment ? (
        <div className="composer-attachment" data-testid={`${prefix}-attachment`}>
          {attachmentAsset ? (
            <img src={attachmentAsset.dataUrl} alt="" aria-hidden="true" />
          ) : (
            <Icon name="image" size={16} />
          )}
          <span>{attachment.name}</span>
          <button
            type="button"
            className="composer-attachment-x"
            aria-label="첨부 이미지 빼기"
            onClick={() => editorStore.clearAttachment()}
          >
            <Icon name="x" size={13} />
          </button>
        </div>
      ) : null}

      <div className="composer-row">
        <button
          type="button"
          className={`composer-attach ${attachment ? 'is-active' : ''}`}
          aria-label="참고 이미지 첨부"
          title="참고 이미지 첨부"
          data-testid={`${prefix}-attach`}
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          <Icon name="image" size={18} />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="visually-hidden"
          data-testid={`${prefix}-attach-input`}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void editorStore.attachReference(file);
          }}
        />

        <textarea
          ref={textareaRef}
          className="composer-input"
          rows={1}
          value={text}
          placeholder={placeholder}
          aria-label={prefix === 'home' ? '만들고 싶은 디자인' : '수정할 내용'}
          data-testid={`${prefix}-input`}
          disabled={busy}
          onChange={(e) => {
            setText(e.target.value);
          }}
          onFocus={(e) => {
            const el = e.currentTarget;
            requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' }));
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !(e.nativeEvent as { isComposing?: boolean }).isComposing) {
              e.preventDefault();
              void submit();
            }
          }}
        />

        {busy ? (
          <button
            type="button"
            className="composer-send composer-stop"
            aria-label="생성 멈추기"
            title="생성 멈추기"
            data-testid={`${prefix}-stop`}
            onClick={() => editorStore.cancelGeneration()}
          >
            <Icon name="stop" size={15} />
          </button>
        ) : (
          <button
            type="button"
            className="composer-send"
            aria-label={submitLabel}
            title={submitLabel}
            data-testid={`${prefix}-send`}
            disabled={submitting || (!text.trim() && !attachment)}
            onClick={() => void submit()}
          >
            <Icon name="arrow-up" size={17} />
          </button>
        )}
      </div>
    </div>
  );
}
