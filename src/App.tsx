/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { dspEngine } from './audio/dspEngine';
import { BottomNav } from './components/BottomNav';
import { CommunityVaultView } from './components/CommunityVaultView';
import { HardwareProfilesView } from './components/HardwareProfilesView';
import { Header } from './components/Header';
import { ProStudioEqView } from './components/ProStudioEqView';
import { QuickTunerView } from './components/QuickTunerView';
import { SavePresetModal } from './components/SavePresetModal';
import {
  COMPENSATION_CURVES,
  FREQ_BANDS,
  HARDWARE_PROFILES,
  INITIAL_BAND_GAINS,
  INITIAL_SAVED_PRESETS,
  PRO_EQ_QUICK_PROFILES,
  Q_MODE_CONFIG,
} from './data/audioData';
import {
  CommunityPreset,
  CompensationCurveId,
  DemoTrackId,
  EqMode,
  HardwareProfile,
  QMode,
  SavedPreset,
  TabId,
  TunerPresetPod,
} from './types/audio';

const SAVED_STORAGE_KEY = 'sonicswitch_saved_presets_v1';

function loadInitialSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_SAVED_PRESETS;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('quick-tuner');
  const [masterBypass, setMasterBypass] = useState(false);
  const [abBypassHold, setAbBypassHold] = useState(false);

  // Audio Audition state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [activeDemoTrack, setActiveDemoTrack] = useState<DemoTrackId>('deep-synth');
  const [auditionMode, setAuditionMode] = useState<'factory' | 'calibrated'>('calibrated');

  // Shared EQ & DSP parameters
  const [bands, setBands] = useState<number[]>(INITIAL_BAND_GAINS);
  const [eqMode, setEqMode] = useState<EqMode>('parametric');
  const [qMode, setQMode] = useState<QMode>('pro');
  const [hpfEnabled, setHpfEnabled] = useState(true);
  const [autoGainMakeup, setAutoGainMakeup] = useState(true);
  const [masterGainDb, setMasterGainDb] = useState(-2.5);

  // Macro Dials & Pod state
  const [activePodId, setActivePodId] = useState<string | null>('tactical-fps');
  const [subBassDb, setSubBassDb] = useState(3.5);
  const [clarityDb, setClarityDb] = useState(5.0);
  const [spatialWidthPct, setSpatialWidthPct] = useState(75);

  // Pro EQ quick profile highlight
  const [activeQuickProfileId, setActiveQuickProfileId] = useState<string | null>(
    'master-studio-reference',
  );

  // Hardware & AutoEq state
  const [activeDevice, setActiveDevice] = useState<HardwareProfile>(HARDWARE_PROFILES[0]);
  const [activeCurveId, setActiveCurveId] = useState<CompensationCurveId>('harman-2018');
  const [correctionIntensity, setCorrectionIntensity] = useState<number>(85);

  // Community & Saved Presets state
  const [vaultMode, setVaultMode] = useState<'community' | 'saved'>('community');
  const [activePresetTitle, setActivePresetTitle] = useState('Vocal Velocity & Sub Detonate');
  const [activePresetSlug, setActivePresetSlug] = useState('apex-footsteps-v3');
  const [activeCommunityPresetId, setActiveCommunityPresetId] = useState<string | null>(null);
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(loadInitialSavedPresets);
  const [saveModalOpen, setSaveModalOpen] = useState(false);

  // Live Analyzer / Telemetry state
  const [spectrumBars, setSpectrumBars] = useState<number[]>([
    50, 64, 73, 69, 70, 84, 70, 63, 82, 59, 63, 69, 64, 51,
  ]);
  const [livePeakDb, setLivePeakDb] = useState<number>(-0.3);
  const [liveGrDb, setLiveGrDb] = useState<number>(0.0);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  }, []);

  // Persist saved presets
  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedPresets));
    } catch {
      // ignore storage errors
    }
  }, [savedPresets]);

  // Sync DSP parameters to Web Audio Engine
  const effectiveQ = eqMode === 'graphic' ? 1.0 : Q_MODE_CONFIG[qMode].value;
  const effectiveBypass = masterBypass || abBypassHold || auditionMode === 'factory';

  useEffect(() => {
    dspEngine.updateParams({
      bands,
      qValue: effectiveQ,
      hpfEnabled,
      masterGainDb,
      spatialWidthPct,
      autoGainMakeup,
      bypassed: effectiveBypass,
    });
  }, [
    bands,
    effectiveQ,
    hpfEnabled,
    masterGainDb,
    spatialWidthPct,
    autoGainMakeup,
    effectiveBypass,
  ]);

  // Real-time RTA spectrum loop (live FFT when playing, gentle EQ-shaped motion when idle)
  useEffect(() => {
    let phase = 0;
    const interval = window.setInterval(() => {
      phase += 0.35;
      if (isPlayingAudio) {
        const data = dspEngine.getSpectrumData(14);
        if (data) {
          setSpectrumBars(data.bars);
          setLivePeakDb(Number(data.peakDb.toFixed(1)));
          setLiveGrDb(Number(data.grDb.toFixed(1)));
          return;
        }
      }
      // Subtle ambient spectral visualization shaped by the active EQ curve
      const nextBars = Array.from({ length: 14 }, (_, i) => {
        const bandIdx = Math.min(9, Math.floor((i / 14) * 10));
        const eqInfluence = effectiveBypass ? 0 : (bands[bandIdx] ?? 0) * 1.8;
        const base = 42 + Math.sin(phase + i * 0.65) * 16 + Math.cos(phase * 0.7 - i * 0.4) * 10;
        return Math.max(16, Math.min(94, Math.round(base + eqInfluence)));
      });
      setSpectrumBars(nextBars);
      setLivePeakDb(effectiveBypass ? -1.4 : -0.3);
      setLiveGrDb(0.0);
    }, 180);

    return () => clearInterval(interval);
  }, [isPlayingAudio, bands, effectiveBypass]);

  // Audio playback toggle
  const handleToggleAudio = useCallback(async () => {
    if (isPlayingAudio) {
      dspEngine.stopAudition();
      setIsPlayingAudio(false);
      showToast('Audio audition paused');
    } else {
      await dspEngine.startAudition(activeDemoTrack, {
        bands,
        qValue: effectiveQ,
        hpfEnabled,
        masterGainDb,
        spatialWidthPct,
        autoGainMakeup,
        bypassed: effectiveBypass,
      });
      setIsPlayingAudio(true);
      showToast('Live Web Audio DSP audition active');
    }
  }, [
    isPlayingAudio,
    activeDemoTrack,
    bands,
    effectiveQ,
    hpfEnabled,
    masterGainDb,
    spatialWidthPct,
    autoGainMakeup,
    effectiveBypass,
    showToast,
  ]);

  const handleSelectDemoTrack = async (track: DemoTrackId) => {
    setActiveDemoTrack(track);
    dspEngine.setTrack(track);
    if (!isPlayingAudio) {
      await dspEngine.startAudition(track, {
        bands,
        qValue: effectiveQ,
        hpfEnabled,
        masterGainDb,
        spatialWidthPct,
        autoGainMakeup,
        bypassed: effectiveBypass,
      });
      setIsPlayingAudio(true);
    }
  };

  // Quick Tuner handlers
  const handleSelectPod = (pod: TunerPresetPod) => {
    setActivePodId(pod.id);
    setSubBassDb(pod.subBassDb);
    setClarityDb(pod.clarityDb);
    setSpatialWidthPct(pod.spatialWidthPct);
    setBands([...pod.bands]);
    setHpfEnabled(pod.hpfEnabled);
    setActivePresetTitle(pod.name);
    setActivePresetSlug(pod.id);
    setActiveQuickProfileId(null);
    setActiveCommunityPresetId(null);
    setAuditionMode('calibrated');
    showToast(`Applied '${pod.name}' tuning pod`);
  };

  const handleChangeSubBass = (db: number) => {
    setSubBassDb(db);
    setActivePodId(null);
    setBands((prev) => {
      const next = [...prev];
      next[0] = db;
      next[1] = Number((db * 0.85).toFixed(1));
      return next;
    });
  };

  const handleChangeClarity = (db: number) => {
    setClarityDb(db);
    setActivePodId(null);
    setBands((prev) => {
      const next = [...prev];
      next[6] = Number((db * 0.75).toFixed(1));
      next[7] = db;
      return next;
    });
  };

  // Hardware & AutoEq blending helper
  const applyHardwareAutoEq = useCallback(
    (device: HardwareProfile, curveId: CompensationCurveId, intensity: number) => {
      const curve = COMPENSATION_CURVES.find((c) => c.id === curveId) ?? COMPENSATION_CURVES[0];
      const scale = intensity / 100;
      const computed = device.compensationBands.map((val, idx) => {
        const combined = (val + (curve.bandBias[idx] ?? 0) * 0.45) * scale;
        return Math.max(-12, Math.min(12, Number(combined.toFixed(1))));
      });
      setBands(computed);
      setSubBassDb(computed[1]);
      setClarityDb(computed[7]);
      setActivePodId(null);
      setActiveQuickProfileId(null);
      setAuditionMode('calibrated');
    },
    [],
  );

  const handleSelectDevice = (device: HardwareProfile) => {
    setActiveDevice(device);
    applyHardwareAutoEq(device, activeCurveId, correctionIntensity);
    showToast(`Paired & calibrated for ${device.name}`);
  };

  const handleSelectCurve = (curveId: CompensationCurveId) => {
    setActiveCurveId(curveId);
    applyHardwareAutoEq(activeDevice, curveId, correctionIntensity);
    const curveName = COMPENSATION_CURVES.find((c) => c.id === curveId)?.name ?? curveId;
    showToast(`Target curve switched to ${curveName}`);
  };

  const handleChangeIntensity = (val: number) => {
    setCorrectionIntensity(val);
    applyHardwareAutoEq(activeDevice, activeCurveId, val);
  };

  // Pro EQ handlers
  const handleChangeBand = (index: number, gainDb: number) => {
    setActiveQuickProfileId(null);
    setActivePodId(null);
    setBands((prev) => {
      const next = [...prev];
      next[index] = gainDb;
      return next;
    });
    if (index === 0 || index === 1) setSubBassDb(gainDb);
    if (index === 6 || index === 7) setClarityDb(gainDb);
  };

  const handleSelectQuickProfile = (profileId: string) => {
    const prof = PRO_EQ_QUICK_PROFILES.find((p) => p.id === profileId);
    if (!prof) return;
    setActiveQuickProfileId(prof.id);
    setBands([...prof.bands]);
    setQMode(prof.qMode);
    setHpfEnabled(prof.hpfEnabled);
    setSubBassDb(prof.bands[1]);
    setClarityDb(prof.bands[7]);
    setActivePresetTitle(prof.name);
    setActivePresetSlug(prof.id);
    setAuditionMode('calibrated');
    showToast(`Loaded '${prof.name}' curve`);
  };

  const handleCycleQMode = () => {
    const order: QMode[] = ['pro', 'wide', 'sharp'];
    const next = order[(order.indexOf(qMode) + 1) % order.length];
    setQMode(next);
    showToast(`Q-Factor set to ${Q_MODE_CONFIG[next].display}`);
  };

  const handleResetFlat = () => {
    setBands(Array(10).fill(0));
    setSubBassDb(0);
    setClarityDb(0);
    setActiveQuickProfileId(null);
    setActivePodId(null);
    setActiveCommunityPresetId(null);
    showToast('All 10 EQ bands reset to Flat 0.0 dB');
  };

  const handleExportApo = () => {
    const qVal = effectiveQ.toFixed(2);
    const avgBoost = bands.reduce((a, b) => a + b, 0) / bands.length;
    const preamp = autoGainMakeup ? Math.max(-6, Math.min(0, -avgBoost * 0.45)) : 0;

    const lines = [
      `# SonicSwitch EqualizerAPO Configuration`,
      `# Device: ${activeDevice.name}`,
      `# Preset: ${activePresetTitle}`,
      `Preamp: ${preamp.toFixed(1)} dB`,
      hpfEnabled ? `Filter: ON HP Fc 80 Hz Q 0.71` : `# HPF Disabled`,
      ...FREQ_BANDS.map((band, idx) => {
        const type = idx === 0 ? 'LS' : idx === FREQ_BANDS.length - 1 ? 'HS' : 'PK';
        const gain = (bands[idx] ?? 0).toFixed(1);
        return `Filter ${idx + 1}: ON ${type} Fc ${band.freqHz} Hz Gain ${gain} dB Q ${qVal}`;
      }),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SonicSwitch_${activeDevice.name.replace(/\s+/g, '_')}_APO.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported EqualizerAPO .txt profile');
  };

  const handleSavePreset = (title: string) => {
    const newPreset: SavedPreset = {
      id: `saved-${Date.now()}`,
      title,
      device: activeDevice.name,
      createdAt: 'Just now',
      bands: [...bands],
      qMode,
      hpfEnabled,
      subBassDb,
      clarityDb,
      spatialWidthPct,
    };
    setSavedPresets((prev) => [newPreset, ...prev]);
    setActivePresetTitle(title);
    setActivePresetSlug(title.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    setSaveModalOpen(false);
    showToast(`Saved '${title}' to My Presets`);
  };

  // Community Vault handlers
  const handleApplyCommunityPreset = (preset: CommunityPreset) => {
    setBands([...preset.bands]);
    setSubBassDb(preset.bands[1]);
    setClarityDb(preset.bands[7]);
    setActiveCommunityPresetId(preset.id);
    setActivePresetTitle(preset.title);
    setActivePresetSlug(preset.slug);
    setActivePodId(null);
    setActiveQuickProfileId(null);
    setAuditionMode('calibrated');
    showToast(`'${preset.title}' loaded into DSP hardware!`);
  };

  const handleApplySavedPreset = (preset: SavedPreset) => {
    setBands([...preset.bands]);
    setQMode(preset.qMode);
    setHpfEnabled(preset.hpfEnabled);
    setSubBassDb(preset.subBassDb);
    setClarityDb(preset.clarityDb);
    setSpatialWidthPct(preset.spatialWidthPct);
    setActivePresetTitle(preset.title);
    setActivePresetSlug(preset.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    setAuditionMode('calibrated');
    showToast(`Loaded '${preset.title}' into active DSP`);
  };

  const handleDeleteSavedPreset = (id: string) => {
    setSavedPresets((prev) => prev.filter((p) => p.id !== id));
    showToast('Removed preset from My Presets');
  };

  const activeCurveName =
    COMPENSATION_CURVES.find((c) => c.id === activeCurveId)?.name ?? 'Harman 2018';

  return (
    <div className="bg-[#0c0e13] text-[#e2e2ea] flex flex-col min-h-screen relative overflow-x-hidden">
      {/* Ambient Glowing Colored Orbs for Glassmorphism Depth */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-16 -left-20 w-80 h-80 rounded-full bg-[#00f0ff]/15 blur-[100px]" />
        <div className="absolute top-[28%] -right-24 w-88 h-88 rounded-full bg-[#9d05ff]/20 blur-[110px]" />
        <div className="absolute top-[60%] -left-24 w-80 h-80 rounded-full bg-cyan-600/12 blur-[120px]" />
        <div className="absolute -bottom-20 right-0 w-96 h-96 rounded-full bg-purple-600/15 blur-[120px]" />
      </div>

      {/* Frosted Glass Fixed Header */}
      <Header
        activeTab={activeTab}
        masterBypass={masterBypass}
        abBypassHold={abBypassHold}
        isPlayingAudio={isPlayingAudio}
        onToggleBypass={() => {
          setMasterBypass((prev) => {
            const next = !prev;
            showToast(next ? 'Master DSP Bypassed (Direct Audio)' : 'Master DSP Active');
            return next;
          });
        }}
        onToggleAudio={handleToggleAudio}
        onNavigateProfile={() => {
          setActiveTab('community');
          setVaultMode('saved');
        }}
      />

      {/* Main Content Container */}
      <main className="flex-1 flex flex-col relative w-full pt-20 pb-28 z-10">
        <div className="w-full max-w-5xl mx-auto px-4">
          {activeTab === 'quick-tuner' && (
            <QuickTunerView
              activeDevice={activeDevice}
              activePodId={activePodId}
              subBassDb={subBassDb}
              clarityDb={clarityDb}
              spatialWidthPct={spatialWidthPct}
              masterGainDb={masterGainDb}
              abBypassHold={abBypassHold}
              masterBypass={masterBypass}
              spectrumBars={spectrumBars}
              isPlayingAudio={isPlayingAudio}
              onSelectPod={handleSelectPod}
              onChangeSubBass={handleChangeSubBass}
              onChangeClarity={handleChangeClarity}
              onChangeSpatialWidth={setSpatialWidthPct}
              onChangeMasterGain={setMasterGainDb}
              onAbHoldChange={setAbBypassHold}
              onToggleAudio={handleToggleAudio}
            />
          )}

          {activeTab === 'hardware' && (
            <HardwareProfilesView
              activeDevice={activeDevice}
              auditionMode={auditionMode}
              activeDemoTrack={activeDemoTrack}
              isPlayingAudio={isPlayingAudio}
              activeCurveId={activeCurveId}
              correctionIntensity={correctionIntensity}
              onSelectDevice={handleSelectDevice}
              onSetAuditionMode={(mode) => {
                setAuditionMode(mode);
                showToast(
                  mode === 'factory'
                    ? 'Auditioning Factory Tuning (EQ Bypassed)'
                    : 'Auditioning Calibrated AutoEq Target',
                );
              }}
              onSelectDemoTrack={handleSelectDemoTrack}
              onToggleAudio={handleToggleAudio}
              onSelectCurve={handleSelectCurve}
              onChangeIntensity={handleChangeIntensity}
              onOpenProEq={() => setActiveTab('pro-eq')}
              onNotify={showToast}
            />
          )}

          {activeTab === 'pro-eq' && (
            <ProStudioEqView
              bands={bands}
              eqMode={eqMode}
              qMode={qMode}
              hpfEnabled={hpfEnabled}
              autoGainMakeup={autoGainMakeup}
              activeQuickProfileId={activeQuickProfileId}
              activeDevice={activeDevice}
              activeCurveName={activeCurveName}
              activeCurveId={activeCurveId}
              masterBypass={effectiveBypass}
              spectrumBars={spectrumBars}
              livePeakDb={livePeakDb}
              liveGrDb={liveGrDb}
              onChangeBand={handleChangeBand}
              onSelectQuickProfile={handleSelectQuickProfile}
              onChangeEqMode={setEqMode}
              onCycleQMode={handleCycleQMode}
              onToggleHpf={() => {
                setHpfEnabled((prev) => {
                  const next = !prev;
                  showToast(next ? '80Hz High-Pass Rumble Cut enabled' : '80Hz HPF disabled');
                  return next;
                });
              }}
              onToggleAutoGain={() => {
                setAutoGainMakeup((prev) => {
                  const next = !prev;
                  showToast(next ? 'Auto-Gain Makeup enabled' : 'Auto-Gain Makeup disabled');
                  return next;
                });
              }}
              onResetFlat={handleResetFlat}
              onOpenSaveModal={() => setSaveModalOpen(true)}
              onExportApo={handleExportApo}
              onRecalibrate={() => {
                setActiveTab('hardware');
                showToast('Ready to recalibrate target hardware');
              }}
            />
          )}

          {activeTab === 'community' && (
            <CommunityVaultView
              vaultMode={vaultMode}
              activePresetTitle={activePresetTitle}
              activePresetSlug={activePresetSlug}
              activeCommunityPresetId={activeCommunityPresetId}
              savedPresets={savedPresets}
              onSetVaultMode={setVaultMode}
              onApplyCommunityPreset={handleApplyCommunityPreset}
              onApplySavedPreset={handleApplySavedPreset}
              onDeleteSavedPreset={handleDeleteSavedPreset}
              onNotify={showToast}
            />
          )}
        </div>
      </main>

      {/* Toast Notification Pill */}
      <div
        aria-live="polite"
        className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-300 ${
          toastMessage ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        {toastMessage && (
          <div className="px-4 py-2 rounded-full glass-panel-cyan text-[#7df4ff] font-mono text-[11px] font-bold shadow-2xl flex items-center gap-2 border border-cyan-400/40 whitespace-nowrap">
            <span
              className="material-symbols-outlined text-[16px] text-[#00f0ff]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              check_circle
            </span>
            <span>{toastMessage}</span>
          </div>
        )}
      </div>

      {/* Save Preset Modal */}
      <SavePresetModal
        isOpen={saveModalOpen}
        defaultDevice={activeDevice.name}
        onClose={() => setSaveModalOpen(false)}
        onSave={handleSavePreset}
      />

      {/* Frosted Glass Bottom Navigation */}
      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}
