import { useRef, useState } from 'react';
import { normalizeBrandKit } from '../domain/brand';
import type { FontKey } from '../domain/schema';
import { BUNDLED_FONTS } from '../fonts/catalog';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Button, ColorField } from './ui';

/**
 * R2.0 Brand Studio (local IndexedDB): name, role colours (primary/secondary/
 * accent), extra swatches, font pairing, tone notes, logo — and one-click
 * apply to the current page (palette + typography + optional logo slot, one
 * Undo step; locked layers untouched).
 */
export function BrandPanel() {
  const state = useEditor();
  const { brandKits, doc, assets, selection } = state;
  const [newName, setNewName] = useState('');
  const [insertLogo, setInsertLogo] = useState(true);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const kit = brandKits.find((k) => k.id === doc.brandKitId) ?? null;
  const normalized = kit ? normalizeBrandKit(kit) : null;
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
          data-testid="brand-new-name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <Button variant="secondary" icon="plus" data-testid="brand-create" onClick={() => void handleCreate()}>
          추가
        </Button>
      </div>

      {kit && normalized ? (
        <>
          <label className="field">
            <span className="field-label">이름</span>
            <input
              type="text"
              value={kit.name}
              maxLength={80}
              data-testid="brand-name"
              onChange={(e) => void editorStore.updateBrandKit(kit.id, { name: e.target.value })}
            />
          </label>

          <div className="brand-section">
            <span className="field-label">브랜드 역할 색 — 밝은 것부터 차례로 색을 다시 배치해요</span>
            <ColorField
              label="대표 색 (Primary)"
              value={normalized.roles.primary}
              testId="brand-role-primary"
              hexTestId="brand-role-primary-hex"
              onChange={(value) => void editorStore.updateBrandKit(kit.id, { roles: { ...normalized.roles, primary: value } })}
            />
            <ColorField
              label="보조 색 (Secondary)"
              value={normalized.roles.secondary}
              testId="brand-role-secondary"
              hexTestId="brand-role-secondary-hex"
              onChange={(value) => void editorStore.updateBrandKit(kit.id, { roles: { ...normalized.roles, secondary: value } })}
            />
            <ColorField
              label="강조 색 (Accent)"
              value={normalized.roles.accent}
              testId="brand-role-accent"
              hexTestId="brand-role-accent-hex"
              onChange={(value) => void editorStore.updateBrandKit(kit.id, { roles: { ...normalized.roles, accent: value } })}
            />
          </div>

          <div className="brand-section">
            <span className="field-label">브랜드 색상 팔레트</span>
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
                data-testid="brand-font-heading"
                onChange={(e) =>
                  void editorStore.updateBrandKit(kit.id, {
                    fonts: { ...kit.fonts, heading: e.target.value as FontKey },
                  })
                }
              >
                {BUNDLED_FONTS.map((font) => (
                  <option key={font.family} value={font.family}>
                    {font.family}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">본문 글꼴</span>
              <select
                value={kit.fonts.body}
                data-testid="brand-font-body"
                onChange={(e) =>
                  void editorStore.updateBrandKit(kit.id, {
                    fonts: { ...kit.fonts, body: e.target.value as FontKey },
                  })
                }
              >
                {BUNDLED_FONTS.map((font) => (
                  <option key={font.family} value={font.family}>
                    {font.family}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="field">
            <span className="field-label">톤 · 스타일 메모</span>
            <textarea
              rows={2}
              maxLength={400}
              value={normalized.toneNotes}
              placeholder="예: 담백하고 신뢰감 있는 말투, 여백 많은 구성"
              data-testid="brand-tone-notes"
              onChange={(e) => void editorStore.updateBrandKit(kit.id, { toneNotes: e.target.value })}
            />
          </label>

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
            <Button
              variant="primary"
              icon="palette"
              data-testid="brand-apply"
              onClick={() => editorStore.applyBrandKit(kit.id, { insertLogo })}
            >
              현재 디자인에 적용
            </Button>
            <Button variant="secondary" icon="image" onClick={() => editorStore.insertBrandLogo(kit.id)} disabled={!logoAsset}>
              로고만 삽입
            </Button>
            <Button
              variant="ghost"
              icon="trash"
              data-testid="brand-delete"
              onClick={() => {
                if (window.confirm(`브랜드 키트 "${kit.name}"을(를) 삭제할까요?`)) void editorStore.deleteBrandKit(kit.id);
              }}
            >
              키트 삭제
            </Button>
          </div>
          <label className="check-row brand-logo-check">
            <input
              type="checkbox"
              checked={insertLogo}
              data-testid="brand-insert-logo-check"
              onChange={(e) => setInsertLogo(e.target.checked)}
            />
            <span>적용할 때 로고 슬롯도 함께 넣기 (로고가 등록된 경우)</span>
          </label>
          <p className="prop-hint">
            적용하면 팔레트·글꼴·로고가 한 번에 바뀌고, Undo 한 번으로 되돌릴 수 있어요. 잠긴 레이어는 그대로 둡니다.
            브랜드 키트는 디자인 결과에만 쓰이고 앱 UI 테마와는 독립적입니다.
          </p>
        </>
      ) : (
        <p className="prop-hint">브랜드 키트를 선택하거나 새로 만들어 이 프로젝트에 연결해 보세요.</p>
      )}
    </div>
  );
}
