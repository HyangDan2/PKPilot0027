import { useEffect, useMemo, useRef, useState } from 'react';
import { inferRatioIdFromPrompt, ratioById } from '../domain/defaults';
import type { AssetRecord, DesignDocument, ProjectRecord } from '../domain/schema';
import { EXAMPLES, type ExampleDesign } from '../examples';
import { editorStore, renderThumbnail } from '../store/store';
import { useEditor } from '../store/useEditor';
import { ChatThread } from './ChatThread';
import { Composer } from './Composer';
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

function ExampleCard({ example }: { example: ExampleDesign }) {
  const assets = useMemo(() => ({ [example.asset.id]: example.asset }), [example]);
  const thumb = useThumb(`example:${example.id}`, example.doc, assets, 640);
  const ratio = ratioById(example.ratioId);
  return (
    <button
      type="button"
      className="example-card"
      data-testid={`example-${example.id}`}
      data-example-id={example.id}
      aria-label={`${example.title} 예시 열기`}
      onClick={() => void editorStore.openExample(example.id)}
    >
      <span className="example-thumb">
        {thumb ? <img src={thumb} alt={`${example.title} 예시`} /> : <span className="thumb-skeleton" aria-hidden="true" />}
      </span>
      <span className="example-info">
        <span className="example-cat">
          {example.category} · {ratio.label}
        </span>
        <strong>{example.title}</strong>
      </span>
    </button>
  );
}

function RecentCard({ project, assets }: { project: ProjectRecord; assets: Record<string, AssetRecord> }) {
  // Wait until every image asset this document references is in memory before rendering the
  // thumbnail — otherwise an early render (e.g. right as an example is copied) would cache a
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
          <ThemeSlideToggle />
          <IconButton icon="settings" label="설정" onClick={() => editorStore.openSettings()} testId="open-settings" />
        </div>
      </header>

      <main className="home-main">
        <section className={`home-hero ${hasSession ? 'is-compact' : ''}`}>
          <h1 className="home-title">무엇을 만들까요?</h1>
          <Composer
            prefix="home"
            placeholder="만들고 싶은 디자인을 한 줄로 적어 주세요. 예: 겨울 향수 신제품 포스터"
            submitLabel="만들기"
            onSubmit={async (text) => {
              if (state.ai.busy) return;
              const ratioId = inferRatioIdFromPrompt(text);
              await editorStore.generateFromHome(text, ratioId);
            }}
          />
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
            <section className="home-section" aria-label="디자인 예시">
              <div className="section-head">
                <h2>예시로 시작하기</h2>
                <span className="section-sub">눌러서 바로 편집해 보세요</span>
              </div>
              <div className="example-grid">
                {EXAMPLES.map((ex) => (
                  <ExampleCard key={ex.id} example={ex} />
                ))}
              </div>
            </section>

            {state.projects.length > 0 ? (
              <section className="home-section home-recent" aria-label="최근 작업">
                <div className="section-head">
                  <h2>최근 작업</h2>
                </div>
                <div className="recent-grid">
                  {state.projects.slice(0, 6).map((p) => (
                    <RecentCard key={p.id} project={p} assets={state.assets} />
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
