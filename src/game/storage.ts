import { DEFAULT_ACCESSIBILITY_SETTINGS, DEFAULT_KEY_BINDINGS } from './input';
import { DEFAULT_PLUGINS } from './plugins';
import { VEGA_PLUGINS, VEGA_SKINS, VEGA_SKILLS } from './rules';
import {
  AbilityPluginId,
  AccessibilitySettings,
  ArenaPlugin,
  CameraMode,
  ColorblindMode,
  KeyBindings,
  ModelPackId,
  SurvivorProfile,
  VegaSkillId,
  VegaSkinId,
} from './types';

export const PROFILE_KEY = 'the_arena_bairro_profile_v2';
export const PLUGINS_KEY = 'the_arena_plugins_v1';
export const SETTINGS_KEY = 'the_arena_bairro_settings_v2';

const STORAGE_VERSION = 2;

export const DEFAULT_PROFILE: SurvivorProfile = {
  xp: 0,
  level: 1,
  matches: 0,
  championWins: 0,
  escapeWins: 0,
  missionsCompleted: 0,
  totalKills: 0,
  reputation: {
    champion: 0,
    fugitive: 0,
    explorer: 0,
  },
  unlockedSkills: [],
  equippedPlugin: null,
  selectedSkin: 'sucateira',
  selectedLoadout: 'survivor',
};

interface StorageEnvelope<T> {
  v: number;
  checksum: string;
  data: T;
}

export function computeIntegrityChecksum(payload: string): string {
  let hash = 0x811c9dc5;
  const salted = `the_arena_v${STORAGE_VERSION}:${payload}`;
  for (let i = 0; i < salted.length; i++) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : fallback;
  return Math.max(min, Math.min(max, n));
}

function clampFloat(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, n));
}

const VALID_SKILLS = new Set<VegaSkillId>(VEGA_SKILLS.map((s) => s.id));
const VALID_PLUGINS = new Set<AbilityPluginId>(VEGA_PLUGINS.map((p) => p.id));
const VALID_SKINS = new Set<VegaSkinId>(VEGA_SKINS.map((s) => s.id));

export function sanitizeProfile(raw: unknown): SurvivorProfile {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const xp = clampInt(obj.xp, 0, 10_000_000, DEFAULT_PROFILE.xp);
  const loadout =
    obj.selectedLoadout === 'stalker' || obj.selectedLoadout === 'brawler' ? obj.selectedLoadout : 'survivor';

  const rawRep =
    obj.reputation && typeof obj.reputation === 'object'
      ? (obj.reputation as Record<string, unknown>)
      : {};

  const unlockedSkills: VegaSkillId[] = Array.isArray(obj.unlockedSkills)
    ? Array.from(
        new Set(
          obj.unlockedSkills.filter((id): id is VegaSkillId => typeof id === 'string' && VALID_SKILLS.has(id as VegaSkillId)),
        ),
      )
    : [];

  const equippedPlugin =
    typeof obj.equippedPlugin === 'string' && VALID_PLUGINS.has(obj.equippedPlugin as AbilityPluginId)
      ? (obj.equippedPlugin as AbilityPluginId)
      : null;

  const selectedSkin =
    typeof obj.selectedSkin === 'string' && VALID_SKINS.has(obj.selectedSkin as VegaSkinId)
      ? (obj.selectedSkin as VegaSkinId)
      : 'sucateira';

  return {
    xp,
    level: Math.max(1, Math.floor(xp / 350) + 1),
    matches: clampInt(obj.matches, 0, 1_000_000, DEFAULT_PROFILE.matches),
    championWins: clampInt(obj.championWins, 0, 1_000_000, DEFAULT_PROFILE.championWins),
    escapeWins: clampInt(obj.escapeWins, 0, 1_000_000, DEFAULT_PROFILE.escapeWins),
    missionsCompleted: clampInt(obj.missionsCompleted, 0, 1_000_000, DEFAULT_PROFILE.missionsCompleted),
    totalKills: clampInt(obj.totalKills, 0, 10_000_000, DEFAULT_PROFILE.totalKills),
    reputation: {
      champion: clampInt(rawRep.champion, 0, 100, 0),
      fugitive: clampInt(rawRep.fugitive, 0, 100, 0),
      explorer: clampInt(rawRep.explorer, 0, 100, 0),
    },
    unlockedSkills,
    equippedPlugin,
    selectedSkin,
    selectedLoadout: loadout,
  };
}

const VALID_COLORBLIND: ColorblindMode[] = ['none', 'deuteranopia', 'protanopia', 'tritanopia'];

export function sanitizeSettings(raw: unknown): AccessibilitySettings {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawBindings =
    obj.keyBindings && typeof obj.keyBindings === 'object' ? (obj.keyBindings as Record<string, unknown>) : {};
  const keyBindings: KeyBindings = { ...DEFAULT_KEY_BINDINGS };
  for (const key of Object.keys(DEFAULT_KEY_BINDINGS) as Array<keyof KeyBindings>) {
    const candidate = rawBindings[key];
    if (typeof candidate === 'string' && candidate.trim().length > 0 && candidate.length <= 24) {
      keyBindings[key] = candidate;
    }
  }

  const colorblindMode = VALID_COLORBLIND.includes(obj.colorblindMode as ColorblindMode)
    ? (obj.colorblindMode as ColorblindMode)
    : DEFAULT_ACCESSIBILITY_SETTINGS.colorblindMode;

  const cameraMode: CameraMode = obj.cameraMode === 'tactical' ? 'tactical' : 'tps';
  const modelPack: ModelPackId = obj.modelPack === 'kaykit' ? 'kaykit' : 'polyfork';
  const touchControls =
    obj.touchControls === 'on' || obj.touchControls === 'off' ? obj.touchControls : 'auto';
  const crouchMode = obj.crouchMode === 'hold' ? 'hold' : 'toggle';

  return {
    highContrast: typeof obj.highContrast === 'boolean' ? obj.highContrast : DEFAULT_ACCESSIBILITY_SETTINGS.highContrast,
    noFlashes: typeof obj.noFlashes === 'boolean' ? obj.noFlashes : DEFAULT_ACCESSIBILITY_SETTINGS.noFlashes,
    largeText: typeof obj.largeText === 'boolean' ? obj.largeText : DEFAULT_ACCESSIBILITY_SETTINGS.largeText,
    colorblindMode,
    assistedAim: typeof obj.assistedAim === 'boolean' ? obj.assistedAim : DEFAULT_ACCESSIBILITY_SETTINGS.assistedAim,
    cameraMode,
    modelPack,
    touchControls,
    touchAutoFire: typeof obj.touchAutoFire === 'boolean' ? obj.touchAutoFire : DEFAULT_ACCESSIBILITY_SETTINGS.touchAutoFire,
    touchScale: clampFloat(obj.touchScale, 0.85, 1.35, DEFAULT_ACCESSIBILITY_SETTINGS.touchScale),
    stickSensitivity: clampFloat(obj.stickSensitivity, 0.6, 1.8, DEFAULT_ACCESSIBILITY_SETTINGS.stickSensitivity),
    deadzone: clampFloat(obj.deadzone, 0.08, 0.3, DEFAULT_ACCESSIBILITY_SETTINGS.deadzone),
    autoReload: typeof obj.autoReload === 'boolean' ? obj.autoReload : DEFAULT_ACCESSIBILITY_SETTINGS.autoReload,
    crouchMode,
    rightClickGancho:
      typeof obj.rightClickGancho === 'boolean'
        ? obj.rightClickGancho
        : DEFAULT_ACCESSIBILITY_SETTINGS.rightClickGancho,
    scrollWheelSwitch:
      typeof obj.scrollWheelSwitch === 'boolean'
        ? obj.scrollWheelSwitch
        : DEFAULT_ACCESSIBILITY_SETTINGS.scrollWheelSwitch,
    gamepadRumble:
      typeof obj.gamepadRumble === 'boolean' ? obj.gamepadRumble : DEFAULT_ACCESSIBILITY_SETTINGS.gamepadRumble,
    masterVolume: clampFloat(obj.masterVolume, 0, 1, DEFAULT_ACCESSIBILITY_SETTINGS.masterVolume),
    sfxVolume: clampFloat(obj.sfxVolume, 0, 1, DEFAULT_ACCESSIBILITY_SETTINGS.sfxVolume),
    muted: typeof obj.muted === 'boolean' ? obj.muted : DEFAULT_ACCESSIBILITY_SETTINGS.muted,
    keyBindings,
  };
}

export function sanitizePlugins(raw: unknown): ArenaPlugin[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_PLUGINS;
  const clean: ArenaPlugin[] = [];
  for (const item of raw.slice(0, 24)) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    if (typeof p.id !== 'string' || typeof p.name !== 'string' || p.name.trim().length < 2) continue;
    const rulesObj = p.rules && typeof p.rules === 'object' ? (p.rules as Record<string, unknown>) : {};
    clean.push({
      id: p.id.slice(0, 48),
      name: p.name.trim().slice(0, 40),
      author: typeof p.author === 'string' && p.author.trim() ? p.author.trim().slice(0, 32) : 'Comunidade',
      version: typeof p.version === 'string' ? p.version.slice(0, 12) : '1.0',
      description:
        typeof p.description === 'string' && p.description.trim()
          ? p.description.trim().slice(0, 160)
          : 'Plugin da Arena',
      category: p.category === 'map' || p.category === 'mode' ? p.category : 'rules',
      enabled: Boolean(p.enabled),
      rating: clampFloat(p.rating, 1, 5, 4.5),
      rules: {
        gravityMultiplier: clampFloat(rulesObj.gravityMultiplier, 0.2, 2.5, 1.0),
        timeScale: clampFloat(rulesObj.timeScale, 0.4, 4.0, 1.0),
        damageMultiplier: clampFloat(rulesObj.damageMultiplier, 0.5, 3.0, 1.0),
        knockbackMultiplier: clampFloat(rulesObj.knockbackMultiplier, 0.5, 3.0, 1.0),
        botCount: clampInt(rulesObj.botCount, 4, 16, 9),
        nightDangerBoost: clampFloat(rulesObj.nightDangerBoost, 1.0, 2.5, 1.2),
        extraBarrels: clampInt(rulesObj.extraBarrels, 0, 20, 0),
        extraCrates: clampInt(rulesObj.extraCrates, 0, 20, 0),
        fogTint: typeof rulesObj.fogTint === 'string' ? rulesObj.fogTint.slice(0, 16) : undefined,
        groundTint: typeof rulesObj.groundTint === 'string' ? rulesObj.groundTint.slice(0, 16) : undefined,
        startWithAllWeapons: Boolean(rulesObj.startWithAllWeapons),
      },
    });
  }
  return clean.length > 0 ? clean : DEFAULT_PLUGINS;
}

export function serializeVerified<T>(data: T): string {
  const payload = JSON.stringify(data);
  const envelope: StorageEnvelope<T> = {
    v: STORAGE_VERSION,
    checksum: computeIntegrityChecksum(payload),
    data,
  };
  return JSON.stringify(envelope);
}

export function deserializeVerified<T>(
  raw: string | null,
  sanitize: (input: unknown) => T,
  fallback: T,
): { value: T; recovered: boolean } {
  if (!raw) return { value: fallback, recovered: false };
  try {
    const parsed = JSON.parse(raw) as Partial<StorageEnvelope<unknown>> | Record<string, unknown>;
    if (
      parsed &&
      typeof parsed === 'object' &&
      'v' in parsed &&
      'checksum' in parsed &&
      'data' in parsed &&
      typeof parsed.checksum === 'string'
    ) {
      const payload = JSON.stringify(parsed.data);
      const expected = computeIntegrityChecksum(payload);
      if (parsed.checksum !== expected) {
        return { value: fallback, recovered: true };
      }
      return { value: sanitize(parsed.data), recovered: false };
    }
    return { value: sanitize(parsed), recovered: false };
  } catch {
    return { value: fallback, recovered: true };
  }
}

function readSlot<T>(key: string, sanitize: (input: unknown) => T, fallback: T): T {
  try {
    const primary = deserializeVerified(localStorage.getItem(key), sanitize, fallback);
    if (!primary.recovered) return primary.value;
    const backup = deserializeVerified(localStorage.getItem(`${key}_bak`), sanitize, fallback);
    if (!backup.recovered) return backup.value;
  } catch {
    // ignore localStorage access failures
  }
  return fallback;
}

function writeSlot<T>(key: string, data: T): void {
  try {
    const encoded = serializeVerified(data);
    localStorage.setItem(key, encoded);
    localStorage.setItem(`${key}_bak`, encoded);
  } catch {
    // ignore quota / privacy-mode errors
  }
}

export function loadProfile(): SurvivorProfile {
  return readSlot(PROFILE_KEY, sanitizeProfile, DEFAULT_PROFILE);
}

export function saveProfile(profile: SurvivorProfile): void {
  writeSlot(PROFILE_KEY, sanitizeProfile(profile));
}

export function resetProfile(): SurvivorProfile {
  const fresh: SurvivorProfile = {
    ...DEFAULT_PROFILE,
    reputation: { ...DEFAULT_PROFILE.reputation },
    unlockedSkills: [],
  };
  saveProfile(fresh);
  return fresh;
}

export function loadSettings(): AccessibilitySettings {
  return readSlot(SETTINGS_KEY, sanitizeSettings, DEFAULT_ACCESSIBILITY_SETTINGS);
}

export function saveSettings(settings: AccessibilitySettings): void {
  writeSlot(SETTINGS_KEY, sanitizeSettings(settings));
}

export function loadPlugins(): ArenaPlugin[] {
  return readSlot(PLUGINS_KEY, sanitizePlugins, DEFAULT_PLUGINS);
}

export function savePlugins(plugins: ArenaPlugin[]): void {
  writeSlot(PLUGINS_KEY, sanitizePlugins(plugins));
}
