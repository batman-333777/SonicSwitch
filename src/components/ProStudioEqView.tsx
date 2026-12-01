import React, { useMemo, useRef, useState } from 'react';
import { FREQ_BANDS, PRO_EQ_QUICK_PROFILES, Q_MODE_CONFIG } from '../data/audioData';
import { CompensationCurveId, EqMode, HardwareProfile, QMode } from '../types/audio';

interface ProStudioEqViewProps {
  bands: number[];
  eqMode: EqMode;
  qMode: QMode;
  hpfEnabled: boolean;
  autoGainMakeup: boolean;
  activeQuickProfileId: string | null;
  activeDevice: HardwareProfile;
  activeCurveName: string;
  activeCurveId: CompensationCurveId;
  masterBypass: boolean;
  spectrumBars: number[];
  livePeakDb: number;
  liveGrDb: number;
  onChangeBand: (index: number, gainDb: number) => void;
  onSelectQuickProfile: (profileId: string) => void;
  onChangeEqMode: (mode: EqMode) => void;
  onCycleQMode: () => void;
  onToggleHpf: () => void;
  onToggleAutoGain: () => void;
  onResetFlat: () => void;
  onOpenSaveModal: () => void;
  onExportApo: () => void;
  onRecalibrate: () => void;
}

const SPLINE_NODE_INDICES = [1, 3, 4, 7, 8]; // 64Hz, 250Hz, 500Hz, 4kHz, 8kHz

export const ProStudioEqView: React.FC<ProStudioEqViewProps> = ({
  bands,
  eqMode,
  qMode,
  hpfEnabled,
  autoGainMakeup,
  activeQuickProfileId,
  activeDevice,
  activeCurveName,
  masterBypass,
  spectrumBars,
  livePeakDb,
  liveGrDb,
  onChangeBand,
  onSelectQuickProfile,
  onChangeEqMode,
  onCycleQMode,
  onToggleHpf,
  onToggleAutoGain,
  onResetFlat,
  onOpenSaveModal,
  onExportApo,
  onRecalibrate,
}) => {
  const [selectedBandIdx, setSelectedBandIdx] = useState<number>(8); // Default 8k highlighted like Stitch
  const deckRef = useRef<HTMLDivElement>(null);
  const draggingNodeIdx = useRef<number | null>(null);
  const draggingFaderIdx = useRef<number | null>(null);

  const qConfig = Q_MODE_CONFIG[qMode];

  const gainToSvgY = (gainDb: number): number => {
    // +12 dB -> y=16, 0 dB -> y=88, -12 dB -> y=160 inside 500x176 viewBox
    const clamped = Math.max(-12, Math.min(12, gainDb));
    return 88 - (clamped / 12) * 72;
  };

  const clientYToGain = (clientY: number, rect: DOMRect): number => {
    const ratio = (clientY - rect.top) / rect.height;
    const clamped = Math.max(0.05, Math.min(0.95, ratio));
    const norm = (0.5 - clamped) / 0.42; // maps ~0.08..0.92 to +12..-12
    const raw = Math.max(-12, Math.min(12, norm * 12));
    return Math.round(raw * 2) / 2;
  };

  // Compute smooth SVG cubic bezier spline across all 10 bands
  const { splinePath, fillPath, postDspPath, nodeCoords } = useMemo(() => {
    const W = 500;
    const H = 176;
    const points = bands.map((g, i) => ({
      x: ((i + 0.5) / bands.length) * W,
      y: gainToSvgY(g),
    }));

    const buildSmooth = (pts: { x: number; y: number }[]) => {
      if (pts.length === 0) return '';
      let d = `M 0,${pts[0].y}`;
      d += ` C ${pts[0].x * 0.4},${pts[0].y} ${pts[0].x * 0.6},${pts[0].y} ${pts[0].x},${pts[0].y}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const midX = (p0.x + p1.x) / 2;
        d += ` C ${midX},${p0.y} ${midX},${p1.y} ${p1.x},${p1.y}`;
      }
      const last = pts[pts.length - 1];
      d += ` C ${last.x + 15},${last.y} ${W - 10},${last.y} ${W},${last.y}`;
      return d;
    };

    const targetD = buildSmooth(points);
    const areaD = `${targetD} L ${W},${H} L 0,${H} Z`;

    // Post-DSP curve reflects HPF roll-off at 32Hz/64Hz + Auto-Gain offset
    const avgBoost = bands.reduce((acc, g) => acc + g, 0) / bands.length;
    const makeupOffset = autoGainMakeup ? -avgBoost * 0.35 : 0;
    const postPoints = bands.map((g, i) => {
      let postG = g + makeupOffset;
      if (hpfEnabled && i === 0) postG -= 6.5;
      if (hpfEnabled && i === 1) postG -= 2.2;
      return {
        x: ((i + 0.5) / bands.length) * W,
        y: gainToSvgY(postG),
      };
    });
    const postD = buildSmooth(postPoints);

    return {
      splinePath: targetD,
      fillPath: areaD,
      postDspPath: postD,
      nodeCoords: points,
    };
  }, [bands, hpfEnabled, autoGainMakeup]);

  const handleNodePointerDown = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingNodeIdx.current = idx;
    setSelectedBandIdx(idx);
  };

  const handleNodePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingNodeIdx.current === null || !deckRef.current) return;
    const rect = deckRef.current.getBoundingClientRect();
    const newGain = clientYToGain(e.clientY, rect);
    onChangeBand(draggingNodeIdx.current, newGain);
  };

  const handleNodePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingNodeIdx.current !== null) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      draggingNodeIdx.current = null;
    }
  };

  const updateFaderFromPointer = (idx: number, clientY: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    const ratio = (clientY - rect.top) / rect.height;
    const clamped = Math.max(0, Math.min(1, ratio));
    const gain = (0.5 - clamped) * 24;
    const stepped = Math.round(gain * 2) / 2;
    onChangeBand(idx, Math.max(-12, Math.min(12, stepped)));
  };

  const avgBoostDb = bands.reduce((acc, v) => acc + v, 0) / bands.length;
  const preampOffset = autoGainMakeup ? Math.max(-6, Math.min(3, -avgBoostDb * 0.45)) : 0;
  const meterWidthPct = masterBypass
    ? 52
    : Math.max(25, Math.min(96, Math.round(74 + (livePeakDb + 12) * 1.4)));

  return (
    <div className="flex flex-col w-full gap-4">
      {/* Top Telemetry & Acoustic Profile Strip */}
      <div className="w-full flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
          {PRO_EQ_QUICK_PROFILES.map((prof) => {
            const isActive = activeQuickProfileId === prof.id;
            return (
              <button
                key={prof.id}
                type="button"
                onClick={() => onSelectQuickProfile(prof.id)}
                className={`px-3.5 py-1.5 rounded-full font-mono text-[11px] uppercase tracking-wider flex items-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-95 ${
                  isActive
                    ? 'bg-[#9d05ff]/25 border border-[#dfb7ff]/40 text-[#7df4ff] shadow-[0_0_16px_rgba(157,5,255,0.35)] backdrop-blur-md'
                    : 'glass-button text-[#b9cacb] hover:text-[#e2e2ea]'
                }`}
              >
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00f0ff] animate-ping shadow-[0_0_8px_#00f0ff]" />
                )}
                {prof.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 glass-button px-2.5 py-1 rounded-full shrink-0 border border-[#00f0ff]/20">
          <span
            className="material-symbols-outlined text-[#00f0ff] text-[14px] drop-shadow-[0_0_6px_#00f0ff]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            graphic_eq
          </span>
          <span className="font-mono text-[10px] text-[#00dbe9] font-bold tracking-wider">
            32-BIT FLOAT
          </span>
        </div>
      </div>

      {/* Frosted Glass Spectrum Analyzer & Interactive Parametric Spline Curve Deck */}
      <section className="w-full glass-panel-cyan rounded-xl p-3 sm:p-4 relative overflow-hidden flex flex-col gap-2">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#00f0ff]/40 to-transparent" />

        {/* Graph Header Telemetry */}
        <div className="flex items-center justify-between text-[#b9cacb] z-10 px-1 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] tracking-widest text-[#00f0ff] drop-shadow-[0_0_6px_rgba(0,240,255,0.5)] font-bold">
              FFT ANALYZER
            </span>
            <span className="text-xs text-[#3b494b]">•</span>
            <span className="font-mono text-[10px] text-[#00e476] tabular-nums drop-shadow-[0_0_6px_rgba(0,249,130,0.4)]">
              LIVE PEAK: {livePeakDb.toFixed(1)} dB
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px]">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-[#00f0ff] shadow-[0_0_6px_#00f0ff]" />
              TARGET
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-[#dfb7ff] shadow-[0_0_6px_#dfb7ff]" />
              POST-DSP
            </span>
          </div>
        </div>

        {/* Interactive Spline Canvas */}
        <div
          ref={deckRef}
          className="relative w-full h-44 sm:h-52 rounded-md bg-[#0a0d14]/75 border border-white/5 overflow-hidden select-none touch-none"
        >
          {/* Decibel Grid Lines */}
          <div className="absolute inset-0 flex flex-col justify-between py-2 px-3 pointer-events-none opacity-35">
            <div className="flex justify-between items-center text-[#e2e2ea] text-[9px] font-mono">
              <span>+12 dB</span>
              <span className="w-full mx-2 h-px bg-white/10" />
              <span>+12</span>
            </div>
            <div className="flex justify-between items-center text-[#e2e2ea] text-[9px] font-mono">
              <span>+6 dB</span>
              <span className="w-full mx-2 h-px bg-white/10" />
              <span>+6</span>
            </div>
            <div className="flex justify-between items-center text-[#00dbe9] text-[9px] font-mono opacity-90">
              <span className="text-[#00f0ff] drop-shadow-[0_0_4px_#00f0ff] shrink-0">
                0 dB [DETENT]
              </span>
              <span className="w-full mx-2 h-px bg-[#00f0ff]/40 shadow-[0_0_4px_#00f0ff]" />
              <span>0</span>
            </div>
            <div className="flex justify-between items-center text-[#e2e2ea] text-[9px] font-mono">
              <span>-6 dB</span>
              <span className="w-full mx-2 h-px bg-white/10" />
              <span>-6</span>
            </div>
            <div className="flex justify-between items-center text-[#e2e2ea] text-[9px] font-mono">
              <span>-12 dB</span>
              <span className="w-full mx-2 h-px bg-white/10" />
              <span>-12</span>
            </div>
          </div>

          {/* Real-Time FFT Spectral Bars */}
          <div className="absolute inset-x-0 bottom-0 h-36 flex items-end justify-between px-4 gap-1 opacity-50 pointer-events-none">
            {spectrumBars.slice(0, 14).map((barPct, idx) => (
              <div
                key={idx}
                className="w-2 sm:w-3 rounded-t bg-gradient-to-t from-[#9d05ff] via-purple-500 to-[#00f0ff] shadow-[0_0_6px_rgba(0,240,255,0.4)] transition-all duration-150"
                style={{ height: `${barPct}%` }}
              />
            ))}
          </div>

          {/* SVG EQ Spline & Area Shading */}
          <svg
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
            preserveAspectRatio="none"
            viewBox="0 0 500 176"
          >
            <defs>
              <linearGradient id="studioEqGlow" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.38" />
                <stop offset="45%" stopColor="#9d05ff" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#00f0ff" stopOpacity="0" />
              </linearGradient>
              <filter height="140%" id="studioNeonCurveGlow" width="140%" x="-20%" y="-20%">
                <feGaussianBlur result="blur" stdDeviation="3" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <path d={fillPath} fill="url(#studioEqGlow)" />
            <path
              d={postDspPath}
              fill="none"
              stroke="#dfb7ff"
              strokeOpacity="0.55"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
            <path
              d={splinePath}
              fill="none"
              filter="url(#studioNeonCurveGlow)"
              opacity={masterBypass ? 0.25 : 0.45}
              stroke="#00f0ff"
              strokeLinecap="round"
              strokeWidth="5"
            />
            <path
              d={splinePath}
              fill="none"
              stroke={masterBypass ? '#849495' : '#dbfcff'}
              strokeLinecap="round"
              strokeWidth="2.5"
            />
          </svg>

          {/* Interactive Draggable Frequency Touch Nodes */}
          <div className="absolute inset-0">
            {SPLINE_NODE_INDICES.map((bandIdx) => {
              const pt = nodeCoords[bandIdx];
              const leftPct = (pt.x / 500) * 100;
              const topPct = (pt.y / 176) * 100;
              const isSelected = selectedBandIdx === bandIdx;

              return (
                <div
                  key={bandIdx}
                  role="slider"
                  tabIndex={0}
                  aria-label={`Band ${FREQ_BANDS[bandIdx].label} Hz gain`}
                  aria-valuemin={-12}
                  aria-valuemax={12}
                  aria-valuenow={bands[bandIdx]}
                  onPointerDown={(e) => handleNodePointerDown(bandIdx, e)}
                  onPointerMove={handleNodePointerMove}
                  onPointerUp={handleNodePointerUp}
                  onPointerCancel={handleNodePointerUp}
                  onDoubleClick={() => onChangeBand(bandIdx, 0)}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  title={`Drag vertically to adjust ${FREQ_BANDS[bandIdx].label}Hz (${bands[bandIdx] >= 0 ? '+' : ''}${bands[bandIdx].toFixed(1)} dB)`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center cursor-ns-resize transition-transform hover:scale-110 ${
                    isSelected
                      ? 'w-5 h-5 bg-[#dfb7ff] shadow-[0_0_20px_#dfb7ff,inset_0_0_6px_#fff] ring-2 ring-purple-300/60 z-20'
                      : 'w-4 h-4 bg-[#00f0ff] shadow-[0_0_16px_#00f0ff,inset_0_0_4px_#fff] ring-2 ring-cyan-400/40 z-10'
                  }`}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-[#0c0e13]" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Frequency Markers Strip */}
        <div className="w-full grid grid-cols-10 text-center font-mono text-[10px] text-[#b9cacb]/80 pt-1">
          {FREQ_BANDS.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedBandIdx(idx)}
              className={`cursor-pointer transition-colors ${
                selectedBandIdx === idx
                  ? 'text-[#00f0ff] font-bold drop-shadow-[0_0_6px_#00f0ff]'
                  : 'hover:text-[#e2e2ea]'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </section>

      {/* Frosted Glass 10 Precision Band Faders Rack */}
      <section className="w-full glass-panel rounded-xl p-3 sm:p-4 flex flex-col gap-3 relative">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#00f0ff] text-[18px] drop-shadow-[0_0_6px_rgba(0,240,255,0.6)]">
              tune
            </span>
            <span className="font-display text-[16px] text-[#e2e2ea] font-semibold tracking-wide">
              Discrete Band Faders
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <div className="flex items-center glass-button p-0.5 rounded-full border border-[#00f0ff]/30">
              <button
                type="button"
                onClick={() => onChangeEqMode('parametric')}
                className={`px-2.5 py-0.5 rounded-full font-mono text-[9px] tracking-wider transition-all cursor-pointer ${
                  eqMode === 'parametric'
                    ? 'bg-[#00f0ff]/20 text-[#00f0ff] font-bold shadow-[0_0_8px_rgba(0,240,255,0.3)]'
                    : 'text-[#b9cacb] hover:text-[#e2e2ea]'
                }`}
              >
                PARAMETRIC
              </button>
              <button
                type="button"
                onClick={() => onChangeEqMode('graphic')}
                className={`px-2.5 py-0.5 rounded-full font-mono text-[9px] tracking-wider transition-all cursor-pointer ${
                  eqMode === 'graphic'
                    ? 'bg-[#00f0ff]/20 text-[#00f0ff] font-bold shadow-[0_0_8px_rgba(0,240,255,0.3)]'
                    : 'text-[#b9cacb] hover:text-[#e2e2ea]'
                }`}
              >
                GRAPHIC
              </button>
            </div>

            <button
              type="button"
              onClick={onCycleQMode}
              title="Click to cycle Q-Factor"
              className="flex items-center gap-1.5 glass-button px-2.5 py-0.5 rounded-full border border-[#dfb7ff]/30 shadow-[0_0_10px_rgba(223,183,255,0.2)] cursor-pointer hover:border-[#dfb7ff]/60"
            >
              <span className="font-mono text-[10px] text-[#849495]">Q:</span>
              <span className="font-mono text-[11px] text-[#dfb7ff] font-bold tabular-nums">
                {eqMode === 'graphic' ? '1.00 (Fixed)' : qConfig.display}
              </span>
            </button>
          </div>
        </div>

        {/* 10 Interactive Band Faders */}
        <div className="flex items-end justify-between gap-1 overflow-x-auto no-scrollbar py-2 px-1">
          {/* Scale Ruler */}
          <div className="flex flex-col items-end justify-between h-36 py-1 pr-1 mb-6 shrink-0 pointer-events-none select-none font-mono text-[8px] text-[#b9cacb]/60">
            <div className="flex items-center gap-1">
              <span>+12</span>
              <span className="w-1.5 h-px bg-white/20" />
            </div>
            <div className="flex items-center gap-1">
              <span>+6</span>
              <span className="w-1 h-px bg-white/10" />
            </div>
            <div className="flex items-center gap-1 text-[#00f0ff]/80">
              <span>0</span>
              <span className="w-2 h-px bg-[#00f0ff]/50" />
            </div>
            <div className="flex items-center gap-1">
              <span>-6</span>
              <span className="w-1 h-px bg-white/10" />
            </div>
            <div className="flex items-center gap-1">
              <span>-12</span>
              <span className="w-1.5 h-px bg-white/20" />
            </div>
          </div>

          {FREQ_BANDS.map((band, idx) => {
            const gain = bands[idx] ?? 0;
            const isSelected = selectedBandIdx === idx;
            const isBoost = gain > 0.2;
            const isCut = gain < -0.2;
            // Position thumb from top (0% = +12 dB, 50% = 0 dB, 100% = -12 dB)
            const topPct = 50 - (gain / 12) * 42;

            return (
              <div
                key={band.id}
                onClick={() => setSelectedBandIdx(idx)}
                className={`flex flex-col items-center gap-2 min-w-[32px] flex-1 transition-all ${
                  isSelected
                    ? 'bg-[#9d05ff]/20 py-1 px-0.5 rounded-full border border-[#dfb7ff]/30 shadow-[0_0_16px_rgba(157,5,255,0.3)]'
                    : 'py-1'
                }`}
              >
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    isSelected
                      ? 'text-[#dfb7ff] font-bold drop-shadow-[0_0_6px_#dfb7ff]'
                      : isBoost
                        ? 'text-[#00f0ff] font-semibold'
                        : isCut
                          ? 'text-[#ffb4ab] font-medium'
                          : 'text-[#b9cacb]'
                  }`}
                >
                  {gain >= 0 ? '+' : ''}
                  {gain.toFixed(1)}
                </span>

                {/* Vertical Fader Track */}
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label={`${band.label}Hz fader`}
                  aria-valuemin={-12}
                  aria-valuemax={12}
                  aria-valuenow={gain}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    draggingFaderIdx.current = idx;
                    setSelectedBandIdx(idx);
                    updateFaderFromPointer(idx, e.clientY, e.currentTarget);
                  }}
                  onPointerMove={(e) => {
                    if (draggingFaderIdx.current === idx) {
                      updateFaderFromPointer(idx, e.clientY, e.currentTarget);
                    }
                  }}
                  onPointerUp={(e) => {
                    if (draggingFaderIdx.current === idx) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                      draggingFaderIdx.current = null;
                    }
                  }}
                  onDoubleClick={() => onChangeBand(idx, 0)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      onChangeBand(idx, Math.min(12, gain + 0.5));
                    } else if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      onChangeBand(idx, Math.max(-12, gain - 0.5));
                    }
                  }}
                  title="Drag vertically or double-click to reset to 0 dB"
                  className={`relative h-36 w-6 bg-[#090b10]/85 rounded-full flex items-center justify-center border shadow-inner cursor-ns-resize touch-none ${
                    isSelected ? 'border-[#dfb7ff]/40' : 'border-white/5'
                  }`}
                >
                  <div
                    className={`absolute w-full h-0.5 top-1/2 -translate-y-1/2 ${
                      isSelected
                        ? 'bg-[#dfb7ff] shadow-[0_0_6px_#dfb7ff]'
                        : 'bg-[#00f0ff]/30'
                    }`}
                  />

                  {/* Thumb Cap */}
                  <div
                    style={{ top: `${topPct}%` }}
                    className={`absolute -translate-y-1/2 w-4 h-6 rounded-full flex items-center justify-center transition-shadow pointer-events-none ${
                      isSelected
                        ? 'bg-[#9d05ff] border border-[#dfb7ff] shadow-[0_0_16px_#dfb7ff]'
                        : isBoost
                          ? 'bg-[#00f0ff]/30 border border-[#00f0ff]/70 shadow-[0_0_12px_rgba(0,240,255,0.6)]'
                          : isCut
                            ? 'bg-[#93000a]/50 border border-[#ffb4ab]/60 shadow-[0_0_10px_rgba(255,180,171,0.4)]'
                            : 'bg-[#272a33] border border-white/15 shadow-md'
                    }`}
                  >
                    <div
                      className={`w-2 h-0.5 rounded ${
                        isSelected
                          ? 'bg-white shadow-[0_0_4px_#fff]'
                          : isCut
                            ? 'bg-[#ffb4ab]'
                            : 'bg-[#00f0ff]'
                      }`}
                    />
                  </div>
                </div>

                <span
                  className={`font-mono text-[10px] ${
                    isSelected
                      ? 'text-[#dfb7ff] font-bold drop-shadow-[0_0_6px_#dfb7ff]'
                      : 'text-[#e2e2ea]'
                  }`}
                >
                  {band.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Advanced Studio DSP Modular Rack */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
        {/* Module 1: Preamp Limiter with Peak Meter */}
        <section className="glass-panel rounded-xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00f982] shadow-[0_0_8px_#00f982]" />
              <span className="font-mono text-[11px] uppercase text-[#e2e2ea] font-semibold tracking-wider">
                True-Peak Limiter
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] glass-button px-2 py-0.5 rounded text-[#00dbe9] border border-[#00f0ff]/30 tabular-nums">
                PREAMP {preampOffset >= 0 ? '+' : ''}
                {preampOffset.toFixed(1)} dB
              </span>
              <span className="font-mono text-[10px] glass-button px-2 py-0.5 rounded text-[#00e476] border border-[#00f982]/30 shadow-[0_0_8px_rgba(0,249,130,0.2)]">
                -0.1 dBTP
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 py-1">
            <div className="flex justify-between text-[#b9cacb] font-mono text-[9px] tabular-nums">
              <span>GR: {liveGrDb.toFixed(1)}dB</span>
              <span className="text-[#00f982] font-semibold drop-shadow-[0_0_4px_#00f982]">
                {masterBypass ? 'BYPASSED' : 'TRANSPARENT'}
              </span>
              <span>OUT: {Math.min(-0.1, livePeakDb).toFixed(1)}dB</span>
            </div>
            <div className="w-full h-2.5 bg-[#090b10]/90 rounded-full overflow-hidden flex p-0.5 border border-white/5">
              <div
                className="h-full bg-gradient-to-r from-[#00f982] via-[#00f0ff] to-[#dfb7ff] rounded-full shadow-[0_0_12px_rgba(0,240,255,0.8)] transition-all duration-150"
                style={{ width: `${meterWidthPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="font-sans text-[13px] text-[#b9cacb]">Auto-Gain Makeup</span>
            <button
              type="button"
              role="switch"
              aria-checked={autoGainMakeup}
              aria-label="Toggle Auto-Gain Makeup"
              onClick={onToggleAutoGain}
              className={`w-11 h-6 rounded-full p-1 flex items-center transition-all cursor-pointer ${
                autoGainMakeup
                  ? 'bg-[#00f0ff] justify-end shadow-[0_0_12px_rgba(0,240,255,0.7)]'
                  : 'glass-button justify-start'
              }`}
            >
              <div className="w-4 h-4 rounded-full bg-[#0c0e13] shadow-sm" />
            </button>
          </div>
        </section>

        {/* Module 2: Parametric Q & Low-Cut Rumble Filter */}
        <section className="glass-panel rounded-xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#dfb7ff] text-[20px] drop-shadow-[0_0_6px_#dfb7ff]">
                filter_alt
              </span>
              <span className="font-mono text-[11px] uppercase text-[#e2e2ea] font-semibold tracking-wider">
                Acoustic Filters
              </span>
            </div>
            <span className="font-mono text-[10px] text-[#849495]">STAGE 1</span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onToggleHpf}
              className={`flex flex-col items-start justify-center p-2.5 rounded-lg glass-button transition-all text-left cursor-pointer ${
                hpfEnabled
                  ? 'border-[#00f0ff]/40 hover:border-cyan-400/60'
                  : 'hover:border-white/20 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-mono text-[10px] text-[#00f0ff] font-semibold drop-shadow-[0_0_4px_#00f0ff]">
                  HPF 80Hz
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    hpfEnabled
                      ? 'bg-[#00f0ff] shadow-[0_0_8px_#00f0ff]'
                      : 'bg-[#3b494b]'
                  }`}
                />
              </div>
              <span className="font-sans text-[13px] text-[#b9cacb] mt-0.5">Rumble Cut</span>
            </button>

            <button
              type="button"
              onClick={onCycleQMode}
              className="flex flex-col items-start justify-center p-2.5 rounded-lg glass-button hover:border-purple-400/40 transition-all text-left cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-mono text-[10px] text-[#dfb7ff] font-semibold drop-shadow-[0_0_4px_#dfb7ff]">
                  Q-FACTOR
                </span>
                <span className="font-mono text-[9px] text-[#f7e6ff] bg-[#9d05ff]/40 border border-[#dfb7ff]/30 px-1.5 rounded">
                  {qConfig.badge}
                </span>
              </div>
              <span className="font-sans text-[13px] text-[#b9cacb] mt-0.5">Bell Curve</span>
            </button>
          </div>
        </section>
      </div>

      {/* Studio Driver & Latency Stats Bar */}
      <div className="w-full glass-panel rounded-xl px-4 py-2.5 flex items-center justify-between border border-white/5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-[#00f0ff] text-[18px] shrink-0 drop-shadow-[0_0_6px_#00f0ff]">
            speed
          </span>
          <p className="font-mono text-[10px] text-[#b9cacb] truncate">
            Buffer: <span className="text-[#00f0ff] font-semibold">64 samples (1.1ms)</span> • Web
            Audio 32-Bit Float / APO Engine •{' '}
            <span className="text-[#00e476]">0 Overflows</span>
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          <span className="w-2 h-2 rounded-full bg-[#00f982] shadow-[0_0_8px_#00f982]" />
          <span className="font-mono text-[10px] text-[#00e476] font-bold tracking-wider">
            LOCKED
          </span>
        </div>
      </div>

      {/* Master Presets & Studio Export Action Dock */}
      <section className="w-full glass-panel rounded-xl p-3 flex flex-col gap-2">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="flex flex-col items-center justify-center p-2.5 rounded-lg glass-button hover:border-cyan-400/40 text-[#e2e2ea] transition-all active:scale-95 group cursor-pointer"
          >
            <span className="material-symbols-outlined text-[#00f0ff] text-[20px] mb-0.5 group-hover:drop-shadow-[0_0_8px_#00f0ff]">
              bookmark_add
            </span>
            <span className="font-mono text-[11px]">Save Preset</span>
          </button>

          <button
            type="button"
            onClick={onResetFlat}
            className="flex flex-col items-center justify-center p-2.5 rounded-lg glass-button hover:border-white/20 text-[#e2e2ea] transition-all active:scale-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[#b9cacb] text-[20px] mb-0.5">
              restart_alt
            </span>
            <span className="font-mono text-[11px]">Flat 0dB</span>
          </button>

          <button
            type="button"
            onClick={onExportApo}
            className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-[#9d05ff]/25 hover:bg-[#9d05ff]/40 border border-[#dfb7ff]/40 text-[#dfb7ff] transition-all active:scale-95 shadow-[0_0_14px_rgba(157,5,255,0.25)] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[#dfb7ff] text-[20px] mb-0.5 drop-shadow-[0_0_6px_#dfb7ff]">
              file_download
            </span>
            <span className="font-mono text-[11px] font-semibold">Export APO</span>
          </button>
        </div>

        {/* Active Hardware Confirmation Micro-Tile */}
        <div className="flex items-center justify-between px-3 py-1.5 mt-0.5 bg-[#090b10]/60 border border-white/5 rounded-lg">
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-[#00f0ff] text-[16px] shrink-0 drop-shadow-[0_0_4px_#00f0ff]">
              check_circle
            </span>
            <span className="font-mono text-[10px] text-[#b9cacb] truncate">
              Active Sync: {activeDevice.name} ({activeCurveName})
            </span>
          </div>
          <button
            type="button"
            onClick={onRecalibrate}
            className="font-mono text-[10px] text-[#00dbe9] underline cursor-pointer shrink-0 ml-2 hover:text-[#00f0ff]"
          >
            Re-calibrate
          </button>
        </div>
      </section>
    </div>
  );
};
