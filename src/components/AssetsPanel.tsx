import { useMemo, useRef } from 'react';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon } from './icons';
import { Button } from './ui';

/**
 * R3.0 reusable local asset library — every uploaded image lives in IndexedDB
 * and can be dropped onto any page of any project.
 */
export function AssetsPanel() {
  const state = useEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  const assets = useMemo(
    () => Object.values(state.assets).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [state.assets],
  );
  const selectedImage = state.selection
    .map((id) => state.doc.layers.find((l) => l.id === id))
    .find((l): l is Extract<(typeof state.doc.layers)[number], { type: 'image' }> => Boolean(l && l.type === 'image' && !l.locked));

  return (
    <div className="prop-body assets-panel" data-testid="assets-panel">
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
              <span className="asset-thumb">
                <img src={asset.dataUrl} alt={asset.name} loading="lazy" decoding="async" />
              </span>
              <span className="asset-name" title={asset.name}>
                {asset.name}
              </span>
              <small className="asset-meta">
                {asset.width}×{asset.height}
              </small>
              <div className="asset-actions">
                <button
                  type="button"
                  className="chip-text"
                  data-testid="asset-add-canvas"
                  onClick={() => editorStore.addAssetToCanvas(asset.id)}
                >
                  <Icon name="plus" size={13} /> 페이지에 추가
                </button>
                {selectedImage ? (
                  <button
                    type="button"
                    className="chip-text"
                    data-testid="asset-apply-selected"
                    onClick={() => editorStore.applyAssetToSelectedImage(asset.id)}
                  >
                    선택 레이어에 적용
                  </button>
                ) : null}
                <button
                  type="button"
                  className="chip-text chip-danger"
                  data-testid="asset-delete"
                  aria-label={`${asset.name} 에셋 삭제`}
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
    </div>
  );
}
