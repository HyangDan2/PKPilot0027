import { useRef } from 'react';
import {
  FONT_KEYS,
  FONT_WEIGHTS,
  SHAPE_KINDS,
  type ImageLayer,
  type Layer,
  type ShapeKind,
  type TextAlign,
  type TextLayer,
} from '../domain/schema';
import type { LayerPatch } from '../domain/documentOps';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { Icon, type IconName } from './icons';
import { Button, ColorField, NumberField, RangeField, Segmented } from './ui';

const SHAPE_LABEL: Record<ShapeKind, string> = { rect: '사각형', ellipse: '원', triangle: '삼각형' };

function ActionRow({ ids, layers }: { ids: string[]; layers: Layer[] }) {
  const single = ids.length === 1 ? layers[0] : null;
  const hasGrouped = layers.some((l) => l.groupId);
  return (
    <div className="prop-actions">
      <div className="prop-action-row" role="group" aria-label="레이어 정렬">
        {(
          [
            ['align-left', '왼쪽 맞춤', () => editorStore.alignSelected('left')],
            ['align-center-x', '가로 가운데', () => editorStore.alignSelected('centerX')],
            ['align-right', '오른쪽 맞춤', () => editorStore.alignSelected('right')],
            ['align-top', '위쪽 맞춤', () => editorStore.alignSelected('top')],
            ['align-middle', '세로 가운데', () => editorStore.alignSelected('middle')],
            ['align-bottom', '아래쪽 맞춤', () => editorStore.alignSelected('bottom')],
          ] as Array<[IconName, string, () => void]>
        ).map(([icon, label, action]) => (
          <button key={label} type="button" className="mini-btn" title={label} aria-label={label} onClick={action}>
            <Icon name={icon} size={17} />
          </button>
        ))}
      </div>
      <div className="prop-action-row">
        <button
          type="button"
          className="mini-btn"
          title="복제 (Ctrl+D)"
          aria-label="선택 레이어 복제"
          onClick={() => editorStore.duplicateSelected()}
        >
          <Icon name="copy" size={17} />
        </button>
        <button
          type="button"
          className="mini-btn"
          title={hasGrouped ? '그룹 해제' : '그룹으로 묶기'}
          aria-label={hasGrouped ? '그룹 해제' : '그룹으로 묶기'}
          disabled={ids.length < 2 && !hasGrouped}
          onClick={() => (hasGrouped ? editorStore.ungroupSelected() : editorStore.groupSelected())}
        >
          <Icon name={hasGrouped ? 'ungroup' : 'group'} size={17} />
        </button>
        <button
          type="button"
          className="mini-btn"
          title="앞으로 (순서 위로)"
          aria-label="레이어 순서 위로"
          disabled={!single}
          onClick={() => single && editorStore.reorderLayer(single.id, 'up')}
        >
          <Icon name="up" size={17} />
        </button>
        <button
          type="button"
          className="mini-btn"
          title="뒤로 (순서 아래로)"
          aria-label="레이어 순서 아래로"
          disabled={!single}
          onClick={() => single && editorStore.reorderLayer(single.id, 'down')}
        >
          <Icon name="down" size={17} />
        </button>
        <button
          type="button"
          className="mini-btn"
          title="맨 앞으로"
          aria-label="맨 앞으로"
          disabled={!single}
          onClick={() => single && editorStore.reorderLayer(single.id, 'front')}
        >
          <Icon name="front" size={17} />
        </button>
        <button
          type="button"
          className="mini-btn"
          title="맨 뒤로"
          aria-label="맨 뒤로"
          disabled={!single}
          onClick={() => single && editorStore.reorderLayer(single.id, 'back')}
        >
          <Icon name="back" size={17} />
        </button>
        <button
          type="button"
          className="mini-btn mini-danger"
          title="삭제 (Delete)"
          aria-label="선택 레이어 삭제"
          onClick={() => editorStore.deleteSelected()}
          data-testid="delete-selected"
        >
          <Icon name="trash" size={17} />
        </button>
      </div>
    </div>
  );
}

function ArtboardProps() {
  const { doc } = useEditor();
  const { width, height, background } = doc.artboard;
  return (
    <div className="prop-body" data-testid="props-artboard">
      <p className="prop-lead">아트보드 {width} × {height} px</p>
      <ColorField
        label="배경색"
        value={background}
        onChange={(value) => editorStore.setArtboardPatch({ background: value })}
        testId="artboard-bg"
        hexTestId="artboard-bg-hex"
      />
      <Button icon="resize" variant="secondary" onClick={() => editorStore.openResize()}>
        크기 변경(복제본 만들기)
      </Button>
      <p className="prop-hint">
        비율을 바꾸고 싶다면 채팅에 "4:5 비율로 바꿔줘"처럼 말하거나, 원본을 보존하는 복제본을 만드세요.
      </p>
    </div>
  );
}

function TextProps({ layer, apply }: { layer: TextLayer; apply: (patch: LayerPatch, coalesce?: string) => void }) {
  return (
    <>
      <label className="field">
        <span className="field-label">내용</span>
        <textarea
          rows={3}
          value={layer.text}
          data-testid="text-content"
          onChange={(e) => apply({ text: e.target.value }, 'text')}
        />
      </label>
      <div className="field-grid-2">
        <label className="field">
          <span className="field-label">글꼴</span>
          <select value={layer.fontFamily} onChange={(e) => apply({ fontFamily: e.target.value as TextLayer['fontFamily'] })}>
            {FONT_KEYS.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">굵기</span>
          <select
            value={layer.fontWeight}
            data-testid="font-weight"
            onChange={(e) => apply({ fontWeight: Number(e.target.value) as TextLayer['fontWeight'] })}
          >
            {FONT_WEIGHTS.map((weight) => (
              <option key={weight} value={weight}>
                {weight}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="field-grid-2">
        <NumberField
          label="크기"
          suffix="px"
          min={4}
          max={600}
          value={layer.fontSize}
          testId="font-size"
          onChange={(v) => apply({ fontSize: v }, 'font-size')}
        />
        <ColorField label="글자색" value={layer.color} testId="text-color" hexTestId="text-color-hex" onChange={(v) => apply({ color: v }, 'text-color')} />
      </div>
      <div className="field">
        <span className="field-label">가로 정렬</span>
        <Segmented<TextAlign>
          label="텍스트 정렬"
          value={layer.textAlign}
          options={[
            { value: 'left', label: '왼쪽' },
            { value: 'center', label: '가운데' },
            { value: 'right', label: '오른쪽' },
          ]}
          onChange={(v) => apply({ textAlign: v })}
        />
      </div>
      <details className="prop-adv" data-testid="text-advanced">
        <summary>고급 — 줄 간격 · 자간</summary>
        <RangeField
          label="줄 간격"
          value={layer.lineHeight}
          min={0.8}
          max={2.4}
          step={0.05}
          display={layer.lineHeight.toFixed(2)}
          onChange={(v) => apply({ lineHeight: v }, 'line-height')}
        />
        <RangeField
          label="자간"
          value={layer.letterSpacing}
          min={0}
          max={20}
          step={0.5}
          display={`${layer.letterSpacing}px`}
          onChange={(v) => apply({ letterSpacing: v }, 'letter-spacing')}
        />
      </details>
    </>
  );
}

function ShapeProps({ layer, apply }: { layer: Extract<Layer, { type: 'shape' }>; apply: (patch: LayerPatch, coalesce?: string) => void }) {
  return (
    <>
      <div className="field">
        <span className="field-label">도형</span>
        <Segmented<ShapeKind>
          label="도형 종류"
          value={layer.shape}
          options={SHAPE_KINDS.map((s) => ({ value: s, label: SHAPE_LABEL[s] }))}
          onChange={(v) => apply({ shape: v })}
        />
      </div>
      <ColorField label="채우기" value={layer.fill} allowTransparent onChange={(v) => apply({ fill: v }, 'shape-fill')} testId="shape-fill" />
      <ColorField label="테두리" value={layer.stroke} allowTransparent onChange={(v) => apply({ stroke: v }, 'shape-stroke')} />
      <details className="prop-adv" data-testid="shape-advanced">
        <summary>고급 — 테두리 · 모서리</summary>
        <RangeField
          label="테두리 두께"
          value={layer.strokeWidth}
          min={0}
          max={40}
          step={0.5}
          display={`${layer.strokeWidth}px`}
          onChange={(v) => apply({ strokeWidth: v }, 'stroke-width')}
        />
        {layer.shape === 'rect' ? (
          <RangeField
            label="모서리 둥글기"
            value={Math.min(layer.cornerRadius, 200)}
            min={0}
            max={200}
            step={1}
            display={`${Math.round(layer.cornerRadius)}px`}
            onChange={(v) => apply({ cornerRadius: v }, 'corner-radius')}
          />
        ) : null}
      </details>
    </>
  );
}

function ImageProps({ layer, apply }: { layer: ImageLayer; apply: (patch: LayerPatch, coalesce?: string) => void }) {
  const state = useEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  const asset = layer.assetId ? state.assets[layer.assetId] : undefined;
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const crop = layer.crop;
  return (
    <>
      <div className="image-status">
        {asset ? (
          <>
            <Icon name="image" size={18} />
            <span data-testid="image-asset-name">{asset.name}</span>
            <small>
              {asset.width}×{asset.height}
            </small>
          </>
        ) : (
          <>
            <Icon name="image" size={18} />
            <span data-testid="image-asset-name">이미지 슬롯 (비어 있음)</span>
          </>
        )}
      </div>
      <Button icon="upload" variant="secondary" onClick={() => fileRef.current?.click()}>
        {asset ? '로컬 이미지로 교체' : '로컬 이미지 선택'}
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="visually-hidden"
        data-testid="replace-image-input"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void editorStore.replaceImageOfLayer(layer.id, file);
        }}
      />
      <div className="crop-box">
        <div className="crop-head">
          <span className="field-label">이미지 자르기 (crop)</span>
          <button
            type="button"
            className="chip-text"
            onClick={() => apply({ crop: { x: 0, y: 0, w: 1, h: 1 } })}
            disabled={!asset}
          >
            전체
          </button>
        </div>
        <RangeField
          label="왼쪽"
          value={Math.round(crop.x * 100)}
          min={0}
          max={98 - Math.round(crop.w * 100)}
          step={1}
          display={pct(crop.x)}
          onChange={(v) => apply({ crop: { ...crop, x: v / 100 } }, 'crop-x')}
        />
        <RangeField
          label="위"
          value={Math.round(crop.y * 100)}
          min={0}
          max={98 - Math.round(crop.h * 100)}
          step={1}
          display={pct(crop.y)}
          onChange={(v) => apply({ crop: { ...crop, y: v / 100 } }, 'crop-y')}
        />
        <RangeField
          label="너비"
          value={Math.round(crop.w * 100)}
          min={2}
          max={100 - Math.round(crop.x * 100)}
          step={1}
          display={pct(crop.w)}
          testId="crop-w"
          onChange={(v) => apply({ crop: { ...crop, w: v / 100 } }, 'crop-w')}
        />
        <RangeField
          label="높이"
          value={Math.round(crop.h * 100)}
          min={2}
          max={100 - Math.round(crop.y * 100)}
          step={1}
          display={pct(crop.h)}
          onChange={(v) => apply({ crop: { ...crop, h: v / 100 } }, 'crop-h')}
        />
      </div>
    </>
  );
}

export function PropertiesPanel() {
  const state = useEditor();
  const { selection, doc } = state;
  const layers = doc.layers.filter((l) => selection.includes(l.id));
  const single = layers.length === 1 ? layers[0] : null;

  if (!layers.length) return <ArtboardProps />;

  const apply = (patch: LayerPatch, coalesce?: string) => {
    if (single) editorStore.updateLayer(single.id, patch, { coalesce });
    else editorStore.updateSelectedLayers(patch, { coalesce });
  };
  const locked = single?.locked ?? false;

  return (
    <div className="prop-body" data-testid="props-layer">
      <div className="prop-title-row">
        <strong data-testid="selection-count">
          {single ? single.name : `${layers.length}개 레이어 선택됨`}
        </strong>
        {single ? (
          <button
            type="button"
            className="mini-btn"
            aria-label={single.locked ? '잠금 해제' : '레이어 잠금'}
            title={single.locked ? '잠금 해제' : '레이어 잠금'}
            onClick={() => editorStore.toggleLock(single.id)}
            data-testid="toggle-lock"
          >
            <Icon name={single.locked ? 'lock' : 'unlock'} size={16} />
          </button>
        ) : null}
      </div>

      {single ? (
        <label className="field">
          <span className="field-label">레이어 이름</span>
          <input
            type="text"
            value={single.name}
            maxLength={80}
            onChange={(e) => apply({ name: e.target.value }, 'layer-name')}
          />
        </label>
      ) : null}

      {locked ? <p className="locked-note">잠긴 레이어입니다. 잠금을 해제하면 편집할 수 있습니다.</p> : null}

      {single && single.type === 'text' ? <TextProps layer={single} apply={apply} /> : null}
      {single && single.type === 'shape' ? <ShapeProps layer={single} apply={apply} /> : null}
      {single && single.type === 'image' ? <ImageProps layer={single} apply={apply} /> : null}

      {!single ? (
        <ColorField
          label="색상 일괄 적용 (텍스트·도형)"
          value="#6B4CD6"
          onChange={(v) => editorStore.applyBrandColorToSelection(v)}
        />
      ) : null}

      <div className="field-grid-2">
        <NumberField label="X" suffix="px" value={single ? single.x : 0} step={1} testId="prop-x" onChange={(v) => apply({ x: v }, 'pos-x')} />
        <NumberField label="Y" suffix="px" value={single ? single.y : 0} step={1} testId="prop-y" onChange={(v) => apply({ y: v }, 'pos-y')} />
      </div>
      <div className="field-grid-2">
        <NumberField label="너비" suffix="px" min={1} value={single ? single.width : 0} step={1} testId="prop-w" onChange={(v) => apply({ width: v }, 'size-w')} />
        <NumberField label="높이" suffix="px" min={1} value={single ? single.height : 0} step={1} testId="prop-h" onChange={(v) => apply({ height: v }, 'size-h')} />
      </div>
      <div className="field-grid-2">
        <NumberField label="회전" suffix="°" value={single ? single.rotation : 0} step={1} testId="prop-rot" onChange={(v) => apply({ rotation: v }, 'rotation')} />
        <div className="field-spacer" />
      </div>
      <RangeField
        label="투명도"
        value={Math.round((single?.opacity ?? 1) * 100)}
        min={0}
        max={100}
        step={1}
        display={`${Math.round((single?.opacity ?? 1) * 100)}%`}
        testId="opacity-range"
        onChange={(v) => apply({ opacity: v / 100 }, 'opacity')}
      />

      <ActionRow ids={selection} layers={layers} />
    </div>
  );
}
