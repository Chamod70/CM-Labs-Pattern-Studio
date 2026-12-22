import React, { useMemo, useState } from 'react';
import { Search, Plus, Layers, X } from 'lucide-react';
import {
  ELEMENT_LIBRARY,
  LIBRARY_CATEGORIES,
  type LibraryCategory,
  type LibraryElement,
} from '../../utils/elementLibrary';
import { svgToDataUrl } from '../../utils/color';
import { SectionCard } from '../ui/Controls';

interface LibraryTabProps {
  onAddElement: (el: LibraryElement, c1: string, c2: string) => void;
  onUseAsBackground: (el: LibraryElement, c1: string, c2: string) => void;
}

const QUICK_PAIRINGS: Array<{ name: string; c1: string; c2: string }> = [
  { name: 'CM Cyan', c1: '#00c6ff', c2: '#0070ff' },
  { name: 'Arctic White', c1: '#e0f2fe', c2: '#38bdf8' },
  { name: 'Coral Gold', c1: '#fb7185', c2: '#fbbf24' },
  { name: 'Botanical Mint', c1: '#34d399', c2: '#059669' },
  { name: 'Sunset Peach', c1: '#f97316', c2: '#facc15' },
  { name: 'Midnight Ink', c1: '#0f172a', c2: '#334155' },
];

export const LibraryTab: React.FC<LibraryTabProps> = ({
  onAddElement,
  onUseAsBackground,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | LibraryCategory>('all');
  const [color1, setColor1] = useState('#00c6ff');
  const [color2, setColor2] = useState('#0070ff');
  const [visibleCount, setVisibleCount] = useState(60);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ELEMENT_LIBRARY.filter((el) => {
      if (category !== 'all' && el.category !== category) return false;
      if (!q) return true;
      return (
        el.name.toLowerCase().includes(q) ||
        el.category.toLowerCase().includes(q) ||
        el.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  const visibleItems = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  return (
    <div className="space-y-3.5">
      {/* Search & Category Filter */}
      <SectionCard title="Built-in Vector Library" badge={`${filtered.length} items`}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(60);
            }}
            placeholder="Search shapes, leaves, stars, bg..."
            className="w-full rounded-lg border border-sky-400/25 bg-[#050e22] pl-8 pr-8 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#00c6ff] transition"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {LIBRARY_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id);
                setVisibleCount(60);
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                category === cat.id
                  ? 'bg-gradient-to-r from-[#0070ff] to-[#00b8ff] border-transparent text-white shadow-[0_2px_10px_rgba(0,132,255,0.4)]'
                  : 'bg-[#050e22] border-sky-400/20 text-slate-300 hover:border-sky-400/50 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </SectionCard>

      {/* Live Color Swatches for Library Elements */}
      <SectionCard title="Element Colors">
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-sky-400/18 bg-[#050e22] p-1.5 cursor-pointer">
            <input
              type="color"
              value={color1}
              onChange={(e) => setColor1(e.target.value)}
              className="h-6 w-7 rounded border-0 bg-transparent cursor-pointer"
            />
            <span className="text-[11px] font-mono text-slate-200">Primary</span>
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-sky-400/18 bg-[#050e22] p-1.5 cursor-pointer">
            <input
              type="color"
              value={color2}
              onChange={(e) => setColor2(e.target.value)}
              className="h-6 w-7 rounded border-0 bg-transparent cursor-pointer"
            />
            <span className="text-[11px] font-mono text-slate-200">Accent</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_PAIRINGS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => {
                setColor1(p.c1);
                setColor2(p.c2);
              }}
              className="flex items-center gap-1 rounded-full border border-sky-400/18 bg-[#050e22] hover:border-sky-400/55 px-2 py-1 text-[10px] text-slate-300 transition cursor-pointer"
              title={p.name}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.c1 }} />
              <span className="h-2.5 w-2.5 rounded-full -ml-1.5 ring-1 ring-[#050e22]" style={{ backgroundColor: p.c2 }} />
              <span>{p.name.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </SectionCard>

      {/* Element Grid */}
      <SectionCard
        title={category === 'all' ? 'All Vector Elements' : category === 'background' ? 'Seamless Background Fillers' : `${category.charAt(0).toUpperCase() + category.slice(1)} Shapes`}
      >
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            No elements match "{query}". Try another keyword.
          </p>
        ) : (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2 max-h-[420px] overflow-y-auto pr-1">
              {visibleItems.map((el) => {
                const previewUrl = svgToDataUrl(el.buildSvg(color1, color2));
                return (
                  <div
                    key={el.id}
                    className="group relative rounded-lg border border-sky-400/16 bg-[#050e22] hover:border-[#00c6ff]/65 p-1.5 flex flex-col items-center gap-1 transition"
                  >
                    <button
                      type="button"
                      onClick={() => onAddElement(el, color1, color2)}
                      className="checkerboard-sm w-full aspect-square rounded-md flex items-center justify-center p-1.5 cursor-pointer hover:scale-[1.03] transition"
                      title={`Add "${el.name}" as motif`}
                    >
                      <img
                        src={previewUrl}
                        alt={el.name}
                        className="max-h-full max-w-full object-contain pointer-events-none"
                      />
                    </button>
                    <span className="w-full truncate text-center text-[9.5px] font-medium text-slate-300 group-hover:text-white">
                      {el.name}
                    </span>

                    {/* Hover quick actions */}
                    <div className="absolute top-1 right-1 flex gap-0.5 opacity-0 group-hover:opacity-100 transition">
                      <button
                        type="button"
                        onClick={() => onAddElement(el, color1, color2)}
                        className="h-5 w-5 rounded bg-[#0070ff] hover:bg-[#00a2ff] text-white flex items-center justify-center shadow cursor-pointer"
                        title="Add as motif"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      {el.isSeamlessBg && (
                        <button
                          type="button"
                          onClick={() => onUseAsBackground(el, color1, color2)}
                          className="h-5 w-5 rounded bg-cyan-600 hover:bg-cyan-500 text-white flex items-center justify-center shadow cursor-pointer"
                          title="Use as Background Motif Layer"
                        >
                          <Layers className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {filtered.length > visibleCount && (
              <button
                type="button"
                onClick={() => setVisibleCount((c) => Math.min(filtered.length, c + 60))}
                className="w-full rounded-lg border border-sky-400/25 bg-sky-500/10 hover:bg-sky-500/20 py-2 text-xs font-semibold text-sky-200 transition cursor-pointer"
              >
                Load More ({filtered.length - visibleCount} remaining)
              </button>
            )}
          </div>
        )}
        <p className="text-[10.5px] text-slate-400 leading-snug">
          Click any vector to add it to your active motifs. For seamless fillers, hover and
          click the layer icon to set it directly as the Background Motif Layer.
        </p>
      </SectionCard>
    </div>
  );
};
