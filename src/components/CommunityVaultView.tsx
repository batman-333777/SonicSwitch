import React, { useMemo, useState } from 'react';
import { COMMUNITY_PRESETS } from '../data/audioData';
import { CommunityCategory, CommunityPreset, SavedPreset } from '../types/audio';
import { ResilientImage } from './ResilientImage';

interface CommunityVaultViewProps {
  vaultMode: 'community' | 'saved';
  activePresetTitle: string;
  activePresetSlug: string;
  activeCommunityPresetId: string | null;
  savedPresets: SavedPreset[];
  onSetVaultMode: (mode: 'community' | 'saved') => void;
  onApplyCommunityPreset: (preset: CommunityPreset) => void;
  onApplySavedPreset: (preset: SavedPreset) => void;
  onDeleteSavedPreset: (id: string) => void;
  onNotify: (msg: string) => void;
}

const CATEGORIES: { id: CommunityCategory; label: string; icon: string }[] = [
  { id: 'trending', label: 'Trending', icon: 'local_fire_department' },
  { id: 'gaming', label: 'Gaming', icon: 'sports_esports' },
  { id: 'audiophile', label: 'Audiophile', icon: 'headphones' },
  { id: 'cinema', label: 'Cinema', icon: 'movie' },
  { id: 'new', label: 'Newly Added', icon: 'auto_awesome' },
];

export const CommunityVaultView: React.FC<CommunityVaultViewProps> = ({
  vaultMode,
  activePresetTitle,
  activePresetSlug,
  activeCommunityPresetId,
  savedPresets,
  onSetVaultMode,
  onApplyCommunityPreset,
  onApplySavedPreset,
  onDeleteSavedPreset,
  onNotify,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CommunityCategory>('trending');
  const [sortBy, setSortBy] = useState<'popularity' | 'rating'>('popularity');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [syncingPresetId, setSyncingPresetId] = useState<string | null>(null);

  const shareDisplayUrl = `sonicswitch.app/?p=${activePresetSlug}`;
  const fullShareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?p=${encodeURIComponent(activePresetSlug)}`
      : `https://${shareDisplayUrl}`;

  const filteredPresets = useMemo(() => {
    const list = COMMUNITY_PRESETS.filter(
      (p) => selectedCategory === 'trending' || p.categories.includes(selectedCategory),
    );
    return [...list].sort((a, b) =>
      sortBy === 'popularity' ? b.importsCount - a.importsCount : b.rating - a.rating,
    );
  }, [selectedCategory, sortBy]);

  const handleCopyShareUrl = () => {
    navigator.clipboard?.writeText(fullShareUrl).catch(() => {});
    setCopiedUrl(true);
    onNotify('SonicSwitch Deep-Link copied to clipboard!');
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleSocialShare = (platform: 'discord' | 'reddit', presetTitle?: string, slug?: string) => {
    const title = presetTitle ?? activePresetTitle;
    const code = slug ?? activePresetSlug;
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?p=${encodeURIComponent(code)}`
        : `https://sonicswitch.app/?p=${code}`;
    if (platform === 'discord') {
      navigator.clipboard
        ?.writeText(`**[SonicSwitch DSP Tuning]** ${title}\nImport curve: ${url}`)
        .catch(() => {});
      onNotify('Discord-ready markdown copied to clipboard!');
    } else {
      navigator.clipboard?.writeText(`${title} EQ Curve - ${url}`).catch(() => {});
      onNotify('Reddit post URL copied to clipboard!');
    }
  };

  const handleApplyClick = (preset: CommunityPreset) => {
    setSyncingPresetId(preset.id);
    setTimeout(() => {
      setSyncingPresetId(null);
      onApplyCommunityPreset(preset);
    }, 350);
  };

  return (
    <div className="flex flex-col w-full gap-4">
      {/* Interactive Sub-Nav Header / Mode Switcher */}
      <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
        <div className="flex items-center gap-1 p-1 rounded-full glass-inner">
          <button
            type="button"
            onClick={() => onSetVaultMode('community')}
            className={`px-4 py-1.5 rounded-full font-mono text-[11px] transition-all cursor-pointer whitespace-nowrap ${
              vaultMode === 'community'
                ? 'bg-[#00f0ff] text-[#006970] font-bold shadow-[0_0_14px_rgba(0,240,255,0.35)]'
                : 'text-[#b9cacb] hover:text-[#e2e2ea]'
            }`}
          >
            COMMUNITY VAULT
          </button>
          <button
            type="button"
            onClick={() => onSetVaultMode('saved')}
            className={`px-3.5 py-1.5 rounded-full font-mono text-[11px] transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              vaultMode === 'saved'
                ? 'bg-[#9d05ff] text-[#f1daff] font-semibold shadow-[0_0_14px_rgba(157,5,255,0.4)]'
                : 'text-[#b9cacb] hover:text-[#e2e2ea]'
            }`}
          >
            <span>MY PRESETS</span>
            <span className="w-4 h-4 rounded-full bg-[#9d05ff] text-[#dfb7ff] text-[9px] flex items-center justify-center font-bold tabular-nums border border-[#dfb7ff]/30">
              {savedPresets.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-pill">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00e476] animate-pulse shadow-[0_0_6px_#00e476]" />
          <span className="font-mono text-[10px] text-[#daffdd] font-medium">
            LOCAL-FIRST SYNC READY
          </span>
        </div>
      </div>

      {/* Viral One-Click Share & Import Hero Card */}
      <section className="relative overflow-hidden rounded-xl glass-panel-cyan p-4 sm:p-5 shadow-2xl">
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#00f0ff]/20 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-[#9d05ff]/25 blur-2xl pointer-events-none" />
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-300/40 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="material-symbols-outlined text-[#00f0ff] text-[18px] drop-shadow-[0_0_8px_rgba(0,240,255,0.8)]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                bolt
              </span>
              <span className="font-mono text-[11px] text-[#dbfcff] font-bold uppercase tracking-wider">
                Active Sound Signature
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#00f0ff]/15 border border-[#00f0ff]/30 text-[#dbfcff] font-mono text-[10px] flex items-center gap-1.5 shadow-[0_0_10px_rgba(0,240,255,0.15)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00f0ff] animate-pulse" />
              MASTER STAGE
            </span>
          </div>

          <div>
            <h2 className="font-display text-[20px] text-[#e2e2ea] font-bold tracking-tight">
              {activePresetTitle}
            </h2>
            <p className="font-sans text-[13px] text-[#b9cacb] mt-0.5">
              Share Code: <span className="font-mono text-[#00dbe9]">{activePresetSlug}</span> •
              Zero-Capture Inline DSP
            </p>
          </div>

          <div className="mt-1 flex flex-col gap-2">
            <div className="flex items-center gap-2 glass-inner p-1.5 rounded-full border border-cyan-400/20">
              <span className="material-symbols-outlined text-[#00f0ff]/80 text-[16px] pl-2">
                link
              </span>
              <input
                aria-label="Shareable Preset URL"
                readOnly
                type="text"
                value={shareDisplayUrl}
                className="bg-transparent font-mono text-[11px] text-[#dbfcff] flex-1 min-w-0 outline-none select-all"
              />
              <button
                type="button"
                onClick={handleCopyShareUrl}
                className={`px-3.5 py-1.5 rounded-full font-mono text-[11px] font-bold active:scale-95 transition-all flex items-center gap-1 cursor-pointer ${
                  copiedUrl
                    ? 'bg-[#00f982] text-[#003919] shadow-[0_0_12px_rgba(0,249,130,0.5)]'
                    : 'bg-[#00f0ff] text-[#006970] shadow-[0_0_12px_rgba(0,240,255,0.4)] hover:brightness-110'
                }`}
              >
                <span className="material-symbols-outlined text-[13px]">
                  {copiedUrl ? 'check' : 'content_copy'}
                </span>
                <span>{copiedUrl ? 'COPIED!' : 'Copy URL'}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleSocialShare('discord')}
                className="flex items-center justify-center gap-1.5 py-2 px-1 rounded-full glass-pill hover:bg-white/10 active:scale-95 transition-all border border-white/10 hover:border-[#dfb7ff]/30 cursor-pointer"
              >
                <svg
                  className="w-4 h-4 fill-[#dfb7ff] drop-shadow-[0_0_6px_rgba(223,183,255,0.4)]"
                  viewBox="0 0 24 24"
                >
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                </svg>
                <span className="font-mono text-[11px] text-[#e2e2ea]">Discord</span>
              </button>

              <button
                type="button"
                onClick={() => handleSocialShare('reddit')}
                className="flex items-center justify-center gap-1.5 py-2 px-1 rounded-full glass-pill hover:bg-white/10 active:scale-95 transition-all border border-white/10 hover:border-[#ffb4ab]/30 cursor-pointer"
              >
                <svg
                  className="w-4 h-4 fill-[#ffb4ab] drop-shadow-[0_0_6px_rgba(255,180,171,0.4)]"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.703zM9.25 12C8.56 12 8 12.56 8 13.25c0 .688.56 1.25 1.25 1.25.688 0 1.25-.562 1.25-1.25 0-.69-.562-1.25-1.25-1.25zm5.5 0c-.688 0-1.25.56-1.25 1.25 0 .688.562 1.25 1.25 1.25.69 0 1.25-.562 1.25-1.25 0-.69-.56-1.25-1.25-1.25zm-5.465 3.99a.327.327 0 0 0-.231.095.327.327 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.197-2.512-.73a.326.326 0 0 0-.232-.095z" />
                </svg>
                <span className="font-mono text-[11px] text-[#e2e2ea]">Reddit</span>
              </button>

              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="flex items-center justify-center gap-1.5 py-2 px-1 rounded-full glass-pill hover:bg-white/10 active:scale-95 transition-all border border-white/10 hover:border-cyan-400/40 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[#00f0ff] text-[16px] drop-shadow-[0_0_6px_rgba(0,240,255,0.6)]">
                  qr_code_2
                </span>
                <span className="font-mono text-[11px] text-[#e2e2ea]">QR Code</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {vaultMode === 'community' ? (
        <>
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-[20px] text-[#e2e2ea] font-semibold tracking-tight">
                Community Presets
              </span>
              <button
                type="button"
                onClick={() => setSortBy((s) => (s === 'popularity' ? 'rating' : 'popularity'))}
                className="font-mono text-[10px] text-[#849495] hover:text-[#00f0ff] font-medium tracking-wider cursor-pointer"
              >
                SORT: {sortBy === 'popularity' ? 'POPULARITY' : 'TOP RATED'}
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full font-mono text-[11px] shrink-0 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#00f0ff] text-[#006970] font-bold shadow-[0_0_12px_rgba(0,240,255,0.35)]'
                        : 'glass-pill text-[#b9cacb] hover:text-[#e2e2ea] hover:bg-white/10 border border-white/10'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]">{cat.icon}</span>
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {filteredPresets.map((preset) => {
              const isApplied = activeCommunityPresetId === preset.id;
              const isSyncing = syncingPresetId === preset.id;

              const accentHex =
                preset.accent === 'cyan'
                  ? '#00f0ff'
                  : preset.accent === 'purple'
                    ? '#dfb7ff'
                    : preset.accent === 'emerald'
                      ? '#00e476'
                      : '#ffb4ab';

              const ringClass =
                preset.accent === 'cyan'
                  ? 'ring-[#00f0ff]/50'
                  : preset.accent === 'purple'
                    ? 'ring-[#dfb7ff]/50'
                    : preset.accent === 'emerald'
                      ? 'ring-[#00e476]/50'
                      : 'ring-[#ffb4ab]/50';

              const deviceBadgeClass =
                preset.accent === 'emerald'
                  ? 'bg-[#00f982]/20 text-[#61ff97] border-[#daffdd]/20'
                  : preset.accent === 'coral'
                    ? 'bg-[#93000a]/30 text-[#ffb4ab] border-[#ffb4ab]/30'
                    : 'bg-[#9d05ff]/30 text-[#f1daff] border-[#dfb7ff]/30';

              return (
                <article
                  key={preset.id}
                  className="rounded-xl glass-panel p-4 flex flex-col justify-between gap-3 hover:border-cyan-400/30 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ResilientImage
                        src={preset.avatarUrl}
                        alt={preset.creator}
                        fallbackIcon="person"
                        className={`w-10 h-10 rounded-full object-cover shrink-0 ring-1 ${ringClass}`}
                      />
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-sans text-[15px] text-[#e2e2ea] font-bold truncate">
                            {preset.title}
                          </span>
                          {preset.verified && (
                            <span
                              className="material-symbols-outlined text-[#00f0ff] text-[15px] shrink-0 drop-shadow-[0_0_4px_rgba(0,240,255,0.6)]"
                              title="Verified Creator"
                            >
                              verified
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[10px] text-[#849495]">
                          by {preset.creator} • {preset.timeAgo}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0">
                      <div className="flex items-center gap-0.5 text-[#dfb7ff]">
                        <span
                          className="material-symbols-outlined text-[13px] drop-shadow-[0_0_4px_rgba(223,183,255,0.6)]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          star
                        </span>
                        <span className="font-mono text-[11px] font-bold text-[#f1daff] tabular-nums">
                          {preset.rating.toFixed(1)}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-[#b9cacb] tabular-nums">
                        {preset.importsLabel}
                      </span>
                    </div>
                  </div>

                  <div className="relative w-full h-16 glass-inner rounded-lg p-1.5 overflow-hidden flex items-end border border-white/5">
                    <div className="absolute inset-0 flex justify-between px-4 opacity-15 pointer-events-none">
                      <div className="w-px h-full bg-[#849495]" />
                      <div className="w-px h-full bg-[#849495]" />
                      <div className="w-px h-full bg-[#849495]" />
                      <div className="w-px h-full bg-[#849495]" />
                    </div>
                    <div
                      className="absolute top-1/2 left-0 right-0 h-px"
                      style={{ backgroundColor: `${accentHex}33` }}
                    />
                    <svg
                      className="w-full h-full"
                      preserveAspectRatio="none"
                      viewBox="0 0 300 60"
                      style={{ filter: `drop-shadow(0 0 8px ${accentHex}80)` }}
                    >
                      <defs>
                        <linearGradient id={`grad-${preset.id}`} x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor={accentHex} stopOpacity="0.45" />
                          <stop offset="100%" stopColor={accentHex} stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path
                        d={`${preset.svgPath} L 300,60 L 0,60 Z`}
                        fill={`url(#grad-${preset.id})`}
                      />
                      <path d={preset.svgPath} fill="none" stroke={accentHex} strokeWidth="2.2" />
                      <circle
                        cx={preset.peakPoint.x}
                        cy={preset.peakPoint.y}
                        fill={accentHex}
                        r="3.5"
                      />
                    </svg>
                    <div
                      className="absolute bottom-1 right-2 flex items-center gap-1 font-mono text-[10px]"
                      style={{ color: accentHex }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: accentHex, boxShadow: `0 0 4px ${accentHex}` }}
                      />
                      <span>{preset.highlightLabel}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {preset.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-full glass-pill text-[#e2e2ea] text-[10px] font-mono border border-white/10"
                      >
                        {tag}
                      </span>
                    ))}
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${deviceBadgeClass}`}
                    >
                      {preset.deviceTag}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1.5 gap-2 border-t border-white/5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Share ${preset.title} to Discord`}
                        onClick={() => handleSocialShare('discord', preset.title, preset.slug)}
                        className="w-8 h-8 rounded-full glass-pill hover:bg-white/10 flex items-center justify-center text-[#b9cacb] hover:text-[#dfb7ff] transition-all border border-white/10 cursor-pointer"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        aria-label={`Share ${preset.title} to Reddit`}
                        onClick={() => handleSocialShare('reddit', preset.title, preset.slug)}
                        className="w-8 h-8 rounded-full glass-pill hover:bg-white/10 flex items-center justify-center text-[#b9cacb] hover:text-[#ffb4ab] transition-all border border-white/10 cursor-pointer"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.703zM9.25 12C8.56 12 8 12.56 8 13.25c0 .688.56 1.25 1.25 1.25.688 0 1.25-.562 1.25-1.25 0-.69-.562-1.25-1.25-1.25zm5.5 0c-.688 0-1.25.56-1.25 1.25 0 .688.562 1.25 1.25 1.25.69 0 1.25-.562 1.25-1.25 0-.69-.56-1.25-1.25-1.25zm-5.465 3.99a.327.327 0 0 0-.231.095.327.327 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.197-2.512-.73a.326.326 0 0 0-.232-.095z" />
                        </svg>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleApplyClick(preset)}
                      className={`px-4 py-1.5 rounded-full font-mono text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-all cursor-pointer ${
                        isApplied
                          ? 'bg-[#00f982] text-[#006d35] shadow-[0_0_14px_rgba(0,249,130,0.4)]'
                          : preset.id === 'apex-footsteps-v3'
                            ? 'bg-[#00f0ff] text-[#006970] shadow-[0_0_12px_rgba(0,240,255,0.4)] hover:brightness-110'
                            : 'glass-pill hover:bg-white/15 text-[#e2e2ea] border border-white/10'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-[15px] ${
                          isSyncing ? 'animate-spin' : ''
                        }`}
                        style={{ fontVariationSettings: isApplied ? "'FILL' 1" : "'FILL' 0" }}
                      >
                        {isSyncing
                          ? 'refresh'
                          : isApplied
                            ? 'check'
                            : preset.id === 'apex-footsteps-v3'
                              ? 'flash_on'
                              : 'download'}
                      </span>
                      <span>
                        {isSyncing ? 'Syncing...' : isApplied ? 'Active' : 'Apply Now'}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        /* My Saved Presets View */
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display text-[20px] text-[#e2e2ea] font-semibold tracking-tight">
              My Saved Presets
            </span>
            <span className="font-mono text-[10px] text-[#dfb7ff]">
              ON-DEVICE REPOSITORY
            </span>
          </div>

          {savedPresets.length === 0 ? (
            <div className="glass-panel rounded-xl p-8 text-center flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-[30px] text-[#849495]">
                bookmark_border
              </span>
              <p className="text-sm text-[#b9cacb]">
                No custom presets saved yet. Save a curve from Pro EQ!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {savedPresets.map((sp) => (
                <div
                  key={sp.id}
                  className="rounded-xl glass-panel p-4 flex flex-col justify-between gap-3 hover:border-[#dfb7ff]/35 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-[16px] font-bold text-[#e2e2ea] truncate">
                        {sp.name}
                      </h3>
                      <p className="font-mono text-[10px] text-[#849495]">
                        {sp.device_display_name} • {sp.activity_mode.toUpperCase()} • {sp.share_slug}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${sp.name}`}
                      onClick={() => onDeleteSavedPreset(sp.id)}
                      className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[#849495] hover:text-[#ffb4ab] cursor-pointer shrink-0"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>

                  <div className="h-10 glass-inner rounded-lg px-2 py-1 flex items-center justify-between gap-1">
                    {sp.bands_10.map((g, i) => {
                      const pct = Math.max(15, Math.min(100, ((g + 12) / 24) * 100));
                      return (
                        <div key={i} className="flex-1 h-full flex items-end justify-center">
                          <div
                            className={`w-full rounded-t-sm ${
                              g >= 0 ? 'bg-[#00f0ff]/80' : 'bg-[#dfb7ff]/70'
                            }`}
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-white/5">
                    <span className="font-mono text-[10px] text-[#b9cacb]">
                      {sp.hpf_enabled ? 'HPF 80Hz ON' : 'Full-Range'} • Preamp{' '}
                      {sp.preamp_db.toFixed(1)} dB
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplySavedPreset(sp)}
                      className="px-3.5 py-1.5 rounded-full bg-[#9d05ff]/30 hover:bg-[#9d05ff]/50 border border-[#dfb7ff]/40 text-[#f1daff] font-mono text-[11px] font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                    >
                      <span className="material-symbols-outlined text-[14px]">flash_on</span>
                      Load Curve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* QR Code Modal Popup */}
      {qrOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/80 backdrop-blur-xl"
          onClick={() => setQrOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
        >
          <div
            className="relative w-full max-w-xs rounded-xl glass-panel-cyan p-5 shadow-2xl flex flex-col items-center text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close QR Modal"
              onClick={() => setQrOpen(false)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[#b9cacb] hover:text-[#e2e2ea] hover:bg-white/10 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>

            <span className="font-mono text-[10px] text-[#00f0ff] uppercase tracking-widest mb-1">
              Instant Pro Beam
            </span>
            <h3 id="qr-modal-title" className="font-display text-[20px] text-[#e2e2ea] font-bold">
              Scan to Load Tuning
            </h3>
            <p className="font-sans text-[13px] text-[#b9cacb] mt-1 mb-4">
              Direct DSP injection for iOS, Android, and Steam Deck
            </p>

            <div className="relative p-4 rounded-lg glass-inner flex items-center justify-center shadow-inner border border-cyan-400/30">
              <span className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-[#00f0ff]" />
              <span className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-[#00f0ff]" />
              <span className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-[#00f0ff]" />
              <span className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-[#00f0ff]" />
              <div className="w-48 h-48 bg-[#282a30]/80 rounded p-2 flex flex-col justify-between">
                <svg className="w-full h-full text-[#dbfcff]" fill="currentColor" viewBox="0 0 100 100">
                  <rect fill="none" height="28" rx="2" stroke="currentColor" strokeWidth="4" width="28" x="5" y="5" />
                  <rect height="16" rx="1" width="16" x="11" y="11" />
                  <rect fill="none" height="28" rx="2" stroke="currentColor" strokeWidth="4" width="28" x="67" y="5" />
                  <rect height="16" rx="1" width="16" x="73" y="11" />
                  <rect fill="none" height="28" rx="2" stroke="currentColor" strokeWidth="4" width="28" x="5" y="67" />
                  <rect height="16" rx="1" width="16" x="11" y="73" />
                  <rect height="8" width="8" x="38" y="8" />
                  <rect height="4" width="8" x="50" y="8" />
                  <rect height="12" width="4" x="38" y="20" />
                  <rect height="6" width="12" x="46" y="24" />
                  <rect height="6" width="14" x="8" y="38" />
                  <rect height="12" width="6" x="26" y="38" />
                  <rect fill="#00f0ff" height="24" opacity="0.3" width="28" x="36" y="38" />
                  <circle cx="50" cy="50" fill="#00f0ff" r="7" />
                  <rect height="10" width="10" x="68" y="38" />
                  <rect height="18" width="10" x="82" y="42" />
                  <rect height="8" width="8" x="38" y="68" />
                  <rect height="6" width="14" x="50" y="72" />
                  <rect height="8" width="20" x="38" y="80" />
                  <rect height="12" width="12" x="68" y="68" />
                  <rect height="18" width="8" x="84" y="74" />
                </svg>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-1.5 text-[#00e476] font-mono text-[10px]">
              <span className="w-2 h-2 rounded-full bg-[#00e476] animate-pulse shadow-[0_0_6px_#00e476]" />
              READY TO BROADCAST ({activePresetSlug})
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
