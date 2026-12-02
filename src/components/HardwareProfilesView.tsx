import React, { useMemo, useState } from 'react';
import { COMPENSATION_CURVES, HARDWARE_PROFILES } from '../data/audioData';
import { CompensationCurveId, DemoTrackId, DeviceMapping, HardwareProfile } from '../types/audio';
import { ResilientImage } from './ResilientImage';

interface HardwareProfilesViewProps {
  activeDevice: HardwareProfile;
  deviceMappings: Record<string, DeviceMapping>;
  auditionMode: 'factory' | 'calibrated';
  activeDemoTrack: DemoTrackId;
  isPlayingAudio: boolean;
  activeCurveId: CompensationCurveId;
  correctionIntensity: number;
  onSelectDevice: (device: HardwareProfile) => void;
  onSetAuditionMode: (mode: 'factory' | 'calibrated') => void;
  onSelectDemoTrack: (track: DemoTrackId) => void;
  onToggleAudio: () => void;
  onSelectCurve: (curveId: CompensationCurveId) => void;
  onChangeIntensity: (val: number) => void;
  onOpenProEq: () => void;
  onNotify: (msg: string) => void;
}

const BRAND_CHIPS: { id: string; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'sony', label: 'Sony' },
  { id: 'sennheiser', label: 'Sennheiser' },
  { id: 'apple', label: 'Apple' },
  { id: 'bose', label: 'Bose' },
  { id: 'audiotechnica', label: 'Audio-Technica' },
  { id: 'iems', label: 'IEMs' },
  { id: 'speakers', label: 'Speakers' },
];

const DEMO_TRACKS: { id: DemoTrackId; label: string; icon: string }[] = [
  { id: 'deep-synth', label: 'Deep Synth Bass', icon: 'music_note' },
  { id: 'orchestral', label: 'Orchestral Dynamic', icon: 'piano' },
  { id: 'fps-tactical', label: 'FPS Gunfire & Steps', icon: 'sports_esports' },
];

export const HardwareProfilesView: React.FC<HardwareProfilesViewProps> = ({
  activeDevice,
  deviceMappings,
  auditionMode,
  activeDemoTrack,
  isPlayingAudio,
  activeCurveId,
  correctionIntensity,
  onSelectDevice,
  onSetAuditionMode,
  onSelectDemoTrack,
  onToggleAudio,
  onSelectCurve,
  onChangeIntensity,
  onOpenProEq,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [syncingDb, setSyncingDb] = useState(false);

  const activeCurve =
    COMPENSATION_CURVES.find((c) => c.id === activeCurveId) ?? COMPENSATION_CURVES[0];

  const filteredDevices = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return HARDWARE_PROFILES.filter((item) => {
      const matchesBrand = brandFilter === 'all' || item.brand === brandFilter;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesBrand && matchesQuery;
    });
  }, [searchQuery, brandFilter]);

  const handleSyncDb = () => {
    setSyncingDb(true);
    setTimeout(() => {
      setSyncingDb(false);
      onNotify('AutoEq catalog synced: 4,128 headphone & speaker targets verified');
    }, 650);
  };

  const { rawPath, compPath, compFillPath, node1, node2 } = useMemo(() => {
    const xs = [0, 50, 100, 160, 215, 265, 320];
    const intensityScale = correctionIntensity / 100;
    const rawPts = activeDevice.rawDeviationCurve;
    const compPts = activeDevice.compensatedCurve.map((y, idx) => {
      const rawY = rawPts[idx] ?? 40;
      const bias =
        activeCurveId === 'custom-studio'
          ? -3
          : activeCurveId === 'free-field'
            ? 2
            : activeCurveId === 'rtings'
              ? -1
              : 0;
      return Math.max(12, Math.min(68, rawY + (y + bias - rawY) * intensityScale));
    });

    const buildSmoothPath = (pts: number[]) => {
      let d = `M${xs[0]},${pts[0]}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const cx = (xs[i] + xs[i + 1]) / 2;
        d += ` Q${cx},${pts[i]} ${xs[i + 1]},${pts[i + 1]}`;
      }
      return d;
    };

    const rawD = buildSmoothPath(rawPts);
    const compD = buildSmoothPath(compPts);
    return {
      rawPath: rawD,
      compPath: compD,
      compFillPath: `${compD} L320,80 L0,80 Z`,
      node1: { x: xs[2], y: compPts[2] },
      node2: { x: xs[4], y: compPts[4] },
    };
  }, [activeDevice, activeCurveId, correctionIntensity]);

  return (
    <div className="flex flex-col w-full gap-5">
      {/* Active Connected Gear Card */}
      <section className="relative w-full rounded-2xl glass-panel-cyan p-4 sm:p-5 shadow-2xl overflow-hidden">
        <div className="absolute -right-8 -top-8 w-48 h-48 rounded-full bg-[#00f0ff]/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-8 -bottom-8 w-40 h-40 rounded-full bg-[#9d05ff]/30 blur-2xl pointer-events-none" />

        <div className="flex items-start justify-between gap-3 relative z-10">
          <div className="flex gap-3 items-center min-w-0">
            <div className="relative w-14 h-14 rounded-xl bg-[#282a30]/60 backdrop-blur-md border border-white/15 flex items-center justify-center shrink-0 shadow-inner">
              <ResilientImage
                src={activeDevice.imageUrl}
                alt={activeDevice.name}
                fallbackIcon={activeDevice.category === 'speaker' ? 'speaker' : 'headphones'}
                fallbackClassName="text-[#00f0ff] text-[24px]"
                className="w-12 h-12 rounded-lg object-cover"
              />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#1d2025] flex items-center justify-center shadow ring-1 ring-[#61ff97]/40">
                <span className="w-2 h-2 rounded-full bg-[#61ff97] shadow-[0_0_8px_#61ff97]" />
              </div>
            </div>

            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display text-[19px] font-semibold text-[#e2e2ea] truncate">
                  {activeDevice.name}
                </span>
                <span className="font-mono text-[10px] text-[#61ff97] bg-[#00f982]/20 border border-[#61ff97]/30 px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold shadow-[0_0_10px_rgba(97,255,151,0.2)]">
                  PAIRED
                </span>
              </div>
              <span className="font-sans text-[13px] text-[#b9cacb] truncate">
                {activeDevice.connection}
              </span>
              <span className="font-mono text-[10px] text-[#849495] truncate">
                Endpoint ID: {activeDevice.deviceFingerprint}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenProEq}
            aria-label="Open Parametric EQ for Device"
            title="Fine-tune in Pro Studio EQ"
            className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[#b9cacb] hover:text-[#dbfcff] hover:border-cyan-500/40 transition-all active:scale-95 shrink-0 backdrop-blur-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">tune</span>
          </button>
        </div>

        {/* Telemetry Strip */}
        <div className="grid grid-cols-3 gap-2 mt-4 relative z-10">
          <div className="glass-sub rounded-xl p-2 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-[10px] text-[#849495]">STREAM</span>
            <span className="font-mono text-[12px] text-[#00f0ff] font-semibold tabular-nums drop-shadow-[0_0_8px_rgba(0,240,255,0.5)]">
              {activeDevice.streamSpec}
            </span>
          </div>
          <div className="glass-sub rounded-xl p-2 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-[10px] text-[#849495]">MATCHING</span>
            <span className="font-mono text-[12px] text-[#61ff97] font-semibold tabular-nums drop-shadow-[0_0_8px_rgba(97,255,151,0.5)]">
              {activeDevice.impedance}
            </span>
          </div>
          <div className="glass-sub rounded-xl p-2 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-[10px] text-[#849495]">CALIBRATION</span>
            <span className="font-mono text-[12px] text-[#dfb7ff] font-semibold drop-shadow-[0_0_8px_rgba(223,183,255,0.5)]">
              {activeCurve.shortLabel}
            </span>
          </div>
        </div>

        {/* Deviation Delta Curve Visualizer */}
        <div className="mt-4 rounded-xl bg-[#0c0e13]/80 border border-white/5 p-3 relative overflow-hidden backdrop-blur-md">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00f0ff] shadow-[0_0_6px_#00f0ff]" />
              <span className="font-mono text-[10px] text-[#dbfcff] uppercase">
                AutoEq Target Deviation (Δ dB)
              </span>
            </div>
            <span className="font-mono text-[10px] text-[#849495] tabular-nums">
              {activeDevice.filterCount} Parametric Filters
            </span>
          </div>

          <div className="w-full h-20 relative flex items-center">
            <svg className="w-full h-full" fill="none" preserveAspectRatio="none" viewBox="0 0 320 80">
              <defs>
                <linearGradient id="hwEqGlow" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#00f0ff" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="hwCompLine" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#61ff97" />
                  <stop offset="50%" stopColor="#00f0ff" />
                  <stop offset="100%" stopColor="#dfb7ff" />
                </linearGradient>
                <filter height="140%" id="hwNeonGlow" width="140%" x="-20%" y="-20%">
                  <feGaussianBlur result="blur" stdDeviation="2" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <line
                stroke="#3b494b"
                strokeDasharray="2 3"
                strokeWidth="1"
                x1="0"
                x2="320"
                y1="40"
                y2="40"
              />
              <path d={rawPath} fill="none" stroke="#3b494b" strokeLinecap="round" strokeWidth="1.5" />
              <path d={compFillPath} fill="url(#hwEqGlow)" />
              <path
                d={compPath}
                fill="none"
                filter="url(#hwNeonGlow)"
                stroke="url(#hwCompLine)"
                strokeLinecap="round"
                strokeWidth="2.5"
              />
              <circle
                cx={node1.x}
                cy={node1.y}
                fill="#00f0ff"
                r="4.5"
                stroke="#111319"
                strokeWidth="2"
                style={{ filter: 'drop-shadow(0 0 6px #00f0ff)' }}
              />
              <circle
                cx={node2.x}
                cy={node2.y}
                fill="#dfb7ff"
                r="4.5"
                stroke="#111319"
                strokeWidth="2"
                style={{ filter: 'drop-shadow(0 0 6px #dfb7ff)' }}
              />
            </svg>
          </div>

          <div className="flex justify-between font-mono text-[10px] text-[#849495] mt-1 px-1">
            <span>20 Hz</span>
            <span>250 Hz</span>
            <span>1 kHz</span>
            <span>4 kHz</span>
            <span>16 kHz</span>
          </div>
        </div>
      </section>

      {/* Desktop 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sound Difference A/B Preview */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl glass-panel p-4 shadow-xl">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-[#00f0ff] drop-shadow-[0_0_8px_rgba(0,240,255,0.6)]">
                  headphones
                </span>
                <span className="font-display text-[18px] font-semibold text-[#e2e2ea]">
                  Hear the Difference
                </span>
              </div>
              <button
                type="button"
                onClick={onToggleAudio}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full cursor-pointer transition-all ${
                  isPlayingAudio
                    ? 'bg-[#00f982]/15 border border-[#00f982]/40 text-[#61ff97]'
                    : 'bg-[#00f0ff]/10 border border-[#00f0ff]/25 text-[#dbfcff] hover:bg-[#00f0ff]/20'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isPlayingAudio ? 'bg-[#00f982] animate-ping' : 'bg-[#00f0ff]'
                  }`}
                />
                <span className="font-mono text-[10px] uppercase">
                  {isPlayingAudio ? 'Stop Audition' : 'Direct Audition'}
                </span>
              </button>
            </div>

            <p className="font-sans text-[13px] text-[#b9cacb]">
              Switch dynamically between factory tuning and calibrated AutoEq target.
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 bg-[#0c0e13]/80 border border-white/5 rounded-full relative backdrop-blur-md">
            <button
              type="button"
              onClick={() => onSetAuditionMode('factory')}
              className={`py-2.5 rounded-full flex items-center justify-center gap-1.5 transition-all font-mono text-[11px] cursor-pointer ${
                auditionMode === 'factory'
                  ? 'bg-white/10 border border-white/15 text-[#e2e2ea] shadow font-bold'
                  : 'text-[#849495] hover:text-[#e2e2ea]'
              }`}
            >
              <span
                className="material-symbols-outlined text-[16px]"
                style={{ fontVariationSettings: auditionMode === 'factory' ? "'FILL' 1" : "'FILL' 0" }}
              >
                {auditionMode === 'factory' ? 'check_circle' : 'radio_button_unchecked'}
              </span>
              FACTORY TUNING
            </button>

            <button
              type="button"
              onClick={() => onSetAuditionMode('calibrated')}
              className={`py-2.5 rounded-full flex items-center justify-center gap-1.5 transition-all font-mono text-[11px] cursor-pointer ${
                auditionMode === 'calibrated'
                  ? 'bg-[#00f0ff] text-[#002022] shadow-[0_0_18px_rgba(0,240,255,0.5)] font-bold'
                  : 'text-[#849495] hover:text-[#e2e2ea]'
              }`}
            >
              <span
                className="material-symbols-outlined text-[16px]"
                style={{
                  fontVariationSettings: auditionMode === 'calibrated' ? "'FILL' 1" : "'FILL' 0",
                }}
              >
                graphic_eq
              </span>
              CALIBRATED TARGET
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1 no-scrollbar">
            {DEMO_TRACKS.map((track) => {
              const isSelected = activeDemoTrack === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectDemoTrack(track.id)}
                  className={`px-3 py-1.5 rounded-full font-mono text-[10px] shrink-0 flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#00f0ff]/15 border border-[#00f0ff]/40 text-[#dbfcff] shadow-[0_0_12px_rgba(0,240,255,0.2)]'
                      : 'bg-white/5 border border-white/10 text-[#b9cacb] hover:text-[#e2e2ea] hover:border-white/20'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">{track.icon}</span>
                  {track.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Compensation Engine */}
        <section className="flex flex-col gap-3 rounded-2xl glass-panel p-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="font-display text-[18px] font-semibold text-[#e2e2ea]">
                Compensation Engine
              </span>
              <span className="font-sans text-[13px] text-[#b9cacb]">
                Target acoustic profile weighting
              </span>
            </div>
            <div className="px-2.5 py-1 rounded-full bg-[#00f0ff]/15 border border-[#00f0ff]/30 text-[#00f0ff] font-mono text-[11px] font-bold shadow-[0_0_12px_rgba(0,240,255,0.2)]">
              AutoEq v3.4
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-mono text-[10px] text-[#849495] uppercase tracking-wider">
              Acoustic Reference Curve
            </span>
            <div className="grid grid-cols-2 gap-2">
              {COMPENSATION_CURVES.map((curve) => {
                const isSelected = activeCurveId === curve.id;
                return (
                  <button
                    key={curve.id}
                    type="button"
                    onClick={() => onSelectCurve(curve.id)}
                    className={`p-2.5 rounded-xl flex flex-col items-start gap-1 text-left active:scale-95 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#00f0ff]/15 border border-[#00f0ff]/40 text-[#dbfcff] shadow-[0_0_14px_rgba(0,240,255,0.18)]'
                        : 'bg-white/5 border border-white/10 text-[#e2e2ea] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-mono text-[12px] font-bold">{curve.name}</span>
                      <span
                        className={`material-symbols-outlined text-[16px] ${
                          isSelected
                            ? 'text-[#00f0ff] drop-shadow-[0_0_6px_rgba(0,240,255,0.7)]'
                            : curve.tint === 'purple'
                              ? 'text-[#dfb7ff]'
                              : 'text-[#849495]'
                        }`}
                      >
                        {curve.icon}
                      </span>
                    </div>
                    <span className="font-sans text-[12px] text-[#b9cacb]">{curve.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 glass-sub rounded-xl p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[#61ff97] drop-shadow-[0_0_6px_rgba(97,255,151,0.6)]">
                  electric_bolt
                </span>
                <span className="font-sans text-[14px] text-[#e2e2ea] font-medium">
                  Correction Intensity
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#61ff97] bg-[#00f982]/20 border border-[#61ff97]/30 px-2 py-0.5 rounded-full font-bold tabular-nums shadow-[0_0_10px_rgba(97,255,151,0.25)]">
                {correctionIntensity}%
              </span>
            </div>

            <div className="relative py-2 flex items-center">
              <input
                type="range"
                min={0}
                max={100}
                value={correctionIntensity}
                onChange={(e) => onChangeIntensity(Number(e.target.value))}
                aria-label="Correction Intensity Percentage"
                className="w-full h-2 bg-[#0c0e13]/80 rounded-full appearance-none cursor-pointer sonic-slider shadow-inner"
              />
            </div>

            <div className="flex items-center justify-between font-mono text-[10px] text-[#849495]">
              <span>0% (Raw Audio)</span>
              <span className="hidden sm:inline text-[#61ff97] font-semibold">
                Recommended: Natural Bass Extension
              </span>
              <span>100% (Strict)</span>
            </div>
          </div>
        </section>
      </div>

      {/* Search & Auto-Match Database */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-display text-[19px] font-semibold text-[#e2e2ea]">
              Auto-Match Database
            </span>
            <span className="font-mono text-[10px] bg-white/5 border border-white/10 text-[#dbfcff] px-2.5 py-0.5 rounded-full tabular-nums">
              4,128 profiles
            </span>
          </div>
          <button
            type="button"
            onClick={handleSyncDb}
            className="font-mono text-[11px] text-[#dbfcff] flex items-center gap-1 hover:underline drop-shadow-[0_0_6px_rgba(0,240,255,0.4)] cursor-pointer"
          >
            <span className={`material-symbols-outlined text-[16px] ${syncingDb ? 'animate-spin' : ''}`}>
              sync
            </span>
            {syncingDb ? 'Syncing...' : 'Sync'}
          </button>
        </div>

        <div className="relative w-full">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#849495] text-[18px] pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search headphone, speaker, brand, or IEM..."
            aria-label="Search headphone, speaker, brand, or IEM"
            className="w-full h-11 pl-11 pr-10 rounded-full bg-white/5 border border-white/10 text-[#e2e2ea] placeholder:text-[#849495] text-[14px] backdrop-blur-md focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-[#00f0ff] shadow-inner transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear Search"
              onClick={() => setSearchQuery('')}
              className="material-symbols-outlined absolute right-3.5 top-1/2 -translate-y-1/2 text-[#849495] text-[18px] hover:text-[#e2e2ea] cursor-pointer"
            >
              close
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {BRAND_CHIPS.map((chip) => {
            const isSelected = brandFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setBrandFilter(chip.id)}
                className={`px-3 py-1.5 rounded-full font-mono text-[11px] shrink-0 transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#00f0ff] text-[#002022] font-semibold shadow-[0_0_12px_rgba(0,240,255,0.4)]'
                    : 'bg-white/5 border border-white/10 text-[#b9cacb] hover:text-[#e2e2ea] hover:border-white/20'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {filteredDevices.length === 0 ? (
          <div className="glass-panel rounded-xl p-6 text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[28px] text-[#849495]">
              headphones_off
            </span>
            <p className="text-sm text-[#b9cacb]">No audio endpoints match your filter.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setBrandFilter('all');
              }}
              className="px-3 py-1.5 rounded-full bg-white/10 text-xs font-mono text-[#00f0ff] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredDevices.map((device) => {
              const isActive = activeDevice.id === device.id;
              const hasSavedMapping = Boolean(deviceMappings[device.deviceFingerprint]);
              return (
                <div
                  key={device.id}
                  onClick={() => onSelectDevice(device)}
                  className={`flex items-center justify-between p-3 rounded-xl transition-all cursor-pointer ${
                    isActive
                      ? 'glass-panel-cyan shadow-lg'
                      : 'glass-panel hover:border-cyan-500/35 shadow-md'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#0c0e13]/80 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                      {device.imageUrl ? (
                        <ResilientImage
                          src={device.imageUrl}
                          alt={device.name}
                          fallbackIcon={device.category === 'speaker' ? 'speaker' : 'headphones'}
                          fallbackClassName={isActive ? 'text-[#00f0ff]' : 'text-[#849495]'}
                          className="w-8 h-8 object-cover rounded"
                        />
                      ) : (
                        <span
                          className={`material-symbols-outlined text-[20px] ${
                            isActive ? 'text-[#00f0ff]' : 'text-[#849495]'
                          }`}
                        >
                          {device.category === 'speaker' ? 'speaker' : 'headphones'}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-sans text-[14px] font-semibold text-[#e2e2ea] truncate">
                          {device.name}
                        </span>
                        {isActive && (
                          <span className="font-mono text-[9px] text-[#00f0ff] bg-[#00f0ff]/20 border border-[#00f0ff]/30 px-1.5 py-0.5 rounded-full uppercase">
                            Active
                          </span>
                        )}
                        {hasSavedMapping && !isActive && (
                          <span className="font-mono text-[9px] text-[#dfb7ff] bg-[#9d05ff]/25 border border-[#dfb7ff]/30 px-1.5 py-0.5 rounded-full uppercase">
                            Remembered
                          </span>
                        )}
                      </div>
                      <span className="font-sans text-[12px] text-[#b9cacb] truncate">
                        {device.subtitle}
                      </span>
                    </div>
                  </div>

                  {isActive ? (
                    <span
                      className="material-symbols-outlined text-[#00f0ff] text-[22px] shrink-0 drop-shadow-[0_0_8px_rgba(0,240,255,0.7)]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      check_circle
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDevice(device);
                      }}
                      className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[#e2e2ea] hover:text-[#00f0ff] hover:border-cyan-500/40 font-mono text-[10px] font-semibold shrink-0 active:scale-95 transition-all cursor-pointer"
                    >
                      APPLY
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
