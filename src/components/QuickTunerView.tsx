import React, { useEffect, useRef, useState } from 'react';
import { FREQ_BANDS, TUNER_PRESET_PODS } from '../data/audioData';
import { HardwareProfile, TunerPresetPod } from '../types/audio';

interface QuickTunerViewProps {
  activeDevice: HardwareProfile;
  isSmartMapped: boolean;
  activePodId: string | null;
  subBassDb: number;
  clarityDb: number;
  spatialWidthPct: number;
  bands: number[];
  masterGainDb: number;
  abBypassHold: boolean;
  masterBypass: boolean;
  spectrumBars: number[];
  isPlayingAudio: boolean;
  onSelectPod: (pod: TunerPresetPod) => void;
  onChangeSubBass: (db: number) => void;
  onChangeClarity: (db: number) => void;
  onChangeSpatialWidth: (pct: number) => void;
  onChangeBand: (index: number, gainDb: number) => void;
  onChangeMasterGain: (db: number) => void;
  onAbHoldChange: (holding: boolean) => void;
  onToggleAudio: () => void;
  onOpenFullProEq: () => void;
}

interface RotaryDialProps {
  label: string;
  subLabel: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  color: string;
  textColor: string;
  dotColor: string;
  defaultValue: number;
  formatValue: (v: number) => string;
  onChange: (v: number) => void;
}

const RotaryDial: React.FC<RotaryDialProps> = ({
  label,
  subLabel,
  value,
  min,
  max,
  step = 0.5,
  unit,
  color,
  textColor,
  dotColor,
  defaultValue,
  formatValue,
  onChange,
}) => {
  const dragState = useRef<{ startY: number; startVal: number } | null>(null);
  const norm = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const arcSpan = 210;
  const dashOffset = arcSpan * (1 - norm);

  const angleRad = norm * Math.PI * 1.65;
  const cx = 50 + 39 * Math.cos(angleRad);
  const cy = 50 + 39 * Math.sin(angleRad);

  const clampStep = (raw: number) => {
    const stepped = Math.round(raw / step) * step;
    return Math.max(min, Math.min(max, Number(stepped.toFixed(1))));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = { startY: e.clientY, startVal: value };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current) return;
    const dy = dragState.current.startY - e.clientY;
    const range = max - min;
    const delta = (dy / 110) * range;
    onChange(clampStep(dragState.current.startVal + delta));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragState.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(clampStep(value + step));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(clampStep(value - step));
    }
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        role="slider"
        tabIndex={0}
        aria-label={`${label} ${subLabel}`}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => onChange(defaultValue)}
        onKeyDown={handleKeyDown}
        title="Drag vertically or use arrow keys to adjust. Double-click to reset."
        className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center group cursor-ns-resize touch-none select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00f0ff] rounded-full"
      >
        <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            fill="none"
            r="46"
            stroke="rgba(255,255,255,0.18)"
            strokeDasharray="1.5 6.5"
            strokeWidth="2.5"
          />
          <circle
            cx="50"
            cy="50"
            fill="none"
            r="39"
            stroke="#1d2025"
            strokeDasharray="210"
            strokeDashoffset="0"
            strokeLinecap="round"
            strokeWidth="7"
          />
          <circle
            cx="50"
            cy="50"
            fill="none"
            r="39"
            stroke={color}
            strokeDasharray="210"
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            strokeWidth="7"
            style={{ filter: `drop-shadow(0 0 8px ${color}99)` }}
          />
          <circle
            cx={cx}
            cy={cy}
            fill={dotColor}
            r="3.5"
            style={{ filter: `drop-shadow(0 0 6px ${color})` }}
          />
        </svg>

        <div className="absolute inset-3.5 rounded-full bg-gradient-to-b from-white/15 via-[#191c21]/90 to-[#0c0e13]/95 backdrop-blur-md border border-white/20 flex flex-col items-center justify-center shadow-[inset_0_1px_2px_rgba(255,255,255,0.28),0_4px_14px_rgba(0,0,0,0.75)] group-active:scale-95 transition-transform">
          <div
            className="w-1.5 h-1.5 rounded-full mb-1"
            style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
          />
          <span
            className={`font-mono text-[13px] sm:text-[14px] font-bold tracking-tight tabular-nums ${textColor}`}
            style={{ textShadow: `0 0 8px ${color}66` }}
          >
            {formatValue(value)}
          </span>
          <span className="font-mono text-[10px] text-[#b9cacb]">{unit}</span>
        </div>
      </div>

      <div className="text-center">
        <span className="font-mono text-[12px] text-[#e2e2ea] font-semibold block">{label}</span>
        <span className="font-mono text-[10px] text-[#b9cacb] block">{subLabel}</span>
      </div>
    </div>
  );
};

export const QuickTunerView: React.FC<QuickTunerViewProps> = ({
  activeDevice,
  isSmartMapped,
  activePodId,
  subBassDb,
  clarityDb,
  spatialWidthPct,
  bands,
  masterGainDb,
  abBypassHold,
  masterBypass,
  spectrumBars,
  isPlayingAudio,
  onSelectPod,
  onChangeSubBass,
  onChangeClarity,
  onChangeSpatialWidth,
  onChangeBand,
  onChangeMasterGain,
  onAbHoldChange,
  onToggleAudio,
  onOpenFullProEq,
}) => {
  const sliderTrackRef = useRef<HTMLDivElement>(null);
  const draggingFaderIdx = useRef<number | null>(null);
  const [draggingSlider, setDraggingSlider] = useState(false);
  const [proDrawerOpen, setProDrawerOpen] = useState(false);

  const effectiveBypass = masterBypass || abBypassHold;

  const dbToPct = (db: number): number => {
    if (db >= 0) return 78 + (db / 6) * 22;
    return ((db + 60) / 60) * 78;
  };

  const pctToDb = (pct: number): number => {
    const clamped = Math.max(0, Math.min(100, pct));
    const raw = clamped >= 78 ? ((clamped - 78) / 22) * 6 : (clamped / 78) * 60 - 60;
    if (Math.abs(raw) < 0.7) return 0;
    return Math.round(raw * 2) / 2;
  };

  const updateMasterFromClientX = (clientX: number) => {
    if (!sliderTrackRef.current) return;
    const rect = sliderTrackRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    onChangeMasterGain(pctToDb(pct));
  };

  useEffect(() => {
    if (!draggingSlider) return;
    const handleMove = (e: PointerEvent) => updateMasterFromClientX(e.clientX);
    const handleUp = () => setDraggingSlider(false);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [draggingSlider]);

  const updateDrawerFader = (idx: number, clientY: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const gain = (0.5 - ratio) * 24;
    const stepped = Math.round(gain * 2) / 2;
    onChangeBand(idx, Math.max(-12, Math.min(12, stepped)));
  };

  const masterPct = dbToPct(masterGainDb);

  const subY = Math.max(8, Math.min(68, 40 - subBassDb * 2.5));
  const clarityY = Math.max(8, Math.min(68, 40 - clarityDb * 2.8));
  const widthY = Math.max(10, Math.min(65, 45 - (spatialWidthPct / 100) * 28));
  const curveD = `M 0,${Math.min(70, subY + 12)} Q 35,${subY} 70,${subY} T 150,${clarityY} T 215,${widthY} T 300,${Math.min(70, widthY + 18)}`;
  const areaD = `${curveD} L 300,80 L 0,80 Z`;

  return (
    <div className="flex flex-col w-full gap-4 select-none">
      {/* Connected Device & Master DSP Guardrails */}
      <section className="flex flex-col gap-2 bg-[#191c23]/60 backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)] p-4 rounded-xl relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent pointer-events-none" />
        <div className="absolute -right-8 -top-8 w-36 h-36 bg-[#00f0ff]/15 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -left-8 -bottom-8 w-32 h-32 bg-[#9d05ff]/20 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center justify-between gap-2 relative z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(0,0,0,0.4)]">
              <span
                className="material-symbols-outlined text-[#00f0ff] text-[22px] drop-shadow-[0_0_8px_rgba(0,240,255,0.7)]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                {activeDevice.category === 'speaker' ? 'speaker' : 'headphones'}
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 truncate">
                <span className="font-display text-[18px] sm:text-[20px] text-[#e2e2ea] font-semibold truncate tracking-tight">
                  {activeDevice.name}
                </span>
                <span className="w-2 h-2 rounded-full bg-[#00e476] shadow-[0_0_8px_#00e476] shrink-0" />
              </div>
              <span className="font-mono text-[10px] sm:text-[11px] text-[#b9cacb] uppercase tracking-wider truncate">
                {activeDevice.shortSpec}
                {isSmartMapped ? ' • SMART MEMORY' : ''}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 backdrop-blur-md px-2.5 py-1 rounded-full shrink-0 shadow-sm">
            <span
              className="material-symbols-outlined text-[#00e476] text-[15px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              {activeDevice.batteryPct !== null ? 'battery_charging_90' : 'usb'}
            </span>
            <span className="font-mono text-[12px] text-[#e2e2ea] font-semibold tabular-nums">
              {activeDevice.batteryPct !== null ? `${activeDevice.batteryPct}%` : 'WIRED'}
            </span>
          </div>
        </div>

        {/* Micro Telemetry Guardrail Strip */}
        <div className="mt-1 flex items-center justify-between text-[#b9cacb] font-mono text-[10px] sm:text-[11px] bg-black/40 backdrop-blur-md border border-white/5 px-3 py-1.5 rounded-lg relative z-10">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[#00f0ff] text-[14px] drop-shadow-[0_0_4px_rgba(0,240,255,0.6)]">
              bolt
            </span>
            <span>
              DSP: <strong className="text-[#dbfcff] font-mono tabular-nums">0.9ms</strong> LATENCY
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                effectiveBypass
                  ? 'bg-[#ffb4ab] shadow-[0_0_6px_#ffb4ab]'
                  : 'bg-[#00e476] animate-pulse shadow-[0_0_6px_#00e476]'
              }`}
            />
            <span>
              LIMITER:{' '}
              <strong className={effectiveBypass ? 'text-[#ffb4ab]' : 'text-[#00e476]'}>
                {effectiveBypass ? 'BYPASSED' : 'SAFE (-0.2dB)'}
              </strong>
            </span>
          </div>
        </div>
      </section>

      {/* Activity Modes Carousel */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[#00f0ff] text-[18px] drop-shadow-[0_0_6px_rgba(0,240,255,0.5)]">
              graphic_eq
            </span>
            <span className="font-mono text-[11px] text-[#b9cacb] uppercase tracking-widest font-semibold">
              Activity Modes
            </span>
          </div>
          <span className="font-mono text-[10px] text-[#00dbe9] tracking-wider">HARMAN ADAPT</span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1 -mx-4 px-4 lg:mx-0 lg:px-0 lg:grid lg:grid-cols-5 no-scrollbar snap-x snap-mandatory">
          {TUNER_PRESET_PODS.map((pod) => {
            const isActive = activePodId === pod.id;
            const accentIconColor =
              pod.accent === 'cyan'
                ? 'text-[#00f0ff]'
                : pod.accent === 'purple'
                  ? 'text-[#dfb7ff]'
                  : pod.accent === 'blue'
                    ? 'text-[#00dbe9]'
                    : pod.accent === 'emerald'
                      ? 'text-[#00e476]'
                      : 'text-[#b9cacb]';

            return (
              <button
                key={pod.id}
                type="button"
                onClick={() => onSelectPod(pod)}
                className={`snap-start shrink-0 w-60 lg:w-auto text-left p-3.5 rounded-xl backdrop-blur-xl flex flex-col justify-between gap-2.5 relative overflow-hidden cursor-pointer transition-all active:scale-[0.98] ${
                  isActive
                    ? 'bg-[#191c23]/80 border border-cyan-400/45 shadow-[0_8px_32px_rgba(0,240,255,0.16)]'
                    : 'bg-[#191c23]/60 border border-white/10 hover:border-cyan-400/35 hover:bg-[#191c23]/75 shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
                }`}
              >
                {isActive && (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-br from-[#00f0ff]/20 via-transparent to-[#9d05ff]/15 pointer-events-none" />
                    <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-300 to-transparent pointer-events-none" />
                  </>
                )}
                {!isActive && (
                  <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />
                )}

                <div className="flex items-start justify-between relative z-10 w-full">
                  <div
                    className={`w-8 h-8 rounded-xl backdrop-blur-md flex items-center justify-center ${
                      isActive
                        ? 'bg-[#00f0ff]/20 border border-[#00f0ff]/40 text-[#00f0ff] shadow-[0_0_16px_rgba(0,240,255,0.4)]'
                        : `bg-white/5 border border-white/10 ${accentIconColor}`
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">{pod.icon}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full font-mono text-[9px] uppercase tracking-wider whitespace-nowrap ${
                      isActive
                        ? 'bg-[#00f0ff] text-[#00363a] font-bold shadow-[0_0_12px_rgba(0,240,255,0.6)]'
                        : 'bg-white/10 border border-white/10 text-[#b9cacb]'
                    }`}
                  >
                    {isActive ? 'Active' : pod.badge}
                  </span>
                </div>

                <div className="relative z-10">
                  <div className="font-display text-[15px] text-white font-bold leading-tight">
                    {pod.name}
                  </div>
                  <div className="font-sans text-[12px] text-[#b9cacb] mt-0.5 leading-snug line-clamp-2">
                    {pod.description}
                  </div>
                </div>

                <div
                  className={`flex items-center justify-between pt-1 relative z-10 font-mono text-[9px] w-full gap-1 ${
                    isActive ? 'text-[#dbfcff]' : 'text-[#849495]'
                  }`}
                >
                  <span className="truncate">{pod.metaLeft}</span>
                  <span className="shrink-0">{pod.metaRight}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Desktop 2-column split for Macro Dials + Master Gain Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Tactile 3-Knob Tone Controls Matrix */}
        <section className="lg:col-span-7 bg-[#191c23]/65 backdrop-blur-xl border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.55)] p-4 rounded-xl flex flex-col gap-4 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent pointer-events-none" />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00f0ff] shadow-[0_0_8px_#00f0ff]" />
              <span className="font-display text-[18px] text-[#e2e2ea] font-semibold tracking-tight">
                Sonic Macro Dials
              </span>
            </div>
            <div className="flex items-center gap-1 bg-white/5 border border-white/10 backdrop-blur-md px-2.5 py-0.5 rounded-full">
              <span className="font-mono text-[10px] text-[#f1daff] tracking-wider">
                ANALOG SLEW
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 items-center py-1">
            <RotaryDial
              label="Bass"
              subLabel="80–120Hz Shelf"
              value={subBassDb}
              min={-9}
              max={9}
              step={0.5}
              unit="dB"
              color="#00f0ff"
              textColor="text-[#dbfcff]"
              dotColor="#dbfcff"
              defaultValue={0}
              formatValue={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`}
              onChange={onChangeSubBass}
            />
            <RotaryDial
              label="Clarity"
              subLabel="2.5–4kHz Peak"
              value={clarityDb}
              min={-8}
              max={8}
              step={0.5}
              unit="dB"
              color="#dfb7ff"
              textColor="text-[#dfb7ff]"
              dotColor="#f1daff"
              defaultValue={0}
              formatValue={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`}
              onChange={onChangeClarity}
            />
            <RotaryDial
              label="Spatial"
              subLabel="Width & Air 10k+"
              value={spatialWidthPct}
              min={0}
              max={100}
              step={5}
              unit="%"
              color="#00e476"
              textColor="text-[#00e476]"
              dotColor="#daffdd"
              defaultValue={50}
              formatValue={(v) => `${Math.round(v)}`}
              onChange={onChangeSpatialWidth}
            />
          </div>

          {/* Real-time DSP Spectrogram & Waveform Visualizer */}
          <div className="w-full bg-[#0c0e13]/80 backdrop-blur-md border border-white/10 rounded-xl p-3 flex flex-col gap-2 relative overflow-hidden shadow-inner">
            <div className="flex items-center justify-between font-mono text-[10px] text-[#b9cacb] px-1">
              <span className="tracking-wider">FFT SPECTRUM ANALYSIS</span>
              <button
                type="button"
                onClick={onToggleAudio}
                className="text-[#00f0ff] flex items-center gap-1.5 font-semibold tracking-wider drop-shadow-[0_0_6px_rgba(0,240,255,0.6)] cursor-pointer hover:underline"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isPlayingAudio ? 'bg-[#00f982] animate-ping' : 'bg-[#00f0ff] animate-pulse'
                  }`}
                />
                {isPlayingAudio ? 'LIVE WEB AUDIO' : 'REALTIME RTA'}
              </button>
            </div>

            <div className="h-24 w-full relative flex items-end justify-between px-1 gap-1">
              {spectrumBars.slice(0, 14).map((heightPct, idx) => (
                <div
                  key={idx}
                  className="w-full bg-gradient-to-t from-cyan-500/80 via-cyan-400 to-purple-500 rounded-t-sm transition-all duration-150 shadow-[0_0_8px_rgba(0,240,255,0.3)]"
                  style={{ height: `${effectiveBypass ? Math.max(15, heightPct * 0.6) : heightPct}%` }}
                />
              ))}

              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                preserveAspectRatio="none"
                viewBox="0 0 300 80"
              >
                <defs>
                  <linearGradient id="qtEqGlow" x1="0%" x2="100%" y1="0%" y2="0%">
                    <stop offset="0%" stopColor="#00f0ff" stopOpacity="1" />
                    <stop offset="50%" stopColor="#dfb7ff" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#00e476" stopOpacity="1" />
                  </linearGradient>
                  <linearGradient id="qtEqFill" x1="0%" x2="0%" y1="0%" y2="100%">
                    <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#00f0ff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={areaD} fill="url(#qtEqFill)" />
                <path
                  d={curveD}
                  fill="none"
                  stroke={effectiveBypass ? '#849495' : 'url(#qtEqGlow)'}
                  strokeWidth="2.5"
                  strokeDasharray={effectiveBypass ? '4 4' : undefined}
                />
                <circle
                  cx="70"
                  cy={subY}
                  fill="#00f0ff"
                  r="4.5"
                  style={{ filter: 'drop-shadow(0 0 6px #00f0ff)' }}
                />
                <circle
                  cx="150"
                  cy={clarityY}
                  fill="#dfb7ff"
                  r="4.5"
                  style={{ filter: 'drop-shadow(0 0 6px #dfb7ff)' }}
                />
                <circle
                  cx="215"
                  cy={widthY}
                  fill="#00e476"
                  r="4.5"
                  style={{ filter: 'drop-shadow(0 0 6px #00e476)' }}
                />
              </svg>
            </div>

            <div className="flex justify-between items-center px-1 font-mono text-[10px] text-[#b9cacb]">
              <span>32Hz</span>
              <span>250Hz</span>
              <span>1kHz</span>
              <span>4kHz</span>
              <span>16kHz</span>
            </div>
          </div>
        </section>

        {/* Master Gain Fader & Instantaneous A/B Compare Rail */}
        <section className="lg:col-span-5 flex flex-col justify-between gap-4 bg-[#191c23]/65 backdrop-blur-xl border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.55)] p-4 rounded-xl relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent pointer-events-none" />

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[#00f0ff] text-[20px] drop-shadow-[0_0_6px_rgba(0,240,255,0.6)]">
                  volume_up
                </span>
                <span className="font-display text-[18px] text-[#e2e2ea] font-semibold">
                  Master Level
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeMasterGain(0)}
                  className="font-mono text-[10px] text-[#00e476] bg-white/5 border border-white/10 backdrop-blur-md px-2 py-0.5 rounded-full hover:border-[#00e476]/40 cursor-pointer"
                  title="Snap to 0.0 dB unity detent"
                >
                  0.0 dB DETENT
                </button>
                <span className="font-mono text-[14px] text-[#dbfcff] font-bold tabular-nums drop-shadow-[0_0_6px_rgba(0,240,255,0.4)]">
                  {masterGainDb >= 0 ? '+' : ''}
                  {masterGainDb.toFixed(1)} dB
                </span>
              </div>
            </div>

            <div
              ref={sliderTrackRef}
              role="slider"
              tabIndex={0}
              aria-label="Master Gain Level"
              aria-valuemin={-60}
              aria-valuemax={6}
              aria-valuenow={masterGainDb}
              onPointerDown={(e) => {
                setDraggingSlider(true);
                updateMasterFromClientX(e.clientX);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  onChangeMasterGain(Math.min(6, masterGainDb + 0.5));
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  onChangeMasterGain(Math.max(-60, masterGainDb - 0.5));
                }
              }}
              className="relative w-full h-11 flex items-center px-1 cursor-pointer touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00f0ff] rounded-full"
            >
              <div className="w-full h-3 bg-[#0c0e13]/90 border border-white/5 rounded-full relative overflow-hidden shadow-inner">
                <div
                  className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-cyan-500/60 to-cyan-400 rounded-l-full shadow-[0_0_10px_rgba(0,240,255,0.5)]"
                  style={{ width: `${masterPct}%` }}
                />
                <div className="absolute left-[78%] top-0 bottom-0 w-0.5 bg-[#00e476]/80" />
              </div>

              <div
                className="absolute -translate-x-1/2 w-8 h-8 rounded-full bg-gradient-to-b from-white/20 to-[#191c21] border border-white/25 backdrop-blur-md shadow-[0_2px_14px_rgba(0,0,0,0.9),0_0_12px_rgba(0,240,255,0.4)] flex items-center justify-center pointer-events-none"
                style={{ left: `${masterPct}%` }}
              >
                <div className="w-2 h-4 rounded-full bg-[#00f0ff] shadow-[0_0_8px_#00f0ff]" />
              </div>
            </div>

            <div className="flex justify-between font-mono text-[10px] text-[#b9cacb] px-1">
              <span>-60 dB</span>
              <span className="text-[#00e476]">0 dB (UNITY)</span>
              <span>+6 dB</span>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onPointerDown={() => onAbHoldChange(true)}
              onPointerUp={() => onAbHoldChange(false)}
              onPointerLeave={() => onAbHoldChange(false)}
              onPointerCancel={() => onAbHoldChange(false)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') onAbHoldChange(true);
              }}
              onKeyUp={() => onAbHoldChange(false)}
              className={`w-full h-16 rounded-xl border backdrop-blur-md flex items-center justify-center gap-3 shadow-[0_4px_20px_rgba(0,0,0,0.4)] transition-all select-none touch-none cursor-pointer ${
                abBypassHold
                  ? 'bg-[#93000a] text-[#ffdad6] border-[#ffb4ab]/50 shadow-[0_0_24px_rgba(255,180,171,0.35)] scale-[0.98]'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 hover:border-cyan-400/40 active:scale-[0.98]'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[24px] ${
                  abBypassHold
                    ? 'text-[#ffdad6]'
                    : 'text-[#00f0ff] drop-shadow-[0_0_8px_rgba(0,240,255,0.6)]'
                }`}
              >
                compare_arrows
              </span>
              <div className="flex flex-col items-start text-left">
                <span
                  className={`font-display text-[16px] font-bold tracking-tight ${
                    abBypassHold ? 'text-[#ffdad6]' : 'text-[#e2e2ea]'
                  }`}
                >
                  {abBypassHold ? 'BYPASSED: UNPROCESSED SOUND' : 'HOLD FOR STOCK AUDIO'}
                </span>
                <span
                  className={`font-mono text-[10px] ${
                    abBypassHold ? 'text-[#ffdad6]/90' : 'text-[#b9cacb]'
                  }`}
                >
                  {abBypassHold
                    ? 'Hardware Driver Direct (Harman Disabled)'
                    : 'Instant A/B DSP Bypass Check'}
                </span>
              </div>
            </button>
          </div>
        </section>
      </div>

      {/* Collapsible 10-Band Pro Drawer (03_FUNCTIONAL_REQUIREMENTS_SCOPE.md) */}
      <section className="w-full glass-panel rounded-xl overflow-hidden transition-all">
        <button
          type="button"
          onClick={() => setProDrawerOpen((prev) => !prev)}
          aria-expanded={proDrawerOpen}
          className="w-full px-4 py-3 flex items-center justify-between gap-2 hover:bg-white/[0.03] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#dfb7ff] text-[18px]">equalizer</span>
            <span className="font-display text-[15px] font-semibold text-[#e2e2ea]">
              10-Band Pro Drawer
            </span>
            <span className="font-mono text-[10px] text-[#849495]">32Hz – 16kHz ISO</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-[#00dbe9]">
              {proDrawerOpen ? 'Hide' : 'Expand'}
            </span>
            <span
              className={`material-symbols-outlined text-[18px] text-[#b9cacb] transition-transform ${
                proDrawerOpen ? 'rotate-180' : ''
              }`}
            >
              expand_more
            </span>
          </div>
        </button>

        {proDrawerOpen && (
          <div className="px-4 pb-4 pt-1 border-t border-white/5 flex flex-col gap-3">
            <div className="flex items-end justify-between gap-1 overflow-x-auto no-scrollbar py-2">
              {FREQ_BANDS.map((band, idx) => {
                const gain = bands[idx] ?? 0;
                const topPct = 50 - (gain / 12) * 42;
                return (
                  <div key={band.id} className="flex flex-col items-center gap-1.5 min-w-[30px] flex-1">
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        gain > 0.2
                          ? 'text-[#00f0ff]'
                          : gain < -0.2
                            ? 'text-[#ffb4ab]'
                            : 'text-[#849495]'
                      }`}
                    >
                      {gain >= 0 ? '+' : ''}
                      {gain.toFixed(1)}
                    </span>
                    <div
                      role="slider"
                      tabIndex={0}
                      aria-label={`Drawer ${band.label}Hz`}
                      aria-valuemin={-12}
                      aria-valuemax={12}
                      aria-valuenow={gain}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        draggingFaderIdx.current = idx;
                        updateDrawerFader(idx, e.clientY, e.currentTarget);
                      }}
                      onPointerMove={(e) => {
                        if (draggingFaderIdx.current === idx) {
                          updateDrawerFader(idx, e.clientY, e.currentTarget);
                        }
                      }}
                      onPointerUp={(e) => {
                        if (draggingFaderIdx.current === idx) {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                          draggingFaderIdx.current = null;
                        }
                      }}
                      onDoubleClick={() => onChangeBand(idx, 0)}
                      className="relative h-28 w-5 bg-[#090b10]/85 rounded-full flex items-center justify-center border border-white/10 cursor-ns-resize touch-none"
                    >
                      <div className="absolute w-full h-0.5 bg-[#00f0ff]/25 top-1/2 -translate-y-1/2" />
                      <div
                        style={{ top: `${topPct}%` }}
                        className={`absolute -translate-y-1/2 w-3.5 h-5 rounded-full pointer-events-none ${
                          gain > 0.2
                            ? 'bg-[#00f0ff]/40 border border-[#00f0ff]'
                            : gain < -0.2
                              ? 'bg-[#93000a]/60 border border-[#ffb4ab]'
                              : 'bg-[#282a30] border border-white/20'
                        }`}
                      />
                    </div>
                    <span className="font-mono text-[9px] text-[#b9cacb]">{band.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-[#849495]">
                Synced in real time with Macro Tone Dials
              </span>
              <button
                type="button"
                onClick={onOpenFullProEq}
                className="font-mono text-[10px] text-[#00f0ff] hover:underline flex items-center gap-1 cursor-pointer"
              >
                Open Full Pro Studio EQ
                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
