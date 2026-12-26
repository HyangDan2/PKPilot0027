import { useMemo, useState } from 'react';
import {
  searchTemplates,
  TEMPLATE_CATEGORIES,
  TEMPLATES,
  templateThumbUrl,
  templatesByCategory,
  type TemplateCategoryId,
  type TemplateDesign,
} from '../examples';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon } from './icons';

type Filter = TemplateCategoryId | 'all';

/** Thumbnail with a skeleton while decoding and a calm fallback if the file failed. */
function TemplateThumb({ design }: { design: TemplateDesign }) {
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

function TemplateCard({ design, featured = false }: { design: TemplateDesign; featured?: boolean }) {
  const state = useEditor();
  const opening = state.openingTemplate === design.id;
  const busy = state.openingTemplate !== null;
  return (
    <button
      type="button"
      className={`template-card${featured ? ' is-featured' : ''}${opening ? ' is-opening' : ''}`}
      data-testid={`${featured ? 'featured' : 'template'}-${design.id}`}
      data-template-id={design.id}
      data-category={design.category}
      data-featured={featured ? 'true' : undefined}
      aria-label={`${design.title} 템플릿으로 시작하기`}
      aria-busy={opening || undefined}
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
        <span className="template-meta">
          {design.style} · {design.ratio}
        </span>
      </span>
    </button>
  );
}

/** Curated top strip: one large portrait hero, one wide banner, two smaller cards. */
function FeaturedStrip({ designs }: { designs: TemplateDesign[] }) {
  const hero = designs.find((d) => d.ratio === '4:5') ?? designs[0];
  const wide = designs.find((d) => d.ratio === '16:9');
  const rest = designs.filter((d) => d !== hero && d !== wide);
  if (!hero) return null;
  return (
    <section className="gallery-featured" aria-label="대표 템플릿">
      <div className="featured-hero">
        <TemplateCard design={hero} featured />
      </div>
      <div className="featured-side">
        {wide ? (
          <div className="featured-wide">
            <TemplateCard design={wide} featured />
          </div>
        ) : null}
        <div className="featured-pair">
          {rest.map((d) => (
            <TemplateCard key={d.id} design={d} featured />
          ))}
        </div>
      </div>
    </section>
  );
}

export function TemplateGallery() {
  const [category, setCategory] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const trimmed = query.trim();

  const featured = useMemo(() => TEMPLATES.filter((t) => t.featured), []);
  const results = useMemo(() => searchTemplates(query, category), [query, category]);
  const showingFeatured = category === 'all' && !trimmed;

  // Group results by shelf so each row keeps a single artboard ratio (no cropping).
  const groups = useMemo(() => {
    return TEMPLATE_CATEGORIES.map((cat) => ({
      category: cat,
      items: results.filter((t) => t.category === cat.id),
    })).filter((g) => g.items.length > 0);
  }, [results]);

  const reset = () => {
    setQuery('');
    setCategory('all');
  };

  return (
    <section className="gallery" aria-label="템플릿 갤러리" data-testid="template-gallery">
      <div className="gallery-head">
        <div className="gallery-title">
          <h2>템플릿 갤러리</h2>
          <p>마음에 드는 시안을 누르면 바로 편집할 수 있어요</p>
        </div>
        <label className="gallery-search">
          <Icon name="search" size={17} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="템플릿 검색 — 카페, 럭셔리, 배너…"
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
      </div>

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

      {showingFeatured ? <FeaturedStrip designs={featured} /> : null}

      {results.length === 0 ? (
        <div className="gallery-empty" data-testid="gallery-empty" role="status">
          <span className="gallery-empty-icon" aria-hidden="true">
            <Icon name="search" size={24} />
          </span>
          <strong>조건에 맞는 템플릿이 없어요</strong>
          <p>검색어를 바꾸거나 다른 용도를 골라 보세요.</p>
          <button type="button" className="btn-secondary gallery-empty-reset" onClick={reset}>
            전체 템플릿 보기
          </button>
        </div>
      ) : (
        <div className="gallery-sections">
          {groups.map(({ category: cat, items }) => {
            const fullShelf = category === 'all' && !trimmed && items.length === templatesByCategory(cat.id).length;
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
                    <TemplateCard key={design.id} design={design} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}