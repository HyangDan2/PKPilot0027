import { PROVIDERS, providerInfo, type ProviderId } from '../ai/providers';
import { describeRatio } from '../ai/prompt';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, Segmented } from './ui';

export function AiPanel() {
  const state = useEditor();
  const ai = state.ai;
  const info = providerInfo(ai.provider);
  const loading = ai.status === 'loading';
  const hasSelection = state.selection.length > 0;
  const brandKit = state.brandKits.find((k) => k.id === state.doc.brandKitId) ?? null;
  const ratio = describeRatio(state.doc.artboard.width, state.doc.artboard.height);

  return (
    <div className="prop-body ai-panel" data-testid="ai-panel">
      <div className="ai-mode-row">
        <span className={`ai-badge ${info.live ? 'is-live' : 'is-mock'}`} data-testid="ai-mode-badge">
          {info.live ? `Live · ${info.short}` : 'Mock · 개발/테스트 전용'}
        </span>
        <span className="ai-ratio">
          {state.doc.artboard.width}×{state.doc.artboard.height} · {ratio}
        </span>
      </div>

      <label className="field">
        <span className="field-label">모델 공급자 (BYOK)</span>
        <select
          value={ai.provider}
          data-testid="ai-provider"
          onChange={(e) => editorStore.setAiConfig({ provider: e.target.value as ProviderId })}
          disabled={loading}
        >
          {PROVIDERS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <span className="field-hint">{info.docsHint}</span>
      </label>

      <div className="field-grid-2">
        <label className="field">
          <span className="field-label">모델</span>
          <input
            type="text"
            value={ai.model}
            placeholder={info.defaultModel || 'model-name'}
            data-testid="ai-model"
            disabled={loading || ai.provider === 'mock'}
            onChange={(e) => editorStore.setAiConfig({ model: e.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">용도</span>
          <input
            type="text"
            value={ai.purpose}
            placeholder="SNS 게시물, 배너, 표지"
            data-testid="ai-purpose"
            disabled={loading}
            onChange={(e) => editorStore.setAiConfig({ purpose: e.target.value })}
          />
        </label>
      </div>

      {ai.provider === 'compatible' ? (
        <label className="field">
          <span className="field-label">엔드포인트 주소 (https://…/v1)</span>
          <input
            type="url"
            value={ai.baseUrl}
            placeholder="https://api.example.com/v1"
            data-testid="ai-base-url"
            disabled={loading}
            onChange={(e) => editorStore.setAiConfig({ baseUrl: e.target.value })}
          />
        </label>
      ) : null}

      {info.live ? (
        <div className="ai-key-box">
          <label className="field">
            <span className="field-label">API 키 (BYOK)</span>
            <input
              type="password"
              value={ai.apiKey}
              placeholder={ai.provider === 'compatible' ? '선택 (로컬 엔드포인트)' : 'API 키를 입력하세요'}
              autoComplete="off"
              spellCheck={false}
              data-testid="ai-api-key"
              disabled={loading}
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
            <span>이 탭 세션에만 보관 (탭을 닫으면 삭제)</span>
          </label>
          <div className="ai-key-row">
            <span className="field-hint" data-testid="ai-key-status">
              {ai.apiKey
                ? ai.sessionOnly
                  ? '세션에 보관 중 · 프로젝트·내보내기·로그에는 포함되지 않습니다.'
                  : '메모리에만 보관 중 · 새로고침하면 지워집니다.'
                : '키는 프로젝트·내보내기·로그·GitHub에 저장되지 않습니다.'}
            </span>
            {ai.apiKey ? (
              <button type="button" className="chip-text" onClick={() => editorStore.setAiConfig({ apiKey: '' })}>
                키 지우기
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="panel-note">
          Mock은 네트워크를 쓰지 않는 개발·테스트 전용 어댑터입니다. 실모델 성공으로 표시되지 않습니다.
        </p>
      )}

      <div className="field">
        <span className="field-label">재디자인 범위</span>
        <Segmented<'artboard' | 'selection'>
          label="AI 재디자인 범위"
          value={ai.mode}
          options={[
            { value: 'artboard', label: '아트보드 전체' },
            { value: 'selection', label: '선택 레이어' },
          ]}
          onChange={(v) => editorStore.setAiConfig({ mode: v })}
        />
        {ai.mode === 'selection' && !hasSelection ? (
          <span className="field-hint">선택한 레이어가 없으면 아트보드 전체로 생성됩니다.</span>
        ) : null}
      </div>

      <label className="field">
        <span className="field-label">프롬프트</span>
        <textarea
          rows={4}
          value={ai.prompt}
          placeholder="예: 신제품 출시를 알리는 감각적인 SNS 게시물. 제목은 '새로운 시작', 브랜드 컬러를 활용해줘."
          data-testid="ai-prompt"
          disabled={loading}
          onChange={(e) => editorStore.setAiConfig({ prompt: e.target.value })}
        />
      </label>

      <div className="ai-context">
        <span>브랜드 키트: {brandKit ? brandKit.name : '없음'}</span>
        <span>전송 정보: 프롬프트·용도·아트보드·브랜드 정보만</span>
      </div>

      <div className="ai-run-row">
        <Button
          variant="primary"
          icon="sparkles"
          data-testid="ai-generate"
          disabled={loading}
          onClick={() => void editorStore.aiGenerate()}
        >
          {loading ? '초안 생성 중…' : info.live ? `초안 생성 (Live · ${info.short})` : '초안 생성 (Mock)'}
        </Button>
        {loading ? (
          <Button variant="secondary" icon="stop" data-testid="ai-cancel" onClick={() => editorStore.aiCancelRequest()}>
            취소
          </Button>
        ) : null}
      </div>

      {ai.error ? (
        <div className="ai-error" role="alert" data-testid="ai-error">
          <strong>생성 실패</strong>
          <span>{ai.error}</span>
          <small>기존 디자인은 그대로 유지됩니다.</small>
        </div>
      ) : null}

      {ai.lastRun ? (
        <p className="ai-last-run" data-testid="ai-last-run">
          마지막 생성: {ai.lastRun.live ? `Live · ${providerInfo(ai.lastRun.provider).short}` : 'Mock · 개발/테스트 전용'} ·
          레이어 {ai.lastRun.layerCount}개 · {new Date(ai.lastRun.at).toLocaleTimeString('ko-KR')}
        </p>
      ) : null}

      <p className="prop-hint">
        생성 결과는 항상 미리보기로 먼저 보여 줍니다. <strong>적용</strong>을 누르기 전에는 현재 편집물이 바뀌지 않고,
        적용 후에도 Undo로 되돌릴 수 있습니다.
      </p>
    </div>
  );
}
