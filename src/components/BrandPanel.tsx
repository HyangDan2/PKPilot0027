import { useRef, useState } from 'react';
import { FONT_KEYS } from '../domain/schema';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, ColorField } from './ui';

export function BrandPanel() {
  const state = useEditor();
  const { brandKits, doc, assets, selection } = state;
  const [newName, setNewName] = useState('');
  const logoInputRef = useRef<HTMLInputElement>(null);

  const kit = brandKits.find((k) => k.id === doc.brandKitId) ?? null;
  const logoAsset = kit?.logoAssetId ? assets[kit.logoAssetId] : undefined;

  const handleCreate = async () => {
    const id = await editorStore.createBrandKit(newName.trim() || '새 브랜드');
    setNewName('');
    editorStore.setActiveBrandKit(id);
    editorStore.toast('ok', '새 브랜드 키트를 만들었습니다.');
  };

  return (
    <div className="prop-body" data-testid="brand-panel">
      <label className="field">
        <span className="field-label">이 프로젝트의 브랜드 키트</span>
        <select
          value={doc.brandKitId ?? ''}
          data-testid="brand-select"
          onChange={(e) => editorStore.setActiveBrandKit(e.target.value || null)}
        >
          <option value="">(사용 안 함)</option>
          {brandKits.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </select>
      </label>

      <div className="brand-create">
        <input
          type="text"
          aria-label="새 브랜드 이름"
          placeholder="새 브랜드 이름"
          maxLength={80}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <Button variant="secondary" icon="plus" onClick={() => void handleCreate()}>
          추가
        </Button>
      </div>

      {kit ? (
        <>
          <label className="field">
            <span className="field-label">이름</span>
            <input
              type="text"
              value={kit.name}
              maxLength={80}
              onChange={(e) => void editorStore.updateBrandKit(kit.id, { name: e.target.value })}
            />
          </label>

          <div className="brand-section">
            <span className="field-label">브랜드 색상</span>
            <div className="brand-swatches">
              {kit.colors.map((color, index) => (
                <div className="swatch-item" key={`${kit.id}-${index}`}>
                  <button
                    type="button"
                    className="swatch-chip"
                    style={{ background: color }}
                    title={`${color} — 선택한 텍스트·도형에 적용`}
                    aria-label={`브랜드 색상 ${color} 적용`}
                    disabled={!selection.length}
                    onClick={() => editorStore.applyBrandColorToSelection(color)}
                  />
                  <button
                    type="button"
                    className="swatch-remove"
                    aria-label={`브랜드 색상 ${index + 1} 삭제`}
                    title="삭제"
                    onClick={() =>
                      void editorStore.updateBrandKit(kit.id, {
                        colors: kit.colors.filter((_, i) => i !== index),
                      })
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <ColorField
              label="색상 추가"
              value="#6B4CD6"
              testId="brand-add-color"
              hexTestId="brand-add-color-hex"
              onChange={(value) => {
                if (!kit.colors.includes(value)) {
                  void editorStore.updateBrandKit(kit.id, { colors: [...kit.colors, value] });
                }
              }}
            />
          </div>

          <div className="field-grid-2">
            <label className="field">
              <span className="field-label">제목 글꼴</span>
              <select
                value={kit.fonts.heading}
                onChange={(e) =>
                  void editorStore.updateBrandKit(kit.id, {
                    fonts: { ...kit.fonts, heading: e.target.value as (typeof FONT_KEYS)[number] },
                  })
                }
              >
                {FONT_KEYS.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">본문 글꼴</span>
              <select
                value={kit.fonts.body}
                onChange={(e) =>
                  void editorStore.updateBrandKit(kit.id, {
                    fonts: { ...kit.fonts, body: e.target.value as (typeof FONT_KEYS)[number] },
                  })
                }
              >
                {FONT_KEYS.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="brand-section">
            <span className="field-label">브랜드 로고</span>
            <div className="logo-row">
              {logoAsset ? (
                <img className="logo-thumb" src={logoAsset.dataUrl} alt="브랜드 로고" />
              ) : (
                <span className="logo-empty">로고 없음</span>
              )}
              <Button variant="secondary" icon="upload" onClick={() => logoInputRef.current?.click()}>
                {logoAsset ? '로고 교체' : '로고 등록'}
              </Button>
              {logoAsset ? (
                <Button variant="ghost" onClick={() => void editorStore.updateBrandKit(kit.id, { logoAssetId: null })}>
                  제거
                </Button>
              ) : null}
            </div>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="visually-hidden"
              data-testid="brand-logo-input"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void editorStore.setBrandLogo(kit.id, file);
              }}
            />
          </div>

          <div className="brand-actions">
            <Button variant="primary" icon="palette" onClick={() => editorStore.applyBrandKitToSelection(kit.id)}>
              아트보드에 적용
            </Button>
            <Button variant="secondary" icon="image" onClick={() => editorStore.insertBrandLogo(kit.id)} disabled={!logoAsset}>
              로고 삽입
            </Button>
            <Button
              variant="ghost"
              icon="trash"
              onClick={() => {
                if (window.confirm(`브랜드 키트 "${kit.name}"을(를) 삭제할까요?`)) void editorStore.deleteBrandKit(kit.id);
              }}
            >
              키트 삭제
            </Button>
          </div>
          <p className="prop-hint">
            브랜드 키트는 디자인 결과에만 쓰입니다. 앱 UI 테마(Soft Iris · Navy &amp; Lavender)와는 독립적입니다.
          </p>
        </>
      ) : (
        <p className="prop-hint">브랜드 키트를 선택하거나 새로 만들어 이 프로젝트에 연결해 보세요.</p>
      )}
    </div>
  );
}
