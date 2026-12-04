export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type GameMode = 'survival' | 'mission1' | 'mission2';

export type MissionRoute = 'escape' | 'champion' | 'world';

export type CameraMode = 'tps' | 'tactical';

export type ModelPackId = 'polyfork' | 'kaykit';

export type WeaponId = 'machete' | 'pistol' | 'rifle' | 'sniper' | 'grenade';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  role: string;
  keyHint: string;
  damage: number;
  range: number;
  cooldown: number;
  spread: number;
  projectileSpeed: number;
  magSize: number;
  reloadTime: number;
  knockback: number;
  isMelee?: boolean;
  isExplosive?: boolean;
  explosionRadius?: number;
  pelletCount?: number;
  color: string;
}

export type BotArchetype =
  | 'cacador'
  | 'fantasma'
  | 'loot_goblin'
  | 'camper'
  | 'mercador'
  | 'seguranca'
  | 'contato';

export type BotEmotionalState =
  | 'confiante'
  | 'cauteloso'
  | 'assustado'
  | 'ganancioso'
  | 'desesperado';

export type ReputationProfileKind =
  | 'Predador'
  | 'Fantasma'
  | 'Detetive'
  | 'Equilibrado'
  | 'Estratega'
  | 'Imprevisível'
  | 'Neutro';

export interface ReputationState {
  champion: number; // 0..100
  fugitive: number; // 0..100
  explorer: number; // 0..100
}

export type VegaSkillId =
  | 'c1'
  | 'c2'
  | 'c3'
  | 'c4'
  | 's1'
  | 's2'
  | 's3'
  | 's4'
  | 'u1'
  | 'u2'
  | 'u3'
  | 'u4';

export type AbilityPluginId =
  | 'gancho_eletrico'
  | 'gancho_duplo'
  | 'olho_cacador'
  | 'passos_fantasma'
  | 'pele_aco'
  | 'sucateiro_mestre'
  | 'sobrecarga_vital'
  | 'arremesso_pesado';

export type VegaSkinId = 'sucateira' | 'mercenaria' | 'eremita' | 'engenheira';

export type GanchoMode = 'pull_self' | 'pull_object';

export type VictoryRoute = 'champion' | 'escape' | 'mission_complete' | 'defeat';

export type DynamicEventType = 'none' | 'storm' | 'airdrop' | 'manhunt' | 'blackout';

export type PlayerControlMode = 'on_foot' | 'driving' | 'boating' | 'swimming';

export type VehicleKind = 'sedan' | 'taxi' | 'pickup' | 'hatchback' | 'boat';

export type BairroZone =
  | 'Centro / Praça'
  | 'Bairro Residencial'
  | 'Zona Industrial'
  | 'Mata / Colina'
  | 'Bairro Velho'
  | 'Rio / Lago';

export type InteractiveObjectKind =
  | 'door'
  | 'window'
  | 'tv'
  | 'radio'
  | 'lamp'
  | 'stove'
  | 'fridge'
  | 'bed'
  | 'fountain'
  | 'generator'
  | 'workbench'
  | 'alarm'
  | 'campfire'
  | 'tree'
  | 'rock'
  | 'berry'
  | 'diary'
  | 'photo'
  | 'old_radio'
  | 'crate'
  | 'barrel'
  | 'throwable_can'
  | 'boat'
  | 'vehicle';

export interface SoundPing {
  id: number;
  x: number;
  z: number;
  radius: number;
  kind: 'gunshot' | 'tv' | 'radio' | 'alarm' | 'generator' | 'engine' | 'horn' | 'glass' | 'lure' | 'door';
  ttl: number;
  maxTtl: number;
}

export interface MissionChoiceOption {
  id: string;
  label: string;
  subtitle: string;
  tone: 'champion' | 'fugitive' | 'explorer' | 'neutral';
}

export interface MissionChoicePrompt {
  id: string;
  speaker: string;
  title: string;
  description: string;
  options: MissionChoiceOption[];
}

export interface MissionProgressSnapshot {
  mode: GameMode;
  route: MissionRoute | null;
  sceneIndex: number;
  totalScenes: number;
  sceneTitle: string;
  objectiveText: string;
  checkpointReached: boolean;
  canRestoreCheckpoint: boolean;
}

export interface ActiveDialogueState {
  speaker: string;
  role: string;
  line: string;
  ttl: number;
}

export interface LimbInjuries {
  leg: boolean; // reduces move speed by 25%
  arm: boolean; // increases weapon spread by 75%
}

export interface SurvivalStats {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  hunger: number; // 0-100
  thirst: number; // 0-100
  temperature: number; // 0-100 (50 ideal)
  injuries: LimbInjuries;
}

export interface InventoryState {
  scrap: number;
  medkits: number;
  rations: number;
  traps: number;
  throwables: number;
  wood: number;
  intel: number; // 3 needed for Tower Escape Route
  ammo: Record<WeaponId, number>;
  mag: Record<WeaponId, number>;
}

export interface SectorState {
  id: number; // 0..8 in 3x3 grid
  name: string;
  row: number;
  col: number;
  status: 'safe' | 'warning' | 'collapsed';
  collapseTimer: number;
}

export interface ArenaPlugin {
  id: string;
  name: string;
  author: string;
  version: string;
  description: string;
  category: 'rules' | 'map' | 'mode';
  enabled: boolean;
  rating: number;
  rules: {
    gravityMultiplier: number;
    timeScale: number;
    damageMultiplier: number;
    knockbackMultiplier: number;
    botCount: number;
    nightDangerBoost: number;
    extraBarrels: number;
    extraCrates: number;
    fogTint?: string;
    groundTint?: string;
    startWithAllWeapons?: boolean;
  };
}

export interface SurvivorProfile {
  xp: number;
  level: number;
  matches: number;
  championWins: number;
  escapeWins: number;
  missionsCompleted: number;
  totalKills: number;
  reputation: ReputationState;
  unlockedSkills: VegaSkillId[];
  equippedPlugin: AbilityPluginId | null;
  selectedSkin: VegaSkinId;
  selectedLoadout: 'survivor' | 'stalker' | 'brawler';
}

export type BindableAction =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'jump'
  | 'dash'
  | 'sprint'
  | 'crouch'
  | 'reload'
  | 'interact'
  | 'gancho'
  | 'ganchoMode'
  | 'throwItem'
  | 'heal'
  | 'craft'
  | 'trap'
  | 'toggleAim'
  | 'cameraMode'
  | 'lightsHorn';

export type KeyBindings = Record<BindableAction, string>;

export type ColorblindMode = 'none' | 'deuteranopia' | 'protanopia' | 'tritanopia';

export type MerchantOfferId = 'medkit_pack' | 'ammo_crate' | 'trap_ration' | 'unlock_rifle' | 'unlock_sniper';

export interface AccessibilitySettings {
  highContrast: boolean;
  noFlashes: boolean;
  largeText: boolean;
  colorblindMode: ColorblindMode;
  assistedAim: boolean;
  cameraMode: CameraMode;
  modelPack: ModelPackId;
  touchControls: 'auto' | 'on' | 'off';
  touchAutoFire: boolean;
  touchScale: number; // 0.85..1.35
  stickSensitivity: number; // 0.6..1.8
  deadzone: number; // 0.08..0.30
  autoReload: boolean;
  crouchMode: 'toggle' | 'hold';
  rightClickGancho: boolean;
  scrollWheelSwitch: boolean;
  gamepadRumble: boolean;
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  keyBindings: KeyBindings;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind:
    | 'enemy'
    | 'elite'
    | 'merchant'
    | 'airdrop'
    | 'beacon'
    | 'intel'
    | 'vehicle'
    | 'boat'
    | 'safehouse'
    | 'mission'
    | 'sound';
  emotion?: BotEmotionalState;
}

export interface KillFeedEntry {
  id: number;
  text: string;
  tone: 'danger' | 'gold' | 'neutral';
  ttl: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  ghostHp: number;
  armor: number;
  maxArmor: number;
  stamina: number;
  maxStamina: number;
  hunger: number;
  thirst: number;
  temperature: number;
  injuries: LimbInjuries;
  activeWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  mag: number;
  magSize: number;
  reserveAmmo: number;
  reloading: boolean;
  reloadProgress: number;
  medkits: number;
  rations: number;
  scrap: number;
  wood: number;
  throwables: number;
  traps: number;
  intel: number;
  kills: number;
  survivorsAlive: number;
  totalSurvivors: number;
  timeOfDayHours: number;
  dayCount: number;
  isNight: boolean;
  activeEvent: DynamicEventType;
  eventTimer: number;
  radioMessage: string;
  sectors: SectorState[];
  playerX: number;
  playerZ: number;
  arenaRadius: number;
  inHazardSector: boolean;
  isHiddenInBush: boolean;
  isCrouching: boolean;
  isAirborne: boolean;
  isSwimming: boolean;
  assistedAim: boolean;
  cameraMode: CameraMode;
  ganchoMode: GanchoMode;
  ganchoCooldown: number;
  ganchoMaxCooldown: number;
  ganchoTargetLabel: string | null;
  lightsOn: boolean;
  nearbyPrompt: string | null;
  merchantAvailable: boolean;
  hitMarkerTone: 'none' | 'hit' | 'kill';
  beaconProgress: number;
  gamepadConnected: boolean;
  gamepadName: string;
  blips: MinimapBlip[];
  killFeed: KillFeedEntry[];
  score: number;
  playerMode: PlayerControlMode;
  vehicleName: string | null;
  vehicleHp: number;
  vehicleMaxHp: number;
  vehicleFuel: number;
  vehicleSpeedKmh: number;
  currentZone: BairroZone;
  insideBuildingName: string | null;
  activeDialogue: ActiveDialogueState | null;
  missionProgress: MissionProgressSnapshot | null;
  pendingChoice: MissionChoicePrompt | null;
  reputation: ReputationState;
  reputationProfile: ReputationProfileKind;
}

export interface RunSummary {
  outcome: VictoryRoute;
  mode: GameMode;
  timeSurvivedSec: number;
  kills: number;
  intelCollected: number;
  dayReached: number;
  score: number;
  xpEarned: number;
  causeOfEnd: string;
  repDeltas: ReputationState;
}
