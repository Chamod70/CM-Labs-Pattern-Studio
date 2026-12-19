import React, { useState } from 'react';
import { Download, Copy, Check, FileCode2, FileImage } from 'lucide-react';
import {
  MM_TO_PX_PREVIEW,
  type CanvasConfig,
  type ExportConfig,
  type MotifAsset,
} from '../../types/pattern';
import { CheckboxRow, SectionCard } from '../ui/Controls';

interface ExportTabProps {
  exportCfg: ExportConfig;
  setExportCfg: React.Dispatch<React.SetStateAction<ExportConfig>>;
  canvas: CanvasConfig;
  motifs: MotifAsset[];
  onExport: () => Promise<void>;
  onCopySvg: () => void;
  isExporting: boolean;
}

export const ExportTab: React.FC<ExportTabProps> = ({
  exportCfg,
  setExportCfg,
  canvas,
  motifs,
  onExport,
  onCopySvg,
  isExporting,
}) => {
  const [copied, setCopied] = useState(false);

  const hasPng = motifs.some((m) => m.kind === 'png');
  const activeCount = motifs.filter((m) => m.active).length;

  const baseW = Math.min(2048, Math.max(400, MM_TO_PX_PREVIEW(canvas.widthMm, 72)));
  const baseH = Math.round(baseW * (canvas.heightMm / canvas.widthMm));
  const repeats = exportCfg.mode === 'tiled' ? exportCfg.repeatGrid : 1;
  const outW = baseW * repeats * (exportCfg.format === 'png' ? exportCfg.scaleMultiplier : 1);
  const outH = baseH * repeats * (exportCfg.format === 'png' ? exportCfg.scaleMultiplier : 1);

  const handleCopy = () => {
    onCopySvg();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-3.5">
      <SectionCard title="Export Output">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-200">File Name</label>
          <input
            type="text"
            value={exportCfg.fileName}
            onChange={(e) => setExportCfg((p) => ({ ...p, fileName: e.target.value }))}
            placeholder="cm-seamless-pattern"
            className="w-full rounded-lg border border-sky-400/25 bg-[#050e22] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#00c6ff]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-200">Export Type</label>
          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#050d20] p-1 border border-sky-400/15">
            <button
              type="button"
              onClick={() => setExportCfg((p) => ({ ...p, mode: 'single' }))}
              className={`py-2 px-2 rounded-md text-xs font-semibold transition cursor-pointer ${
                exportCfg.mode === 'single'
                  ? 'bg-gradient-to-r from-[#0070ff] to-[#00b8ff] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Single Tile
            </button>
            <button
              type="button"
              onClick={() => setExportCfg((p) => ({ ...p, mode: 'tiled' }))}
              className={`py-2 px-2 rounded-md text-xs font-semibold transition cursor-pointer ${
                exportCfg.mode === 'tiled'
                  ? 'bg-gradient-to-r from-[#0070ff] to-[#00b8ff] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Tiled Sheet
            </button>
          </div>
        </div>

        {exportCfg.mode === 'tiled' && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">Repeat Grid</span>
              <div className="flex gap-1">
                {([2, 3, 4] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setExportCfg((p) => ({ ...p, repeatGrid: n }))}
                    className={`px-2.5 py-1 rounded-md font-mono text-[11px] font-semibold border transition cursor-pointer ${
                      exportCfg.repeatGrid === n
                        ? 'bg-sky-500/25 border-[#00c6ff] text-sky-200'
                        : 'bg-[#050e22] border-sky-400/20 text-slate-400 hover:text-white'
                    }`}
                  >
                    {n}×{n}
                  </button>
                ))}
              </div>
            </div>
            <CheckboxRow
              label="Include subtle tile seam guides"
              checked={exportCfg.includeGuides}
              onChange={(includeGuides) => setExportCfg((p) => ({ ...p, includeGuides }))}
            />
          </div>
        )}
      </SectionCard>

      <SectionCard title="Format &amp; Resolution">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setExportCfg((p) => ({ ...p, format: 'png' }))}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 transition cursor-pointer ${
              exportCfg.format === 'png'
                ? 'border-[#00c6ff] bg-sky-500/15 text-white shadow-[0_0_16px_-6px_rgba(0,198,255,0.65)]'
                : 'border-sky-400/15 bg-[#050e22] text-slate-300 hover:border-sky-400/40'
            }`}
          >
            <FileImage className="h-5 w-5 text-sky-300" />
            <span className="text-xs font-semibold">PNG Raster</span>
            <span className="text-[10px] text-slate-400">Alpha &amp; 1x–4x</span>
          </button>

          <button
            type="button"
            onClick={() => setExportCfg((p) => ({ ...p, format: 'svg' }))}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 transition cursor-pointer ${
              exportCfg.format === 'svg'
                ? 'border-[#00c6ff] bg-sky-500/15 text-white shadow-[0_0_16px_-6px_rgba(0,198,255,0.65)]'
                : 'border-sky-400/15 bg-[#050e22] text-slate-300 hover:border-sky-400/40'
            }`}
          >
            <FileCode2 className="h-5 w-5 text-cyan-300" />
            <span className="text-xs font-semibold">SVG Vector</span>
            <span className="text-[10px] text-slate-400">
              {hasPng ? 'Hybrid Embed' : 'Infinite Scale'}
            </span>
          </button>
        </div>

        {exportCfg.format === 'png' && (
          <div className="space-y-1.5 pt-1">
            <label className="block text-xs font-medium text-slate-200">
              Scale Multiplier
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {([1, 2, 3, 4] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setExportCfg((p) => ({ ...p, scaleMultiplier: m }))}
                  className={`py-1.5 rounded-lg font-mono text-xs font-semibold border transition cursor-pointer ${
                    exportCfg.scaleMultiplier === m
                      ? 'bg-sky-500/25 border-[#00c6ff] text-sky-200'
                      : 'bg-[#050e22] border-sky-400/20 text-slate-400 hover:text-white'
                  }`}
                >
                  {m}×
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-lg bg-[#050d20]/85 border border-sky-400/12 p-3 space-y-1.5 text-[11px]">
          <div className="flex justify-between">
            <span className="text-slate-400">Dimensions</span>
            <span className="font-mono text-sky-300 font-semibold">
              {outW.toLocaleString()} × {outH.toLocaleString()} px
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Physical Tile</span>
            <span className="font-mono text-slate-200">
              {canvas.widthMm} × {canvas.heightMm} mm
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Background</span>
            <span className="font-mono text-slate-200">
              {canvas.transparentBackground ? 'Transparent (Alpha)' : canvas.backgroundColor}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={activeCount === 0 || isExporting}
          onClick={onExport}
          className="cm-btn-primary w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          <Download className="h-4 w-4" />
          {isExporting
            ? 'Rendering Export...'
            : `Download ${exportCfg.format.toUpperCase()} (${exportCfg.mode === 'tiled' ? `${exportCfg.repeatGrid}×${exportCfg.repeatGrid}` : 'Tile'})`}
        </button>

        {exportCfg.format === 'svg' && (
          <button
            type="button"
            disabled={activeCount === 0}
            onClick={handleCopy}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/25 bg-[#050e22] hover:bg-sky-500/15 py-2 text-xs font-medium text-sky-200 disabled:opacity-40 transition cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'SVG Markup Copied!' : 'Copy SVG Markup'}
          </button>
        )}
      </SectionCard>
    </div>
  );
};
