import { useMemo, useState } from 'react';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, Modal } from './ui';

type SortKey = 'updated-desc' | 'updated-asc' | 'name';

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

/** R3.0 project manager: rename, duplicate, delete, search, sort by updated time. */
export function ProjectsDialog() {
  const state = useEditor();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('updated-desc');
  const [draftNames, setDraftNames] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = state.projects.filter((p) => !term || p.name.toLowerCase().includes(term));
    const sorted = [...list];
    if (sort === 'updated-desc') sorted.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
    if (sort === 'updated-asc') sorted.sort((a, b) => (a.updatedAt > b.updatedAt ? 1 : -1));
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    return sorted;
  }, [state.projects, query, sort]);

  if (!state.projectsOpen) return null;

  return (
    <Modal title="내 프로젝트" width={720} onClose={() => editorStore.closeProjects()} testId="projects-dialog">
      <div className="projects-toolbar">
        <label className="gallery-search projects-search">
          <input
            type="search"
            value={query}
            placeholder="프로젝트 이름 검색"
            aria-label="프로젝트 검색"
            data-testid="projects-search"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select value={sort} data-testid="projects-sort" aria-label="정렬" onChange={(e) => setSort(e.target.value as SortKey)}>
          <option value="updated-desc">최근 수정순</option>
          <option value="updated-asc">오래된 순</option>
          <option value="name">이름순</option>
        </select>
        <span className="gallery-count">
          {filtered.length} / {state.projects.length}
        </span>
      </div>

      {filtered.length === 0 ? (
        <p className="prop-hint" data-testid="projects-empty">
          {state.projects.length === 0 ? '아직 저장된 프로젝트가 없어요.' : '검색과 일치하는 프로젝트가 없어요.'}
        </p>
      ) : (
        <div className="projects-list" data-testid="projects-list">
          {filtered.map((p) => {
            const value = draftNames[p.id] ?? p.name;
            return (
              <div key={p.id} className="project-row" data-testid="project-row" data-project-id={p.id}>
                <div className="project-row-main">
                  <input
                    type="text"
                    className="project-name-input"
                    aria-label={`${p.name} 이름`}
                    data-testid="project-name-input"
                    value={value}
                    maxLength={120}
                    onChange={(e) => setDraftNames((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    onBlur={() => {
                      const next = (draftNames[p.id] ?? '').trim();
                      if (next && next !== p.name) void editorStore.renameProject(p.id, next);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    }}
                  />
                  <small className="project-row-meta" data-testid="project-row-meta">
                    {p.doc.pages.length}페이지 · {p.doc.artboard.width}×{p.doc.artboard.height} · {formatTime(p.updatedAt)}
                  </small>
                </div>
                <div className="project-row-actions">
                  <Button
                    variant="secondary"
                    data-testid="project-open"
                    onClick={async () => {
                      editorStore.closeProjects();
                      await editorStore.openProject(p.id);
                    }}
                  >
                    열기
                  </Button>
                  <Button
                    variant="ghost"
                    data-testid="project-duplicate"
                    onClick={() => void editorStore.duplicateProjectRecord(p.id)}
                  >
                    복제
                  </Button>
                  <Button
                    variant="ghost"
                    data-testid="project-delete"
                    onClick={() => {
                      if (window.confirm(`프로젝트 "${p.name}"을(를) 삭제할까요? 되돌릴 수 없어요.`)) {
                        void editorStore.deleteProject(p.id);
                      }
                    }}
                  >
                    삭제
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="prop-hint">이름은 입력칸에서 바로 고치고 Enter를 누르면 저장돼요. 프로젝트·이미지는 이 브라우저에만 저장됩니다.</p>
    </Modal>
  );
}
