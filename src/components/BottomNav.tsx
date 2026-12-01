import React from 'react';
import { TabId } from '../types/audio';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: string }[] = [
  { id: 'quick-tuner', label: 'Tuner', icon: 'tune' },
  { id: 'hardware', label: 'Hardware', icon: 'headphones' },
  { id: 'pro-eq', label: 'Pro EQ', icon: 'equalizer' },
  { id: 'community', label: 'Vault', icon: 'hub' },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 inset-x-0 z-50 pb-safe bg-[#0c0e13]/80 backdrop-blur-2xl border-t border-white/10 shadow-[0_-8px_32px_rgba(0,0,0,0.8)]"
    >
      <div className="max-w-3xl mx-auto flex justify-around items-center h-20 px-3">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 h-14 w-16 rounded-full transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-[#00f0ff] bg-[#00f0ff]/10 border border-[#00f0ff]/30 shadow-[0_0_20px_rgba(0,240,255,0.3)] backdrop-blur-md'
                  : 'text-[#b9cacb] hover:text-[#e2e2ea] hover:bg-white/5 border border-transparent'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[22px] ${
                  isActive ? 'drop-shadow-[0_0_8px_#00f0ff]' : ''
                }`}
                style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
              >
                {item.icon}
              </span>
              <span className={`font-mono text-[10px] ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
