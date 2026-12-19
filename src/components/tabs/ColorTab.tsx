import React from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import type { CanvasConfig, ColorTuning } from '../../types/pattern';
import { generateRandomBackgroundSwatches } from '../../utils/color';
import { CheckboxRow, SectionCard, SliderRow } from '../ui/Controls';

interface ColorTabProps {
  color: ColorTuning;
  setColor: React.Dispatch<React.SetStateAction<ColorTuning>>;
  canvas: CanvasConfig;
  setCanvas: React.Dispatch<React.SetStateAction<CanvasConfig>>;
}

const PRESET_THEMES: Array<{ name: string; bg: string; c1: string; c2: string }> = [
  { name: 'CM Labs Navy', bg: '#061229', c1: '#0084ff', c2: '#00c6ff' },
  { name: 'Arctic Mist', bg: '#edf6ff', c1: '#0284c7', c2: '#38bdf8' },
  { name: 'Midnight Teal', bg: '#072227', c1: '#2dd4bf', c2: '#38bdf8' },
  { name: 'Slate Mono', bg: '#0f172a', c1: '#94a3b8', c2: '#e2e8f0' },
  { name: 'Cream Studio', bg: '#faf6ef', c1: '#1e3a5f', c2: '#0ea5e9' },
  { name: 'Obsidian Cyan', bg: '#020617', c1: '#00b8ff', c2: '#22d3ee' },
];

export const ColorTab: React.FC<ColorTabProps> = ({
  color,
  setColor,
  canvas,
  setCanvas,
}) => {
  const resetColor = () =>
    setColor({
      motifTintEnabled: false,
      motifTintColor: '#00c6ff',
      motifTintStrength: 0,
      hueRotate: 0,
      saturate: 100,
      brightness: 100,
      opacity: 100,
    });

  return (
    <div className="space-y-3.5">
      <SectionCard title="Studio Theme Presets">
        <div className="grid grid-cols-2 gap-2">
          {PRESET_THEMES.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() =>
                setCanvas((p) => ({
                  ...p,
                  backgroundColor: preset.bg,
                  transparentBackground: false,
                  bgLayer: { ...p.bgLayer, color1: preset.c1, color2: preset.c2 },
                }))
              }
              className="flex items-center gap-2 rounded-lg border border-sky-400/18 bg-[#050e22] hover:border-[#00c6ff]/60 p-2 text-left transition cursor-pointer"
            >
              <span className="flex -space-x-1 shrink-0">
                <span
                  className="h-4 w-4 rounded-full ring-1 ring-white/25"
                  style={{ backgroundColor: preset.bg }}
                />
                <span
                  className="h-4 w-4 rounded-full ring-1 ring-white/25"
                  style={{ backgroundColor: preset.c1 }}
                />
                <span
                  className="h-4 w-4 rounded-full ring-1 ring-white/25"
                  style={{ backgroundColor: preset.c2 }}
                />
              </span>
              <span className="truncate text-[11px] font-medium text-slate-200">
                {preset.name}
              </span>
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Motif Color Tuning">
        <SliderRow
          label="Hue Shift"
          value={color.hueRotate}
          min={-180}
          max={180}
          unit="°"
          onChange={(hueRotate) => setColor((c) => ({ ...c, hueRotate }))}
        />
        <SliderRow
          label="Saturation"
          value={color.saturate}
          min={0}
          max={200}
          unit="%"
          onChange={(saturate) => setColor((c) => ({ ...c, saturate }))}
        />
        <SliderRow
          label="Brightness"
          value={color.brightness}
          min={50}
          max={150}
          unit="%"
          onChange={(brightness) => setColor((c) => ({ ...c, brightness }))}
        />
        <SliderRow
          label="Motif Opacity"
          value={color.opacity}
          min={10}
          max={100}
          unit="%"
          onChange={(opacity) => setColor((c) => ({ ...c, opacity }))}
        />

        <div className="pt-2 border-t border-sky-400/10 space-y-2.5">
          <CheckboxRow
            label="Recolor / Tint SVG Motifs"
            description="Applies a uniform brand tint to vector SVG motifs."
            checked={color.motifTintEnabled}
            onChange={(motifTintEnabled) =>
              setColor((c) => ({
                ...c,
                motifTintEnabled,
                motifTintStrength:
                  motifTintEnabled && c.motifTintStrength === 0 ? 75 : c.motifTintStrength,
              }))
            }
          />
          {color.motifTintEnabled && (
            <>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={color.motifTintColor}
                  onChange={(e) => setColor((c) => ({ ...c, motifTintColor: e.target.value }))}
                  className="h-8 w-10 rounded border border-sky-400/30 bg-[#050e22] cursor-pointer"
                />
                <input
                  type="text"
                  value={color.motifTintColor}
                  onChange={(e) => setColor((c) => ({ ...c, motifTintColor: e.target.value }))}
                  className="flex-1 rounded-lg border border-sky-400/25 bg-[#050e22] px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-[#00c6ff]"
                />
              </div>
              <SliderRow
                label="Tint Strength"
                value={color.motifTintStrength}
                min={0}
                max={100}
                unit="%"
                onChange={(motifTintStrength) =>
                  setColor((c) => ({ ...c, motifTintStrength }))
                }
              />
            </>
          )}
        </div>

        <button
          type="button"
          onClick={resetColor}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/20 bg-[#050e22] hover:bg-sky-500/10 py-1.5 text-xs font-medium text-slate-300 transition cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Color Adjustments
        </button>
      </SectionCard>

      <SectionCard title="Quick Background Swatches">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-slate-400">One-click palette</span>
          <button
            type="button"
            onClick={() =>
              setCanvas((p) => ({ ...p, bgSwatches: generateRandomBackgroundSwatches(20) }))
            }
            className="text-[11px] text-sky-300 hover:text-sky-200 flex items-center gap-1 font-medium cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            Regenerate
          </button>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {canvas.bgSwatches.map((hex, i) => (
            <button
              key={`${hex}-${i}`}
              type="button"
              onClick={() =>
                setCanvas((p) => ({
                  ...p,
                  backgroundColor: hex,
                  transparentBackground: false,
                }))
              }
              className={`h-7 rounded-md border transition cursor-pointer hover:scale-105 ${
                !canvas.transparentBackground &&
                canvas.backgroundColor.toLowerCase() === hex.toLowerCase()
                  ? 'border-[#00c6ff] ring-2 ring-[#00c6ff]/50'
                  : 'border-white/15'
              }`}
              style={{ backgroundColor: hex }}
              title={hex}
            />
          ))}
        </div>
      </SectionCard>
    </div>
  );
};
