import React from 'react';
import { Shapes, Sparkles, LayoutGrid, Maximize, Palette, Download } from 'lucide-react';
import type { SidebarTab } from '../types/pattern';

interface SidebarProps {
  activeTab: SidebarTab;
  setActiveTab: (tab: SidebarTab) => void;
  children: React.ReactNode;
}

const TABS: Array<{ id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'motif', label: 'Motif', icon: Shapes },
  { id: 'library', label: 'Library', icon: Sparkles },
  { id: 'arrange', label: 'Arrange', icon: LayoutGrid },
  { id: 'canvas', label: 'Canvas', icon: Maximize },
  { id: 'color', label: 'Color', icon: Palette },
  { id: 'export', label: 'Export', icon: Download },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, children }) => {
  return (
    <aside className="flex shrink-0 border-r border-sky-400/15 bg-[#050e22] z-10 h-full">
      {/* Slim icon rail */}
      <nav className="w-[62px] shrink-0 border-r border-sky-400/12 bg-[#040a18] flex flex-col items-center py-2.5 gap-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`group relative w-12 py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-b from-[#0070ff]/28 to-[#00c6ff]/15 text-white border border-sky-400/40 shadow-[0_0_16px_-6px_rgba(0,198,255,0.65)]'
                  : 'text-slate-400 hover:text-sky-200 hover:bg-sky-500/10 border border-transparent'
              }`}
              title={tab.label}
            >
              {active && (
                <span className="absolute -left-[7px] top-2.5 bottom-2.5 w-1 rounded-r-full bg-gradient-to-b from-[#0070ff] to-[#00c6ff]" />
              )}
              <Icon className="h-4 w-4" />
              <span className="text-[9.5px] font-medium tracking-wide">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Scrollable active tab content */}
      <div className="w-[292px] lg:w-[310px] h-full overflow-y-auto p-3.5 bg-[#061026]/90">
        {children}
      </div>
    </aside>
  );
};
