import { useState } from 'react';
import { RATIOS, type RatioId } from '../domain/defaults';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, Modal } from './ui';

const DEFAULT_RATIOS: RatioId[] = ['square', 'portrait', 'wide'];

/**
 * R2.0 campaign set: one brief + brand kit → linked 1:1 / 4:5 / 16:9 / 9:16
 * pages inside ONE new multi-page project. The local layout engine works
 * offline (no AI); the BYOK Gemini path is a separate, clearly labelled button.
 */
export function CampaignDialog() {
  const state = useEditor();
  const [brandName, setBrandName] = useState('');
  const [headline, setHeadline] = useState('');
  const [sub, setSub] = useState('');
  const [cta, setCta] = useState('');
  const [kitId, setKitId] = useState<string>(state.doc.brandKitId ?? state.brandKits[0]?.id ?? '');
  const [ratios, setRatios] = useState<RatioId[]>(DEFAULT_RATIOS);
  const [busy, setBusy] = useState(false);
  if (!state.campaignOpen) return null;
  const hasKey = Boolean(state.ai.apiKey.trim());

  const toggleRatio = (id: RatioId) => {
    setRatios((prev) => (prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]));
  };

  const create = async (useAi: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      await editorStore.createCampaignSet({ brandName, headline, sub, cta, kitId: kitId || null, ratios, useAi });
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
            disabled={busy || ratios.length === 0}
            onClick={() => void create(false)}
          >
            {busy ? '만드는 중…' : '로컬 레이아웃으로 세트 만들기 (AI 미사용)'}
          </Button>
          <Button
            variant="primary"
            icon="sparkles"
            data-testid="campaign-create-ai"
            disabled={busy || ratios.length === 0 || !hasKey}
            title={hasKey ? 'BYOK Gemini로 비율마다 새로 생성' : 'Gemini 키가 있어야 실행할 수 있어요'}
            onClick={() => void create(true)}
          >
            AI로 세트 만들기 (BYOK)
          </Button>
        </>
      }
    >
      <div className="campaign-dialog" data-testid="campaign-body">
        <p className="dialog-lead">
          한 줄 브리프와 브랜드 키트로 <strong>비율이 다른 여러 페이지</strong>를 하나의 프로젝트로 만들어요. 각 페이지는 텍스트·도형·사진이
          모두 편집 가능한 레이어로 구성됩니다.
        </p>
        <div className="field-grid-2">
          <label className="field">
            <span className="field-label">브랜드 · 제품명</span>
            <input
              type="text"
              value={brandName}
              data-testid="campaign-brand"
              placeholder="예: AURA"
              maxLength={60}
              onChange={(e) => setBrandName(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">브랜드 키트</span>
            <select value={kitId} data-testid="campaign-kit" onChange={(e) => setKitId(e.target.value)}>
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
            value={headline}
            data-testid="campaign-headline"
            placeholder="예: 겨울의 잔향을 피우다"
            maxLength={80}
            onChange={(e) => setHeadline(e.target.value)}
          />
        </label>
        <div className="field-grid-2">
          <label className="field">
            <span className="field-label">부제</span>
            <input
              type="text"
              value={sub}
              data-testid="campaign-sub"
              placeholder="예: 오렌지 블로섬 · 시더우드 · 앰버"
              maxLength={100}
              onChange={(e) => setSub(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">버튼 문구</span>
            <input
              type="text"
              value={cta}
              data-testid="campaign-cta"
              placeholder="예: 지금 만나보기"
              maxLength={40}
              onChange={(e) => setCta(e.target.value)}
            />
          </label>
        </div>
        <div className="field">
          <span className="field-label">비율 세트</span>
          <div className="campaign-ratios" role="group" aria-label="캠페인 비율">
            {RATIOS.map((r) => (
              <label key={r.id} className={`campaign-ratio${ratios.includes(r.id) ? ' is-active' : ''}`}>
                <input
                  type="checkbox"
                  checked={ratios.includes(r.id)}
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
            ? '로컬 레이아웃은 AI 없이 즉시 만들고, ‘AI로 세트 만들기’는 BYOK Gemini로 비율마다 새 디자인을 생성해요.'
            : 'Gemini 키가 없어 AI 생성은 잠겨 있어요. ‘로컬 레이아웃으로 세트 만들기’는 키 없이 오프라인에서 동작합니다 (AI 미사용).'}
        </p>
      </div>
    </Modal>
  );
}
