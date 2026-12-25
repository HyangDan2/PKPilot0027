import { useMemo } from 'react';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { CanvasStage } from './CanvasStage';
import { ChatThread, DraftCard } from './ChatThread';
import { Composer } from './Composer';
import { EditDrawer } from './EditDrawer';
import { ExportMenu } from './ExportMenu';
import { StudioHeader } from './StudioHeader';
import { IconButton } from './ui';
import { useIsMobile } from './useIsMobile';

export function Studio() {
  const state = useEditor();
  const isMobile = useIsMobile();
  const { ai } = state;
  const messages = ai.chat;

  const latestAssistant = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') return messages[i];
    }
    return null;
  }, [messages]);

  const latestDrafts = latestAssistant?.drafts?.filter((d) => !d.applied) ?? [];
  const latestText = latestAssistant
    ? latestAssistant.pending
      ? ai.stage ?? latestAssistant.text
      : latestAssistant.text
    : '';

  const submitChat = async (text: string) => {
    if (ai.busy) return;
    await editorStore.sendChat(text);
  };

  return (
    <div className="studio" data-testid="studio">
      <StudioHeader />
      <div className="studio-body">
        {!isMobile ? (
          <aside className="chat-panel" data-testid="chat-panel" aria-label="대화">
            <div className="chat-panel-head">
              <strong>대화</strong>
              <span className="chat-panel-sub">고치고 싶은 내용을 말로 적어 보세요</span>
            </div>
            <ChatThread messages={messages} variant="studio" />
            <div className="chat-composer-wrap">
              <Composer
                prefix="chat"
                placeholder="예: 제목을 더 크게, 배경을 밝게, 4:5 비율로 바꿔줘"
                submitLabel="보내기"
                onSubmit={submitChat}
              />
            </div>
          </aside>
        ) : null}

        <section className="stage-area" aria-label="디자인 결과">
          <CanvasStage />
          {isMobile ? (
            <div className="mobile-bottom">
              {latestAssistant ? (
                <button
                  type="button"
                  className={`mobile-reply ${latestAssistant.kind === 'error' ? 'is-error' : ''}`}
                  data-testid="mobile-reply"
                  onClick={() => editorStore.setMobileChatOpen(true)}
                >
                  <span className="mobile-reply-dot" aria-hidden="true" />
                  <span className="mobile-reply-text">{latestText || '대화를 열어 보세요'}</span>
                  {latestAssistant.drafts?.length ? (
                    <span className="mobile-reply-chip">시안 {latestDrafts.length}</span>
                  ) : null}
                </button>
              ) : null}
              {latestDrafts.length > 0 ? (
                <div className="mobile-drafts" data-testid="mobile-drafts">
                  {latestDrafts.map((d) => (
                    <DraftCard key={d.id} draft={d} compact />
                  ))}
                </div>
              ) : null}
              <div className="mobile-composer" data-testid="mobile-composer">
                <Composer
                  prefix="chat"
                  compact
                  placeholder="수정할 내용을 적어 주세요"
                  submitLabel="보내기"
                  onSubmit={submitChat}
                />
              </div>
            </div>
          ) : null}
        </section>

        {isMobile && state.editPanelOpen ? (
          <div className="sheet-backdrop" onClick={() => editorStore.closeEditPanel()} aria-hidden="true" />
        ) : null}
        <EditDrawer />
      </div>

      {isMobile && state.mobileChatOpen ? (
        <>
          <div className="sheet-backdrop" onClick={() => editorStore.setMobileChatOpen(false)} aria-hidden="true" />
          <div className="chat-sheet" role="dialog" aria-modal="true" aria-label="대화 기록" data-testid="mobile-chat-sheet">
            <div className="sheet-head">
              <span className="sheet-handle" aria-hidden="true" />
              <strong>대화</strong>
              <IconButton
                icon="x"
                label="대화 닫기"
                onClick={() => editorStore.setMobileChatOpen(false)}
                testId="close-mobile-chat"
              />
            </div>
            <ChatThread messages={messages} variant="studio" />
            <div className="chat-composer-wrap">
              <Composer
                prefix="sheet"
                placeholder="수정할 내용을 적어 주세요"
                submitLabel="보내기"
                onSubmit={submitChat}
              />
            </div>
          </div>
        </>
      ) : null}

      <ExportMenu />
    </div>
  );
}
