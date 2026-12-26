import { useState } from 'react';
import { RATIOS, type RatioId } from '../domain/defaults';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, Modal } from './ui';

/**
 * R2.0 campaign set: one brief + brand kit → linked 1:1 / 4:5 / 16:9 / 9:16
 * pages inside ONE new multi-page project. The local layout engine works
 * offline (no AI); the BYOK Gemini path is a separate, clearly labelled button.
 *
 * REV04: inputs live in the store (`campaignDraft`, persisted locally) and the
 * shared brief / Brand Kit carry over from Home & the AI Agent — nothing is
 * retyped and the form is still filled when the dialog is reopened.
 */
export function CampaignDialog() {
  const state = useEditor();
  const [busy, setBusy] = useState(false);
  if (!state.campaignOpen) return null;
  const draft = state.campaignDraft;
  const hasKey = Boolean(state.ai.apiKey.trim());
  const sharedBrief = state.brief.trim().slice(0, 80);

  const toggleRatio = (id: RatioId) => {
    const ratios = draft.ratios.includes(id) ? draft.ratios.filter((r) => r !== id) : [...draft.ratios, id];
    editorStore.setCampaignDraft({ ratios });
  };

  const create = async (useAi: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      await editorStore.createCampaignSet({
        brandName: draft.brandName,
        headline: draft.headline,
        sub: draft.sub,
        cta: draft.cta,
        kitId: draft.kitId || null,
        ratios: draft.ratios,
        useAi,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="캠페인 세트 만들기"
      width={640}
      onClose={() => editorStore.closeCampaign()}
      testId="campaign-dialog"
      footer={
        <>
          <Button variant="ghost" onClick={() => editorStore.closeCampaign()}>
            닫기
          </Button>
          <Button
            variant="secondary"
            icon="folder"
            data-testid="campaign-create-local"
            disabled={busy || draft.ratios.length === 0}
            onClick={() => void create(false)}
          >
            {busy ? '만드는 중…' : '로컬 레이아웃으로 세트 만들기 (AI 미사용)'}
          </Button>
          <Button
            variant="primary"
            icon="sparkles"
            data-testid="campaign-create-ai"
            disabled={busy || draft.ratios.length === 0 || !hasKey}
            title={hasKey ? 'BYOK Gemini로 공용 비주얼을 한 번만 만들고 비율별로 재구성' : 'Gemini 키가 있어야 실행할 수 있어요'}
            onClick={() => void create(true)}
          >
            AI로 세트 만들기 (BYOK)
          </Button>
        </>
      }
    >
      <div className="campaign-dialog" data-testid="campaign-body">
        <p className="dialog-lead">
          브리프와 브랜드 키트로 <strong>비율이 다른 여러 페이지</strong>를 한 프로젝트로 만들어요. 모두 편집 가능한 레이어예요.
        </p>

        {sharedBrief && sharedBrief !== draft.headline.trim() ? (
          <div className="brief-reuse-row" data-testid="campaign-brief-reuse">
            <span className="brief-reuse-text" title={state.brief}>
              마지막 브리프 · {sharedBrief}
            </span>
            <button
              type="button"
              className="chip-text"
              data-testid="campaign-use-brief"
              onClick={() => editorStore.setCampaignDraft({ headline: sharedBrief })}
            >
              헤드라인에 넣기
            </button>
          </div>
        ) : null}

        <div className="field-grid-2">
          <label className="field">
            <span className="field-label">브랜드 · 제품명</span>
            <input
              type="text"
              value={draft.brandName}
              data-testid="campaign-brand"
              placeholder="예: AURA"
              maxLength={60}
              onChange={(e) => editorStore.setCampaignDraft({ brandName: e.target.value })}
            />
          </label>
          <label className="field">
            <span className="field-label">브랜드 키트</span>
            <select
              value={draft.kitId}
              data-testid="campaign-kit"
              onChange={(e) => editorStore.setCampaignDraft({ kitId: e.target.value })}
            >
              <option value="">(적용 안 함)</option>
              {state.brandKits.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          <span className="field-label">헤드라인</span>
          <input
            type="text"
            value={draft.headline}
            data-testid="campaign-headline"
            placeholder="예: 겨울의 잔향을 피우다"
            maxLength={80}
            onChange={(e) => editorStore.setCampaignDraft({ headline: e.target.value })}
          />
        </label>
        <div className="field-grid-2">
          <label className="field">
            <span className="field-label">부제</span>
            <input
              type="text"
              value={draft.sub}
              data-testid="campaign-sub"
              placeholder="예: 오렌지 블로섬 · 시더우드 · 앰버"
              maxLength={100}
              onChange={(e) => editorStore.setCampaignDraft({ sub: e.target.value })}
            />
          </label>
          <label className="field">
            <span className="field-label">버튼 문구</span>
            <input
              type="text"
              value={draft.cta}
              data-testid="campaign-cta"
              placeholder="예: 지금 만나보기"
              maxLength={40}
              onChange={(e) => editorStore.setCampaignDraft({ cta: e.target.value })}
            />
          </label>
        </div>
        <div className="field">
          <span className="field-label">비율 세트</span>
          <div className="campaign-ratios" role="group" aria-label="캠페인 비율">
            {RATIOS.map((r) => (
              <label key={r.id} className={`campaign-ratio${draft.ratios.includes(r.id) ? ' is-active' : ''}`}>
                <input
                  type="checkbox"
                  checked={draft.ratios.includes(r.id)}
                  data-testid={`campaign-ratio-${r.id}`}
                  onChange={() => toggleRatio(r.id)}
                />
                <strong>{r.ratio}</strong>
                <small>
                  {r.name} · {r.width}×{r.height}
                </small>
              </label>
            ))}
          </div>
        </div>
        <p className={`campaign-note${hasKey ? ' is-live' : ''}`} data-testid="campaign-mode-note">
          {hasKey
            ? '로컬 레이아웃은 AI 없이 즉시 만들고, ‘AI로 세트 만들기’는 BYOK Gemini로 공용 아트 방향과 공용 비주얼을 한 번만 만든 뒤 비율마다 재구성해요.'
            : 'Gemini 키가 없어 AI 생성은 잠겨 있어요. 로컬 레이아웃은 키 없이 오프라인에서 동작합니다 (AI 미사용).'}
        </p>
      </div>
    </Modal>
  );
}
