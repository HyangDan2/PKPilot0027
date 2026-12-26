import { useEffect, useRef } from 'react';
import { ActiveSelection, Canvas, type FabricObject } from 'fabric';
import { groupMemberIds, scaleDocumentForRender } from '../domain/documentOps';
import {
  applyControlScale,
  readGeometryFromCanvas,
  rebuildCanvas,
  selectedLayerIds,
  type RebuildToken,
  type StudioFabricObject,
} from '../editor/fabricSync';
import { editorStore } from '../store/store';
import { useEditor } from '../store/useEditor';
import { IconButton } from './ui';

const MAX_BACKSTORE = 5000;

/** Render units per CSS pixel (supersampling) and total document render scale. */
function computeRenderFactors(zoom: number, aw: number, ah: number): { ss: number; renderScale: number } {
  const maxCss = Math.max(aw, ah) * zoom;
  const ss = Math.max(1, Math.min(2, Math.floor(MAX_BACKSTORE / Math.max(1, maxCss)) || 1));
  return { ss, renderScale: zoom * ss };
}

function sameSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((x) => set.has(x));
}

function applySelection(canvas: Canvas, ids: string[]): void {
  const objects = canvas.getObjects().filter((o) => {
    const s = o as StudioFabricObject;
    return s.layerId && ids.includes(s.layerId) && o.selectable && o.visible;
  });
  if (!objects.length) {
    if (canvas.getActiveObject()) canvas.discardActiveObject();
    return;
  }
  if (objects.length === 1) {
    canvas.setActiveObject(objects[0]);
  } else {
    canvas.setActiveObject(new ActiveSelection(objects, { canvas }));
  }
}

export function CanvasStage() {
  const state = useEditor();
  const scrollRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<Canvas | null>(null);
  const tokenRef = useRef<RebuildToken>({ cancelled: false });
  const syncingRef = useRef(false);
  const busyRef = useRef(false);
  const docRef = useRef(state.doc);
  const selectionRef = useRef(state.selection);
  const renderScaleRef = useRef(1);
  const ssRef = useRef(1);
  docRef.current = state.doc;
  selectionRef.current = state.selection;

  /* ---- create the Fabric canvas once ---- */
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const el = document.createElement('canvas');
    host.appendChild(el);
    const initial = docRef.current;
    const canvas = new Canvas(el, {
      width: initial.artboard.width,
      height: initial.artboard.height,
      backgroundColor: initial.artboard.background,
      selection: true,
      preserveObjectStacking: true,
      enableRetinaScaling: false,
      uniformScaling: false,
      controlsAboveOverlay: true,
      allowTouchScrolling: false,
    });
    canvasRef.current = canvas;

    const handleSelection = () => {
      if (syncingRef.current || busyRef.current) return;
      const objects = canvas.getActiveObjects() as StudioFabricObject[];
      let ids = objects.map((o) => o.layerId).filter((id): id is string => Boolean(id));
      if (!ids.length) {
        editorStore.setSelection([]);
        return;
      }
      const doc = docRef.current;
      const expanded = new Set<string>();
      for (const id of ids) for (const member of groupMemberIds(doc, id)) expanded.add(member);
      const expandedIds = [...expanded];
      if (expandedIds.length !== ids.length) {
        const members = canvas.getObjects().filter((o) => {
          const s = o as StudioFabricObject;
          return s.layerId && expandedIds.includes(s.layerId) && o.selectable;
        });
        syncingRef.current = true;
        if (members.length > 1) canvas.setActiveObject(new ActiveSelection(members, { canvas }));
        else if (members.length === 1) canvas.setActiveObject(members[0]);
        syncingRef.current = false;
        ids = expandedIds;
      }
      editorStore.setSelection(ids);
    };

    const handleCleared = () => {
      if (syncingRef.current || busyRef.current) return;
      editorStore.setSelection([]);
    };

    const handleModified = () => {
      if (syncingRef.current) return;
      busyRef.current = true;
      const active = canvas.getActiveObject();
      const ids = selectedLayerIds(canvas);
      if (active && active instanceof ActiveSelection) {
        // exitGroup applies the group transform to children so their own
        // left/top/scale become absolute canvas coordinates.
        canvas.discardActiveObject();
      }
      const snapshots = readGeometryFromCanvas(canvas, docRef.current, renderScaleRef.current);
      busyRef.current = false;
      editorStore.commitCanvasGeometry(snapshots, ids);
    };

    const handleTextExit = (opt: { target?: FabricObject }) => {
      if (syncingRef.current) return;
      const target = opt.target as StudioFabricObject | undefined;
      const id = target?.layerId;
      if (!target || !id) return;
      const layer = docRef.current.layers.find((l) => l.id === id);
      if (!layer || layer.type !== 'text') return;
      const text = String((target as unknown as { text?: string }).text ?? '');
      const s = renderScaleRef.current || 1;
      const scaleX = target.scaleX ?? 1;
      const scaleY = target.scaleY ?? 1;
      const width = Math.round(((target.width ?? layer.width) * scaleX * 100) / 100 / s) * 1;
      const height = Math.round(((target.height ?? layer.height) * scaleY * 100) / 100 / s) * 1;
      if (text === layer.text && Math.abs(width - layer.width) < 0.5) return;
      editorStore.commitText(id, text, Math.round(width * 100) / 100, Math.round(height * 100) / 100);
    };

    const handleDblClick = (opt: { target?: FabricObject }) => {
      const target = opt.target as StudioFabricObject | undefined;
      if (!target?.layerId) return;
      const layer = docRef.current.layers.find((l) => l.id === target.layerId);
      if (layer?.type === 'text' && !layer.locked) {
        (target as unknown as { enterEditing: () => void }).enterEditing();
        (target as unknown as { selectAll: () => void }).selectAll();
      }
    };

    canvas.on('selection:created', handleSelection);
    canvas.on('selection:updated', handleSelection);
    canvas.on('selection:cleared', handleCleared);
    canvas.on('object:modified', handleModified);
    canvas.on('text:editing:exited', handleTextExit);
    canvas.on('mouse:dblclick', handleDblClick);

    return () => {
      tokenRef.current.cancelled = true;
      canvas.off('selection:created', handleSelection);
      canvas.off('selection:updated', handleSelection);
      canvas.off('selection:cleared', handleCleared);
      canvas.off('object:modified', handleModified);
      canvas.off('text:editing:exited', handleTextExit);
      canvas.off('mouse:dblclick', handleDblClick);
      void canvas.dispose();
      canvasRef.current = null;
      host.innerHTML = '';
    };
  }, []);

  /* ---- size the canvas + rebuild objects for the current document & zoom ---- */
  useEffect(() => {
    if (!state.ready) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const zoom = state.zoom;
    const { width: aw, height: ah } = state.doc.artboard;
    const { ss, renderScale } = computeRenderFactors(zoom, aw, ah);
    ssRef.current = ss;
    renderScaleRef.current = renderScale;

    // Fabric logical size = render units; CSS size = artboard × zoom.
    canvas.setDimensions({ width: aw * zoom, height: ah * zoom });
    canvas.setDimensions({ width: Math.round(aw * renderScale), height: Math.round(ah * renderScale) }, { backstoreOnly: true });
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);

    // Render objects at the target pixel size (no scaled text transform → crisp glyphs).
    const renderDoc = scaleDocumentForRender(state.doc, renderScale);
    tokenRef.current.cancelled = true;
    const token: RebuildToken = { cancelled: false };
    tokenRef.current = token;
    syncingRef.current = true;
    rebuildCanvas(canvas, renderDoc, state.assets, token)
      .then((objects) => {
        if (!objects || token.cancelled) {
          if (tokenRef.current === token) syncingRef.current = false;
          return;
        }
        applySelection(canvas, selectionRef.current);
        applyControlScale(canvas, ss);
        canvas.requestRenderAll();
        syncingRef.current = false;
      })
      .catch((error) => {
        syncingRef.current = false;
        console.error('캔버스를 다시 그리지 못했습니다.', error);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.docRev, state.assetsRev, state.ready, state.zoom, state.doc.artboard.width, state.doc.artboard.height]);

  /* ---- keep the Fabric selection in step with the store selection ---- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !state.ready) return;
    const activeIds = selectedLayerIds(canvas);
    if (sameSet(activeIds, state.selection)) return;
    syncingRef.current = true;
    applySelection(canvas, state.selection);
    canvas.requestRenderAll();
    syncingRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.selection, state.ready]);

  /* ---- fit-to-workspace ---- */
  useEffect(() => {
    if (!state.ready) return;
    const scroll = scrollRef.current;
    if (!scroll) return;
    const computeFit = () => {
      const snapshot = editorStore.getSnapshot();
      if (snapshot.zoomMode !== 'fit') return;
      const rect = scroll.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const aw = snapshot.doc.artboard.width;
      const ah = snapshot.doc.artboard.height;
      const mobile = window.innerWidth < 1024;
      const short = window.innerHeight < 520;
      const pad = mobile ? (short ? 14 : 24) : 56;
      // mobile keeps the composer in normal flow below the stage (no overlay inset needed)
      const fit = Math.min((rect.width - pad) / aw, (rect.height - pad) / ah);
      editorStore.applyFitZoom(Math.max(0.05, Math.min(4, fit)));
    };
    const observer = new ResizeObserver(computeFit);
    observer.observe(scroll);
    computeFit();
    return () => observer.disconnect();
  }, [state.ready, state.zoomMode, state.docRev, state.doc.artboard.width, state.doc.artboard.height]);

  /* ---- pinch / ctrl-wheel zoom on the stage (trackpad pinch sends ctrl+wheel) ---- */
  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const onWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const snapshot = editorStore.getSnapshot();
      if (snapshot.screen !== 'studio') return;
      event.preventDefault();
      editorStore.zoomBy(event.deltaY < 0 ? 1.08 : 1 / 1.08);
    };
    scroll.addEventListener('wheel', onWheel, { passive: false });
    return () => scroll.removeEventListener('wheel', onWheel);
  }, []);

  return (
    <div className="canvas-stage" data-testid="canvas-stage">
      <div className="canvas-scroll" ref={scrollRef}>
        <div
          className="canvas-host"
          ref={hostRef}
          data-testid="canvas-host"
          data-artboard-width={state.doc.artboard.width}
          data-artboard-height={state.doc.artboard.height}
          aria-label="디자인 캔버스"
        />
      </div>
      <div className="zoom-controls" role="group" aria-label="확대/축소">
        <IconButton icon="zoom-out" label="축소" onClick={() => editorStore.zoomBy(1 / 1.2)} size={16} testId="zoom-out" />
        <span className="zoom-value" data-testid="zoom-value">
          {Math.round(state.zoom * 100)}%
        </span>
        <IconButton icon="zoom-in" label="확대" onClick={() => editorStore.zoomBy(1.2)} size={16} testId="zoom-in" />
        <IconButton icon="fit" label="화면에 맞추기" onClick={() => editorStore.zoomFit()} size={16} testId="zoom-fit" />
      </div>
    </div>
  );
}
