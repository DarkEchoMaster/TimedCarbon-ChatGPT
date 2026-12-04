/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Timed Carbon — Global Audio Settings Store
 * Manages persistent Music (Synth-Wave) and Racing SFX mute & volume levels.
 */

export interface GlobalAudioSettings {
  musicMuted: boolean;
  musicVolume: number; // 0.0 - 1.0
  sfxMuted: boolean;
  sfxVolume: number; // 0.0 - 1.0
  ambientMuted: boolean;
  ambientVolume: number; // 0.0 - 1.0
}

const STORAGE_KEY = "timed_carbon_audio_settings";

const DEFAULT_SETTINGS: GlobalAudioSettings = {
  musicMuted: false,
  musicVolume: 0.42,
  sfxMuted: false,
  sfxVolume: 0.72,
  ambientMuted: false,
  ambientVolume: 0.36,
};

function clampVolume(v: unknown, fallback: number): number {
  if (typeof v !== "number" || Number.isNaN(v)) return fallback;
  return Math.max(0, Math.min(1, v));
}

function loadSettings(): GlobalAudioSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        musicMuted: typeof parsed.musicMuted === "boolean" ? parsed.musicMuted : DEFAULT_SETTINGS.musicMuted,
        musicVolume: clampVolume(parsed.musicVolume, DEFAULT_SETTINGS.musicVolume),
        sfxMuted: typeof parsed.sfxMuted === "boolean" ? parsed.sfxMuted : DEFAULT_SETTINGS.sfxMuted,
        sfxVolume: clampVolume(parsed.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
        ambientMuted: typeof parsed.ambientMuted === "boolean" ? parsed.ambientMuted : DEFAULT_SETTINGS.ambientMuted,
        ambientVolume: clampVolume(parsed.ambientVolume, DEFAULT_SETTINGS.ambientVolume),
      };
    }
  } catch {
    // Ignore storage read failure
  }
  return { ...DEFAULT_SETTINGS };
}

let currentSettings: GlobalAudioSettings = loadSettings();
const listeners = new Set<(settings: GlobalAudioSettings) => void>();

function saveSettings(next: GlobalAudioSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write failure
  }
}

export function getAudioSettings(): GlobalAudioSettings {
  return currentSettings;
}

export function updateAudioSettings(patch: Partial<GlobalAudioSettings>): GlobalAudioSettings {
  currentSettings = {
    musicMuted: patch.musicMuted !== undefined ? Boolean(patch.musicMuted) : currentSettings.musicMuted,
    musicVolume: patch.musicVolume !== undefined ? clampVolume(patch.musicVolume, currentSettings.musicVolume) : currentSettings.musicVolume,
    sfxMuted: patch.sfxMuted !== undefined ? Boolean(patch.sfxMuted) : currentSettings.sfxMuted,
    sfxVolume: patch.sfxVolume !== undefined ? clampVolume(patch.sfxVolume, currentSettings.sfxVolume) : currentSettings.sfxVolume,
    ambientMuted: patch.ambientMuted !== undefined ? Boolean(patch.ambientMuted) : currentSettings.ambientMuted,
    ambientVolume: patch.ambientVolume !== undefined ? clampVolume(patch.ambientVolume, currentSettings.ambientVolume) : currentSettings.ambientVolume,
  };
  saveSettings(currentSettings);
  listeners.forEach((cb) => {
    try {
      cb(currentSettings);
    } catch {
      // Ignore subscriber error
    }
  });
  return currentSettings;
}

export function subscribeAudioSettings(listener: (settings: GlobalAudioSettings) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetAudioSettings(): GlobalAudioSettings {
  return updateAudioSettings({ ...DEFAULT_SETTINGS });
}
