import React, { useMemo, useRef, useState } from 'react';
import {
  Trash2,
  FlipHorizontal2,
  FlipVertical2,
  Copy,
  RotateCw,
  Upload,
  Wand2,
  Move,
  X,
} from 'lucide-react';
import type {
  CanvasConfig,
  ColorTuning,
  MotifAsset,
  PlacedMotif,
  PreviewMode,
  StudioMode,
} from '../types/pattern';
import { getBgLayerDataUrl, buildBgPatternSvg } from '../utils/bgPatterns';
import { svgToDataUrl, tintSvgContent } from '../utils/color';
import { getMotifRenderSize, getToroidalInstances, wrapCoord } from '../utils/tilingEngine';

interface PatternStageProps {
  mode: StudioMode;
  previewMode: PreviewMode;
  previewRepeat: 2 | 3 | 4;
  showGuides: boolean;
  tileW: number;
  tileH: number;
  motifs: MotifAsset[];
  placements: PlacedMotif[];
  canvas: CanvasConfig;
  color: ColorTuning;
  zoom: number;
  pan: { x: number; y: number };
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  setPan: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  onDragPlacement: (id: string, x: number, y: number) => void;
  onUpdateSelected: (patch: { scale?: number; rotation?: number; flipX?: boolean; flipY?: boolean }) => void;
  onDuplicateSelected?: () => void;
  onDeleteSelected?: () => void;
  onDropFiles: (files: File[]) => void;
  onLoadSamples: () => void;
}

export const PatternStage: React.FC<PatternStageProps> = ({
  mode,
  previewMode,
  previewRepeat,
  showGuides,
  tileW,
  tileH,
  motifs,
  placements,
  canvas,
  color,
  zoom,
  pan,
  setZoom,
  setPan,
  selectedId,
  setSelectedId,
  onDragPlacement,
  onUpdateSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onDropFiles,
  onLoadSamples,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<
    | { type: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
    | { type: 'motif'; id: string; startX: number; startY: number; origX: number; origY: number }
    | null
  >(null);
  const [isFileHover, setIsFileHover] = useState(false);

  const motifMap = useMemo(() => new Map(motifs.map((m) => [m.id, m])), [motifs]);
  const selectedPlacement = useMemo(
    () => placements.find((p) => p.id === selectedId) || null,
    [placements, selectedId]
  );

  // Memoize tinted motif URLs
  const effectiveUrls = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of motifs) {
      if (m.kind === 'svg' && m.svgContent && color.motifTintEnabled && color.motifTintStrength > 0) {
        map.set(m.id, svgToDataUrl(tintSvgContent(m.svgContent, color.motifTintColor, color.motifTintStrength)));
      } else {
        map.set(m.id, m.dataUrl);
      }
    }
    return map;
  }, [motifs, color.motifTintEnabled, color.motifTintColor, color.motifTintStrength]);

  const bgPatternInner = useMemo(() => {
    if (!canvas.bgLayer.enabled || canvas.bgLayer.style === 'none') return null;
    if (canvas.bgLayer.style === 'custom') {
      return { type: 'custom' as const, url: getBgLayerDataUrl(canvas.bgLayer) };
    }
    const svg = buildBgPatternSvg(canvas.bgLayer);
    if (!svg) return null;
    return {
      type: 'vector' as const,
      inner: svg.replace(/^<svg[^>]*>/i, '').replace(/<\/svg>\s*$/i, ''),
    };
  }, [canvas.bgLayer]);

  const repeats = previewMode === 'grid' ? previewRepeat : 1;
  const displayScale = useMemo(() => {
    const maxStage = previewMode === 'grid' ? 760 : 560;
    const base = Math.max(tileW * repeats, tileH * repeats);
    return maxStage / base;
  }, [tileW, tileH, repeats, previewMode]);

  const effectivePxScale = displayScale * zoom;

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey || true) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.91;
      setZoom((z) => Math.max(0.25, Math.min(4, +(z * factor).toFixed(2))));
    }
  };

  const handlePointerDownBg = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    setSelectedId(null);
    setDragState({
      type: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerDownMotif = (e: React.PointerEvent, p: PlacedMotif) => {
    e.stopPropagation();
    setSelectedId(p.id);
    setDragState({
      type: 'motif',
      id: p.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: p.x,
      origY: p.y,
    });
    stageRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (dragState.type === 'pan') {
      setPan({ x: dragState.origPanX + dx, y: dragState.origPanY + dy });
    } else if (dragState.type === 'motif') {
      const nextX = wrapCoord(dragState.origX + dx / effectivePxScale, tileW);
      const nextY = wrapCoord(dragState.origY + dy / effectivePxScale, tileH);
      onDragPlacement(dragState.id, nextX, nextY);
    }
  };

  const handlePointerUp = () => {
    setDragState(null);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsFileHover(false);
    const files = Array.from(e.dataTransfer.files).filter(
      (f) => /\.(svg|png)$/i.test(f.name) || f.type === 'image/svg+xml' || f.type === 'image/png'
    );
    if (files.length > 0) onDropFiles(files);
  };

  const totalW = tileW * repeats;
  const totalH = tileH * repeats;
  const svgWidth = totalW * effectivePxScale;
  const svgHeight = totalH * effectivePxScale;

  const filterCss = `hue-rotate(${color.hueRotate}deg) saturate(${color.saturate}%) brightness(${color.brightness}%)`;
  const hasAnyMotifs = motifs.length > 0;

  return (
    <main
      ref={stageRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDownBg}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDragOver={(e) => {
        e.preventDefault();
        setIsFileHover(true);
      }}
      onDragLeave={() => setIsFileHover(false)}
      onDrop={handleFileDrop}
      className="relative flex-1 h-full overflow-hidden studio-backdrop flex items-center justify-center select-none"
      style={{ cursor: dragState?.type === 'pan' ? 'grabbing' : dragState?.type === 'motif' ? 'move' : 'grab' }}
    >
      {/* File drag overlay */}
      {isFileHover && (
        <div className="pointer-events-none absolute inset-4 z-40 rounded-2xl border-2 border-dashed border-[#00c6ff] bg-[#0070ff]/12 backdrop-blur-xs flex flex-col items-center justify-center gap-2">
          <Upload className="h-10 w-10 text-[#00c6ff]" />
          <p className="text-base font-semibold text-white">Drop SVG or PNG motifs to add</p>
        </div>
      )}

      {/* Branded Empty State with CM Labs Banner */}
      {!hasAnyMotifs && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="relative z-20 max-w-lg w-[90%] rounded-2xl border border-sky-400/25 bg-[#061229]/92 backdrop-blur-md p-6 shadow-[0_24px_80px_-20px_rgba(0,112,255,0.45)] text-center space-y-5 cursor-default"
        >
          <div className="overflow-hidden rounded-xl border border-sky-400/20 shadow-[0_8px_32px_rgba(0,132,255,0.28)]">
            <img
              src="/cm-banner.png"
              alt="CM Labs — Digital Product Studio"
              className="w-full h-auto block"
            />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-white tracking-tight">
              Seamless Pattern Studio
            </h1>
            <p className="text-xs leading-relaxed text-slate-300 max-w-sm mx-auto">
              Drop <span className="text-sky-300 font-semibold">.svg</span> or{' '}
              <span className="text-cyan-300 font-semibold">.png</span> motifs anywhere on
              this canvas, split multi-motif SVG packs automatically, and build 100% seamless
              tileable patterns.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onLoadSamples}
              className="cm-btn-primary w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
            >
              <Wand2 className="h-4 w-4" />
              Try Sample Motif Pack
            </button>
            <label className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-sky-400/30 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-semibold text-sky-200 transition cursor-pointer">
              <Upload className="h-4 w-4" />
              Upload SVG / PNG
              <input
                type="file"
                accept=".svg,.png,image/svg+xml,image/png"
                multiple
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length > 0) onDropFiles(files);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
      )}

      {/* Live Seamless SVG Canvas */}
      {hasAnyMotifs && (
        <div
          className="relative"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px)`,
            width: svgWidth,
            height: svgHeight,
          }}
        >
          {/* Outer frame shadow + checkerboard when transparent */}
          <div
            className={`absolute inset-0 rounded-[2px] shadow-[0_24px_80px_-16px_rgba(0,0,0,0.85),0_0_0_1px_rgba(56,189,248,0.28)] ${
              canvas.transparentBackground ? 'checkerboard' : ''
            }`}
          />

          <svg
            width={svgWidth}
            height={svgHeight}
            viewBox={`0 0 ${totalW} ${totalH}`}
            className="relative block overflow-visible"
          >
            <defs>
              <clipPath id="stage-tile-clip">
                <rect x="0" y="0" width={tileW} height={tileH} />
              </clipPath>

              {bgPatternInner?.type === 'vector' && (
                <pattern
                  id="stage-bg-pattern"
                  width={Math.max(20, canvas.bgLayer.scale)}
                  height={Math.max(20, canvas.bgLayer.scale)}
                  patternUnits="userSpaceOnUse"
                  dangerouslySetInnerHTML={{ __html: bgPatternInner.inner }}
                />
              )}
              {bgPatternInner?.type === 'custom' && bgPatternInner.url && (
                <pattern
                  id="stage-bg-pattern"
                  width={Math.max(20, canvas.bgLayer.scale)}
                  height={Math.max(20, canvas.bgLayer.scale)}
                  patternUnits="userSpaceOnUse"
                >
                  <image
                    href={bgPatternInner.url}
                    width={Math.max(20, canvas.bgLayer.scale)}
                    height={Math.max(20, canvas.bgLayer.scale)}
                    opacity={canvas.bgLayer.opacity / 100}
                    preserveAspectRatio="xMidYMid slice"
                  />
                </pattern>
              )}

              {/* Reusable single seamless tile */}
              <g id="stage-single-tile" clipPath="url(#stage-tile-clip)">
                {!canvas.transparentBackground && (
                  <rect x="0" y="0" width={tileW} height={tileH} fill={canvas.backgroundColor} />
                )}
                {bgPatternInner && (
                  <rect x="0" y="0" width={tileW} height={tileH} fill="url(#stage-bg-pattern)" />
                )}
                <g style={{ filter: filterCss }}>
                  {placements.map((p) => {
                    const motif = motifMap.get(p.motifId);
                    if (!motif) return null;
                    const { w, h } = getMotifRenderSize(motif, p);
                    const radius = Math.hypot(w, h) / 2;
                    const instances = getToroidalInstances(p.x, p.y, radius, radius, tileW, tileH);
                    const href = effectiveUrls.get(motif.id) || motif.dataUrl;

                    return instances.map((inst, idx) => (
                      <image
                        key={`${p.id}-${idx}`}
                        href={href}
                        x={-w / 2}
                        y={-h / 2}
                        width={w}
                        height={h}
                        opacity={color.opacity / 100}
                        transform={`translate(${inst.x} ${inst.y}) rotate(${p.rotation}) scale(${p.flipX ? -1 : 1} ${p.flipY ? -1 : 1})`}
                        preserveAspectRatio="xMidYMid meet"
                      />
                    ));
                  })}
                </g>
              </g>
            </defs>

            {/* Render tile(s) */}
            {Array.from({ length: repeats }).map((_, r) =>
              Array.from({ length: repeats }).map((_, c) => (
                <use
                  key={`${r}-${c}`}
                  href="#stage-single-tile"
                  x={c * tileW}
                  y={r * tileH}
                />
              ))
            )}

            {/* Subtle tile boundary guides */}
            {showGuides && (
              <g pointerEvents="none">
                {Array.from({ length: repeats + 1 }).map((_, i) => (
                  <React.Fragment key={i}>
                    <line
                      x1={i * tileW}
                      y1={0}
                      x2={i * tileW}
                      y2={totalH}
                      stroke={i === 0 || i === repeats ? '#00c6ff' : 'rgba(0, 198, 255, 0.55)'}
                      strokeWidth={Math.max(1.2, 1.5 / effectivePxScale)}
                      strokeDasharray={
                        i === 0 || i === repeats
                          ? undefined
                          : `${8 / effectivePxScale} ${6 / effectivePxScale}`
                      }
                    />
                    <line
                      x1={0}
                      y1={i * tileH}
                      x2={totalW}
                      y2={i * tileH}
                      stroke={i === 0 || i === repeats ? '#00c6ff' : 'rgba(0, 198, 255, 0.55)'}
                      strokeWidth={Math.max(1.2, 1.5 / effectivePxScale)}
                      strokeDasharray={
                        i === 0 || i === repeats
                          ? undefined
                          : `${8 / effectivePxScale} ${6 / effectivePxScale}`
                      }
                    />
                  </React.Fragment>
                ))}
              </g>
            )}

            {/* Interactive hitboxes over the primary tile (0,0) for drag/move/select */}
            <g>
              {placements.map((p) => {
                const motif = motifMap.get(p.motifId);
                if (!motif) return null;
                const { w, h } = getMotifRenderSize(motif, p);
                const isSel = selectedId === p.id;
                const radius = Math.hypot(w, h) / 2;
                const instances = getToroidalInstances(p.x, p.y, radius, radius, tileW, tileH);

                return instances.map((inst, idx) => (
                  <g
                    key={`hit-${p.id}-${idx}`}
                    transform={`translate(${inst.x} ${inst.y}) rotate(${p.rotation})`}
                    onPointerDown={(e) => handlePointerDownMotif(e, p)}
                    style={{ cursor: 'move' }}
                  >
                    <rect
                      x={-w / 2}
                      y={-h / 2}
                      width={w}
                      height={h}
                      fill="transparent"
                      stroke={isSel ? '#00c6ff' : 'transparent'}
                      strokeWidth={Math.max(1.5, 2 / effectivePxScale)}
                      strokeDasharray={inst.isGhost && isSel ? `${5 / effectivePxScale} ${4 / effectivePxScale}` : undefined}
                      rx={4}
                    />
                  </g>
                ));
              })}
            </g>
          </svg>
        </div>
      )}

      {/* Subtle status pill top-left of stage */}
      {hasAnyMotifs && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-full border border-sky-400/20 bg-[#050e22]/85 backdrop-blur-md px-3 py-1 text-[11px] text-slate-300 shadow-lg"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#00c6ff] shadow-[0_0_8px_#00c6ff]" />
          <span className="font-mono text-sky-200">
            {canvas.widthMm}×{canvas.heightMm}mm
          </span>
          <span className="text-slate-600">•</span>
          <span>
            {previewMode === 'grid' ? `${previewRepeat}×${previewRepeat} Seamless` : 'Single Tile'}
          </span>
          <span className="text-slate-600">•</span>
          <span className="flex items-center gap-1 text-slate-400">
            <Move className="h-3 w-3" /> Drag any motif
          </span>
        </div>
      )}

      {/* Floating Selected Motif Inspector */}
      {hasAnyMotifs && selectedPlacement && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-sky-400/35 bg-[#06132b]/95 backdrop-blur-md px-4 py-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)] max-w-[92%]"
        >
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-slate-300">Scale</span>
            <input
              type="range"
              min={0.25}
              max={3}
              step={0.05}
              value={selectedPlacement.scale}
              onChange={(e) => onUpdateSelected({ scale: Number(e.target.value) })}
              className="w-20 accent-[#00b8ff] cursor-pointer"
            />
            <span className="font-mono text-[11px] text-sky-300 w-9">
              {Math.round(selectedPlacement.scale * 100)}%
            </span>
          </div>

          <div className="h-4 w-px bg-sky-400/20 hidden sm:block" />

          <div className="flex items-center gap-2">
            <RotateCw className="h-3.5 w-3.5 text-sky-300" />
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={Math.round(selectedPlacement.rotation)}
              onChange={(e) => onUpdateSelected({ rotation: Number(e.target.value) })}
              className="w-20 accent-[#00b8ff] cursor-pointer"
            />
            <span className="font-mono text-[11px] text-sky-300 w-9">
              {Math.round(selectedPlacement.rotation)}°
            </span>
          </div>

          <div className="h-4 w-px bg-sky-400/20 hidden sm:block" />

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onUpdateSelected({ flipX: !selectedPlacement.flipX })}
              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                selectedPlacement.flipX
                  ? 'border-[#00c6ff] bg-sky-500/20 text-sky-200'
                  : 'border-sky-400/20 text-slate-300 hover:bg-sky-500/15'
              }`}
              title="Flip horizontal"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateSelected({ flipY: !selectedPlacement.flipY })}
              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                selectedPlacement.flipY
                  ? 'border-[#00c6ff] bg-sky-500/20 text-sky-200'
                  : 'border-sky-400/20 text-slate-300 hover:bg-sky-500/15'
              }`}
              title="Flip vertical"
            >
              <FlipVertical2 className="h-3.5 w-3.5" />
            </button>
            {mode === 'manual' && onDuplicateSelected && (
              <button
                type="button"
                onClick={onDuplicateSelected}
                className="p-1.5 rounded-lg border border-sky-400/20 text-slate-300 hover:text-white hover:bg-sky-500/15 cursor-pointer"
                title="Duplicate motif"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            )}
            {mode === 'manual' && onDeleteSelected && (
              <button
                type="button"
                onClick={onDeleteSelected}
                className="p-1.5 rounded-lg border border-rose-400/25 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                title="Delete motif (Delete)"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              title="Deselect"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
