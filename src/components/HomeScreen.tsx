import { useEffect, useMemo, useRef, useState } from 'react';
import { inferRatioIdFromPrompt } from '../domain/defaults';
import type { AssetRecord, DesignDocument, ProjectRecord } from '../domain/schema';
import { editorStore, renderThumbnail } from '../store/store';
import { useEditor } from '../store/useEditor';
import { ChatThread } from './ChatThread';
import { Composer } from './Composer';
import { TemplateGallery } from './TemplateGallery';
import { ThemeSlideToggle } from './ThemeSlideToggle';
import { Icon } from './icons';
import { IconButton } from './ui';

const thumbCache = new Map<string, Promise<string | null>>();

function cachedThumb(key: string, doc: DesignDocument, assets: Record<string, AssetRecord>, maxDim: number): Promise<string | null> {
  let pending = thumbCache.get(key);
  if (!pending) {
    pending = renderThumbnail(doc, assets, maxDim);
    thumbCache.set(key, pending);
  }
  return pending;
}

function useThumb(key: string | null, doc: DesignDocument, assets: Record<string, AssetRecord>, maxDim: number): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    let alive = true;
    void cachedThumb(key, doc, assets, maxDim).then((u) => {
      if (alive) setUrl(u);
    });
    return () => {
      alive = false;
    };
  }, [key, doc, assets, maxDim]);
  return url;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

function RecentCard({ project, assets }: { project: ProjectRecord; assets: Record<string, AssetRecord> }) {
  // Wait until every image asset this document references is in memory before rendering the
  // thumbnail — otherwise an early render (e.g. right as a template is copied) would cache a
  // placeholder thumbnail under the same key.
  const needed = useMemo(
    () =>
      project.doc.layers
        .filter((l) => l.type === 'image')
        .map((l) => (l as { assetId?: string | null }).assetId)
        .filter((id): id is string => Boolean(id)),
    [project.doc],
  );
  const ready = needed.every((id) => Boolean(assets[id]));
  const key = ready
    ? `project:${project.id}:${project.updatedAt}:${project.doc.layers.length}:${project.doc.artboard.width}`
    : null;
  const thumb = useThumb(key, project.doc, assets, 240);
  return (
    <button
      type="button"
      className="recent-card"
      data-testid="recent-card"
      data-project-id={project.id}
      aria-label={`${project.name} 열기`}
      onClick={() => void editorStore.openProject(project.id)}
    >
      <span className="recent-thumb">
        {thumb ? <img src={thumb} alt={`${project.name} 미리보기`} /> : <span className="thumb-skeleton" aria-hidden="true" />}
      </span>
      <span className="recent-info">
        <strong>{project.name}</strong>
        <small>{formatTime(project.updatedAt)}</small>
      </span>
    </button>
  );
}

/**
 * First screen: one-line prompt + the real design gallery as the star.
 * Browsing / opening any template needs no key, no setup and no onboarding.
 */
export function HomeScreen() {
  const state = useEditor();
  const sessionRef = useRef<HTMLDivElement>(null);
  const hasSession = state.ai.homeChat.length > 0;

  useEffect(() => {
    if (hasSession && sessionRef.current) {
      sessionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hasSession]);

  return (
    <div className="home" data-testid="home-screen">
      <header className="home-header">
        <div className="brand" aria-label="HD2Lab AI Design Studio">
          <span className="mark" aria-hidden="true" />
          <span className="brand-name">HD2Lab</span>
          <em>AI Design Studio</em>
        </div>
        <div className="home-header-actions">
          <button type="button" className="home-projects-btn" data-testid="open-projects" onClick={() => editorStore.openProjects()}>
            <Icon name="folder" size={16} />
            <span>내 프로젝트{state.projects.length ? ` ${state.projects.length}` : ''}</span>
          </button>
          <ThemeSlideToggle />
          <IconButton icon="settings" label="설정" onClick={() => editorStore.openSettings()} testId="open-settings" />
        </div>
      </header>

      <main className={`home-main${hasSession ? ' is-session' : ''}`}>
        <section className={`home-hero ${hasSession ? 'is-compact' : ''}`}>
          <h1 className="home-title">무엇을 만들까요?</h1>
          <Composer
            prefix="home"
            placeholder="예: 겨울 향수 포스터"
            submitLabel="만들기"
            onSubmit={async (text) => {
              if (state.ai.busy) return;
              const ratioId = inferRatioIdFromPrompt(text);
              await editorStore.generateFromHome(text, ratioId);
            }}
          />
          <div className="home-refine-row">
            <button
              type="button"
              role="switch"
              aria-checked={state.ai.autoRefine}
              className={`refine-toggle${state.ai.autoRefine ? ' is-on' : ''}`}
              data-testid="auto-refine-toggle"
              title="생성한 시안을 렌더·계측해 AI가 한 번 더 살펴보고 필요할 때만 다듬어요 (선택 · 텍스트 호출 1~2회 추가)"
              onClick={() => editorStore.setAutoRefine(!state.ai.autoRefine)}
            >
              <Icon name="sparkles" size={13} />
              <span>AI 자가 점검·개선</span>
              <em>{state.ai.autoRefine ? '켜짐' : '꺼짐'}</em>
            </button>
          </div>
        </section>

        {hasSession ? (
          <section className="home-session" ref={sessionRef} data-testid="home-session">
            <ChatThread messages={state.ai.homeChat} variant="home" testId="home-chat" />
            {!state.ai.busy ? (
              <div className="home-session-foot">
                <button
                  type="button"
                  className="btn-text"
                  data-testid="home-reset-session"
                  onClick={() => editorStore.goHome()}
                >
                  <Icon name="plus" size={15} />
                  <span>새로 시작</span>
                </button>
              </div>
            ) : null}
          </section>
        ) : (
          <>
            {state.projects.length > 0 ? (
              <section className="home-section home-recent" aria-label="최근 작업">
                <div className="section-head">
                  <h2>최근 작업</h2>
                  <span className="section-sub">이어서 편집하기</span>
                  <button
                    type="button"
                    className="btn-text recent-all-btn"
                    data-testid="recent-open-all"
                    onClick={() => editorStore.openProjects()}
                  >
                    모두 보기
                    <Icon name="arrow-right" size={14} />
                  </button>
                </div>
                <div className="recent-grid">
                  {state.projects.slice(0, 6).map((p) => (
                    <RecentCard key={p.id} project={p} assets={state.assets} />
                  ))}
                </div>
              </section>
            ) : null}

            <TemplateGallery />
          </>
        )}
      </main>
    </div>
  );
}
