import React from 'react';
import { BRAND_LOGO_URL, USER_AVATAR_URL } from '../data/audioData';
import { TabId } from '../types/audio';
import { ResilientImage } from './ResilientImage';

interface HeaderProps {
  activeTab: TabId;
  masterBypass: boolean;
  abBypassHold: boolean;
  isPlayingAudio: boolean;
  onToggleBypass: () => void;
  onToggleAudio: () => void;
  onOpenPrivacy: () => void;
  onNavigateProfile: () => void;
}

const TAB_BADGE: Record<TabId, string> = {
  'quick-tuner': 'Quick Tuner',
  hardware: 'Hardware',
  'pro-eq': 'Pro Eq',
  community: 'Community',
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  masterBypass,
  abBypassHold,
  isPlayingAudio,
  onToggleBypass,
  onToggleAudio,
  onOpenPrivacy,
  onNavigateProfile,
}) => {
  const effectiveBypass = masterBypass || abBypassHold;

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-[#111319]/75 backdrop-blur-2xl border-b border-white/10 shadow-[0_4px_30px_rgba(0,0,0,0.6)] pt-safe">
      <div className="max-w-5xl mx-auto h-16 px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <ResilientImage
            src={BRAND_LOGO_URL}
            alt="SonicSwitch Logo"
            fallbackIcon="graphic_eq"
            className="h-8 w-8 rounded-lg object-contain shrink-0 drop-shadow-[0_0_8px_rgba(0,240,255,0.4)]"
          />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-[18px] tracking-tight text-[#e2e2ea] font-bold truncate">
                SonicSwitch
              </span>
              <span className="hidden sm:inline-block font-mono text-[10px] text-[#dbfcff] bg-[#00f0ff]/15 border border-[#00f0ff]/30 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                {TAB_BADGE[activeTab]}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  effectiveBypass
                    ? 'bg-[#ffb4ab] shadow-[0_0_8px_#ffb4ab]'
                    : 'bg-[#00f0ff] animate-pulse shadow-[0_0_8px_#00f0ff]'
                }`}
              />
              <span
                className={`font-mono text-[10px] uppercase tracking-wider truncate ${
                  effectiveBypass ? 'text-[#ffb4ab]' : 'text-[#00dbe9]'
                }`}
              >
                {effectiveBypass
                  ? 'DSP BYPASSED (DIRECT)'
                  : activeTab === 'quick-tuner'
                    ? 'SYSTEM-WIDE DSP • DVC ACTIVE'
                    : 'DSP ACTIVE (0.8ms)'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={isPlayingAudio ? 'Stop Audio Audition' : 'Play Audio Audition'}
            className={`h-9 px-2.5 sm:px-3 rounded-full glass-button active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              isPlayingAudio
                ? 'border-[#00f982]/50 bg-[#00f982]/15 text-[#61ff97] shadow-[0_0_12px_rgba(0,249,130,0.3)]'
                : 'hover:border-[#00f0ff]/40 text-[#b9cacb] hover:text-[#e2e2ea]'
            }`}
          >
            <span
              className="material-symbols-outlined text-[18px]"
              style={{ fontVariationSettings: isPlayingAudio ? "'FILL' 1" : "'FILL' 0" }}
            >
              {isPlayingAudio ? 'stop_circle' : 'play_circle'}
            </span>
            <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-wider font-semibold">
              {isPlayingAudio ? 'STOP AUDIO' : 'AUDITION'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleBypass}
            aria-label="Toggle Master DSP Bypass"
            aria-pressed={masterBypass}
            className={`h-9 px-3 rounded-full glass-button active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              effectiveBypass
                ? 'bg-[#93000a]/70 border-[#ffb4ab]/50 text-[#ffdad6] shadow-[0_0_14px_rgba(255,180,171,0.35)]'
                : 'hover:border-cyan-400/40 text-[#e2e2ea]'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[18px] ${
                effectiveBypass
                  ? 'text-[#ffb4ab]'
                  : 'text-[#00f0ff] drop-shadow-[0_0_8px_rgba(0,240,255,0.8)]'
              }`}
            >
              power_settings_new
            </span>
            <span className="font-mono text-[11px] uppercase tracking-wider font-semibold">
              {effectiveBypass ? 'BYPASSED' : 'BYPASS'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPrivacy}
            aria-label="Zero Audio Capture & Privacy Guarantee"
            title="Zero Audio Capture & Local-First Trust"
            className="w-9 h-9 rounded-full glass-button flex items-center justify-center text-[#61ff97] hover:border-[#00f982]/40 cursor-pointer shrink-0 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">verified_user</span>
          </button>

          <button
            type="button"
            onClick={onNavigateProfile}
            aria-label="Open Saved Presets"
            className="p-0.5 rounded-full ring-1 ring-white/20 shadow-[0_0_12px_rgba(0,240,255,0.2)] cursor-pointer hover:ring-[#00f0ff]/60 transition-all shrink-0"
          >
            <ResilientImage
              src={USER_AVATAR_URL}
              alt="User Profile"
              fallbackIcon="person"
              className="w-8 h-8 rounded-full object-cover shrink-0"
            />
          </button>
        </div>
      </div>
    </header>
  );
};
