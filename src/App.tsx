import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MM_TO_PX_PREVIEW,
  type ArrangeConfig,
  type CanvasConfig,
  type ColorTuning,
  type ExportConfig,
  type MotifAsset,
  type PlacedMotif,
  type PreviewMode,
  type SidebarTab,
  type SplitOptions,
  type StudioMode,
} from './types/pattern';
import { DEFAULT_CM_SWATCHES } from './utils/color';
import { processUploadedFiles } from './utils/svgSplitter';
import { createSampleMotifs } from './utils/sampleMotifs';
import { generateAutomaticPlacements, wrapCoord } from './utils/tilingEngine';
import { exportSeamlessPng, exportSeamlessSvg, generateSeamlessSvgMarkup } from './utils/exportEngine';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { PatternStage } from './components/PatternStage';
import { MotifTab } from './components/tabs/MotifTab';
import { LibraryTab } from './components/tabs/LibraryTab';
import { ArrangeTab } from './components/tabs/ArrangeTab';
import { CanvasTab } from './components/tabs/CanvasTab';
import { ColorTab } from './components/tabs/ColorTab';
import { ExportTab } from './components/tabs/ExportTab';
import { libraryElementToMotif, type LibraryElement } from './utils/elementLibrary';
import { svgToDataUrl } from './utils/color';

const DEFAULT_ARRANGE: ArrangeConfig = {
  onePerMotif: false,
  layoutStyle: 'half-drop',
  sequenceOrder: 'sequential',
  columns: 4,
  cellFill: 52,
  positionJitter: 0,
  restartEachRow: false,
  sizingMode: 'auto-fit',
  sizeVariation: 0,
  seed: 2026,
};

const DEFAULT_CANVAS: CanvasConfig = {
  widthMm: 500,
  heightMm: 500,
  dpi: 150,
  backgroundColor: '#061229',
  transparentBackground: false,
  bgSwatches: DEFAULT_CM_SWATCHES,
  bgLayer: {
    enabled: true,
    style: 'grid',
    color1: '#0084ff',
    color2: '#00c6ff',
    opacity: 16,
    scale: 60,
  },
};

const DEFAULT_COLOR: ColorTuning = {
  motifTintEnabled: false,
  motifTintColor: '#00c6ff',
  motifTintStrength: 0,
  hueRotate: 0,
  saturate: 100,
  brightness: 100,
  opacity: 100,
};

const DEFAULT_EXPORT: ExportConfig = {
  mode: 'single',
  repeatGrid: 3,
  format: 'png',
  scaleMultiplier: 2,
  includeGuides: false,
  fileName: 'cm-labs-pattern',
};

interface HistoryEntry {
  mode: StudioMode;
  motifs: MotifAsset[];
  manualPlacements: PlacedMotif[];
  autoOverrides: Record<string, { dx: number; dy: number; scale?: number; rotation?: number }>;
  arrange: ArrangeConfig;
  canvas: CanvasConfig;
  color: ColorTuning;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<SidebarTab>('motif');
  const [mode, setMode] = useState<StudioMode>('automatic');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('grid');
  const [previewRepeat, setPreviewRepeat] = useState<2 | 3 | 4>(3);
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const [motifs, setMotifs] = useState<MotifAsset[]>([]);
  const [manualPlacements, setManualPlacements] = useState<PlacedMotif[]>([]);
  const [autoOverrides, setAutoOverrides] = useState<
    Record<string, { dx: number; dy: number; scale?: number; rotation?: number }>
  >({});
  const [arrange, setArrange] = useState<ArrangeConfig>(DEFAULT_ARRANGE);
  const [canvas, setCanvas] = useState<CanvasConfig>(DEFAULT_CANVAS);
  const [color, setColor] = useState<ColorTuning>(DEFAULT_COLOR);
  const [exportCfg, setExportCfg] = useState<ExportConfig>(DEFAULT_EXPORT);
  const [splitOptions, setSplitOptions] = useState<SplitOptions>({
    enabled: true,
    mergeTolerance: 1,
    mergeSmallFragments: true,
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Undo / Redo History
  const [past, setPast] = useState<HistoryEntry[]>([]);
  const [future, setFuture] = useState<HistoryEntry[]>([]);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const snapshot = useCallback(
    (): HistoryEntry => ({
      mode,
      motifs,
      manualPlacements,
      autoOverrides,
      arrange,
      canvas,
      color,
    }),
    [mode, motifs, manualPlacements, autoOverrides, arrange, canvas, color]
  );

  const pushHistory = useCallback(() => {
    setPast((p) => [...p.slice(-24), snapshot()]);
    setFuture([]);
  }, [snapshot]);

  const applyEntry = (entry: HistoryEntry) => {
    setMode(entry.mode);
    setMotifs(entry.motifs);
    setManualPlacements(entry.manualPlacements);
    setAutoOverrides(entry.autoOverrides);
    setArrange(entry.arrange);
    setCanvas(entry.canvas);
    setColor(entry.color);
  };

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [snapshot(), ...f.slice(0, 24)]);
    applyEntry(prev);
  }, [past, snapshot]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-24), snapshot()]);
    applyEntry(next);
  }, [future, snapshot]);

  // Logical tile coordinate space derived from mm aspect ratio
  const tileW = 800;
  const tileH = useMemo(
    () => Math.max(200, Math.round(tileW * (canvas.heightMm / Math.max(20, canvas.widthMm)))),
    [canvas.widthMm, canvas.heightMm]
  );

  // Automatic placements computed in real time
  const autoPlacements = useMemo(
    () => generateAutomaticPlacements(motifs, tileW, tileH, arrange, autoOverrides),
    [motifs, tileW, tileH, arrange, autoOverrides]
  );

  const baseAutoPlacements = useMemo(
    () => generateAutomaticPlacements(motifs, tileW, tileH, arrange, {}),
    [motifs, tileW, tileH, arrange]
  );

  const activePlacements = mode === 'automatic' ? autoPlacements : manualPlacements;

  // Switching to Manual Mode seeds manual placements from current auto layout if empty
  const handleModeChange = (nextMode: StudioMode) => {
    if (nextMode === mode) return;
    pushHistory();
    if (nextMode === 'manual' && manualPlacements.length === 0 && autoPlacements.length > 0) {
      setManualPlacements(autoPlacements.map((p) => ({ ...p, isManual: true })));
    }
    setMode(nextMode);
    setSelectedId(null);
    showToast(
      nextMode === 'manual'
        ? 'Manual Mode enabled — drag, scale, or rotate motifs freely'
        : 'Automatic Mode enabled — rule-based seamless tiling'
    );
  };

  // Upload SVG / PNG files
  const handleUploadFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setIsProcessing(true);
    try {
      const added = await processUploadedFiles(files, splitOptions);
      if (added.length > 0) {
        pushHistory();
        setMotifs((prev) => [...prev, ...added]);
        if (mode === 'manual') {
          const newPlacements: PlacedMotif[] = added.map((m, idx) => ({
            id: `man-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            motifId: m.id,
            x: wrapCoord(tileW * 0.25 + (idx * 95) % (tileW * 0.65), tileW),
            y: wrapCoord(tileH * 0.25 + Math.floor(idx / 4) * 110, tileH),
            baseSize: Math.min(tileW, tileH) * 0.22,
            scale: 1,
            rotation: 0,
            zIndex: manualPlacements.length + idx,
            isManual: true,
          }));
          setManualPlacements((p) => [...p, ...newPlacements]);
        }
        showToast(
          added.length === 1
            ? `Added "${added[0].name}"`
            : `Added ${added.length} motifs (${splitOptions.enabled ? 'auto-split active' : 'direct'})`
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load motif file');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLoadSamples = () => {
    pushHistory();
    const samples = createSampleMotifs();
    setMotifs(samples);
    setAutoOverrides({});
    setManualPlacements([]);
    showToast('Loaded CM Labs 5-motif starter pack');
  };

  const handleUpdateMotif = (id: string, patch: Partial<MotifAsset>) => {
    setMotifs((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const handleRemoveMotif = (id: string) => {
    pushHistory();
    setMotifs((prev) => prev.filter((m) => m.id !== id));
    setManualPlacements((prev) => prev.filter((p) => p.motifId !== id));
    if (selectedId) setSelectedId(null);
  };

  const handleMoveMotif = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= motifs.length) return;
    pushHistory();
    setMotifs((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleAddMotifToCanvas = (motif: MotifAsset) => {
    pushHistory();
    const id = `man-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const next: PlacedMotif = {
      id,
      motifId: motif.id,
      x: tileW / 2 + (Math.random() - 0.5) * 140,
      y: tileH / 2 + (Math.random() - 0.5) * 140,
      baseSize: Math.min(tileW, tileH) * 0.22,
      scale: 1,
      rotation: 0,
      zIndex: manualPlacements.length,
      isManual: true,
    };
    setManualPlacements((p) => [...p, next]);
    setSelectedId(id);
  };

  const handleAddLibraryElement = (el: LibraryElement, c1: string, c2: string) => {
    pushHistory();
    const motif = libraryElementToMotif(el, c1, c2);
    setMotifs((prev) => [...prev, motif]);
    if (mode === 'manual') {
      const id = `man-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setManualPlacements((p) => [
        ...p,
        {
          id,
          motifId: motif.id,
          x: wrapCoord(tileW / 2 + (Math.random() - 0.5) * 180, tileW),
          y: wrapCoord(tileH / 2 + (Math.random() - 0.5) * 180, tileH),
          baseSize: Math.min(tileW, tileH) * 0.22,
          scale: 1,
          rotation: 0,
          zIndex: p.length,
          isManual: true,
        },
      ]);
      setSelectedId(id);
    }
    showToast(`Added "${el.name}" from Library`);
  };

  const handleUseLibraryAsBg = (el: LibraryElement, c1: string, c2: string) => {
    pushHistory();
    const svg = el.buildSvg(c1, c2);
    setCanvas((prev) => ({
      ...prev,
      bgLayer: {
        ...prev.bgLayer,
        enabled: true,
        style: 'custom',
        kind: 'svg',
        svgContent: svg,
        dataUrl: svgToDataUrl(svg),
        fileName: el.name,
        color1: c1,
        color2: c2,
      },
    }));
    showToast(`Set "${el.name}" as Background Motif Layer`);
  };

  const handleDragPlacement = (id: string, nextX: number, nextY: number) => {
    if (mode === 'manual') {
      setManualPlacements((prev) =>
        prev.map((p) => (p.id === id ? { ...p, x: nextX, y: nextY } : p))
      );
    } else {
      const base = baseAutoPlacements.find((b) => b.id === id);
      if (!base) return;
      setAutoOverrides((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          dx: nextX - base.x,
          dy: nextY - base.y,
        },
      }));
    }
  };

  const handleUpdateSelected = (patch: {
    scale?: number;
    rotation?: number;
    flipX?: boolean;
    flipY?: boolean;
  }) => {
    if (!selectedId) return;
    if (mode === 'manual') {
      setManualPlacements((prev) =>
        prev.map((p) => (p.id === selectedId ? { ...p, ...patch } : p))
      );
    } else {
      setAutoOverrides((prev) => ({
        ...prev,
        [selectedId]: {
          dx: prev[selectedId]?.dx ?? 0,
          dy: prev[selectedId]?.dy ?? 0,
          scale: patch.scale ?? prev[selectedId]?.scale,
          rotation: patch.rotation ?? prev[selectedId]?.rotation,
        },
      }));
    }
  };

  const handleDuplicateSelected = () => {
    if (mode !== 'manual' || !selectedId) return;
    const orig = manualPlacements.find((p) => p.id === selectedId);
    if (!orig) return;
    pushHistory();
    const copy: PlacedMotif = {
      ...orig,
      id: `man-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      x: wrapCoord(orig.x + 36, tileW),
      y: wrapCoord(orig.y + 36, tileH),
      zIndex: manualPlacements.length,
    };
    setManualPlacements((p) => [...p, copy]);
    setSelectedId(copy.id);
  };

  const handleDeleteSelected = useCallback(() => {
    if (mode !== 'manual' || !selectedId) return;
    pushHistory();
    setManualPlacements((p) => p.filter((x) => x.id !== selectedId));
    setSelectedId(null);
  }, [mode, selectedId, pushHistory]);

  const handleResetAll = () => {
    pushHistory();
    setMotifs([]);
    setManualPlacements([]);
    setAutoOverrides({});
    setArrange(DEFAULT_ARRANGE);
    setCanvas(DEFAULT_CANVAS);
    setColor(DEFAULT_COLOR);
    setSelectedId(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    showToast('Studio reset to default state');
  };

  // Export dimensions matched to canvas mm ratio
  const exportW = Math.min(2048, Math.max(400, MM_TO_PX_PREVIEW(canvas.widthMm, 72)));
  const exportH = Math.round(exportW * (canvas.heightMm / Math.max(20, canvas.widthMm)));

  const handleExport = async () => {
    if (motifs.filter((m) => m.active).length === 0) return;
    setIsExporting(true);
    try {
      const scaledPlacements = activePlacements.map((p) => ({
        ...p,
        x: (p.x / tileW) * exportW,
        y: (p.y / tileH) * exportH,
        baseSize: (p.baseSize / tileW) * exportW,
      }));

      if (exportCfg.format === 'svg') {
        exportSeamlessSvg(exportW, exportH, motifs, scaledPlacements, canvas, color, exportCfg);
        showToast('Exported seamless SVG successfully');
      } else {
        await exportSeamlessPng(exportW, exportH, motifs, scaledPlacements, canvas, color, exportCfg);
        showToast('Exported seamless PNG successfully');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleQuickExport = async () => {
    if (motifs.filter((m) => m.active).length === 0) return;
    setIsExporting(true);
    try {
      const scaledPlacements = activePlacements.map((p) => ({
        ...p,
        x: (p.x / tileW) * exportW,
        y: (p.y / tileH) * exportH,
        baseSize: (p.baseSize / tileW) * exportW,
      }));
      await exportSeamlessPng(exportW, exportH, motifs, scaledPlacements, canvas, color, {
        ...exportCfg,
        format: 'png',
        mode: 'single',
      });
      showToast('Quick-exported single seamless tile PNG');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopySvg = () => {
    const scaledPlacements = activePlacements.map((p) => ({
      ...p,
      x: (p.x / tileW) * exportW,
      y: (p.y / tileH) * exportH,
      baseSize: (p.baseSize / tileW) * exportW,
    }));
    const markup = generateSeamlessSvgMarkup(
      exportW,
      exportH,
      motifs,
      scaledPlacements,
      canvas,
      color,
      exportCfg
    );
    navigator.clipboard.writeText(markup);
    showToast('Copied SVG markup to clipboard');
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault();
        handleRedo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && mode === 'manual') {
        e.preventDefault();
        handleDeleteSelected();
      } else if (selectedId && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 16 : 4;
        const p = activePlacements.find((item) => item.id === selectedId);
        if (!p) return;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        handleDragPlacement(selectedId, wrapCoord(p.x + dx, tileW), wrapCoord(p.y + dy, tileH));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleDeleteSelected, selectedId, mode, activePlacements, tileW, tileH]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#030917] text-slate-100">
      <TopBar
        mode={mode}
        previewMode={previewMode}
        setPreviewMode={setPreviewMode}
        previewRepeat={previewRepeat}
        setPreviewRepeat={setPreviewRepeat}
        showGuides={showGuides}
        setShowGuides={setShowGuides}
        zoom={zoom}
        onZoomIn={() => setZoom((z) => Math.min(4, +(z * 1.15).toFixed(2)))}
        onZoomOut={() => setZoom((z) => Math.max(0.25, +(z / 1.15).toFixed(2)))}
        onZoomReset={() => {
          setZoom(1);
          setPan({ x: 0, y: 0 });
        }}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onReset={handleResetAll}
        onQuickExport={handleQuickExport}
        hasMotifs={motifs.some((m) => m.active)}
      />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab}>
          {activeTab === 'motif' && (
            <MotifTab
              mode={mode}
              setMode={handleModeChange}
              motifs={motifs}
              splitOptions={splitOptions}
              setSplitOptions={setSplitOptions}
              onUploadFiles={handleUploadFiles}
              onLoadSamples={handleLoadSamples}
              onUpdateMotif={handleUpdateMotif}
              onRemoveMotif={handleRemoveMotif}
              onMoveMotif={handleMoveMotif}
              onClearAll={() => {
                pushHistory();
                setMotifs([]);
                setManualPlacements([]);
                setAutoOverrides({});
                setSelectedId(null);
              }}
              onAddToCanvas={handleAddMotifToCanvas}
              isProcessing={isProcessing}
            />
          )}
          {activeTab === 'library' && (
            <LibraryTab
              onAddElement={handleAddLibraryElement}
              onUseAsBackground={handleUseLibraryAsBg}
            />
          )}
          {activeTab === 'arrange' && (
            <ArrangeTab
              mode={mode}
              setMode={handleModeChange}
              arrange={arrange}
              setArrange={setArrange}
              hasAutoOverrides={Object.keys(autoOverrides).length > 0}
              onResetAutoOverrides={() => {
                pushHistory();
                setAutoOverrides({});
                showToast('Reset manual drag offsets');
              }}
            />
          )}
          {activeTab === 'canvas' && <CanvasTab canvas={canvas} setCanvas={setCanvas} />}
          {activeTab === 'color' && (
            <ColorTab color={color} setColor={setColor} canvas={canvas} setCanvas={setCanvas} />
          )}
          {activeTab === 'export' && (
            <ExportTab
              exportCfg={exportCfg}
              setExportCfg={setExportCfg}
              canvas={canvas}
              motifs={motifs}
              onExport={handleExport}
              onCopySvg={handleCopySvg}
              isExporting={isExporting}
            />
          )}
        </Sidebar>

        <PatternStage
          mode={mode}
          previewMode={previewMode}
          previewRepeat={previewRepeat}
          showGuides={showGuides}
          tileW={tileW}
          tileH={tileH}
          motifs={motifs}
          placements={activePlacements}
          canvas={canvas}
          color={color}
          zoom={zoom}
          pan={pan}
          setZoom={setZoom}
          setPan={setPan}
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          onDragPlacement={handleDragPlacement}
          onUpdateSelected={handleUpdateSelected}
          onDuplicateSelected={handleDuplicateSelected}
          onDeleteSelected={handleDeleteSelected}
          onDropFiles={handleUploadFiles}
          onLoadSamples={handleLoadSamples}
        />
      </div>

      {/* Subtle Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed top-16 right-4 z-50 rounded-xl border border-sky-400/35 bg-[#061530]/95 backdrop-blur-md px-3.5 py-2 text-xs font-medium text-sky-100 shadow-[0_8px_30px_rgba(0,112,255,0.35)]">
          {toast}
        </div>
      )}
    </div>
  );
}
