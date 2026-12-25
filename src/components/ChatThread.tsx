import { useEffect, useRef } from 'react';
import { editorStore, type ChatDraftCard, type ChatMessage } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon } from './icons';

export function DraftCard({ draft, compact = false }: { draft: ChatDraftCard; compact?: boolean }) {
  const apply = () => {
    if (!draft.applied) void editorStore.pickDraft(draft.id);
  };
  return (
    <div
      className={`draft-card ${draft.applied ? 'is-applied' : ''} ${compact ? 'is-compact' : ''}`}
      data-testid="draft-card"
      data-draft-id={draft.id}
      data-draft-label={draft.label}
    >
      <button
        type="button"
        className="draft-preview"
        onClick={apply}
        disabled={draft.applied}
        aria-label={draft.applied ? `${draft.label} 적용됨` : `${draft.label} 시안으로 계속`}
      >
        {draft.previewDataUrl ? (
          <img src={draft.previewDataUrl} alt={`${draft.label} 미리보기`} />
        ) : (
          <span className="draft-preview-empty">
            <Icon name="sparkles" size={22} />
          </span>
        )}
      </button>
      <div className="draft-meta">
        <strong className="draft-label">{draft.label}</strong>
        <span className="draft-info">
          레이어 {draft.layerCount} · 이미지 {draft.imageCount} · {draft.ratioLabel}
        </span>
      </div>
      <button
        type="button"
        className={`btn ${draft.applied ? 'btn-ghost' : 'btn-primary'} draft-apply`}
        data-testid="draft-apply"
        disabled={draft.applied}
        onClick={apply}
      >
        {draft.applied ? '적용된 시안' : '이 시안으로 계속'}
      </button>
    </div>
  );
}

export function ChatThread({
  messages,
  variant,
  testId,
}: {
  messages: ChatMessage[];
  variant: 'home' | 'studio';
  testId?: string;
}) {
  const state = useEditor();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const toBottom = () => {
      el.scrollTop = el.scrollHeight;
    };
    toBottom();
    const raf = requestAnimationFrame(toBottom);
    const timer = setTimeout(toBottom, 150);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [messages, state.ai.stage]);

  if (!messages.length) {
    return (
      <div className={`chat-thread chat-thread-${variant} is-empty`} data-testid={testId ?? 'chat-thread'}>
        <p className="chat-empty">아직 대화가 없어요. 아래에 바꾸고 싶은 내용을 적어 보세요.</p>
      </div>
    );
  }

  return (
    <div className={`chat-thread chat-thread-${variant}`} data-testid={testId ?? 'chat-thread'} role="log" aria-live="polite">
      {messages.map((m) => {
        if (m.role === 'user') {
          return (
            <div key={m.id} className="chat-row chat-row-user" data-testid="chat-message" data-role="user">
              <div className="chat-bubble chat-bubble-user">
                {m.attachmentNames?.length ? (
                  <span className="chat-attach-chip">
                    <Icon name="image" size={13} /> {m.attachmentNames.join(', ')}
                  </span>
                ) : null}
                <span>{m.text}</span>
              </div>
            </div>
          );
        }
        return (
          <div
            key={m.id}
            className={`chat-row chat-row-assistant ${m.kind === 'error' ? 'is-error' : ''}`}
            data-testid="chat-message"
            data-role="assistant"
            data-kind={m.pending ? 'pending' : m.kind ?? 'text'}
          >
            <div className="chat-avatar" aria-hidden="true">
              <Icon name={m.kind === 'error' ? 'alert' : 'sparkles'} size={15} />
            </div>
            <div className="chat-content">
              <div className={`chat-bubble chat-bubble-assistant ${m.kind === 'error' ? 'is-error' : ''}`} data-testid={m.kind === 'error' ? 'chat-error' : 'chat-assistant-text'}>
                {m.pending ? (
                  <span className="chat-pending">
                    <span className="typing-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    {state.ai.stage ?? m.text}
                  </span>
                ) : (
                  <span>{m.text}</span>
                )}
                {m.needsKey && !m.pending ? (
                  <button
                    type="button"
                    className="chat-inline-btn"
                    data-testid="chat-open-settings"
                    onClick={() => editorStore.openSettings()}
                  >
                    설정 열기
                  </button>
                ) : null}
              </div>
              {m.drafts?.length ? (
                <div className="draft-grid" data-testid="draft-grid">
                  {m.drafts.map((d) => (
                    <DraftCard key={d.id} draft={d} />
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
