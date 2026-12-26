import { useRef } from 'react';
import { RATIOS } from '../domain/defaults';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, Modal } from './ui';
import { Icon } from './icons';

/**
 * R2.0 AI Design Agent (BYOK Gemini) + honest local fallback.
 *
 *  - Live path: needs a user Gemini key; may send the brief and — only with the
 *    explicit consent checkbox — the attached reference image.
 *  - Local path: never calls any network; suggests three catalog templates and
 *    extracts a colour palette from the reference image with canvas sampling.
 */
export function AgentDialog() {
  const state = useEditor();
  const agent = state.agent;
  const hasKey = Boolean(state.ai.apiKey.trim());
  const refFile = useRef<HTMLInputElement>(null);
  if (!state.agentOpen) return null;
  const reference = agent.reference ? state.assets[agent.reference.assetId] ?? null : null;

  return (
    <Modal
      title="AI 디자인 에이전트"
      width={720}
      onClose={() => editorStore.closeAgent()}
      testId="agent-dialog"
      footer={
        <>
          <Button variant="ghost" onClick={() => editorStore.closeAgent()}>
            닫기
          </Button>
          <Button
            variant="secondary"
            icon="folder"
            data-testid="agent-suggest-local"
            disabled={agent.busy}
            onClick={() => void editorStore.agentSuggestLocal()}
          >
            로컬 템플릿 3안 (AI 미사용)
          </Button>
          <Button
            variant="primary"
            icon="sparkles"
            data-testid="agent-generate-live"
            disabled={agent.busy || !hasKey}
            onClick={() => void editorStore.agentGenerateLive()}
          >
            {agent.busy ? '만드는 중…' : agent.scope === 'partial' ? 'AI로 부분 수정 (BYOK)' : 'AI로 3방향 생성 (BYOK)'}
          </Button>
        </>
      }
    >
      <div className="agent-dialog" data-testid="agent-body">
        <div className={`agent-mode-banner${hasKey ? ' is-live' : ' is-local'}`} data-testid="agent-mode-banner">
          {hasKey ? (
            <>
              <strong>BYOK Gemini 연결됨</strong> — 실제 모델을 호출해요. 입력한 브리프와 (동의한 경우) 참고 이미지만 전송됩니다. <small data-testid="agent-live-status">Live AI: 키 있음 · 실행 시 호출</small>
            </>
          ) : (
            <>
              <strong>Gemini 키 없음 — Live AI NOT RUN</strong> · 키 없이도 ‘로컬 템플릿 3안’과 오프라인 팔레트 추출은 동작해요.
              <button type="button" className="chip-text" data-testid="agent-open-settings" onClick={() => editorStore.openSettings()}>
                설정에서 키 넣기
              </button>
            </>
          )}
        </div>

        <label className="field">
          <span className="field-label">브리프 — 만들고 싶은 디자인을 한두 문장으로</span>
          <textarea
            rows={3}
            value={agent.brief}
            data-testid="agent-brief"
            placeholder="예: 겨울 향수 신제품 포스터. 미드나잇 퍼플과 골드, 고급스러운 명조 제목으로."
            onChange={(e) => editorStore.setAgentPatch({ brief: e.target.value })}
          />
        </label>
        {state.brief.trim() && state.brief.trim() !== agent.brief.trim() ? (
          <div className="brief-reuse-row" data-testid="agent-brief-reuse">
            <span className="brief-reuse-text" title={state.brief}>
              홈 · 캠페인 브리프 · {state.brief.trim().slice(0, 80)}
            </span>
            <button
              type="button"
              className="chip-text"
              data-testid="agent-use-brief"
              onClick={() => editorStore.setAgentPatch({ brief: state.brief.trim() })}
            >
              이 브리프 쓰기
            </button>
          </div>
        ) : null}

        <div className="agent-row">
          <div className="field">
            <span className="field-label">작업 방식</span>
            <div className="segmented" role="group" aria-label="작업 방식">
              <button
                type="button"
                data-testid="agent-scope-full"
                aria-pressed={agent.scope === 'full'}
                className={agent.scope === 'full' ? 'is-active' : ''}
                onClick={() => editorStore.setAgentPatch({ scope: 'full' })}
              >
                새 방향 3안
              </button>
              <button
                type="button"
                data-testid="agent-scope-partial"
                aria-pressed={agent.scope === 'partial'}
                className={agent.scope === 'partial' ? 'is-active' : ''}
                onClick={() => editorStore.setAgentPatch({ scope: 'partial' })}
              >
                현재 디자인 부분 수정
              </button>
            </div>
          </div>
          <label className="field agent-ratio-field">
            <span className="field-label">새 방향 비율</span>
            <select
              value={agent.ratioId}
              data-testid="agent-ratio"
              disabled={agent.scope === 'partial'}
              onChange={(e) => editorStore.setAgentPatch({ ratioId: e.target.value as typeof agent.ratioId })}
            >
              {RATIOS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.ratio} {r.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="field-hint">
          ‘부분 수정’은 잠긴 레이어와 지정하지 않은 객체를 그대로 두고 바뀐 부분만 적용해요. ‘새 방향 3안’은 전체를 새 레이어로 제안합니다.(Undo 가능)
        </p>

        <section className="agent-section">
          <span className="field-label">참고 이미지 (선택)</span>
          <div className="agent-reference-row">
            {reference ? (
              <span className="agent-reference-thumb">
                <img src={reference.dataUrl} alt="참고 이미지" />
              </span>
            ) : (
              <span className="agent-reference-empty">
                <Icon name="image" size={18} /> 없음
              </span>
            )}
            <Button variant="secondary" icon="upload" data-testid="agent-attach" onClick={() => refFile.current?.click()}>
              {reference ? '참고 이미지 바꾸기' : '참고 이미지 붙이기'}
            </Button>
            {reference ? (
              <Button variant="ghost" data-testid="agent-clear-reference" onClick={() => editorStore.setAgentReference(null)}>
                빼기
              </Button>
            ) : null}
            <input
              ref={refFile}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="visually-hidden"
              data-testid="agent-reference-input"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void editorStore.setAgentReference(file);
              }}
            />
          </div>
          {reference ? (
            <>
              <label className="check-row agent-consent">
                <input
                  type="checkbox"
                  checked={agent.consent}
                  data-testid="agent-consent"
                  onChange={(e) => editorStore.setAgentPatch({ consent: e.target.checked })}
                />
                <span>이 참고 이미지를 BYOK Gemini(외부)로 전송해 레이아웃 제안을 받는 것에 동의해요. (체크 전에는 전송하지 않아요)</span>
              </label>
              <div className="agent-palette-row">
                <Button variant="secondary" icon="palette" data-testid="agent-extract-palette" onClick={() => void editorStore.extractAgentPalette()}>
                  참고 이미지에서 색 팔레트 추출 (로컬 · 오프라인)
                </Button>
                {agent.palette && agent.palette.length ? (
                  <>
                    <span className="agent-palette" data-testid="agent-palette">
                      {agent.palette.map((p) => (
                        <span key={p.hex} className="agent-palette-chip" title={`${Math.round(p.share * 100)}%`}>
                          <i style={{ background: p.hex }} />
                          {p.hex}
                        </span>
                      ))}
                    </span>
                    <button type="button" className="chip-text" data-testid="agent-apply-palette" onClick={() => editorStore.applyExtractedPalette()}>
                      현재 페이지에 적용
                    </button>
                    <button
                      type="button"
                      className="chip-text"
                      data-testid="agent-palette-kit"
                      onClick={() => void editorStore.saveExtractedPaletteAsBrandKit()}
                    >
                      브랜드 키트로 저장
                    </button>
                  </>
                ) : null}
              </div>
            </>
          ) : null}
          <p className="prop-hint">
            참고 이미지는 색 팔레트·레이아웃 구조·타이포 위계 제안에만 쓰여요. 평면 이미지 속 글자를 편집 가능한 텍스트로 되살리는 완전 복원은
            불가능해요. 결과는 항상 편집 가능한 새 레이어 문서로 제안합니다.
          </p>
        </section>

        {agent.stage ? (
          <p className="agent-stage" role="status" data-testid="agent-stage">
            <span className="spinner" /> {agent.stage}
          </p>
        ) : null}
        {agent.error ? (
          <p className="agent-error" role="alert" data-testid="agent-error">
            {agent.error}
          </p>
        ) : null}
        {agent.info ? (
          <p className="agent-info" data-testid="agent-info">
            {agent.info}
          </p>
        ) : null}

        {agent.directions.length ? (
          <div className="agent-directions" data-testid="agent-directions">
            {agent.directions.map((d, index) => (
              <article key={d.id} className="agent-direction" data-testid={`agent-direction-${index}`}>
                <div className="agent-direction-preview">
                  {d.previewDataUrl ? <img src={d.previewDataUrl} alt={`${d.label} 미리보기`} /> : <span className="thumb-skeleton" />}
                </div>
                <div className="agent-direction-body">
                  <span className={`agent-source-badge is-${d.source}`} data-testid={`agent-source-${index}`}>
                    {d.source === 'byok' ? 'BYOK Gemini' : '로컬 템플릿 · AI 미사용'}
                  </span>
                  <strong data-testid={`agent-direction-label-${index}`}>{d.label}</strong>
                  <p>{d.description}</p>
                  <div className="agent-direction-meta">
                    <span className="agent-palette">
                      {d.palette.map((c) => (
                        <i key={c} style={{ background: c }} title={c} />
                      ))}
                    </span>
                    <small>{d.fonts.join(' · ')}</small>
                  </div>
                  <Button variant="primary" data-testid={`agent-apply-${index}`} onClick={() => void editorStore.applyAgentDirection(d.id)}>
                    이 방향 적용
                  </Button>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
