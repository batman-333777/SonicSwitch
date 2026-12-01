export type TabId = 'quick-tuner' | 'hardware' | 'pro-eq' | 'community';

export type EqMode = 'parametric' | 'graphic';

export type QMode = 'pro' | 'wide' | 'sharp';

export type DemoTrackId = 'deep-synth' | 'orchestral' | 'fps-tactical';

export type CompensationCurveId = 'harman-2018' | 'free-field' | 'rtings' | 'custom-studio';

export type CommunityCategory = 'trending' | 'gaming' | 'audiophile' | 'cinema' | 'new';

export interface EqBand {
  id: number;
  freqHz: number;
  label: string;
  gainDb: number; // -12 to +12
  q: number;
}

export interface TunerPresetPod {
  id: string;
  name: string;
  badge: string;
  icon: string;
  description: string;
  metaLeft: string;
  metaRight: string;
  accent: 'cyan' | 'purple' | 'blue' | 'emerald';
  subBassDb: number;
  clarityDb: number;
  spatialWidthPct: number;
  bands: number[]; // 10 band gains
  hpfEnabled: boolean;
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
  name: string;
  brand: 'sony' | 'sennheiser' | 'apple' | 'bose' | 'audiotechnica' | 'iems';
  subtitle: string;
  shortSpec: string;
  connection: string;
  streamSpec: string;
  impedance: string;
  calibrationLabel: string;
  batteryPct: number | null;
  filterCount: number;
  imageUrl?: string;
  rawDeviationCurve: number[]; // 7 control points (-10 to +10 dB)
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
  bandBias: number[]; // subtle target weighting across 10 bands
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
  bands: number[];
  slug: string;
  svgPath: string;
  peakPoint: { x: number; y: number };
}

export interface SavedPreset {
  id: string;
  title: string;
  device: string;
  createdAt: string;
  bands: number[];
  qMode: QMode;
  hpfEnabled: boolean;
  subBassDb: number;
  clarityDb: number;
  spatialWidthPct: number;
}
