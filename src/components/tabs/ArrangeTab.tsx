import React from 'react';
import { Dices, Info, RotateCcw } from 'lucide-react';
import {
  LAYOUT_GROUPS,
  type ArrangeConfig,
  type LayoutStyle,
  type SequenceOrder,
  type SizingMode,
  type StudioMode,
} from '../../types/pattern';
import { CheckboxRow, SectionCard, SliderRow } from '../ui/Controls';

interface ArrangeTabProps {
  mode: StudioMode;
  setMode: (m: StudioMode) => void;
  arrange: ArrangeConfig;
  setArrange: React.Dispatch<React.SetStateAction<ArrangeConfig>>;
  hasAutoOverrides: boolean;
  onResetAutoOverrides: () => void;
}

export const ArrangeTab: React.FC<ArrangeTabProps> = ({
  mode,
  setMode,
  arrange,
  setArrange,
  hasAutoOverrides,
  onResetAutoOverrides,
}) => {
  const update = <K extends keyof ArrangeConfig>(key: K, value: ArrangeConfig[K]) =>
    setArrange((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="space-y-3.5">
      {mode === 'manual' && (
        <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-3 text-xs text-sky-200 space-y-2">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-sky-300" />
            <p className="leading-relaxed">
              You are currently in <strong>Manual Mode</strong>. Switch to Automatic to apply
              rule-based tiling layouts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMode('automatic')}
            className="w-full py-1.5 rounded-lg bg-[#0070ff] hover:bg-[#0084ff] text-white font-semibold transition cursor-pointer"
          >
            Switch to Automatic Mode
          </button>
        </div>
      )}

      <SectionCard title="Layout &amp; Tiling Rule">
        <CheckboxRow
          label="One Image per Motif"
          description="Each active motif appears once per tile."
          checked={arrange.onePerMotif}
          onChange={(v) => update('onePerMotif', v)}
        />

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-200">
            Arrangement Style
          </label>
          <select
            value={arrange.layoutStyle}
            onChange={(e) => update('layoutStyle', e.target.value as LayoutStyle)}
            className="w-full rounded-lg border border-sky-400/25 bg-[#050e22] px-3 py-2 text-xs text-slate-100 outline-none focus:border-[#00c6ff] transition cursor-pointer"
          >
            {LAYOUT_GROUPS.map((group) => (
              <optgroup key={group.category} label={group.category} className="bg-[#061229]">
                {group.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => update('seed', Math.floor(Math.random() * 100000))}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/25 bg-sky-500/10 hover:bg-sky-500/20 py-2 text-xs font-medium text-sky-200 transition cursor-pointer"
          >
            <Dices className="h-3.5 w-3.5" />
            Shuffle Variation
          </button>
          {hasAutoOverrides && (
            <button
              type="button"
              onClick={onResetAutoOverrides}
              className="flex items-center justify-center gap-1 rounded-lg border border-amber-400/30 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-2 text-xs font-medium text-amber-200 transition cursor-pointer"
              title="Reset manual drag offsets"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Drags
            </button>
          )}
        </div>

        <p className="text-[10.5px] leading-relaxed rounded-lg bg-[#050d20]/80 border border-sky-400/12 p-2.5 text-slate-400">
          Tip: You can still drag any motif directly on the preview canvas to fine-tune its
          position with seamless edge wrapping.
        </p>
      </SectionCard>

      <SectionCard title="Grid &amp; Sequence">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-200">
            Motif Sequence / Order
          </label>
          <select
            value={arrange.sequenceOrder}
            onChange={(e) => update('sequenceOrder', e.target.value as SequenceOrder)}
            className="w-full rounded-lg border border-sky-400/25 bg-[#050e22] px-3 py-2 text-xs text-slate-100 outline-none focus:border-[#00c6ff] transition cursor-pointer"
          >
            <option value="sequential">Sequential (1, 2, 3, 1, 2, 3...)</option>
            <option value="reverse">Reverse Order</option>
            <option value="alternating">Alternating per Row</option>
            <option value="shuffle">Shuffled Sequence</option>
            <option value="random">Fully Random</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-3">
          <label className="text-xs font-medium text-slate-200">Columns</label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => update('columns', Math.max(1, arrange.columns - 1))}
              className="h-7 w-7 rounded-md border border-sky-400/25 bg-[#050e22] text-slate-200 hover:bg-sky-500/20 font-semibold cursor-pointer"
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={16}
              value={arrange.columns}
              onChange={(e) =>
                update('columns', Math.max(1, Math.min(16, Number(e.target.value) || 1)))
              }
              className="w-14 h-7 rounded-md border border-sky-400/25 bg-[#050e22] text-center font-mono text-xs text-sky-200 outline-none focus:border-[#00c6ff]"
            />
            <button
              type="button"
              onClick={() => update('columns', Math.min(16, arrange.columns + 1))}
              className="h-7 w-7 rounded-md border border-sky-400/25 bg-[#050e22] text-slate-200 hover:bg-sky-500/20 font-semibold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <CheckboxRow
          label="Restart Sequence on Each Row"
          checked={arrange.restartEachRow}
          onChange={(v) => update('restartEachRow', v)}
        />
      </SectionCard>

      <SectionCard title="Sizing &amp; Organic Jitter">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-200">
            Motif Sizing Mode
          </label>
          <select
            value={arrange.sizingMode}
            onChange={(e) => update('sizingMode', e.target.value as SizingMode)}
            className="w-full rounded-lg border border-sky-400/25 bg-[#050e22] px-3 py-2 text-xs text-slate-100 outline-none focus:border-[#00c6ff] transition cursor-pointer"
          >
            <option value="auto-fit">Auto-Fit to Canvas</option>
            <option value="uniform-cell">Uniform Cell Area</option>
            <option value="fixed-scale">Fixed / Custom Scale</option>
          </select>
        </div>

        <SliderRow
          label="Cell Fill"
          value={arrange.cellFill}
          min={5}
          max={100}
          unit="%"
          onChange={(v) => update('cellFill', v)}
          hint="Controls motif size relative to each repeat cell."
        />

        <SliderRow
          label="Position Jitter"
          value={arrange.positionJitter}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => update('positionJitter', v)}
          hint="Organic position offset while preserving seamless edge wrapping."
        />

        <SliderRow
          label="Size Variation"
          value={arrange.sizeVariation}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => update('sizeVariation', v)}
          hint="Adds controlled scale variety across placed motifs."
        />
      </SectionCard>
    </div>
  );
};
