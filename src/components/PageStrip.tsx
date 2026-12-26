import { useMemo, useState } from 'react';
import { RATIOS, ratioIdForArtboard, type RatioId } from '../domain/defaults';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { TEMPLATE_META, searchTemplates, templateThumbUrl, type TemplateMeta } from '../templates/registry';
import { Icon } from './icons';
import { Button, Modal } from './ui';

/**
 * R3.0 page navigator.
 *  - 1 page: an ultra-slim bar (index + ＋ only).
 *  - multiple pages: compact chips + page menu (rename / duplicate / order / delete) + ＋.
 *  - the new-page ratio is chosen inside the ＋ menu, never shown next to the current artwork ratio.
 */
export function PageStrip() {
  const state = useEditor();
  const { doc } = state;
  const active = doc.activePageIndex;
  const pages = doc.pages;
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [ratioId, setRatioId] = useState<RatioId>(() => ratioIdForArtboard(doc.artboard.width, doc.artboard.height));

  const openAdd = () => {
    setMenuOpen(false);
    setRatioId(ratioIdForArtboard(doc.artboard.width, doc.artboard.height));
    setAddOpen((v) => !v);
  };

  const startRename = () => {
    setMenuOpen(false);
    setDraftName(pages[active]?.name ?? '');
    setRenaming(true);
  };
  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed) editorStore.renamePage(active, trimmed);
    setRenaming(false);
  };

  const single = pages.length === 1;
  const popBackdrop = (close: () => void) => (
    <div className="pop-backdrop" onClick={close} aria-hidden="true" />
  );

  return (
    <div className={`page-strip${single ? ' is-single' : ''}`} data-testid="page-strip" role="tablist" aria-label="페이지">
      {single ? (
        <div className="page-strip-slim">
          <span className="page-index" data-testid="page-count">
            1 / 1
          </span>
          {renaming ? (
            <input
              className="page-rename-input"
              data-testid="page-rename-input"
              autoFocus
              value={draftName}
              maxLength={80}
              aria-label="페이지 이름"
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') setRenaming(false);
              }}
            />
          ) : (
            <span className="page-strip-title" title={`${pages[0].name} (${pages[0].artboard.width}×${pages[0].artboard.height})`}>
              {pages[0].name}
            </span>
          )}
          <span className="page-ratio-chip desktop-only">
            {pages[0].artboard.width}×{pages[0].artboard.height}
          </span>
        </div>
      ) : (
        <div className="page-strip-scroll">
          {pages.map((page, index) => (
            <div
              key={page.id}
              className={`page-chip${index === active ? ' is-active' : ''}`}
              data-testid={`page-chip-${index}`}
              data-page-index={index}
              aria-current={index === active ? 'page' : undefined}
            >
              <button
                type="button"
                role="tab"
                aria-selected={index === active}
                className="page-chip-main"
                data-testid={`page-select-${index}`}
                onClick={() => editorStore.switchPage(index)}
                title={`${page.name} (${page.artboard.width}×${page.artboard.height})`}
              >
                <span className="page-chip-num">{index + 1}</span>
                <span className="page-chip-text">
                  <strong>{page.name}</strong>
                </span>
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="page-strip-actions" role="group" aria-label="페이지 편집">
        {renaming && !single ? (
          <input
            className="page-rename-input"
            data-testid="page-rename-input"
            autoFocus
            value={draftName}
            maxLength={80}
            aria-label="페이지 이름"
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename();
              if (e.key === 'Escape') setRenaming(false);
            }}
          />
        ) : null}

        {!single ? (
          <div className="page-pop-wrap">
            <button
              type="button"
              className="page-icon-btn"
              aria-label="페이지 메뉴"
              title="페이지 메뉴 — 이름·복제·순서·삭제"
              aria-expanded={menuOpen}
              data-testid="page-menu"
              onClick={() => {
                setAddOpen(false);
                setMenuOpen((v) => !v);
              }}
            >
              <Icon name="more" size={16} />
            </button>
            {menuOpen ? (
              <>
                {popBackdrop(() => setMenuOpen(false))}
                <div className="page-pop page-menu-pop" role="menu" aria-label="페이지 관리" data-testid="page-menu-pop">
                  <button type="button" role="menuitem" className="page-pop-item" data-testid="page-rename" onClick={startRename}>
                    <Icon name="text" size={15} />
                    <span>이름 바꾸기</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="page-pop-item"
                    data-testid="page-duplicate"
                    onClick={() => {
                      editorStore.duplicatePage(active);
                      setMenuOpen(false);
                    }}
                  >
                    <Icon name="copy" size={15} />
                    <span>페이지 복제</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="page-pop-item"
                    data-testid="page-move-left"
                    disabled={active === 0}
                    onClick={() => {
                      editorStore.movePageOrder(active, active - 1);
                      setMenuOpen(false);
                    }}
                  >
                    <Icon name="up" size={15} />
                    <span>왼쪽으로</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="page-pop-item"
                    data-testid="page-move-right"
                    disabled={active >= pages.length - 1}
                    onClick={() => {
                      editorStore.movePageOrder(active, active + 1);
                      setMenuOpen(false);
                    }}
                  >
                    <Icon name="down" size={15} />
                    <span>오른쪽으로</span>
                  </button>
                  <span className="page-pop-divider" aria-hidden="true" />
                  <button
                    type="button"
                    role="menuitem"
                    className="page-pop-item is-danger"
                    data-testid="page-delete"
                    disabled={pages.length <= 1}
                    onClick={() => {
                      editorStore.deletePage(active);
                      setMenuOpen(false);
                    }}
                  >
                    <Icon name="trash" size={15} />
                    <span>페이지 삭제</span>
                  </button>
                </div>
              </>
            ) : null}
          </div>
        ) : null}

        <div className="page-pop-wrap">
          <button
            type="button"
            className="page-icon-btn page-add-icon"
            aria-label="페이지 추가"
            title="페이지 추가"
            aria-expanded={addOpen}
            data-testid="page-add"
            onClick={openAdd}
          >
            <Icon name="plus" size={16} />
          </button>
          {addOpen ? (
            <>
              {popBackdrop(() => setAddOpen(false))}
              <div className="page-pop add-page-pop" role="dialog" aria-label="페이지 추가" data-testid="page-add-menu">
                <label className="page-add-ratio">
                  <span>새 페이지 비율</span>
                  <select
                    className="page-ratio-select"
                    aria-label="새 페이지 비율"
                    data-testid="page-new-ratio"
                    value={ratioId}
                    onChange={(e) => setRatioId(e.target.value as RatioId)}
                  >
                    {RATIOS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.ratio} {r.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="page-add-options">
                  <button
                    type="button"
                    className="page-pop-item"
                    data-testid="page-add-blank"
                    onClick={() => {
                      editorStore.addBlankPage(ratioId);
                      setAddOpen(false);
                    }}
                  >
                    <Icon name="plus" size={15} />
                    <span>빈 페이지</span>
                  </button>
                  <button
                    type="button"
                    className="page-pop-item"
                    data-testid="page-add-template"
                    onClick={() => {
                      setAddOpen(false);
                      setPickerOpen(true);
                    }}
                  >
                    <Icon name="fileplus" size={15} />
                    <span>템플릿으로 추가</span>
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {pickerOpen ? <PageTemplatePicker onClose={() => setPickerOpen(false)} /> : null}
    </div>
  );
}

function PageTemplatePicker({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState<string | null>(null);
  const results = useMemo<TemplateMeta[]>(() => searchTemplates(query), [query]);
  const pick = async (id: string) => {
    if (picking) return;
    setPicking(id);
    await editorStore.addPageFromTemplate(id);
    setPicking(null);
    onClose();
  };
  return (
    <Modal title="템플릿으로 페이지 추가" width={780} onClose={onClose} testId="page-template-picker">
      <label className="gallery-search picker-search">
        <Icon name="search" size={16} />
        <input
          type="search"
          value={query}
          data-testid="page-template-search"
          placeholder="템플릿 검색 — 포스터, 메뉴, 브랜드…"
          aria-label="템플릿 검색"
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      </label>
      <div className="picker-grid" data-testid="page-template-grid">
        {results.slice(0, 60).map((meta) => (
          <button
            key={meta.id}
            type="button"
            className="picker-card"
            data-testid={`page-template-${meta.id}`}
            disabled={picking !== null}
            onClick={() => void pick(meta.id)}
          >
            <span className="picker-thumb" style={{ aspectRatio: `${meta.width} / ${meta.height}` }}>
              <img src={templateThumbUrl(meta)} alt="" loading="lazy" decoding="async" />
            </span>
            <strong>{meta.title}</strong>
            <small>
              {meta.style} · {meta.ratio}
            </small>
          </button>
        ))}
        {results.length === 0 ? <p className="prop-hint">검색 결과가 없어요.</p> : null}
      </div>
      <p className="prop-hint">고르면 현재 프로젝트의 새 페이지로 추가됩니다. · 전체 {TEMPLATE_META.length}종</p>
      <div className="modal-inline-foot">
        <Button variant="ghost" onClick={onClose}>
          닫기
        </Button>
      </div>
    </Modal>
  );
}
