import { useEffect, useMemo, useState } from 'react';
import {
  TEMPLATE_CATEGORIES,
  TEMPLATE_META,
  categoryById,
  ratiosInCatalog,
  searchTemplates,
  templateThumbUrl,
  type TemplateCategoryId,
  type TemplateMeta,
  type TemplateRatio,
} from '../templates/registry';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon } from './icons';
import { Button, IconButton, Modal } from './ui';

type CategoryFilter = TemplateCategoryId | 'all';
type RatioFilter = TemplateRatio | 'all';

/** Thumbnail with a skeleton while decoding and a calm fallback if the file failed. */
function TemplateThumb({ design }: { design: TemplateMeta }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  return (
    <span className="template-media" style={{ aspectRatio: `${design.width} / ${design.height}` }}>
      {status === 'loading' ? <span className="thumb-skeleton" aria-hidden="true" /> : null}
      {status === 'error' ? (
        <span className="template-thumb-error" aria-hidden="true">
          <Icon name="image" size={22} />
          <span>미리보기를 불러오지 못했어요</span>
        </span>
      ) : null}
      {status !== 'error' ? (
        <img
          className={status === 'ready' ? 'is-ready' : ''}
          src={templateThumbUrl(design)}
          alt={`${design.title} 템플릿 미리보기`}
          width={design.width}
          height={design.height}
          loading="lazy"
          decoding="async"
          onLoad={() => setStatus('ready')}
          onError={() => setStatus('error')}
        />
      ) : null}
    </span>
  );
}

function TemplateCard({ design, featured = false, onPreview }: { design: TemplateMeta; featured?: boolean; onPreview: (id: string) => void }) {
  const state = useEditor();
  const opening = state.openingTemplate === design.id;
  const busy = state.openingTemplate !== null;
  const favorite = state.favorites.includes(design.id);
  return (
    <div className={`template-card-wrap${featured ? ' is-featured' : ''}`}>
      <button
        type="button"
        className={`template-card${featured ? ' is-featured' : ''}${opening ? ' is-opening' : ''}`}
        data-testid={`${featured ? 'featured' : 'template'}-${design.id}`}
        data-template-id={design.id}
        data-category={design.category}
        data-ratio={design.ratio}
        data-featured={featured ? 'true' : undefined}
        aria-label={`${design.title} 템플릿으로 시작하기`}
        aria-busy={opening || undefined}
        title={`${design.title} · ${design.style} · ${design.ratio}`}
        disabled={busy}
        onClick={() => void editorStore.openTemplate(design.id)}
      >
        <span className="template-frame">
          <TemplateThumb design={design} />
          <span className="template-hover" aria-hidden="true">
            <span className="template-hover-pill">
              {opening ? (
                <>
                  <span className="spinner" />
                  여는 중…
                </>
              ) : (
                <>
                  이 템플릿으로 시작
                  <Icon name="arrow-right" size={15} />
                </>
              )}
            </span>
          </span>
        </span>
        <span className="template-info">
          <strong>{design.title}</strong>
        </span>
      </button>
      <div className="template-card-tools">
        <button
          type="button"
          className={`template-tool-btn${favorite ? ' is-active' : ''}`}
          data-testid={`template-favorite-${design.id}`}
          aria-label={`${design.title} ${favorite ? '즐겨찾기 해제' : '즐겨찾기'}`}
          aria-pressed={favorite}
          title={favorite ? '즐겨찾기 해제' : '즐겨찾기'}
          onClick={() => editorStore.toggleFavorite(design.id)}
        >
          <Icon name="star" size={15} />
        </button>
        <button
          type="button"
          className="template-tool-btn"
          data-testid={`template-preview-${design.id}`}
          aria-label={`${design.title} 미리보기`}
          title="크게 미리보기"
          onClick={() => onPreview(design.id)}
        >
          <Icon name="search" size={15} />
        </button>
      </div>
    </div>
  );
}

/** Curated top row: four featured artworks, tight so several designs show above the fold. */
function FeaturedStrip({ designs, onPreview }: { designs: TemplateMeta[]; onPreview: (id: string) => void }) {
  const hero = designs.find((d) => d.ratio === '4:5') ?? designs[0];
  const wide = designs.find((d) => d.ratio === '16:9');
  const rest = designs.filter((d) => d !== hero && d !== wide);
  if (!hero) return null;
  return (
    <section className="gallery-featured" aria-label="대표 템플릿">
      <div className="featured-hero">
        <TemplateCard design={hero} featured onPreview={onPreview} />
      </div>
      <div className="featured-side">
        {wide ? (
          <div className="featured-wide">
            <TemplateCard design={wide} featured onPreview={onPreview} />
          </div>
        ) : null}
        <div className="featured-pair">
          {rest.map((d) => (
            <TemplateCard key={d.id} design={d} featured onPreview={onPreview} />
          ))}
        </div>
      </div>
    </section>
  );
}

function TemplatePreviewModal({ meta, onClose }: { meta: TemplateMeta; onClose: () => void }) {
  const state = useEditor();
  const favorite = state.favorites.includes(meta.id);
  const opening = state.openingTemplate === meta.id;
  return (
    <Modal
      title={meta.title}
      width={820}
      onClose={onClose}
      testId="template-preview-dialog"
      footer={
        <>
          <Button
            variant="secondary"
            icon="star"
            data-testid="preview-favorite"
            onClick={() => editorStore.toggleFavorite(meta.id)}
          >
            {favorite ? '즐겨찾기 해제' : '즐겨찾기'}
          </Button>
          <Button
            variant="primary"
            icon="arrow-right"
            data-testid="preview-open"
            disabled={opening || state.openingTemplate !== null}
            onClick={async () => {
              onClose();
              await editorStore.openTemplate(meta.id);
            }}
          >
            {opening ? '여는 중…' : '이 템플릿으로 시작'}
          </Button>
        </>
      }
    >
      <div className="template-preview" data-testid="template-preview-body">
        <div className="template-preview-media">
          <img src={templateThumbUrl(meta)} alt={`${meta.title} 큰 미리보기`} width={meta.width} height={meta.height} />
        </div>
        <div className="template-preview-info">
          <span className="template-preview-chip">
            {categoryById(meta.category).label} · {meta.ratio}
          </span>
          <span className="template-preview-chip">{meta.style}</span>
          <span className="template-preview-chip">{meta.width}×{meta.height}px</span>
          <p className="template-preview-prompt">{meta.prompt}</p>
          <div className="template-preview-tags">
            {meta.keywords.map((k) => (
              <span key={k} className="topic-chip">
                #{k}
              </span>
            ))}
          </div>
          <p className="prop-hint">
            텍스트·도형·사진이 모두 개별 레이어예요. 열면 바로 문구와 사진만 바꿔 저장할 수 있어요.
          </p>
        </div>
      </div>
    </Modal>
  );
}

export function TemplateGallery() {
  const state = useEditor();
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [ratio, setRatio] = useState<RatioFilter>('all');
  const [query, setQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const trimmed = query.trim();

  useEffect(() => {
    if (!filterOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFilterOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filterOpen]);

  const featured = useMemo(() => TEMPLATE_META.filter((t) => t.featured), []);
  const ratios = useMemo(() => ratiosInCatalog(), []);
  const results = useMemo(() => {
    const list = searchTemplates(query, category, ratio);
    if (!favoritesOnly) return list;
    return list.filter((t) => state.favorites.includes(t.id));
  }, [query, category, ratio, favoritesOnly, state.favorites]);
  const showingFeatured = category === 'all' && !trimmed && ratio === 'all' && !favoritesOnly;

  const activeFilters = (ratio !== 'all' ? 1 : 0) + (favoritesOnly ? 1 : 0);

  const groups = useMemo(() => {
    return TEMPLATE_CATEGORIES.map((cat) => ({
      category: cat,
      items: results.filter((t) => t.category === cat.id),
      total: TEMPLATE_META.filter((t) => t.category === cat.id).length,
    })).filter((g) => g.items.length > 0);
  }, [results]);

  const reset = () => {
    setQuery('');
    setCategory('all');
    setRatio('all');
    setFavoritesOnly(false);
  };

  const preview = previewId ? TEMPLATE_META.find((t) => t.id === previewId) ?? null : null;

  return (
    <section className="gallery" aria-label="템플릿 갤러리" data-testid="template-gallery">
      <h2 className="visually-hidden">템플릿 갤러리</h2>
      <div className="gallery-top">
        <label className="gallery-search">
          <Icon name="search" size={16} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="템플릿 검색 — 카페, 썸네일, 메뉴…"
            aria-label="템플릿 검색"
            data-testid="template-search"
          />
          {query ? (
            <button
              type="button"
              className="gallery-search-clear"
              aria-label="검색어 지우기"
              onClick={() => setQuery('')}
            >
              <Icon name="x" size={14} />
            </button>
          ) : null}
        </label>

        <div className="gallery-filters" role="tablist" aria-label="템플릿 용도">
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            className={`filter-chip${category === 'all' ? ' is-active' : ''}`}
            data-testid="filter-all"
            onClick={() => setCategory('all')}
          >
            전체
          </button>
          {TEMPLATE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              className={`filter-chip${category === cat.id ? ' is-active' : ''}`}
              data-testid={`filter-${cat.id}`}
              onClick={() => setCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`gallery-filter-btn${activeFilters ? ' is-active' : ''}`}
          aria-label="필터 — 비율·즐겨찾기"
          title="필터 — 비율·즐겨찾기"
          aria-expanded={filterOpen}
          aria-haspopup="dialog"
          data-testid="open-filters"
          onClick={() => setFilterOpen((v) => !v)}
        >
          <Icon name="sliders" size={17} />
          {activeFilters ? <span className="filter-badge">{activeFilters}</span> : null}
        </button>
      </div>

      {filterOpen ? (
        <>
          <div className="pop-backdrop" onClick={() => setFilterOpen(false)} aria-hidden="true" />
          <div className="gallery-filter-panel" role="dialog" aria-label="템플릿 필터" data-testid="gallery-filter-panel">
            <div className="filter-panel-head">
              <strong>필터</strong>
              <span className="gallery-count" data-testid="gallery-count">
                {results.length}종
              </span>
              <IconButton icon="x" label="필터 닫기" size={15} onClick={() => setFilterOpen(false)} testId="close-filters" />
            </div>
            <div className="ratio-chips" role="group" aria-label="비율 필터">
              <span className="subfilter-label">비율</span>
              <button
                type="button"
                className={`ratio-filter-chip${ratio === 'all' ? ' is-active' : ''}`}
                data-testid="ratio-all"
                aria-pressed={ratio === 'all'}
                onClick={() => setRatio('all')}
              >
                전체
              </button>
              {ratios.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`ratio-filter-chip${ratio === r ? ' is-active' : ''}`}
                  data-testid={`ratio-${r.replace(':', 'x')}`}
                  aria-pressed={ratio === r}
                  onClick={() => setRatio(ratio === r ? 'all' : r)}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="filter-panel-foot">
              <button
                type="button"
                className={`favorites-toggle${favoritesOnly ? ' is-active' : ''}`}
                data-testid="favorites-only"
                aria-pressed={favoritesOnly}
                onClick={() => setFavoritesOnly(!favoritesOnly)}
              >
                <Icon name="star" size={15} />
                즐겨찾기 {state.favorites.length > 0 ? <em>{state.favorites.length}</em> : null}
              </button>
              {activeFilters || query || category !== 'all' ? (
                <button
                  type="button"
                  className="chip-text filter-reset"
                  onClick={() => {
                    reset();
                    setFilterOpen(false);
                  }}
                >
                  필터 초기화
                </button>
              ) : null}
            </div>
          </div>
        </>
      ) : null}

      {showingFeatured ? <FeaturedStrip designs={featured} onPreview={setPreviewId} /> : null}

      {results.length === 0 ? (
        <div className="gallery-empty" data-testid="gallery-empty" role="status">
          <span className="gallery-empty-icon" aria-hidden="true">
            <Icon name="search" size={24} />
          </span>
          <strong>{favoritesOnly && state.favorites.length === 0 ? '아직 즐겨찾기한 템플릿이 없어요' : '조건에 맞는 템플릿이 없어요'}</strong>
          <p>{favoritesOnly ? '카드의 별 아이콘을 눌러 마음에 드는 템플릿을 모아 보세요.' : '검색어를 바꾸거나 다른 용도·비율을 골라 보세요.'}</p>
          <button type="button" className="btn-secondary gallery-empty-reset" onClick={reset}>
            전체 템플릿 보기
          </button>
        </div>
      ) : (
        <div className="gallery-sections">
          {groups.map(({ category: cat, items, total }) => {
            const fullShelf = category === 'all' && !trimmed && ratio === 'all' && !favoritesOnly && items.length === total;
            return (
              <section
                key={cat.id}
                className="gallery-section"
                aria-label={cat.label}
                data-testid={`gallery-section-${cat.id}`}
              >
                <header className="gallery-section-head">
                  <h3>{cat.label}</h3>
                  <p>{cat.blurb}</p>
                </header>
                <div className="template-grid" data-ratio={items[0]?.ratio} data-cols={fullShelf ? '4' : 'auto'}>
                  {items.map((design) => (
                    <TemplateCard key={design.id} design={design} onPreview={setPreviewId} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {preview ? <TemplatePreviewModal meta={preview} onClose={() => setPreviewId(null)} /> : null}
    </section>
  );
}
