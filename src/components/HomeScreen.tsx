import { useEffect, useMemo, useRef, useState } from 'react';
import { RATIOS, type RatioId, ratioById } from '../domain/defaults';
import type { AssetRecord, DesignDocument, ProjectRecord } from '../domain/schema';
import { EXAMPLES, type ExampleDesign } from '../examples';
import { editorStore, renderThumbnail } from '../store/store';
import { useEditor } from '../store/useEditor';
import { ChatThread } from './ChatThread';
import { Composer } from './Composer';
import { ThemeSlideToggle } from './ThemeSlideToggle';
import { Icon } from './icons';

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
  const thumb = useThumb(`example:${example.id}`, example.doc, assets, 560);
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
        <span className="example-chip">{example.category}</span>
      </span>
      <span className="example-info">
        <strong>{example.title}</strong>
        <small>
          {ratioById(example.ratioId).label} · {ratioById(example.ratioId).name}
        </small>
      </span>
    </button>
  );
}

function RecentCard({ project, assets }: { project: ProjectRecord; assets: Record<string, AssetRecord> }) {
  const key = `project:${project.id}:${project.updatedAt}:${project.doc.layers.length}:${project.doc.artboard.width}`;
  const thumb = useThumb(key, project.doc, assets, 480);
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
        <small>
          {project.doc.artboard.width}×{project.doc.artboard.height} · {formatTime(project.updatedAt)}
        </small>
      </span>
    </button>
  );
}

export function HomeScreen() {
  const state = useEditor();
  const [ratioId, setRatioId] = useState<RatioId>('square');
  const packageInputRef = useRef<HTMLInputElement>(null);
  const sessionRef = useRef<HTMLDivElement>(null);
  const hasKey = Boolean(state.ai.apiKey.trim());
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
          <button
            type="button"
            className="icon-btn"
            aria-label="프로젝트 파일 가져오기"
            title="프로젝트 파일(.hd2design.json) 가져오기"
            data-testid="home-import-package"
            onClick={() => packageInputRef.current?.click()}
          >
            <Icon name="upload" size={18} />
          </button>
          <ThemeSlideToggle />
          <button
            type="button"
            className="icon-btn"
            aria-label="설정"
            title="설정 (API 키·모델)"
            data-testid="open-settings"
            onClick={() => editorStore.openSettings()}
          >
            <Icon name="settings" size={18} />
          </button>
        </div>
        <input
          ref={packageInputRef}
          type="file"
          accept="application/json,.json"
          className="visually-hidden"
          data-testid="home-package-input"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void editorStore.importPackageFile(file);
          }}
        />
      </header>

      <main className="home-main">
        <section className={`home-hero ${hasSession ? 'is-compact' : ''}`}>
          <h1 className="home-title">무엇을 만들까요?</h1>
          <Composer
            prefix="home"
            placeholder="만들고 싶은 디자인을 편하게 적어 주세요. 예: 신제품 출시를 알리는 인스타그램 광고"
            submitLabel="만들기"
            onSubmit={async (text) => {
              if (state.ai.busy) return;
              await editorStore.generateFromHome(text, ratioId);
            }}
            ratioPicker={
              <div className="ratio-picker" role="group" aria-label="이미지 비율">
                {RATIOS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`ratio-chip ${ratioId === r.id ? 'is-active' : ''}`}
                    aria-pressed={ratioId === r.id}
                    data-testid={`ratio-${r.id}`}
                    title={`${r.label} ${r.name}`}
                    onClick={() => setRatioId(r.id)}
                  >
                    <span className={`ratio-glyph ratio-glyph-${r.id}`} aria-hidden="true" style={{ width: r.width >= r.height ? 16 : Math.round((16 * r.width) / r.height), height: r.height > r.width ? 16 : Math.round((16 * r.height) / r.width) }} />
                    <span>{r.label}</span>
                    <small>{r.name}</small>
                  </button>
                ))}
              </div>
            }
          />
          {!hasKey ? (
            <p className="home-key-hint" data-testid="home-key-hint">
              처음 한 번만 설정에서 Gemini API 키를 넣어 주세요.
              <button type="button" className="text-link" onClick={() => editorStore.openSettings()}>
                설정 열기
              </button>
            </p>
          ) : null}
        </section>

        {hasSession ? (
          <section className="home-session" ref={sessionRef} data-testid="home-session">
            <ChatThread messages={state.ai.homeChat} variant="home" testId="home-chat" />
            {!state.ai.busy ? (
              <div className="home-session-foot">
                <button
                  type="button"
                  className="btn btn-ghost"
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
                <span className="section-sub">눌러서 바로 편집할 수 있어요</span>
              </div>
              <div className="example-grid">
                {EXAMPLES.map((ex) => (
                  <ExampleCard key={ex.id} example={ex} />
                ))}
              </div>
            </section>

            {state.projects.length > 0 ? (
              <section className="home-section" aria-label="최근 작업">
                <div className="section-head">
                  <h2>최근 작업</h2>
                  <span className="section-sub">{state.projects.length}개</span>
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
