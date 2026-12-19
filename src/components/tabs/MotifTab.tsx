import React, { useRef, useState } from 'react';
import {
  Upload,
  Sparkles,
  Hand,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Layers,
  Plus,
  Wand2,
} from 'lucide-react';
import type { MotifAsset, SplitOptions, StudioMode } from '../../types/pattern';
import { CheckboxRow, SectionCard, SliderRow } from '../ui/Controls';

interface MotifTabProps {
  mode: StudioMode;
  setMode: (mode: StudioMode) => void;
  motifs: MotifAsset[];
  splitOptions: SplitOptions;
  setSplitOptions: React.Dispatch<React.SetStateAction<SplitOptions>>;
  onUploadFiles: (files: File[]) => void;
  onLoadSamples: () => void;
  onUpdateMotif: (id: string, patch: Partial<MotifAsset>) => void;
  onRemoveMotif: (id: string) => void;
  onMoveMotif: (index: number, direction: -1 | 1) => void;
  onClearAll: () => void;
  onAddToCanvas?: (motif: MotifAsset) => void;
  isProcessing: boolean;
}

export const MotifTab: React.FC<MotifTabProps> = ({
  mode,
  setMode,
  motifs,
  splitOptions,
  setSplitOptions,
  onUploadFiles,
  onLoadSamples,
  onUpdateMotif,
  onRemoveMotif,
  onMoveMotif,
  onClearAll,
  onAddToCanvas,
  isProcessing,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeCount = motifs.filter((m) => m.active).length;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).filter(
      (f) => /\.(svg|png)$/i.test(f.name) || f.type === 'image/svg+xml' || f.type === 'image/png'
    );
    if (files.length > 0) onUploadFiles(files);
  };

  return (
    <div className="space-y-3.5">
      {/* Mode Switch: Automatic vs Manual */}
      <SectionCard title="Creation Workflow">
        <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#050d20] p-1 border border-sky-400/15">
          <button
            type="button"
            onClick={() => setMode('automatic')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-semibold transition cursor-pointer ${
              mode === 'automatic'
                ? 'bg-gradient-to-r from-[#0070ff] to-[#00b8ff] text-white shadow-[0_2px_12px_rgba(0,132,255,0.45)]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Automatic
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-semibold transition cursor-pointer ${
              mode === 'manual'
                ? 'bg-gradient-to-r from-[#0070ff] to-[#00b8ff] text-white shadow-[0_2px_12px_rgba(0,132,255,0.45)]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Hand className="h-3.5 w-3.5" />
            Manual
          </button>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">
          {mode === 'automatic'
            ? 'Automatic mode arranges your motifs using seamless tiling rules (Brick, Half-Drop, Honeycomb, Scatter, Mirror) with one-click jitter and size variation.'
            : 'Manual mode lets you place, drag, scale, and rotate individual SVG/PNG motifs directly on the canvas with live toroidal edge wrapping.'}
        </p>
      </SectionCard>

      {/* Drag & Drop Upload Zone */}
      <SectionCard title="Upload Motifs" badge="SVG • PNG">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`relative rounded-xl border-2 border-dashed p-4 text-center cursor-pointer transition ${
            isDragging
              ? 'border-[#00c6ff] bg-sky-500/15 scale-[1.01]'
              : 'border-sky-400/28 bg-[#050d20]/70 hover:border-sky-400/60 hover:bg-[#091834]'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".svg,.png,image/svg+xml,image/png"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              if (files.length > 0) onUploadFiles(files);
              e.target.value = '';
            }}
          />
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0070ff]/25 to-[#00c6ff]/20 border border-sky-400/30 text-sky-300">
            <Upload className="h-5 w-5" />
          </div>
          <p className="text-xs font-semibold text-white">
            {isProcessing ? 'Processing motifs...' : 'Drop SVG or PNG files here'}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Multi-file upload supported • Vectors &amp; transparent PNGs
          </p>
        </div>

        <button
          type="button"
          onClick={onLoadSamples}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/25 bg-sky-500/10 hover:bg-sky-500/20 py-2 text-xs font-medium text-sky-200 transition cursor-pointer"
        >
          <Wand2 className="h-3.5 w-3.5" />
          Load CM Labs Sample Motif Pack
        </button>
      </SectionCard>

      {/* Multi-Motif SVG Pack Splitting */}
      <SectionCard title="SVG Pack Splitter" badge="Auto">
        <CheckboxRow
          label="Split Automatically per Motif"
          description="Detects and extracts separate motifs from a single multi-element .svg file."
          checked={splitOptions.enabled}
          onChange={(enabled) => setSplitOptions((s) => ({ ...s, enabled }))}
        />

        {splitOptions.enabled && (
          <div className="pt-2 space-y-3 border-t border-sky-400/10">
            <SliderRow
              label="Merge Tolerance"
              value={splitOptions.mergeTolerance}
              min={0}
              max={100}
              unit="%"
              onChange={(mergeTolerance) => setSplitOptions((s) => ({ ...s, mergeTolerance }))}
            />
            <CheckboxRow
              label="Merge Small Fragments into Nearest Motif"
              description="Attaches stray dots or small details to their closest main motif."
              checked={splitOptions.mergeSmallFragments}
              onChange={(mergeSmallFragments) =>
                setSplitOptions((s) => ({ ...s, mergeSmallFragments }))
              }
            />
            <p className="text-[10.5px] leading-relaxed rounded-lg bg-[#050d20]/80 border border-sky-400/12 p-2.5 text-slate-400">
              Touching or overlapping shapes are treated as one motif. Lower tolerance if
              separate motifs merge unintentionally; raise tolerance if a single motif splits
              apart.
            </p>
          </div>
        )}
      </SectionCard>

      {/* Active Motif List */}
      <SectionCard
        title="Motif Library"
        badge={`${activeCount} / ${motifs.length} active`}
      >
        {motifs.length === 0 ? (
          <div className="py-6 text-center space-y-1.5">
            <Layers className="h-6 w-6 mx-auto text-slate-500" />
            <p className="text-xs text-slate-400">No motifs loaded yet.</p>
            <p className="text-[11px] text-slate-500">
              Upload SVG/PNG files or load the sample pack above.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400 pb-1">
              <span>Reorder or adjust individual scale</span>
              <button
                type="button"
                onClick={onClearAll}
                className="text-rose-400 hover:text-rose-300 font-medium flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                Clear All
              </button>
            </div>

            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {motifs.map((motif, idx) => (
                <div
                  key={motif.id}
                  className={`rounded-lg border p-2.5 transition ${
                    motif.active
                      ? 'border-sky-400/20 bg-[#050e22]'
                      : 'border-slate-700/40 bg-[#040a18] opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="checkerboard-sm h-11 w-11 shrink-0 rounded-md border border-sky-400/20 flex items-center justify-center p-1 overflow-hidden">
                      <img
                        src={motif.dataUrl}
                        alt={motif.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-medium text-white">
                          {motif.name}
                        </span>
                        <span
                          className={`shrink-0 text-[9px] font-mono uppercase px-1 py-0.5 rounded ${
                            motif.kind === 'svg'
                              ? 'bg-sky-500/20 text-sky-300'
                              : 'bg-cyan-500/20 text-cyan-200'
                          }`}
                        >
                          {motif.kind}
                        </span>
                      </div>
                      <p className="text-[10px] font-mono text-slate-400">
                        {Math.round(motif.width)}×{Math.round(motif.height)}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {mode === 'manual' && onAddToCanvas && (
                        <button
                          type="button"
                          onClick={() => onAddToCanvas(motif)}
                          className="p-1 rounded text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                          title="Stamp motif onto canvas"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onMoveMotif(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-25 cursor-pointer"
                        title="Move up"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveMotif(idx, 1)}
                        disabled={idx === motifs.length - 1}
                        className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-25 cursor-pointer"
                        title="Move down"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateMotif(motif.id, { active: !motif.active })}
                        className="p-1 rounded text-slate-300 hover:text-sky-300 cursor-pointer"
                        title={motif.active ? 'Hide motif' : 'Show motif'}
                      >
                        {motif.active ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveMotif(motif.id)}
                        className="p-1 rounded text-slate-400 hover:text-rose-400 cursor-pointer"
                        title="Remove motif"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-sky-400/10">
                    <SliderRow
                      label="Scale"
                      value={Math.round(motif.scale * 100)}
                      min={20}
                      max={250}
                      unit="%"
                      onChange={(val) => onUpdateMotif(motif.id, { scale: val / 100 })}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
};
