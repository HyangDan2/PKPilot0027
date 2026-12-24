import { useRef } from 'react';
import { PRESETS } from '../domain/defaults';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon, type IconName } from './icons';
import { ThemeSlideToggle } from './ThemeSlideToggle';

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
}

function afterInsert(): void {
  if (isMobileViewport()) editorStore.setPanel({ leftOpen: false });
}

const TOOLS: Array<{ id: string; label: string; icon: IconName; action: () => void }> = [
  { id: 'text', label: '텍스트', icon: 'text', action: () => editorStore.addTextLayer() },
  { id: 'rect', label: '사각형', icon: 'square', action: () => editorStore.addShapeLayer('rect') },
  { id: 'ellipse', label: '원', icon: 'circle', action: () => editorStore.addShapeLayer('ellipse') },
  { id: 'triangle', label: '삼각형', icon: 'triangle', action: () => editorStore.addShapeLayer('triangle') },
  { id: 'slot', label: '이미지 슬롯', icon: 'image', action: () => editorStore.addImageSlot() },
];

export function LeftPanel() {
  const state = useEditor();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const packageInputRef = useRef<HTMLInputElement>(null);

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    await editorStore.addImageLayerFromFile(file);
    afterInsert();
  };

  return (
    <>
      <div
        className={`panel-backdrop ${state.leftOpen || state.rightOpen ? 'is-visible' : ''}`}
        onClick={() => editorStore.setPanel({ leftOpen: false, rightOpen: false })}
        aria-hidden="true"
      />
      <aside className={`left-panel ${state.leftOpen ? 'is-open' : ''}`} aria-label="도구 및 템플릿">
        <div className="panel-scroll">
          <section className="panel-section">
            <h3 className="panel-heading">추가</h3>
            <div className="tool-grid">
              {TOOLS.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  className="tool-btn"
                  data-testid={`add-${tool.id}`}
                  onClick={() => {
                    tool.action();
                    afterInsert();
                  }}
                >
                  <Icon name={tool.icon} size={20} />
                  <span>{tool.label}</span>
                </button>
              ))}
              <button
                type="button"
                className="tool-btn"
                data-testid="add-image-file"
                onClick={() => imageInputRef.current?.click()}
              >
                <Icon name="upload" size={20} />
                <span>이미지 파일</span>
              </button>
            </div>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="visually-hidden"
              data-testid="image-file-input"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                void handleImageFile(file);
              }}
            />
          </section>

          <section className="panel-section">
            <h3 className="panel-heading">템플릿 프리셋</h3>
            <p className="panel-note">새 프로젝트로 시작합니다. 현재 프로젝트는 저장된 채로 남습니다.</p>
            <div className="preset-list">
              {PRESETS.slice(0, 4).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="preset-btn"
                  data-testid={`preset-${preset.id}`}
                  onClick={() => {
                    void editorStore.newProject({
                      name: preset.label,
                      width: preset.width,
                      height: preset.height,
                    });
                    if (isMobileViewport()) editorStore.setPanel({ leftOpen: false });
                  }}
                >
                  <span className="preset-ratio" aria-hidden="true">
                    <span
                      style={{
                        width: preset.width >= preset.height ? 22 : Math.round((22 * preset.width) / preset.height),
                        height: preset.height > preset.width ? 22 : Math.round((22 * preset.height) / preset.width),
                      }}
                    />
                  </span>
                  <span className="preset-text">
                    <strong>{preset.label}</strong>
                    <small>
                      {preset.width} × {preset.height}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="panel-section">
            <h3 className="panel-heading">프로젝트</h3>
            <div className="stack-btns">
              <button type="button" className="side-btn" onClick={() => editorStore.openDialog('newProject')}>
                <Icon name="fileplus" size={17} />
                <span>새 프로젝트</span>
              </button>
              <button type="button" className="side-btn" onClick={() => editorStore.openDialog('projects')}>
                <Icon name="folder" size={17} />
                <span>프로젝트 열기·복제</span>
              </button>
              <button type="button" className="side-btn" onClick={() => editorStore.openDialog('resize')}>
                <Icon name="resize" size={17} />
                <span>크기 변경(복제본)</span>
              </button>
              <button type="button" className="side-btn" data-testid="export-package" onClick={() => editorStore.exportPackage()}>
                <Icon name="download" size={17} />
                <span>패키지 내보내기 (.hd2design.json)</span>
              </button>
              <button type="button" className="side-btn" onClick={() => packageInputRef.current?.click()}>
                <Icon name="upload" size={17} />
                <span>패키지 가져오기</span>
              </button>
            </div>
            <input
              ref={packageInputRef}
              type="file"
              accept="application/json,.json"
              className="visually-hidden"
              data-testid="package-file-input"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void editorStore.importPackageFile(file);
              }}
            />
          </section>

          <div className="mobile-theme-row mobile-only">
            <span>테마 (라이트/다크)</span>
            <ThemeSlideToggle />
          </div>
        </div>
      </aside>
    </>
  );
}
