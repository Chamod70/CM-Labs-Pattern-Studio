import React from 'react';

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  hint?: string;
}

export const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  hint,
}) => {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-200">{label}</span>
        <span className="font-mono text-[11px] text-sky-300 bg-[#0d1f3d] border border-sky-400/20 px-1.5 py-0.5 rounded">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        className="cm-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--slider-pct': `${pct}%` } as React.CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <p className="text-[11px] leading-relaxed text-slate-400">{hint}</p>}
    </div>
  );
};

interface CheckboxRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const CheckboxRow: React.FC<CheckboxRowProps> = ({
  label,
  description,
  checked,
  onChange,
}) => (
  <label className="flex items-start gap-2.5 cursor-pointer group select-none">
    <span className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="h-4 w-4 rounded border border-sky-400/35 bg-[#0a1833] transition peer-checked:border-sky-400 peer-checked:bg-gradient-to-br peer-checked:from-[#0070ff] peer-checked:to-[#00c6ff] group-hover:border-sky-400/70" />
      <svg
        className="pointer-events-none absolute h-2.5 w-2.5 text-white opacity-0 transition peer-checked:opacity-100"
        viewBox="0 0 12 10"
        fill="none"
      >
        <path
          d="M1 5L4.5 8.5L11 1.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
    <span className="space-y-0.5">
      <span className="block text-xs font-medium text-slate-100 group-hover:text-white transition">
        {label}
      </span>
      {description && (
        <span className="block text-[11px] leading-snug text-slate-400">{description}</span>
      )}
    </span>
  </label>
);

export const SectionCard: React.FC<{
  title?: string;
  badge?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ title, badge, children, className = '' }) => (
  <div
    className={`rounded-xl border border-sky-400/14 bg-[#071329]/80 p-3.5 space-y-3 shadow-[0_4px_20px_-10px_rgba(0,112,255,0.28)] ${className}`}
  >
    {(title || badge) && (
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-sky-400/10">
        {title && (
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-sky-300/90">
            {title}
          </h3>
        )}
        {badge && (
          <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/20">
            {badge}
          </span>
        )}
      </div>
    )}
    {children}
  </div>
);
