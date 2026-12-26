import { useEffect, useMemo, useRef, useState } from 'react';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon } from './icons';
import { Button } from './ui';

type LibraryModule = typeof import('../library');
type LibraryCategory = import('../library').LibraryCategory;

const PAGE = 48;
const MOBILE_QUERY = '(max-width: 1023px)';
const CUTOUT_CATEGORIES = new Set<LibraryCategory>(['icon', 'frame', 'badge', 'decor', 'chart']);

/**
 * Local asset library (uploaded images in IndexedDB) + the bundled reusable
 * library (REV07: 364 HD2Lab originals — industry photography, backgrounds,
 * textures, patterns, illustrations, icons, chart components, frames, badges,
 * editable decor).
 *
 * REV07 Step 2 — selection UX:
 *  • Mobile compact sheet (228px): one slim toolbar row (category select + search)
 *    so real thumbnails are visible immediately; expand the sheet for the full
 *    chip row + names + per-card actions. After add/replace the sheet returns to
 *    the canvas on its own.
 *  • PC: clean cards with no repeated resolution/type strings or long button
 *    labels — the thumbnail adds (or replaces the selected image layer) and
 *    compact icon buttons keep explicit, labelled actions (tooltip + aria-label).
 */
export function AssetsPanel() {
  const state = useEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<'mine' | 'library'>('mine');
  const [lib, setLib] = useState<LibraryModule | null>(null);
  const [libQuery, setLibQuery] = useState('');
  const [libCat, setLibCat] = useState<LibraryCategory | 'all'>('all');
  const [limit, setLimit] = useState(PAGE);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const assets = useMemo(
    () => Object.values(state.assets).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [state.assets],
  );
  const selectedImage = state.selection
    .map((id) => state.doc.layers.find((l) => l.id === id))
    .find((l): l is Extract<(typeof state.doc.layers)[number], { type: 'image' }> => Boolean(l && l.type === 'image' && !l.locked));

  useEffect(() => {
    if (tab !== 'library' || lib) return;
    let alive = true;
    void import('../library').then((m) => {
      if (alive) setLib(m);
    });
    return () => {
      alive = false;
    };
  }, [tab, lib]);

  useEffect(() => {
    setLimit(PAGE);
  }, [libQuery, libCat]);

  const libCounts = useMemo(() => (lib ? lib.libraryCategoryCounts() : null), [lib]);
  const libResults = useMemo(
    () => (lib ? lib.searchLibrary(libQuery, libCat) : []),
    [lib, libQuery, libCat],
  );
  const shown = libResults.slice(0, limit);

  /** Return to the canvas after add/replace when the mobile sheet is in compact mode. */
  const returnToCanvasOnMobile = () => {
    if (typeof window === 'undefined' || !window.matchMedia(MOBILE_QUERY).matches) return;
    const drawer = document.getElementById('edit-drawer');
    if (drawer?.dataset.expanded === 'false') editorStore.closeEditPanel();
  };

  const place = async (key: string, mode: 'insert' | 'replace') => {
    if (busyKey) return;
    setBusyKey(`${key}:${mode}`);
    try {
      await editorStore.placeLibraryAsset(key, mode);
      returnToCanvasOnMobile();
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="prop-body assets-panel" data-testid="assets-panel">
      <div className="assets-tabs" role="tablist" aria-label="에셋 라이브러리 구분">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'mine'}
          className={`assets-tab${tab === 'mine' ? ' is-active' : ''}`}
          data-testid="assets-tab-mine"
          onClick={() => setTab('mine')}
        >
          내 에셋 <em>{assets.length}</em>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'library'}
          className={`assets-tab${tab === 'library' ? ' is-active' : ''}`}
          data-testid="assets-tab-library"
          onClick={() => setTab('library')}
        >
          디자인 라이브러리 <em>{libCounts?.all ?? '…'}</em>
        </button>
      </div>

      {tab === 'mine' ? (
        <>
          <div className="assets-head">
            <div className="token-head">
              <strong>내 에셋 라이브러리</strong>
              <small>{assets.length}개 · 이 브라우저에만 저장돼요</small>
            </div>
            <Button variant="secondary" icon="upload" data-testid="assets-upload" onClick={() => fileRef.current?.click()}>
              이미지 업로드
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              className="visually-hidden"
              data-testid="assets-upload-input"
              onChange={async (e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = '';
                for (const file of files) {
                  try {
                    const asset = await editorStore.importImageFile(file);
                    editorStore.toast('ok', `에셋 “${asset.name}”을(를) 라이브러리에 저장했어요.`);
                  } catch (error) {
                    editorStore.toast('error', error instanceof Error ? error.message : '이미지를 추가하지 못했어요.');
                  }
                }
              }}
            />
          </div>

          {assets.length === 0 ? (
            <p className="prop-hint">
              아직 저장된 에셋이 없어요. 이미지를 한 번 올려 두면 다른 페이지·다른 프로젝트에서도 다시 쓸 수 있어요.
            </p>
          ) : (
            <div className="assets-grid" data-testid="assets-grid">
              {assets.map((asset) => (
                <div key={asset.id} className="asset-card" data-testid="asset-card" data-asset-id={asset.id}>
                  <button
                    type="button"
                    className="asset-thumb"
                    data-testid="asset-thumb-add"
                    aria-label={`${asset.name} 페이지에 추가`}
                    title={`${asset.name} · ${asset.width}×${asset.height} — 클릭하여 페이지에 추가`}
                    onClick={() => editorStore.addAssetToCanvas(asset.id)}
                  >
                    <img src={asset.dataUrl} alt={asset.name} loading="lazy" decoding="async" />
                  </button>
                  <span className="asset-name" title={asset.name}>
                    {asset.name}
                  </span>
                  <div className="asset-actions">
                    <button
                      type="button"
                      className="lib-icon-btn"
                      data-testid="asset-add-canvas"
                      aria-label={`${asset.name} 페이지에 추가`}
                      title="페이지에 추가"
                      onClick={() => editorStore.addAssetToCanvas(asset.id)}
                    >
                      <Icon name="plus" size={13} />
                    </button>
                    {selectedImage ? (
                      <button
                        type="button"
                        className="lib-icon-btn is-replace"
                        data-testid="asset-apply-selected"
                        aria-label={`${asset.name}로 선택한 이미지 레이어 교체`}
                        title="선택한 이미지 레이어 교체"
                        onClick={() => editorStore.applyAssetToSelectedImage(asset.id)}
                      >
                        <Icon name="swap" size={12} />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="lib-icon-btn lib-danger"
                      data-testid="asset-delete"
                      aria-label={`${asset.name} 에셋 삭제`}
                      title="에셋 삭제"
                      onClick={() => void editorStore.deleteAsset(asset.id)}
                    >
                      <Icon name="trash" size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="panel-note">
            업로드한 이미지는 3200px 이하로 자동 축소되어 이 브라우저(IndexedDB)에만 보관돼요. 외부 서버로 보내지 않습니다.
          </p>
        </>
      ) : (
        <div className="library-panel" data-testid="library-panel">
          <div className="library-toolbar">
            <label className="library-select">
              <span className="visually-hidden">에셋 분류</span>
              <select
                value={libCat}
                aria-label="에셋 분류 선택"
                data-testid="library-cat-select"
                onChange={(e) => setLibCat(e.target.value as LibraryCategory | 'all')}
              >
                {(lib?.LIBRARY_CATEGORIES ?? [{ id: 'all' as const, label: '전체' }]).map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                    {libCounts ? ` ${libCounts[cat.id] ?? 0}` : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="library-search">
              <Icon name="search" size={15} />
              <input
                type="search"
                value={libQuery}
                onChange={(e) => setLibQuery(e.target.value)}
                placeholder="소재 검색 — 커피, 스킨케어, 차트…"
                aria-label="디자인 라이브러리 검색"
                data-testid="library-search"
              />
              {libQuery ? (
                <button type="button" className="gallery-search-clear" aria-label="검색어 지우기" onClick={() => setLibQuery('')}>
                  <Icon name="x" size={13} />
                </button>
              ) : null}
            </label>
          </div>

          <div className="library-cats" role="tablist" aria-label="에셋 분류">
            {(lib?.LIBRARY_CATEGORIES ?? [{ id: 'all' as const, label: '전체' }]).map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={libCat === cat.id}
                className={`library-chip${libCat === cat.id ? ' is-active' : ''}`}
                data-testid={`library-cat-${cat.id}`}
                onClick={() => setLibCat(cat.id)}
              >
                {cat.label}
                {libCounts ? <em>{libCounts[cat.id] ?? 0}</em> : null}
              </button>
            ))}
          </div>

          <div className="library-summary" data-testid="library-count">
            {lib ? `${libResults.length}개 에셋 · ${lib.LIBRARY.length}종 번들 라이브러리` : '라이브러리를 불러오는 중…'}
          </div>

          {selectedImage ? (
            <div className="library-hint" data-testid="library-selection-hint">
              <Icon name="swap" size={13} />
              <span>
                선택한 이미지 <strong>{selectedImage.name}</strong> · 썸네일을 누르면 이 레이어가 교체돼요
              </span>
            </div>
          ) : null}

          {!lib ? (
            <div className="library-grid" aria-busy="true">
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className="library-skeleton" aria-hidden="true" />
              ))}
            </div>
          ) : libResults.length === 0 ? (
            <p className="prop-hint">조건에 맞는 에셋이 없어요. 검색어나 분류를 바꿔 보세요.</p>
          ) : (
            <>
              <div className="library-grid" data-testid="library-grid">
                {shown.map((entry) => {
                  const isCutout = CUTOUT_CATEGORIES.has(entry.category);
                  const thumbAction = selectedImage ? 'replace' : 'insert';
                  const actionWord = selectedImage ? '선택한 이미지 레이어 교체' : '캔버스에 추가';
                  return (
                    <div
                      key={entry.key}
                      className={`library-card${selectedImage ? ' is-replace-mode' : ''}`}
                      data-testid="library-card"
                      data-library-key={entry.key}
                      data-library-category={entry.category}
                    >
                      <span className="library-thumb-wrap">
                        <button
                          type="button"
                          className={`library-thumb${isCutout ? ' is-cutout' : ''}`}
                          data-testid="library-thumb"
                          disabled={busyKey !== null}
                          aria-label={`${entry.name} ${actionWord}`}
                          title={`${entry.name} · ${entry.categoryLabel} · ${entry.width}×${entry.height} — 클릭하여 ${actionWord}`}
                          onClick={() => void place(entry.key, thumbAction)}
                        >
                          <img src={lib.libraryFileUrl(entry, 'thumb')} alt={entry.name} loading="lazy" decoding="async" />
                        </button>
                        <button
                          type="button"
                          className="lib-overlay-btn lib-overlay-add"
                          data-testid="library-add-canvas"
                          disabled={busyKey !== null}
                          aria-label={`${entry.name} 캔버스에 추가`}
                          title={`${entry.name} — 캔버스에 새 레이어로 추가`}
                          onClick={() => void place(entry.key, 'insert')}
                        >
                          <Icon name="plus" size={12} />
                        </button>
                        {selectedImage ? (
                          <button
                            type="button"
                            className="lib-overlay-btn lib-overlay-replace"
                            data-testid="library-apply-selected"
                            disabled={busyKey !== null}
                            aria-label={`${entry.name}로 선택한 이미지 레이어 교체`}
                            title={`선택한 이미지 레이어(${selectedImage.name})를 이 소재로 교체`}
                            onClick={() => void place(entry.key, 'replace')}
                          >
                            <Icon name="swap" size={11} />
                            <span>교체</span>
                          </button>
                        ) : null}
                      </span>
                      <span className="library-name" title={`${entry.name} · ${entry.categoryLabel} · ${entry.width}×${entry.height}`}>
                        {entry.name}
                      </span>
                    </div>
                  );
                })}
              </div>
              {libResults.length > shown.length ? (
                <button
                  type="button"
                  className="btn-secondary library-more"
                  data-testid="library-more"
                  onClick={() => setLimit((v) => v + PAGE)}
                >
                  더 보기 ({shown.length}/{libResults.length})
                </button>
              ) : null}
            </>
          )}
          <p className="panel-note">
            라이브러리는 전부 HD2Lab 자체 제작 에셋(CC0-1.0)이에요. 선택한 파일만 지연 로딩되고, 썸네일을 누르면 캔버스에 추가하거나 선택한 이미지 레이어를 바로 교체할 수 있어요.
          </p>
        </div>
      )}
    </div>
  );
}
