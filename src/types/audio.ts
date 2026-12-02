export type TabId = 'quick-tuner' | 'hardware' | 'pro-eq' | 'community';

export type EqMode = 'parametric' | 'graphic';

export type QMode = 'pro' | 'wide' | 'sharp';

export type DemoTrackId = 'deep-synth' | 'orchestral' | 'fps-tactical';

export type CompensationCurveId = 'harman-2018' | 'free-field' | 'rtings' | 'custom-studio';

export type CommunityCategory = 'trending' | 'gaming' | 'audiophile' | 'cinema' | 'new';

export type ActivityMode = 'flat' | 'music' | 'fps' | 'immersion' | 'voice' | 'custom';

export interface EqBand {
  id: number;
  freqHz: number;
  label: string;
  gainDb: number; // -12 to +12
  q: number;
}

export interface MacroKnobs {
  bass: number; // -9.0 to +9.0 dB
  clarity: number; // -8.0 to +8.0 dB
  spatial: number; // 0 to 100 %
}

export interface TunerPresetPod {
  id: string;
  activityMode: ActivityMode;
  name: string;
  badge: string;
  icon: string;
  description: string;
  metaLeft: string;
  metaRight: string;
  accent: 'cyan' | 'purple' | 'blue' | 'emerald' | 'neutral';
  subBassDb: number;
  clarityDb: number;
  spatialWidthPct: number;
  bands: number[]; // 10 band gains
  hpfEnabled: boolean;
  isBypass?: boolean;
}

export interface ProEqQuickProfile {
  id: string;
  name: string;
  bands: number[];
  qMode: QMode;
  hpfEnabled: boolean;
}

export interface HardwareProfile {
  id: string;
  deviceFingerprint: string;
  name: string;
  brand: 'sony' | 'sennheiser' | 'apple' | 'bose' | 'audiotechnica' | 'iems' | 'speakers';
  category: 'over-ear' | 'iem' | 'speaker';
  subtitle: string;
  shortSpec: string;
  connection: string;
  streamSpec: string;
  impedance: string;
  calibrationLabel: string;
  batteryPct: number | null;
  filterCount: number;
  imageUrl?: string;
  rawDeviationCurve: number[]; // 7 control points
  compensatedCurve: number[]; // 7 control points
  compensationBands: number[]; // 10 band AutoEq correction offsets
}

export interface CompensationCurveOption {
  id: CompensationCurveId;
  name: string;
  shortLabel: string;
  subtitle: string;
  icon: string;
  tint: 'cyan' | 'neutral' | 'purple';
  bandBias: number[];
}

export interface CommunityPreset {
  id: string;
  title: string;
  creator: string;
  timeAgo: string;
  verified: boolean;
  rating: number;
  importsLabel: string;
  importsCount: number;
  avatarUrl: string;
  highlightLabel: string;
  accent: 'cyan' | 'purple' | 'emerald' | 'coral';
  categories: CommunityCategory[];
  tags: string[];
  deviceTag: string;
  activityMode: ActivityMode;
  bands: number[];
  slug: string;
  svgPath: string;
  peakPoint: { x: number; y: number };
}

/**
 * Matches 06_DATA_SCHEMA.md `presets` table
 */
export interface SavedPreset {
  id: string; // UUIDv4
  user_id: string | null; // Null if local-only guest
  share_slug: string; // Short 8-char code or slug
  name: string;
  activity_mode: ActivityMode;
  macro_knobs: MacroKnobs;
  bands_10: number[]; // 10 float gain values in dB [-12.0 .. +12.0]
  preamp_db: number;
  q_mode: QMode;
  hpf_enabled: boolean;
  device_display_name: string;
  updated_at: string; // ISO UTC timestamp
  is_deleted: boolean; // Soft delete tombstone
}

/**
 * Matches 06_DATA_SCHEMA.md `device_mappings` table
 */
export interface DeviceMapping {
  device_fingerprint: string;
  device_display_name: string;
  headphone_profile_id: string;
  compensation_strength: number; // 0 to 100 (default 80)
  curve_id: CompensationCurveId;
  active_preset_id: string | null;
  activity_mode: ActivityMode;
  macro_knobs: MacroKnobs;
  bands_10: number[];
  hpf_enabled: boolean;
  updated_at: string;
}

export interface PrivacySettings {
  optInTelemetry: boolean;
  zeroAudioCaptureVerified: boolean;
}
