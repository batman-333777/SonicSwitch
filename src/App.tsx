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
import { PrivacyTrustModal } from './components/PrivacyTrustModal';
import { ProStudioEqView } from './components/ProStudioEqView';
import { QuickTunerView } from './components/QuickTunerView';
import { SavePresetModal } from './components/SavePresetModal';
import {
  COMMUNITY_PRESETS,
  COMPENSATION_CURVES,
  FREQ_BANDS,
  HARDWARE_PROFILES,
  INITIAL_BAND_GAINS,
  PRO_EQ_QUICK_PROFILES,
  Q_MODE_CONFIG,
  TUNER_PRESET_PODS,
} from './data/audioData';
import {
  generateShareSlug,
  generateUuidV4,
  loadDeviceMappings,
  loadPresetsTable,
  loadPrivacySettings,
  saveDeviceMappings,
  savePresetsTable,
  savePrivacySettings,
} from './storage/localRepository';
import {
  ActivityMode,
  CommunityPreset,
  CompensationCurveId,
  DemoTrackId,
  DeviceMapping,
  EqMode,
  HardwareProfile,
  PrivacySettings,
  QMode,
  SavedPreset,
  TabId,
  TunerPresetPod,
} from './types/audio';

const clampBass = (v: number): number => Math.max(-9, Math.min(9, Number(v.toFixed(1))));
const clampClarity = (v: number): number => Math.max(-8, Math.min(8, Number(v.toFixed(1))));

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

  // Activity Mode & Macro Dials
  const [activityMode, setActivityMode] = useState<ActivityMode>('fps');
  const [activePodId, setActivePodId] = useState<string | null>('tactical-fps');
  const [subBassDb, setSubBassDb] = useState(-2.0);
  const [clarityDb, setClarityDb] = useState(5.0);
  const [spatialWidthPct, setSpatialWidthPct] = useState(75);

  // Pro EQ quick profile highlight
  const [activeQuickProfileId, setActiveQuickProfileId] = useState<string | null>(
    'master-studio-reference',
  );

  // Hardware & AutoEq state (default compensation_strength = 80 per 06_DATA_SCHEMA.md)
  const [activeDevice, setActiveDevice] = useState<HardwareProfile>(HARDWARE_PROFILES[0]);
  const [activeCurveId, setActiveCurveId] = useState<CompensationCurveId>('harman-2018');
  const [correctionIntensity, setCorrectionIntensity] = useState<number>(80);

  // Local-first repositories (presets, device_mappings, privacy)
  const [vaultMode, setVaultMode] = useState<'community' | 'saved'>('community');
  const [activePresetTitle, setActivePresetTitle] = useState('Vocal Velocity & Sub Detonate');
  const [activePresetSlug, setActivePresetSlug] = useState('x9K2mP4r');
  const [activeCommunityPresetId, setActiveCommunityPresetId] = useState<string | null>(null);
  const [activeSavedPresetId, setActiveSavedPresetId] = useState<string | null>(null);
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(loadPresetsTable);
  const [deviceMappings, setDeviceMappings] =
    useState<Record<string, DeviceMapping>>(loadDeviceMappings);
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>(loadPrivacySettings);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);

  // Live Analyzer state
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

  // Persist local repositories
  useEffect(() => {
    savePresetsTable(savedPresets);
  }, [savedPresets]);

  useEffect(() => {
    saveDeviceMappings(deviceMappings);
  }, [deviceMappings]);

  useEffect(() => {
    savePrivacySettings(privacySettings);
  }, [privacySettings]);

  // Persist Per-Device Smart Memory for the active hardware fingerprint
  useEffect(() => {
    setDeviceMappings((prev) => ({
      ...prev,
      [activeDevice.deviceFingerprint]: {
        device_fingerprint: activeDevice.deviceFingerprint,
        device_display_name: activeDevice.name,
        headphone_profile_id: activeDevice.id,
        compensation_strength: correctionIntensity,
        curve_id: activeCurveId,
        active_preset_id: activeSavedPresetId ?? activeCommunityPresetId ?? activePodId,
        activity_mode: activityMode,
        macro_knobs: {
          bass: subBassDb,
          clarity: clarityDb,
          spatial: spatialWidthPct,
        },
        bands_10: [...bands],
        hpf_enabled: hpfEnabled,
        updated_at: new Date().toISOString(),
      },
    }));
  }, [
    activeDevice,
    correctionIntensity,
    activeCurveId,
    activeSavedPresetId,
    activeCommunityPresetId,
    activePodId,
    activityMode,
    subBassDb,
    clarityDb,
    spatialWidthPct,
    bands,
    hpfEnabled,
  ]);

  // Handle ?p=<share_slug> URL deep-link preset loading on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rawSlug = new URLSearchParams(window.location.search).get('p')?.trim();
    if (!rawSlug || !/^[A-Za-z0-9_-]{2,40}$/.test(rawSlug)) return;

    const communityMatch = COMMUNITY_PRESETS.find((c) => c.slug === rawSlug);
    if (communityMatch) {
      setBands([...communityMatch.bands]);
      setSubBassDb(clampBass(communityMatch.bands[1] ?? 0));
      setClarityDb(clampClarity(communityMatch.bands[7] ?? 0));
      setActivityMode(communityMatch.activityMode);
      setActiveCommunityPresetId(communityMatch.id);
      setActiveSavedPresetId(null);
      setActivePresetTitle(communityMatch.title);
      setActivePresetSlug(communityMatch.slug);
      setActivePodId(null);
      setActiveQuickProfileId(null);
      setMasterBypass(false);
      setAuditionMode('calibrated');
      showToast(`Imported shared curve '${communityMatch.title}'`);
      return;
    }

    const savedMatch = savedPresets.find((s) => !s.is_deleted && s.share_slug === rawSlug);
    if (savedMatch) {
      setBands([...savedMatch.bands_10]);
      setQMode(savedMatch.q_mode);
      setHpfEnabled(savedMatch.hpf_enabled);
      setActivityMode(savedMatch.activity_mode);
      setSubBassDb(clampBass(savedMatch.macro_knobs.bass));
      setClarityDb(clampClarity(savedMatch.macro_knobs.clarity));
      setSpatialWidthPct(savedMatch.macro_knobs.spatial);
      setActiveSavedPresetId(savedMatch.id);
      setActiveCommunityPresetId(null);
      setActivePresetTitle(savedMatch.name);
      setActivePresetSlug(savedMatch.share_slug);
      setActivePodId(null);
      setMasterBypass(savedMatch.activity_mode === 'flat');
      setAuditionMode('calibrated');
      showToast(`Loaded shared preset '${savedMatch.name}'`);
    }
    // Run only once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  // Real-time RTA spectrum loop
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
    setActivityMode(pod.activityMode);
    setSubBassDb(clampBass(pod.subBassDb));
    setClarityDb(clampClarity(pod.clarityDb));
    setSpatialWidthPct(pod.spatialWidthPct);
    setBands([...pod.bands]);
    setHpfEnabled(pod.hpfEnabled);
    setMasterBypass(Boolean(pod.isBypass));
    setActivePresetTitle(pod.name);
    setActivePresetSlug(pod.id);
    setActiveQuickProfileId(null);
    setActiveCommunityPresetId(null);
    setActiveSavedPresetId(null);
    setAuditionMode('calibrated');
    showToast(
      pod.isBypass
        ? 'Flat / Bypass active — zero DSP coloration'
        : `Applied '${pod.name}' tuning mode`,
    );
  };

  const handleChangeSubBass = (db: number) => {
    const clamped = clampBass(db);
    setSubBassDb(clamped);
    setActivePodId(null);
    setActivityMode('custom');
    setMasterBypass(false);
    setBands((prev) => {
      const next = [...prev];
      next[0] = clamped;
      next[1] = Number((clamped * 0.85).toFixed(1));
      return next;
    });
  };

  const handleChangeClarity = (db: number) => {
    const clamped = clampClarity(db);
    setClarityDb(clamped);
    setActivePodId(null);
    setActivityMode('custom');
    setMasterBypass(false);
    setBands((prev) => {
      const next = [...prev];
      next[6] = Number((clamped * 0.75).toFixed(1));
      next[7] = clamped;
      return next;
    });
  };

  const handleChangeSpatialWidth = (pct: number) => {
    setSpatialWidthPct(pct);
    setActivePodId(null);
    setActivityMode('custom');
    setMasterBypass(false);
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
      setSubBassDb(clampBass(computed[1] ?? 0));
      setClarityDb(clampClarity(computed[7] ?? 0));
      setActivePodId(null);
      setActiveQuickProfileId(null);
      setMasterBypass(false);
      setAuditionMode('calibrated');
    },
    [],
  );

  const handleSelectDevice = (device: HardwareProfile) => {
    setActiveDevice(device);
    const remembered = deviceMappings[device.deviceFingerprint];
    if (remembered) {
      setActiveCurveId(remembered.curve_id);
      setCorrectionIntensity(remembered.compensation_strength);
      setActivityMode(remembered.activity_mode);
      setSubBassDb(clampBass(remembered.macro_knobs.bass));
      setClarityDb(clampClarity(remembered.macro_knobs.clarity));
      setSpatialWidthPct(remembered.macro_knobs.spatial);
      setBands([...remembered.bands_10]);
      setHpfEnabled(remembered.hpf_enabled);
      setMasterBypass(remembered.activity_mode === 'flat');
      const matchingPod = TUNER_PRESET_PODS.find((p) => p.id === remembered.active_preset_id);
      setActivePodId(matchingPod ? matchingPod.id : null);
      setAuditionMode('calibrated');
      showToast(`Smart Memory restored for ${device.name}`);
      return;
    }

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
    setActivityMode('custom');
    setMasterBypass(false);
    setBands((prev) => {
      const next = [...prev];
      next[index] = gainDb;
      return next;
    });
    if (index === 0 || index === 1) setSubBassDb(clampBass(gainDb));
    if (index === 6 || index === 7) setClarityDb(clampClarity(gainDb));
  };

  const handleSelectQuickProfile = (profileId: string) => {
    const prof = PRO_EQ_QUICK_PROFILES.find((p) => p.id === profileId);
    if (!prof) return;
    setActiveQuickProfileId(prof.id);
    setBands([...prof.bands]);
    setQMode(prof.qMode);
    setHpfEnabled(prof.hpfEnabled);
    setSubBassDb(clampBass(prof.bands[1] ?? 0));
    setClarityDb(clampClarity(prof.bands[7] ?? 0));
    setActivityMode('custom');
    setActivePresetTitle(prof.name);
    setActivePresetSlug(prof.id);
    setActivePodId(null);
    setActiveCommunityPresetId(null);
    setActiveSavedPresetId(null);
    setMasterBypass(false);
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
    setActivityMode('flat');
    setActiveQuickProfileId(null);
    setActivePodId('flat-bypass');
    setActiveCommunityPresetId(null);
    setActiveSavedPresetId(null);
    showToast('All 10 EQ bands reset to Flat 0.0 dB');
  };

  const computePreampDb = useCallback((): number => {
    if (!autoGainMakeup) return 0;
    const avgBoost = bands.reduce((a, b) => a + b, 0) / bands.length;
    return Number(Math.max(-6, Math.min(0, -avgBoost * 0.45)).toFixed(1));
  }, [autoGainMakeup, bands]);

  const handleExportApo = () => {
    const qVal = effectiveQ.toFixed(2);
    const preamp = computePreampDb();

    const lines = [
      `# SonicSwitch EqualizerAPO Configuration`,
      `# Device: ${activeDevice.name} (${activeDevice.deviceFingerprint})`,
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
    const shareSlug = generateShareSlug();
    const newPreset: SavedPreset = {
      id: generateUuidV4(),
      user_id: null,
      share_slug: shareSlug,
      name: title,
      activity_mode: activityMode,
      macro_knobs: {
        bass: subBassDb,
        clarity: clarityDb,
        spatial: spatialWidthPct,
      },
      bands_10: [...bands],
      preamp_db: computePreampDb(),
      q_mode: qMode,
      hpf_enabled: hpfEnabled,
      device_display_name: activeDevice.name,
      updated_at: new Date().toISOString(),
      is_deleted: false,
    };
    setSavedPresets((prev) => [newPreset, ...prev]);
    setActiveSavedPresetId(newPreset.id);
    setActivePresetTitle(title);
    setActivePresetSlug(shareSlug);
    setSaveModalOpen(false);
    showToast(`Saved '${title}' (Share ID: ${shareSlug})`);
  };

  // Community Vault handlers
  const handleApplyCommunityPreset = (preset: CommunityPreset) => {
    setBands([...preset.bands]);
    setSubBassDb(clampBass(preset.bands[1] ?? 0));
    setClarityDb(clampClarity(preset.bands[7] ?? 0));
    setActivityMode(preset.activityMode);
    setActiveCommunityPresetId(preset.id);
    setActiveSavedPresetId(null);
    setActivePresetTitle(preset.title);
    setActivePresetSlug(preset.slug);
    setActivePodId(null);
    setActiveQuickProfileId(null);
    setMasterBypass(false);
    setAuditionMode('calibrated');
    showToast(`'${preset.title}' loaded into DSP hardware!`);
  };

  const handleApplySavedPreset = (preset: SavedPreset) => {
    setBands([...preset.bands_10]);
    setQMode(preset.q_mode);
    setHpfEnabled(preset.hpf_enabled);
    setActivityMode(preset.activity_mode);
    setSubBassDb(clampBass(preset.macro_knobs.bass));
    setClarityDb(clampClarity(preset.macro_knobs.clarity));
    setSpatialWidthPct(preset.macro_knobs.spatial);
    setActiveSavedPresetId(preset.id);
    setActiveCommunityPresetId(null);
    setActivePresetTitle(preset.name);
    setActivePresetSlug(preset.share_slug);
    setActivePodId(null);
    setMasterBypass(preset.activity_mode === 'flat');
    setAuditionMode('calibrated');
    showToast(`Loaded '${preset.name}' into active DSP`);
  };

  const handleDeleteSavedPreset = (id: string) => {
    setSavedPresets((prev) => prev.filter((p) => p.id !== id));
    if (activeSavedPresetId === id) {
      setActiveSavedPresetId(null);
    }
    showToast('Removed preset from My Presets');
  };

  const activeCurveName =
    COMPENSATION_CURVES.find((c) => c.id === activeCurveId)?.name ?? 'Harman 2018';
  const isSmartMapped = Boolean(deviceMappings[activeDevice.deviceFingerprint]);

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
        onOpenPrivacy={() => setPrivacyModalOpen(true)}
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
              isSmartMapped={isSmartMapped}
              activePodId={activePodId}
              subBassDb={subBassDb}
              clarityDb={clarityDb}
              spatialWidthPct={spatialWidthPct}
              bands={bands}
              masterGainDb={masterGainDb}
              abBypassHold={abBypassHold}
              masterBypass={masterBypass}
              spectrumBars={spectrumBars}
              isPlayingAudio={isPlayingAudio}
              onSelectPod={handleSelectPod}
              onChangeSubBass={handleChangeSubBass}
              onChangeClarity={handleChangeClarity}
              onChangeSpatialWidth={handleChangeSpatialWidth}
              onChangeBand={handleChangeBand}
              onChangeMasterGain={setMasterGainDb}
              onAbHoldChange={setAbBypassHold}
              onToggleAudio={handleToggleAudio}
              onOpenFullProEq={() => setActiveTab('pro-eq')}
            />
          )}

          {activeTab === 'hardware' && (
            <HardwareProfilesView
              activeDevice={activeDevice}
              deviceMappings={deviceMappings}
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

      {/* Zero Audio Capture & Local-First Privacy Modal */}
      <PrivacyTrustModal
        isOpen={privacyModalOpen}
        privacy={privacySettings}
        deviceMappingsCount={Object.keys(deviceMappings).length}
        savedPresetsCount={savedPresets.length}
        onToggleTelemetry={() => {
          setPrivacySettings((prev) => {
            const next = { ...prev, optInTelemetry: !prev.optInTelemetry };
            showToast(
              next.optInTelemetry
                ? 'Anonymous diagnostics opted in'
                : 'Anonymous diagnostics disabled',
            );
            return next;
          });
        }}
        onClose={() => setPrivacyModalOpen(false)}
      />

      {/* Frosted Glass Bottom Navigation */}
      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}
