export type Settings = { glitch: boolean; scan: boolean; wifiOnly: boolean; autoplay: boolean };

export const DEFAULT_SETTINGS: Settings = { glitch: true, scan: true, wifiOnly: false, autoplay: true };
export const SETTINGS_KEY = 'soundpunk:settings:v1';

export function mergeSettings(raw: string | null): Settings {
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object' || Array.isArray(v)) return { ...DEFAULT_SETTINGS };
    const out = { ...DEFAULT_SETTINGS };
    for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
      if (typeof v[key] === 'boolean') out[key] = v[key];
    }
    return out;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
