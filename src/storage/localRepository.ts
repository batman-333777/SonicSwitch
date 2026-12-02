import { INITIAL_SAVED_PRESETS } from '../data/audioData';
import { DeviceMapping, PrivacySettings, SavedPreset } from '../types/audio';

const PRESETS_KEY = 'sonicswitch_presets_table_v2';
const DEVICE_MAPPINGS_KEY = 'sonicswitch_device_mappings_v2';
const PRIVACY_KEY = 'sonicswitch_privacy_settings_v1';

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function generateShareSlug(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let slug = '';
  for (let i = 0; i < 8; i++) {
    slug += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return slug;
}

export function loadPresetsTable(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedPreset[];
      if (Array.isArray(parsed)) {
        return parsed.filter((p) => !p.is_deleted);
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_SAVED_PRESETS;
}

export function savePresetsTable(presets: SavedPreset[]): void {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // ignore storage errors
  }
}

export function loadDeviceMappings(): Record<string, DeviceMapping> {
  try {
    const raw = localStorage.getItem(DEVICE_MAPPINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, DeviceMapping>;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function saveDeviceMappings(mappings: Record<string, DeviceMapping>): void {
  try {
    localStorage.setItem(DEVICE_MAPPINGS_KEY, JSON.stringify(mappings));
  } catch {
    // ignore storage errors
  }
}

export function loadPrivacySettings(): PrivacySettings {
  try {
    const raw = localStorage.getItem(PRIVACY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PrivacySettings;
      if (typeof parsed?.optInTelemetry === 'boolean') {
        return {
          optInTelemetry: parsed.optInTelemetry,
          zeroAudioCaptureVerified: true,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    optInTelemetry: false,
    zeroAudioCaptureVerified: true,
  };
}

export function savePrivacySettings(settings: PrivacySettings): void {
  try {
    localStorage.setItem(PRIVACY_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}
