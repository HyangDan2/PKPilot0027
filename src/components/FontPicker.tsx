import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BUNDLED_FONTS,
  FONT_CATEGORY_KO,
  FONT_SEARCH_ALIASES,
  fontEntry,
  fontStackFor,
  glyphLabel,
  languageLabel,
  weightLabel,
  type FontCatalogEntry,
} from '../fonts/catalog';
import { Icon } from './icons';

/**
 * One option renders its live sample in the real family only when it scrolls
 * into view, so opening the catalog never downloads all 60 families at once
 * (the @font-face rules stay lazy).
 */
function FontOptionButton({
  entry,
  active,
  onPick,
}: {
  entry: FontCatalogEntry;
  active: boolean;
  onPick: (family: string) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (items) => {
        if (items.some((i) => i.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { root: el.closest('.font-picker-list'), rootMargin: '48px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  return (
    <button
      ref={ref}
      type="button"
      role="option"
      aria-selected={active}
      className={`font-option${active ? ' is-active' : ''}`}
      data-testid={`font-option-${entry.id}`}
      title={`${entry.family} · ${languageLabel(entry)} · ${weightLabel(entry)} · ${entry.license}`}
      onClick={() => onPick(entry.family)}
    >
      <span className="font-option-sample" style={visible ? { fontFamily: fontStackFor(entry.family) } : undefined}>
        {entry.family} — 가나다 Aa
      </span>
      <small>
        {languageLabel(entry)} · {weightLabel(entry)}
      </small>
    </button>
  );
}

/**
 * REV04: searchable artwork-font catalog picker with live samples, weights,
 * language coverage, license and provenance. Fonts are lazy-loaded through the
 * @font-face rules, so opening this list never downloads every family.
 */
export function FontPicker({ value, onChange }: { value: string; onChange: (family: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const entry = fontEntry(value);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BUNDLED_FONTS;
    return BUNDLED_FONTS.filter((e) =>
      [e.family, e.category, FONT_CATEGORY_KO[e.category], languageLabel(e), e.id, ...(FONT_SEARCH_ALIASES[e.id] ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [query]);
  const ko = results.filter((e) => e.languages.includes('ko'));
  const lat = results.filter((e) => !e.languages.includes('ko'));

  return (
    <div className="font-picker" data-testid="font-picker">
      <button
        type="button"
        className="font-picker-current"
        data-testid="font-family-current"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="font-picker-value" style={{ fontFamily: fontStackFor(value) }}>
          {value}
        </span>
        <Icon name="chevron-down" size={14} />
      </button>
      <span className="font-picker-meta" data-testid="font-family-meta">
        {entry ? `${languageLabel(entry)} · ${weightLabel(entry)} · ${entry.license}` : ''}
      </span>

      {open ? (
        <div className="font-picker-panel" data-testid="font-family-panel">
          <label className="gallery-search font-picker-search">
            <Icon name="search" size={15} />
            <input
              type="search"
              value={query}
              autoFocus
              placeholder="글꼴 검색 — 명조, 고딕, 손글씨…"
              aria-label="글꼴 검색"
              data-testid="font-family-search"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="font-picker-list" role="listbox" aria-label="글꼴 카탈로그">
            {[
              { label: '한글 글꼴', items: ko },
              { label: '라틴 글꼴', items: lat },
            ]
              .filter((g) => g.items.length > 0)
              .map((group) => (
                <div key={group.label} className="font-picker-group">
                  <span className="font-picker-group-label">
                    {group.label} {group.items.length}
                  </span>
                  {group.items.map((e) => (
                    <FontOptionButton
                      key={e.family}
                      entry={e}
                      active={e.family === value}
                      onPick={(family) => {
                        onChange(family);
                        setOpen(false);
                      }}
                    />
                  ))}
                </div>
              ))}
            {!results.length ? <p className="prop-hint">검색 결과가 없어요.</p> : null}
          </div>
          {entry ? (
            <p className="font-picker-foot" data-testid="font-family-source">
              {glyphLabel(entry)} · {entry.license} · {entry.source}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
