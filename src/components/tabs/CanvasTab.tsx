import React, { useRef } from 'react';
import { RefreshCw, Upload, Trash2 } from 'lucide-react';
import {
  MM_TO_PX_PREVIEW,
  type BgLayerStyle,
  type CanvasConfig,
} from '../../types/pattern';
import { generateRandomBackgroundSwatches, isValidHex } from '../../utils/color';
import { CheckboxRow, SectionCard, SliderRow } from '../ui/Controls';

interface CanvasTabProps {
  canvas: CanvasConfig;
  setCanvas: React.Dispatch<React.SetStateAction<CanvasConfig>>;
}

export const CanvasTab: React.FC<CanvasTabProps> = ({ canvas, setCanvas }) => {
  const bgFileRef = useRef<HTMLInputElement>(null);

  const pxW = MM_TO_PX_PREVIEW(canvas.widthMm, canvas.dpi);
  const pxH = MM_TO_PX_PREVIEW(canvas.heightMm, canvas.dpi);

  const handleBgUpload = async (file: File) => {
    const isSvg = file.name.toLowerCase().endsWith('.svg') || file.type === 'image/svg+xml';
    if (isSvg) {
      const text = await file.text();
      const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
      setCanvas((prev) => ({
        ...prev,
        bgLayer: {
          ...prev.bgLayer,
          enabled: true,
          style: 'custom',
          kind: 'svg',
          svgContent: text,
          dataUrl: encoded,
          fileName: file.name,
        },
      }));
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        setCanvas((prev) => ({
          ...prev,
          bgLayer: {
            ...prev.bgLayer,
            enabled: true,
            style: 'custom',
            kind: 'png',
            svgContent: undefined,
            dataUrl: reader.result as string,
            fileName: file.name,
          },
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Canvas Dimensions */}
      <SectionCard title="Canvas Dimensions" badge={`${canvas.dpi} DPI`}>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-300">Width (mm)</label>
            <input
              type="number"
              min={20}
              max={2000}
              value={canvas.widthMm}
              onChange={(e) =>
                setCanvas((p) => ({
                  ...p,
                  widthMm: Math.max(20, Math.min(2000, Number(e.target.value) || 100)),
                }))
              }
              className="w-full rounded-lg border border-sky-400/25 bg-[#050e22] px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-[#00c6ff]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-300">Height (mm)</label>
            <input
              type="number"
              min={20}
              max={2000}
              value={canvas.heightMm}
              onChange={(e) =>
                setCanvas((p) => ({
                  ...p,
                  heightMm: Math.max(20, Math.min(2000, Number(e.target.value) || 100)),
                }))
              }
              className="w-full rounded-lg border border-sky-400/25 bg-[#050e22] px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-[#00c6ff]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-400">Print Resolution</span>
          <select
            value={canvas.dpi}
            onChange={(e) => setCanvas((p) => ({ ...p, dpi: Number(e.target.value) }))}
            className="rounded border border-sky-400/25 bg-[#050e22] px-2 py-1 font-mono text-[11px] text-sky-200 outline-none cursor-pointer"
          >
            <option value={72}>72 DPI (Screen)</option>
            <option value={150}>150 DPI (Standard)</option>
            <option value={300}>300 DPI (Print)</option>
          </select>
        </div>

        <div className="rounded-lg bg-[#050d20]/85 border border-sky-400/12 px-3 py-2 flex items-center justify-between text-[11px]">
          <span className="text-slate-400">Mapped Pixel Size</span>
          <span className="font-mono font-semibold text-sky-300">
            {pxW.toLocaleString()} × {pxH.toLocaleString()} px
          </span>
        </div>
      </SectionCard>

      {/* Background Fill */}
      <SectionCard title="Background Fill">
        <CheckboxRow
          label="Transparent Background"
          description="Displays a checkerboard guide and preserves alpha on PNG/SVG export."
          checked={canvas.transparentBackground}
          onChange={(v) => setCanvas((p) => ({ ...p, transparentBackground: v }))}
        />

        <div
          className={`flex items-center gap-2 transition ${
            canvas.transparentBackground ? 'opacity-45 pointer-events-none' : ''
          }`}
        >
          <input
            type="color"
            value={canvas.backgroundColor}
            onChange={(e) => setCanvas((p) => ({ ...p, backgroundColor: e.target.value }))}
            className="h-9 w-11 shrink-0 rounded-lg border border-sky-400/30 bg-[#050e22] cursor-pointer p-0.5"
          />
          <input
            type="text"
            value={canvas.backgroundColor}
            onChange={(e) => {
              const val = e.target.value;
              setCanvas((p) => ({
                ...p,
                backgroundColor: val,
              }));
            }}
            onBlur={(e) => {
              if (!isValidHex(e.target.value)) {
                setCanvas((p) => ({ ...p, backgroundColor: '#061229' }));
              }
            }}
            className="flex-1 rounded-lg border border-sky-400/25 bg-[#050e22] px-2.5 py-2 font-mono text-xs text-white outline-none focus:border-[#00c6ff]"
            placeholder="#061229"
          />
        </div>

        <button
          type="button"
          onClick={() =>
            setCanvas((p) => ({ ...p, bgSwatches: generateRandomBackgroundSwatches(20) }))
          }
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/25 bg-sky-500/10 hover:bg-sky-500/20 py-2 text-xs font-medium text-sky-200 transition cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Generate Background (20 Swatches)
        </button>

        <div className="grid grid-cols-5 gap-1.5 pt-1">
          {canvas.bgSwatches.map((hex, i) => {
            const active =
              !canvas.transparentBackground &&
              canvas.backgroundColor.toLowerCase() === hex.toLowerCase();
            return (
              <button
                key={`${hex}-${i}`}
                type="button"
                title={hex}
                onClick={() =>
                  setCanvas((p) => ({
                    ...p,
                    backgroundColor: hex,
                    transparentBackground: false,
                  }))
                }
                className={`h-7 rounded-md border transition cursor-pointer hover:scale-105 ${
                  active
                    ? 'border-[#00c6ff] ring-2 ring-[#00c6ff]/50'
                    : 'border-white/15'
                }`}
                style={{ backgroundColor: hex }}
              />
            );
          })}
        </div>
      </SectionCard>

      {/* Background Motif Layer */}
      <SectionCard title="Background Motif Layer" badge="Behind">
        <CheckboxRow
          label="Enable Background Motif Layer"
          description="Adds a seamless secondary filler pattern behind main motifs."
          checked={canvas.bgLayer.enabled}
          onChange={(enabled) =>
            setCanvas((p) => ({
              ...p,
              bgLayer: {
                ...p.bgLayer,
                enabled,
                style: enabled && p.bgLayer.style === 'none' ? 'waves' : p.bgLayer.style,
              },
            }))
          }
        />

        {canvas.bgLayer.enabled && (
          <div className="space-y-3 pt-2 border-t border-sky-400/10">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-200">
                Filler Pattern Style
              </label>
              <select
                value={canvas.bgLayer.style}
                onChange={(e) =>
                  setCanvas((p) => ({
                    ...p,
                    bgLayer: { ...p.bgLayer, style: e.target.value as BgLayerStyle },
                  }))
                }
                className="w-full rounded-lg border border-sky-400/25 bg-[#050e22] px-3 py-2 text-xs text-slate-100 outline-none focus:border-[#00c6ff] cursor-pointer"
              >
                <option value="waves">Wavy Lines</option>
                <option value="dots">Polka Dots</option>
                <option value="diagonal-lines">Diagonal Strokes</option>
                <option value="grid">Tech Grid &amp; Nodes</option>
                <option value="stars">Sparkle Stars</option>
                <option value="custom">Custom Uploaded SVG / PNG</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2 rounded-lg border border-sky-400/15 bg-[#050e22] p-1.5">
                <input
                  type="color"
                  value={canvas.bgLayer.color1}
                  onChange={(e) =>
                    setCanvas((p) => ({
                      ...p,
                      bgLayer: { ...p.bgLayer, color1: e.target.value },
                    }))
                  }
                  className="h-6 w-7 rounded border-0 bg-transparent cursor-pointer"
                />
                <span className="text-[11px] font-mono text-slate-300">Color 1</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-sky-400/15 bg-[#050e22] p-1.5">
                <input
                  type="color"
                  value={canvas.bgLayer.color2}
                  onChange={(e) =>
                    setCanvas((p) => ({
                      ...p,
                      bgLayer: { ...p.bgLayer, color2: e.target.value },
                    }))
                  }
                  className="h-6 w-7 rounded border-0 bg-transparent cursor-pointer"
                />
                <span className="text-[11px] font-mono text-slate-300">Color 2</span>
              </div>
            </div>

            <SliderRow
              label="Layer Scale"
              value={canvas.bgLayer.scale}
              min={24}
              max={180}
              unit="px"
              onChange={(scale) =>
                setCanvas((p) => ({ ...p, bgLayer: { ...p.bgLayer, scale } }))
              }
            />

            <SliderRow
              label="Layer Opacity"
              value={canvas.bgLayer.opacity}
              min={5}
              max={100}
              unit="%"
              onChange={(opacity) =>
                setCanvas((p) => ({ ...p, bgLayer: { ...p.bgLayer, opacity } }))
              }
            />

            <div className="space-y-1.5">
              <input
                ref={bgFileRef}
                type="file"
                accept=".svg,.png,image/svg+xml,image/png"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleBgUpload(file);
                  e.target.value = '';
                }}
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => bgFileRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-sky-400/35 bg-[#050e22] hover:border-sky-400/70 py-2 text-xs font-medium text-sky-200 transition cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {canvas.bgLayer.fileName ? canvas.bgLayer.fileName : 'Upload BG SVG/PNG'}
                </button>
                {canvas.bgLayer.dataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setCanvas((p) => ({
                        ...p,
                        bgLayer: {
                          ...p.bgLayer,
                          dataUrl: undefined,
                          svgContent: undefined,
                          fileName: undefined,
                          style: 'waves',
                        },
                      }))
                    }
                    className="p-2 rounded-lg border border-rose-400/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    title="Remove custom background image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
};
