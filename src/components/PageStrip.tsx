import { useMemo, useState } from 'react';
import { RATIOS, type RatioId } from '../domain/defaults';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { TEMPLATE_META, searchTemplates, templateThumbUrl, type TemplateMeta } from '../templates/registry';
import { Icon, type IconName } from './icons';
import { Button, Modal } from './ui';

/** R3.0 page navigator for the multi-page document engine (PC + mobile). */
export function PageStrip() {
  const state = useEditor();
  const { doc } = state;
  const active = doc.activePageIndex;
  const pages = doc.pages;
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [ratioId, setRatioId] = useState<RatioId>('square');

  const startRename = () => {
    setDraftName(pages[active]?.name ?? '');
    setRenaming(true);
  };
  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed) editorStore.renamePage(active, trimmed);
    setRenaming(false);
  };

  return (
    <div className="page-strip" data-testid="page-strip" role="tablist" aria-label="페이지">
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
                <small>
                  {page.artboard.width}×{page.artboard.height}
                </small>
              </span>
            </button>
          </div>
        ))}
        <span className="page-count" data-testid="page-count">
          {pages.length}페이지
        </span>
      </div>

      <div className="page-strip-actions" role="group" aria-label="페이지 편집">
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
          <StripButton icon="text" label="페이지 이름 바꾸기" testId="page-rename" onClick={startRename} />
        )}
        <StripButton icon="copy" label="현재 페이지 복제" testId="page-duplicate" onClick={() => editorStore.duplicatePage(active)} />
        <StripButton
          icon="up"
          label="페이지를 왼쪽으로"
          testId="page-move-left"
          disabled={active === 0}
          onClick={() => editorStore.movePageOrder(active, active - 1)}
        />
        <StripButton
          icon="down"
          label="페이지를 오른쪽으로"
          testId="page-move-right"
          disabled={active >= pages.length - 1}
          onClick={() => editorStore.movePageOrder(active, active + 1)}
        />
        <StripButton
          icon="trash"
          label="현재 페이지 삭제"
          testId="page-delete"
          danger
          disabled={pages.length <= 1}
          onClick={() => editorStore.deletePage(active)}
        />
        <span className="page-actions-divider" aria-hidden="true" />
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
        <button
          type="button"
          className="page-add-btn"
          data-testid="page-add-blank"
          title="빈 페이지 추가"
          onClick={() => editorStore.addBlankPage(ratioId)}
        >
          <Icon name="plus" size={14} />
          <span>빈 페이지</span>
        </button>
        <button
          type="button"
          className="page-add-btn"
          data-testid="page-add-template"
          title="템플릿으로 페이지 추가"
          onClick={() => setPickerOpen(true)}
        >
          <Icon name="fileplus" size={14} />
          <span>템플릿</span>
        </button>
      </div>

      {pickerOpen ? <PageTemplatePicker onClose={() => setPickerOpen(false)} /> : null}
    </div>
  );
}

function StripButton({
  icon,
  label,
  testId,
  onClick,
  disabled,
  danger,
}: {
  icon: IconName;
  label: string;
  testId: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      className={`page-icon-btn${danger ? ' is-danger' : ''}`}
      aria-label={label}
      title={label}
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} size={15} />
    </button>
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
      <p className="prop-hint">
        {TEMPLATE_META.length}개 템플릿 중 검색 상위 60개를 보여줘요. 고르면 현재 프로젝트의 새 페이지로 추가됩니다.
      </p>
      <div className="modal-inline-foot">
        <Button variant="ghost" onClick={onClose}>
          닫기
        </Button>
      </div>
    </Modal>
  );
}
