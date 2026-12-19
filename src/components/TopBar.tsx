import React from 'react';
import {
  Grid2x2,
  Square,
  Undo2,
  Redo2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Frame,
  Download,
} from 'lucide-react';
import type { PreviewMode, StudioMode } from '../types/pattern';

interface TopBarProps {
  mode: StudioMode;
  previewMode: PreviewMode;
  setPreviewMode: (m: PreviewMode) => void;
  previewRepeat: 2 | 3 | 4;
  setPreviewRepeat: (n: 2 | 3 | 4) => void;
  showGuides: boolean;
  setShowGuides: (v: boolean) => void;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onQuickExport: () => void;
  hasMotifs: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  previewMode,
  setPreviewMode,
  previewRepeat,
  setPreviewRepeat,
  showGuides,
  setShowGuides,
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onReset,
  onQuickExport,
  hasMotifs,
}) => {
  return (
    <header className="h-14 shrink-0 border-b border-sky-400/15 bg-[#050d20]/95 backdrop-blur-md px-3.5 flex items-center justify-between gap-3 z-20">
      {/* Left: CM Labs Brand */}
      <div className="flex items-center gap-2.5 min-w-0">
        <img
          src="/cm-logo.png"
          alt="CM Labs"
          className="h-8 w-8 rounded-lg shadow-[0_0_16px_rgba(0,132,255,0.45)] ring-1 ring-sky-400/35 shrink-0"
        />
        <div className="leading-tight truncate">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm tracking-tight text-white">CM Labs</span>
            <span className="text-[10px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded bg-gradient-to-r from-[#0070ff]/25 to-[#00c6ff]/25 text-sky-300 border border-sky-400/25">
              Pattern Studio
            </span>
          </div>
          <p className="text-[10px] text-slate-400 hidden sm:block">
            Seamless SVG &amp; PNG Tile Engine • {mode === 'automatic' ? 'Auto Layout' : 'Manual Free-Place'}
          </p>
        </div>
      </div>

      {/* Center: Live Tile vs Seamless Preview Toggle */}
      <div className="flex items-center gap-2">
        <div className="inline-flex items-center rounded-lg bg-[#091630] p-0.5 border border-sky-400/15">
          <button
            type="button"
            onClick={() => setPreviewMode('single')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
              previewMode === 'single'
                ? 'bg-gradient-to-r from-[#0070ff] to-[#00b4ff] text-white shadow-[0_2px_10px_rgba(0,132,255,0.45)]'
                : 'text-slate-300 hover:text-white'
            }`}
            title="View single seamless tile with edge-wrap guides"
          >
            <Square className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Single Tile</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('grid')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
              previewMode === 'grid'
                ? 'bg-gradient-to-r from-[#0070ff] to-[#00b4ff] text-white shadow-[0_2px_10px_rgba(0,132,255,0.45)]'
                : 'text-slate-300 hover:text-white'
            }`}
            title="View repeated multi-tile seamless preview"
          >
            <Grid2x2 className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Seamless Preview</span>
          </button>
        </div>

        {previewMode === 'grid' && (
          <div className="hidden sm:inline-flex items-center rounded-lg bg-[#091630] p-0.5 border border-sky-400/15">
            {([2, 3, 4] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPreviewRepeat(n)}
                className={`px-2 py-1 rounded text-[11px] font-mono font-medium transition cursor-pointer ${
                  previewRepeat === n
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/35'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {n}×{n}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowGuides(!showGuides)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
            showGuides
              ? 'bg-sky-500/15 text-sky-300 border-sky-400/35'
              : 'bg-[#091630] text-slate-400 border-sky-400/15 hover:text-white'
          }`}
          title="Toggle tile boundary & wrap guides"
        >
          <Frame className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Guides</span>
        </button>
      </div>

      {/* Right: Undo/Redo, Zoom, Reset, Quick Export */}
      <div className="flex items-center gap-1.5">
        <div className="hidden sm:flex items-center gap-0.5 rounded-lg bg-[#091630] p-0.5 border border-sky-400/15">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-sky-500/15 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-sky-500/15 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="hidden md:flex items-center gap-0.5 rounded-lg bg-[#091630] p-0.5 border border-sky-400/15">
          <button
            type="button"
            onClick={onZoomOut}
            className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-sky-500/15 transition cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onZoomReset}
            className="px-1.5 py-1 rounded text-[11px] font-mono text-sky-200 hover:bg-sky-500/15 min-w-[44px] text-center transition cursor-pointer"
            title="Reset Zoom & Pan"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={onZoomIn}
            className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-sky-500/15 transition cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onZoomReset}
            className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-sky-500/15 transition cursor-pointer"
            title="Fit to View"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="p-2 rounded-lg bg-[#091630] border border-sky-400/15 text-slate-300 hover:text-rose-300 hover:border-rose-400/35 transition cursor-pointer"
          title="Reset canvas & settings"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onQuickExport}
          disabled={!hasMotifs}
          className="cm-btn-primary flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
          title="Quick export seamless PNG"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Export</span>
        </button>
      </div>
    </header>
  );
};
