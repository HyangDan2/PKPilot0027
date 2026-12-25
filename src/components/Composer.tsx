import { useRef, useState, type ReactNode } from 'react';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon } from './icons';

/**
 * Shared chat composer for the first screen and the studio.
 * Text + optional reference image attachment + send (or stop while busy).
 */
export function Composer({
  prefix,
  placeholder,
  submitLabel,
  compact = false,
  ratioPicker,
  onSubmit,
}: {
  prefix: 'home' | 'chat' | 'sheet';
  placeholder: string;
  submitLabel: string;
  compact?: boolean;
  ratioPicker?: ReactNode;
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

  const autoSize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.min(compact ? 120 : 180, Math.max(compact ? 24 : 28, el.scrollHeight))}px`;
  };

  const submit = async () => {
    if (busy || submitting) return;
    const trimmed = text.trim();
    if (!trimmed && !attachment) return;
    setSubmitting(true);
    try {
      await onSubmit(trimmed);
      setText('');
      requestAnimationFrame(() => autoSize());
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

      <textarea
        ref={textareaRef}
        className="composer-input"
        rows={compact ? 1 : 2}
        value={text}
        placeholder={placeholder}
        aria-label={prefix === 'home' ? '만들고 싶은 디자인' : '수정할 내용'}
        data-testid={`${prefix}-input`}
        disabled={busy}
        onChange={(e) => {
          setText(e.target.value);
          autoSize();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !(e.nativeEvent as { isComposing?: boolean }).isComposing) {
            e.preventDefault();
            void submit();
          }
        }}
      />

      <div className="composer-bar">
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
          <span className="composer-attach-label">참고 이미지</span>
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
        {ratioPicker ? <div className="composer-ratio">{ratioPicker}</div> : null}
        <div className="composer-spacer" />
        {busy ? (
          <button
            type="button"
            className="composer-send composer-stop"
            aria-label="생성 멈추기"
            title="생성 멈추기"
            data-testid={`${prefix}-stop`}
            onClick={() => editorStore.cancelGeneration()}
          >
            <Icon name="stop" size={16} />
            <span>멈추기</span>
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
            <Icon name={compact ? 'arrow-up' : 'sparkles'} size={18} />
            {!compact ? <span>{submitLabel}</span> : null}
          </button>
        )}
      </div>
    </div>
  );
}
