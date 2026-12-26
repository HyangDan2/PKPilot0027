import { useRef } from 'react';
import { DEFAULT_IMAGE_MODEL, DEFAULT_TEXT_MODEL } from '../ai/gemini';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, Modal } from './ui';

/** Technical settings live here — separate from the everyday creative flow. */
export function SettingsDialog() {
  const state = useEditor();
  const fileRef = useRef<HTMLInputElement | null>(null);
  if (!state.settingsOpen) return null;
  const { ai, screen } = state;
  const hasKey = Boolean(ai.apiKey.trim());

  return (
    <Modal
      title="설정"
      width={560}
      onClose={() => editorStore.closeSettings()}
      testId="settings-dialog"
      footer={
        <Button variant="primary" data-testid="settings-close" onClick={() => editorStore.closeSettings()}>
          닫기
        </Button>
      }
    >
      {!hasKey ? (
        <div className="settings-callout" data-testid="settings-key-callout">
          <strong>AI로 만들려면 Gemini API 키를 한 번만 넣어 주세요</strong>
          <span>키는 이 브라우저에서만 쓰이고 프로젝트·파일·로그에는 저장되지 않아요.</span>
        </div>
      ) : null}

      <section className="settings-section">
        <h3 className="panel-heading">AI 연결 · Gemini API 키</h3>
        <label className="field">
          <span className="field-label">Gemini API 키</span>
          <input
            type="password"
            value={ai.apiKey}
            placeholder="AIza…"
            autoComplete="off"
            spellCheck={false}
            autoFocus={!hasKey}
            data-testid="ai-key-input"
            onChange={(e) => editorStore.setAiConfig({ apiKey: e.target.value })}
          />
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={ai.sessionOnly}
            data-testid="ai-session-only"
            onChange={(e) => editorStore.setAiConfig({ sessionOnly: e.target.checked })}
          />
          <span>이 탭을 닫을 때까지 기억하기 (끄면 새로고침 시 삭제)</span>
        </label>
        <div className="settings-key-row">
          <span className="field-hint" data-testid="ai-key-status">
            {hasKey
              ? ai.sessionOnly
                ? '이 탭 세션에만 보관 중 · 프로젝트·파일·로그에는 들어가지 않아요.'
                : '메모리에만 보관 중 · 새로고침하면 지워져요.'
              : '키는 이 브라우저에서만 쓰이고 프로젝트·파일·로그에 저장되지 않아요.'}
          </span>
          {ai.apiKey ? (
            <button type="button" className="chip-text" data-testid="ai-key-clear" onClick={() => editorStore.clearApiKey()}>
              키 지우기
            </button>
          ) : null}
        </div>
        <p className="field-hint">
          키 발급:{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">
            Google AI Studio에서 Gemini API 키 받기
          </a>
        </p>
      </section>

      <section className="settings-section">
        <h3 className="panel-heading">모델</h3>
        <div className="field-grid-2">
          <label className="field">
            <span className="field-label">텍스트 모델 (디자인 기획)</span>
            <input
              type="text"
              value={ai.textModel}
              placeholder={DEFAULT_TEXT_MODEL}
              spellCheck={false}
              data-testid="ai-text-model"
              onChange={(e) => editorStore.setAiConfig({ textModel: e.target.value })}
            />
          </label>
          <label className="field">
            <span className="field-label">이미지 모델 (시안 이미지)</span>
            <input
              type="text"
              value={ai.imageModel}
              placeholder={DEFAULT_IMAGE_MODEL}
              spellCheck={false}
              data-testid="ai-image-model"
              onChange={(e) => editorStore.setAiConfig({ imageModel: e.target.value })}
            />
          </label>
        </div>
        <p className="field-hint">잘 모르겠으면 기본값을 그대로 써 주세요.</p>
      </section>

      <section className="settings-section">
        <h3 className="panel-heading">생성 품질</h3>
        <label className="check-row">
          <input
            type="checkbox"
            checked={ai.autoRefine}
            data-testid="ai-auto-refine"
            onChange={(e) => editorStore.setAutoRefine(e.target.checked)}
          />
          <span>
            AI 자가 점검·개선 (선택) — 생성한 시안을 렌더·계측해 AI가 한 번 더 살펴보고 필요할 때만 다듬어요. 텍스트 호출 1~2회
            추가, 이미지 재생성은 최대 1회.
          </span>
        </label>
      </section>

      <section className="settings-section">
        <h3 className="panel-heading">프로젝트 파일</h3>
        <p className="field-hint">
          디자인을 <code>.hd2design.json</code> 파일로 저장하거나 다른 기기에서 가져올 수 있어요. (이미지 포함, API 키 미포함)
        </p>
        <div className="settings-actions">
          <Button
            variant="secondary"
            icon="download"
            data-testid="settings-export-package"
            disabled={screen !== 'studio'}
            onClick={() => editorStore.exportPackage()}
          >
            현재 디자인 파일로 저장
          </Button>
          <Button variant="secondary" icon="upload" data-testid="settings-import-package" onClick={() => fileRef.current?.click()}>
            파일 가져오기
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            data-testid="settings-package-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void editorStore.importPackageFile(file);
            }}
          />
        </div>
      </section>

      <p className="settings-foot-note">
        프로젝트와 이미지는 이 브라우저에만 저장돼요. AI 요청에는 입력한 내용과 필요한 디자인 정보만 전송돼요.
      </p>
    </Modal>
  );
}
