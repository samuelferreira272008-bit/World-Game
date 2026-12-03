import { classifyReputationProfile } from './emergentAi';
import {
  AbilityPluginId,
  BairroZone,
  ColorblindMode,
  GameMode,
  InventoryState,
  MerchantOfferId,
  ReputationState,
  SectorState,
  SurvivalStats,
  SurvivorProfile,
  VegaSkillId,
  VegaSkinId,
  VehicleKind,
  VictoryRoute,
  WeaponDef,
  WeaponId,
} from './types';

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  machete: {
    id: 'machete',
    name: 'Facão de Sucata',
    role: 'Curta · Quebra Madeira',
    keyHint: '1',
    damage: 34,
    range: 3.1,
    cooldown: 0.42,
    spread: 0.55,
    projectileSpeed: 0,
    magSize: 0,
    reloadTime: 0,
    knockback: 14,
    isMelee: true,
    color: '#d97706',
  },
  pistol: {
    id: 'pistol',
    name: 'Pistola 9mm',
    role: 'Média · Ágil',
    keyHint: '2',
    damage: 24,
    range: 28,
    cooldown: 0.28,
    spread: 0.045,
    projectileSpeed: 54,
    magSize: 12,
    reloadTime: 1.15,
    knockback: 7,
    color: '#f59e0b',
  },
  rifle: {
    id: 'rifle',
    name: 'Fuzil Caçador',
    role: 'Média · Rajada',
    keyHint: '3',
    damage: 18,
    range: 34,
    cooldown: 0.13,
    spread: 0.075,
    projectileSpeed: 64,
    magSize: 24,
    reloadTime: 1.55,
    knockback: 5,
    color: '#fbbf24',
  },
  sniper: {
    id: 'sniper',
    name: 'Rifle Longo',
    role: 'Longa · Alto Impacto',
    keyHint: '4',
    damage: 66,
    range: 54,
    cooldown: 1.05,
    spread: 0.008,
    projectileSpeed: 92,
    magSize: 5,
    reloadTime: 1.9,
    knockback: 18,
    color: '#38bdf8',
  },
  grenade: {
    id: 'grenade',
    name: 'Carga Frag',
    role: 'Área · Física Explosiva',
    keyHint: '5',
    damage: 78,
    range: 20,
    cooldown: 1.15,
    spread: 0.03,
    projectileSpeed: 21,
    magSize: 2,
    reloadTime: 1.6,
    knockback: 26,
    isExplosive: true,
    explosionRadius: 6.2,
    color: '#ef4444',
  },
};

export interface VegaSkillNodeDef {
  id: VegaSkillId;
  branch: 'combate' | 'sobrevivencia' | 'utilidade';
  tier: 1 | 2 | 3 | 4;
  title: string;
  effect: string;
  requires?: VegaSkillId;
}

export const VEGA_SKILLS: VegaSkillNodeDef[] = [
  // Combate
  { id: 'c1', branch: 'combate', tier: 1, title: 'C1 · Golpe Preciso', effect: '+15% dano em corpo-a-corpo e facão.' },
  { id: 'c2', branch: 'combate', tier: 2, title: 'C2 · Gancho Brutal', effect: 'Puxar objetos e inimigos causa +20 de impacto.', requires: 'c1' },
  { id: 'c3', branch: 'combate', tier: 3, title: 'C3 · Recarga Rápida', effect: '+25% velocidade de recarga em armas.', requires: 'c2' },
  { id: 'c4', branch: 'combate', tier: 4, title: 'C4 · Tiro Certeiro', effect: 'Primeiro tiro após usar o Gancho ganha +35% dano.', requires: 'c3' },
  // Sobrevivência
  { id: 's1', branch: 'sobrevivencia', tier: 1, title: 'S1 · Olho Aguçado', effect: 'Alcance do Olho de Sucata sobe de 8m para 12m.' },
  { id: 's2', branch: 'sobrevivencia', tier: 2, title: 'S2 · Pele Dura', effect: '-10% de dano recebido em combate.', requires: 's1' },
  { id: 's3', branch: 'sobrevivencia', tier: 3, title: 'S3 · Fome Lenta', effect: '-20% perda de fome e sede ao explorar.', requires: 's2' },
  { id: 's4', branch: 'sobrevivencia', tier: 4, title: 'S4 · Segundo Fôlego', effect: 'Quando vida cai abaixo de 20%, recupera 30% HP.', requires: 's3' },
  // Utilidade
  { id: 'u1', branch: 'utilidade', tier: 1, title: 'U1 · Cabo Rápido', effect: '-20% cooldown do Gancho de Sucata (6.4s).' },
  { id: 'u2', branch: 'utilidade', tier: 2, title: 'U2 · Cabo Longo', effect: '+35% alcance máximo do Gancho (até 30m).', requires: 'u1' },
  { id: 'u3', branch: 'utilidade', tier: 3, title: 'U3 · Mãos Leves', effect: '+30% velocidade ao abrir caixas e objetos.', requires: 'u2' },
  { id: 'u4', branch: 'utilidade', tier: 4, title: 'U4 · Mestre do Gancho', effect: 'Gancho permite segurar objetos e ganhar 2 cargas.', requires: 'u3' },
];

export interface AbilityPluginDef {
  id: AbilityPluginId;
  name: string;
  effect: string;
  tradeoff: string;
}

export const VEGA_PLUGINS: AbilityPluginDef[] = [
  { id: 'gancho_eletrico', name: 'Gancho Elétrico', effect: 'Atordoa o alvo atingido por 1.8s.', tradeoff: '+2s cooldown' },
  { id: 'gancho_duplo', name: 'Gancho Duplo', effect: 'Permite 2 usos seguidos do Gancho.', tradeoff: '-20% alcance' },
  { id: 'olho_cacador', name: 'Olho de Caçador', effect: 'Marca inimigos atrás de paredes próximas.', tradeoff: 'Não destaca loot' },
  { id: 'passos_fantasma', name: 'Passos de Fantasma', effect: 'Correr faz menos ruído tático (-40% raio).', tradeoff: '-10% velocidade máx.' },
  { id: 'pele_aco', name: 'Pele de Aço', effect: '+25 vida máxima inicial.', tradeoff: '-15% velocidade de sprint' },
  { id: 'sucateiro_mestre', name: 'Sucateiro Mestre', effect: 'Dobra a sucata obtida em caixas e objetos.', tradeoff: 'Inimigos caem menos balas' },
  { id: 'sobrecarga_vital', name: 'Sobrecarga Vital', effect: 'Kits médicos curam +35% extra.', tradeoff: '+30% custo de stamina ao pular' },
  { id: 'arremesso_pesado', name: 'Arremesso Pesado', effect: 'Latas e objetos arremessados causam 25 dano.', tradeoff: 'Menor distância de lançamento' },
];

export interface VegaSkinDef {
  id: VegaSkinId;
  name: string;
  lore: string;
  suitHex: number;
  trimHex: number;
  visorHex: number;
  cableCss: string;
}

export const VEGA_SKINS: VegaSkinDef[] = [
  {
    id: 'sucateira',
    name: 'Sucateira (Padrão)',
    lore: 'Casaco gasto do Bairro Velho, ganchos enferrujados e faísca âmbar.',
    suitHex: 0x3b4d3b,
    trimHex: 0xd97706,
    visorHex: 0x38bdf8,
    cableCss: '#f59e0b',
  },
  {
    id: 'mercenaria',
    name: 'Mercenária',
    lore: 'Colete tático escuro e cabo de aço reforçado (Rota Campeão).',
    suitHex: 0x26292e,
    trimHex: 0xef4444,
    visorHex: 0xf87171,
    cableCss: '#ef4444',
  },
  {
    id: 'eremita',
    name: 'Eremita',
    lore: 'Manto de folhagem da Mata e corda de fibra silenciosa (Rota Fuga).',
    suitHex: 0x1e3a2f,
    trimHex: 0x4ade80,
    visorHex: 0x86efac,
    cableCss: '#4ade80',
  },
  {
    id: 'engenheira',
    name: 'Engenheira',
    lore: 'Macacão da Zona Industrial com bobina elétrica azulada (Rota Mundo).',
    suitHex: 0x1e3a5f,
    trimHex: 0x38bdf8,
    visorHex: 0x7dd3fc,
    cableCss: '#38bdf8',
  },
];

export function getAvailableSkillPoints(profile: SurvivorProfile): number {
  const earned = Math.min(12, Math.max(2, profile.level + 1)); // Start with 2 points at Lv1 so player can build immediately
  return Math.max(0, earned - profile.unlockedSkills.length);
}

export function canUnlockSkill(profile: SurvivorProfile, skillId: VegaSkillId): boolean {
  if (profile.unlockedSkills.includes(skillId)) return false;
  if (getAvailableSkillPoints(profile) <= 0) return false;
  const def = VEGA_SKILLS.find((s) => s.id === skillId);
  if (!def) return false;
  if (def.requires && !profile.unlockedSkills.includes(def.requires)) return false;
  return true;
}

export interface VegaComputedBonuses {
  ganchoCooldown: number;
  ganchoRange: number;
  ganchoCharges: number;
  ganchoDamage: number;
  ganchoStunSec: number;
  olhoRadius: number;
  olhoTracksEnemies: boolean;
  olhoTracksLoot: boolean;
  lootSpeedMult: number;
  scrapGainMult: number;
  meleeMult: number;
  reloadSpeedMult: number;
  postGanchoShotBonus: number;
  damageTakenMult: number;
  needsDrainMult: number;
  noiseMult: number;
  moveSpeedMult: number;
  maxHpBonus: number;
  healBoostMult: number;
  throwDamage: number;
  secondWindAvailable: boolean;
}

export function computeVegaBonuses(profile: SurvivorProfile): VegaComputedBonuses {
  const has = (id: VegaSkillId) => profile.unlockedSkills.includes(id);
  const plugin = profile.equippedPlugin;

  const combatDone = has('c1') && has('c2') && has('c3') && has('c4');
  const survDone = has('s1') && has('s2') && has('s3') && has('s4');
  const utilDone = has('u1') && has('u2') && has('u3') && has('u4');

  let ganchoCooldown = 8.0 * (has('u1') ? 0.8 : 1.0);
  let ganchoRange = 22 * (has('u2') ? 1.35 : 1.0);
  let ganchoCharges = has('u4') ? 2 : 1;
  let ganchoDamage = has('c2') ? 22 : 10;
  let ganchoStunSec = 0;

  if (plugin === 'gancho_eletrico') {
    ganchoStunSec = 1.8;
    ganchoCooldown += 2.0;
  } else if (plugin === 'gancho_duplo') {
    ganchoCharges += 1;
    ganchoRange *= 0.8;
  }

  return {
    ganchoCooldown: Math.max(3.5, ganchoCooldown),
    ganchoRange,
    ganchoCharges,
    ganchoDamage,
    ganchoStunSec,
    olhoRadius: (has('s1') ? 12 : 8) + (utilDone ? 2 : 0),
    olhoTracksEnemies: plugin === 'olho_cacador',
    olhoTracksLoot: plugin !== 'olho_cacador',
    lootSpeedMult: 1.2 * (has('u3') ? 1.3 : 1.0), // Base +20% Olho de Sucata
    scrapGainMult: plugin === 'sucateiro_mestre' ? 2.0 : 1.2,
    meleeMult: (has('c1') ? 1.15 : 1.0) * (combatDone ? 1.1 : 1.0),
    reloadSpeedMult: has('c3') ? 1.25 : 1.0,
    postGanchoShotBonus: has('c4') ? 1.35 : 1.0,
    damageTakenMult: (has('s2') ? 0.9 : 1.0) * (survDone ? 0.92 : 1.0),
    needsDrainMult: has('s3') ? 0.8 : 1.0,
    noiseMult: plugin === 'passos_fantasma' ? 0.6 : 1.0,
    moveSpeedMult:
      plugin === 'passos_fantasma'
        ? 0.9
        : plugin === 'pele_aco'
          ? 0.92
          : utilDone
            ? 1.06
            : 1.0,
    maxHpBonus: plugin === 'pele_aco' ? 25 : 0,
    healBoostMult: (plugin === 'sobrecarga_vital' ? 1.35 : 1.0) * (survDone ? 1.1 : 1.0),
    throwDamage: plugin === 'arremesso_pesado' ? 25 : 10,
    secondWindAvailable: has('s4'),
  };
}

export const SECTOR_NAMES = [
  'Noroeste · Mata/Colina',
  'Norte · Bairro Velho',
  'Nordeste · Subestação',
  'Oeste · Residencial',
  'Centro · Praça',
  'Leste · Industrial',
  'Sudoeste · Margem Oeste',
  'Sul · Ponte de Pedra',
  'Sudeste · Lago & Ilha',
];

export function createInitialSectors(): SectorState[] {
  return SECTOR_NAMES.map((name, idx) => ({
    id: idx,
    name,
    row: Math.floor(idx / 3),
    col: idx % 3,
    status: 'safe',
    collapseTimer: 0,
  }));
}

export function getSectorIndexAt(x: number, z: number, arenaHalfSize: number): number {
  const cellSize = (arenaHalfSize * 2) / 3;
  const col = Math.max(0, Math.min(2, Math.floor((x + arenaHalfSize) / cellSize)));
  const row = Math.max(0, Math.min(2, Math.floor((z + arenaHalfSize) / cellSize)));
  return row * 3 + col;
}

export function advanceSectorCollapse(
  sectors: SectorState[],
  elapsedSec: number,
  collapseOrder: number[],
): SectorState[] {
  const warningLead = 12;
  const interval = 34;
  return sectors.map((sector) => {
    const orderIdx = collapseOrder.indexOf(sector.id);
    if (orderIdx === -1) return sector;
    const triggerAt = 32 + orderIdx * interval;
    if (elapsedSec >= triggerAt) {
      return { ...sector, status: 'collapsed', collapseTimer: 0 };
    }
    if (elapsedSec >= triggerAt - warningLead) {
      return { ...sector, status: 'warning', collapseTimer: Math.ceil(triggerAt - elapsedSec) };
    }
    return { ...sector, status: 'safe', collapseTimer: 0 };
  });
}

export function getBairroZoneAt(x: number, z: number): BairroZone {
  if (z > 36) return 'Rio / Lago';
  if (z < -26) {
    if (x < -18) return 'Mata / Colina';
    return 'Bairro Velho';
  }
  if (x > 26) return 'Zona Industrial';
  if (x < -24) return 'Bairro Residencial';
  return 'Centro / Praça';
}

export function createInitialStats(
  loadout: SurvivorProfile['selectedLoadout'],
  maxHpBonus = 0,
): SurvivalStats {
  const maxHp = (loadout === 'brawler' ? 120 : 100) + maxHpBonus;
  const maxStamina = loadout === 'stalker' ? 125 : 100;
  return {
    hp: maxHp,
    maxHp,
    stamina: maxStamina,
    maxStamina,
    hunger: 92,
    thirst: 92,
    temperature: 54,
    injuries: { leg: false, arm: false },
  };
}

export function createInitialInventory(loadout: SurvivorProfile['selectedLoadout'], allWeapons: boolean): InventoryState {
  return {
    scrap: loadout === 'survivor' ? 25 : 16,
    medkits: loadout === 'survivor' ? 2 : 1,
    rations: 2,
    traps: loadout === 'stalker' ? 2 : 1,
    throwables: 3,
    wood: 2,
    intel: 0,
    ammo: {
      machete: 0,
      pistol: 36,
      rifle: allWeapons ? 72 : 24,
      sniper: allWeapons ? 15 : 5,
      grenade: allWeapons ? 4 : 2,
    },
    mag: {
      machete: 0,
      pistol: 12,
      rifle: 24,
      sniper: 5,
      grenade: 2,
    },
  };
}

export function applyDamageWithLimbRisk(
  stats: SurvivalStats,
  rawDamage: number,
  sourceType: 'bullet' | 'melee' | 'explosion' | 'hazard',
  roll: number,
): SurvivalStats {
  const nextHp = Math.max(0, stats.hp - Math.max(0, rawDamage));
  const injuries = { ...stats.injuries };
  if (rawDamage >= 14 && sourceType !== 'hazard' && nextHp > 0) {
    if (roll < 0.16) injuries.leg = true;
    else if (roll >= 0.16 && roll < 0.30) injuries.arm = true;
  }
  return {
    ...stats,
    hp: nextHp,
    injuries,
  };
}

export function applyMedkit(
  stats: SurvivalStats,
  inventory: InventoryState,
  healMult = 1.0,
): { applied: boolean; stats: SurvivalStats; inventory: InventoryState } {
  if (inventory.medkits <= 0) {
    return { applied: false, stats, inventory };
  }
  const needsHeal = stats.hp < stats.maxHp || stats.injuries.leg || stats.injuries.arm;
  if (!needsHeal) {
    return { applied: false, stats, inventory };
  }
  return {
    applied: true,
    stats: {
      ...stats,
      hp: Math.min(stats.maxHp, Math.round(stats.hp + 48 * healMult)),
      injuries: { leg: false, arm: false },
    },
    inventory: {
      ...inventory,
      medkits: inventory.medkits - 1,
    },
  };
}

export function craftSupply(
  recipe: 'ammo' | 'medkit' | 'trap' | 'throwable',
  inventory: InventoryState,
): { crafted: boolean; inventory: InventoryState } {
  const costs: Record<'ammo' | 'medkit' | 'trap' | 'throwable', number> = {
    ammo: 12,
    medkit: 20,
    trap: 15,
    throwable: 6,
  };
  const cost = costs[recipe];
  if (inventory.scrap < cost) {
    return { crafted: false, inventory };
  }
  const next: InventoryState = {
    ...inventory,
    scrap: inventory.scrap - cost,
    ammo: { ...inventory.ammo },
  };
  if (recipe === 'ammo') {
    next.ammo.pistol += 12;
    next.ammo.rifle += 24;
    next.ammo.sniper += 4;
  } else if (recipe === 'medkit') {
    next.medkits += 1;
  } else if (recipe === 'throwable') {
    next.throwables += 2;
  } else {
    next.traps += 1;
  }
  return { crafted: true, inventory: next };
}

export function reloadWeapon(
  weaponId: WeaponId,
  inventory: InventoryState,
): { reloaded: boolean; inventory: InventoryState } {
  const def = WEAPONS[weaponId];
  if (def.magSize <= 0) return { reloaded: false, inventory };
  const currentMag = inventory.mag[weaponId];
  const reserve = inventory.ammo[weaponId];
  const needed = def.magSize - currentMag;
  if (needed <= 0 || reserve <= 0) return { reloaded: false, inventory };
  const transfer = Math.min(needed, reserve);
  return {
    reloaded: true,
    inventory: {
      ...inventory,
      mag: { ...inventory.mag, [weaponId]: currentMag + transfer },
      ammo: { ...inventory.ammo, [weaponId]: reserve - transfer },
    },
  };
}

export function stepSurvivalNeeds(
  stats: SurvivalStats,
  dt: number,
  isSprinting: boolean,
  isNight: boolean,
  inHazardSector: boolean,
  drainMult = 1.0,
  isSwimming = false,
): SurvivalStats {
  const hungerDrain = (isSprinting ? 0.42 : 0.2) * drainMult * dt;
  const thirstDrain = (isSprinting ? 0.52 : 0.25) * drainMult * dt;
  const targetTemp = isSwimming ? 24 : isNight ? 32 : 56;
  const tempDelta = (targetTemp - stats.temperature) * Math.min(1, dt * 0.15);

  const hunger = Math.max(0, stats.hunger - hungerDrain);
  const thirst = Math.max(0, stats.thirst - thirstDrain);
  const temperature = Math.max(0, Math.min(100, stats.temperature + tempDelta));

  let stamina = stats.stamina;
  if (isSwimming) {
    stamina = Math.max(0, stamina - 14 * dt);
  } else if (isSprinting) {
    stamina = Math.max(0, stamina - 26 * dt);
  } else {
    const regenRate = hunger > 25 && thirst > 25 ? 22 : 11;
    stamina = Math.min(stats.maxStamina, stamina + regenRate * dt);
  }

  let hp = stats.hp;
  if (hunger <= 0 || thirst <= 0) {
    hp = Math.max(0, hp - 1.4 * dt);
  }
  if (inHazardSector) {
    hp = Math.max(0, hp - 7.5 * dt);
  }
  if (isSwimming && stamina <= 0.5) {
    // Slow drowning hazard if stamina empties in deep water
    hp = Math.max(0, hp - 6.0 * dt);
  }

  return {
    ...stats,
    hp,
    stamina,
    hunger,
    thirst,
    temperature,
  };
}

export function computeEffectiveMoveSpeed(
  stats: SurvivalStats,
  isSprinting: boolean,
  isCrouching: boolean,
  moveSpeedMult = 1.0,
  isSwimming = false,
): number {
  let base = 9.4 * moveSpeedMult;
  if (isSwimming) base *= 0.58;
  else if (isSprinting && stats.stamina > 2 && !isCrouching) base *= 1.42;
  if (isCrouching && !isSwimming) base *= 0.62;
  if (stats.injuries.leg) base *= 0.75;
  return base;
}

export function computeWeaponSpread(def: WeaponDef, stats: SurvivalStats, isCrouching: boolean): number {
  let spread = def.spread;
  if (isCrouching) spread *= 0.65;
  if (stats.injuries.arm) spread *= 1.75;
  return spread;
}

export function checkVictoryCondition(params: {
  mode: GameMode;
  playerHp: number;
  survivorsAlive: number;
  beaconProgress: number;
  intelCollected: number;
  missionCompleted?: boolean;
}): VictoryRoute | null {
  if (params.playerHp <= 0) return 'defeat';
  if (params.mode !== 'survival') {
    if (params.missionCompleted) return 'mission_complete';
    return null;
  }
  if (params.intelCollected >= 3 && params.beaconProgress >= 1) return 'escape';
  if (params.survivorsAlive <= 1) return 'champion';
  return null;
}

export function computeRunRewards(params: {
  outcome: VictoryRoute;
  timeSurvivedSec: number;
  kills: number;
  intelCollected: number;
}): { score: number; xpEarned: number } {
  const survivalScore = Math.round(params.timeSurvivedSec * 6);
  const killScore = params.kills * 180;
  const intelScore = params.intelCollected * 250;
  const routeBonus =
    params.outcome === 'escape'
      ? 1200
      : params.outcome === 'mission_complete'
        ? 1100
        : params.outcome === 'champion'
          ? 900
          : 0;
  const score = survivalScore + killScore + intelScore + routeBonus;
  const xpEarned = Math.max(25, Math.round(score * 0.28));
  return { score, xpEarned };
}

export function selectAssistedAimTarget(
  playerX: number,
  playerZ: number,
  aimDirX: number,
  aimDirZ: number,
  maxRange: number,
  candidates: Array<{ id: string; x: number; z: number; hp: number }>,
): { x: number; z: number } | null {
  let best: { x: number; z: number; score: number } | null = null;
  const coneCos = Math.cos(0.45);
  for (const c of candidates) {
    if (c.hp <= 0) continue;
    const dx = c.x - playerX;
    const dz = c.z - playerZ;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.2 || dist > maxRange) continue;
    const nx = dx / dist;
    const nz = dz / dist;
    const dot = nx * aimDirX + nz * aimDirZ;
    if (dot < coneCos) continue;
    const score = dot * 2.0 - dist / maxRange;
    if (!best || score > best.score) {
      best = { x: c.x, z: c.z, score };
    }
  }
  return best ? { x: best.x, z: best.z } : null;
}

export function computeDayClock(elapsedSec: number, timeScale: number): {
  hour: number;
  day: number;
  isNight: boolean;
} {
  const hoursElapsed = (elapsedSec * timeScale) / 10;
  const totalHours = 8 + hoursElapsed;
  const day = Math.floor(totalHours / 24) + 1;
  const hour = totalHours % 24;
  const isNight = hour >= 19.5 || hour < 5.5;
  return { hour, day, isNight };
}

export function stepJumpPhysics(params: {
  y: number;
  vy: number;
  coyoteTimer: number;
  jumpRequested: boolean;
  stamina: number;
  gravityMultiplier: number;
  dt: number;
}): {
  y: number;
  vy: number;
  coyoteTimer: number;
  jumped: boolean;
  landed: boolean;
  staminaCost: number;
} {
  const { dt, gravityMultiplier } = params;
  let { y, vy, coyoteTimer } = params;
  let jumped = false;
  let landed = false;
  let staminaCost = 0;

  const isGrounded = y <= 0.001;
  if (isGrounded) {
    coyoteTimer = 0.12;
  } else {
    coyoteTimer = Math.max(0, coyoteTimer - dt);
  }

  if (params.jumpRequested && coyoteTimer > 0 && params.stamina >= 8) {
    vy = 10.8;
    y = Math.max(y, 0.02);
    coyoteTimer = 0;
    jumped = true;
    staminaCost = 8;
  }

  if (y > 0 || vy > 0) {
    vy -= 26.5 * Math.max(0.25, gravityMultiplier) * dt;
    y += vy * dt;
    if (y <= 0) {
      if (vy < -3.0) landed = true;
      y = 0;
      vy = 0;
      coyoteTimer = 0.12;
    }
  }

  return { y, vy, coyoteTimer, jumped, landed, staminaCost };
}

export type ReputationAction =
  | 'kill_bot'
  | 'kill_surrendered'
  | 'last_alive'
  | 'spare_surrendered'
  | 'flee_low_hp'
  | 'stealth_30s'
  | 'read_narrative'
  | 'explore_houses'
  | 'discover_secret'
  | 'route_escape'
  | 'route_champion'
  | 'route_world';

export function applyReputationAction(rep: ReputationState, action: ReputationAction): ReputationState {
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  let { champion, fugitive, explorer } = rep;
  switch (action) {
    case 'kill_bot':
      champion += 3;
      break;
    case 'kill_surrendered':
      champion += 5;
      fugitive -= 5;
      break;
    case 'last_alive':
      champion += 10;
      break;
    case 'spare_surrendered':
      fugitive += 5;
      break;
    case 'flee_low_hp':
      fugitive += 3;
      break;
    case 'stealth_30s':
      fugitive += 1;
      break;
    case 'read_narrative':
      explorer += 3;
      break;
    case 'explore_houses':
      explorer += 3;
      break;
    case 'discover_secret':
      explorer += 5;
      break;
    case 'route_escape':
      fugitive += 5;
      break;
    case 'route_champion':
      champion += 5;
      break;
    case 'route_world':
      explorer += 10;
      break;
  }
  return {
    champion: clamp(champion),
    fugitive: clamp(fugitive),
    explorer: clamp(explorer),
  };
}

export function getRichMegaphoneComment(rep: ReputationState): string {
  const profile = classifyReputationProfile(rep);
  switch (profile) {
    case 'Predador':
      return 'Ricos no Megafone: "A Catadora está a divertir-nos! Apostas a favor: 5 para 1."';
    case 'Fantasma':
      return 'Ricos no Megafone: "A Catadora continua a fugir pelas sombras. Que tédio. Alguém a encontre!"';
    case 'Detetive':
      return 'Ricos no Megafone: "A Catadora anda a fazer perguntas nas casas velhas. Isso é... perigoso."';
    case 'Estratega':
    case 'Equilibrado':
      return 'Ricos no Megafone: "A Catadora adapta-se a tudo no bairro. Gosto disso."';
    case 'Imprevisível':
      return 'Ricos no Megafone: "Não sabemos o que a Catadora vai fazer a seguir. Isso é... novo."';
    case 'Neutro':
    default:
      return 'Ricos no Megafone: "Bem-vinda ao Bairro, Catadora. Vamos ver quem sobrevive ao turno."';
  }
}

export interface MerchantOfferDef {
  id: MerchantOfferId;
  title: string;
  subtitle: string;
  scrapCost: number;
}

export const MERCHANT_OFFERS: MerchantOfferDef[] = [
  {
    id: 'medkit_pack',
    title: 'Pacote Médico de Campo',
    subtitle: '+1 Kit Médico e +25% Fome/Sede',
    scrapCost: 15,
  },
  {
    id: 'ammo_crate',
    title: 'Caixa Balística Mista',
    subtitle: '+16 Pistola 9mm · +28 Fuzil · +5 Rifle Longo',
    scrapCost: 12,
  },
  {
    id: 'trap_ration',
    title: 'Kit Emboscada Tática',
    subtitle: '+1 Armadilha + 1 Carga Frag + 2 Latas de Distração',
    scrapCost: 14,
  },
  {
    id: 'unlock_rifle',
    title: 'Desbloquear Fuzil Caçador',
    subtitle: 'Libera o Fuzil no seu arsenal + 30 munições',
    scrapCost: 26,
  },
  {
    id: 'unlock_sniper',
    title: 'Desbloquear Rifle Longo',
    subtitle: 'Libera o Rifle de precisão + 10 munições',
    scrapCost: 34,
  },
];

export const MERCHANT_VOICE_LINES: string[] = [
  'Vega! O bairro mudou — sucata limpa vale mais que qualquer promessa dos ricos.',
  'Os Caçadores seguem cada som de tiro. Usa latas ou rádios para os desviar antes de negociar.',
  'Se encontrares objetos antigos no Bairro Velho, traz pistas. A Torre não é invencível.',
];

export function executeMerchantTrade(
  offerId: MerchantOfferId,
  inventory: InventoryState,
  stats: SurvivalStats,
  unlockedWeapons: WeaponId[],
): {
  ok: boolean;
  reason?: string;
  inventory: InventoryState;
  stats: SurvivalStats;
  unlockedWeapons: WeaponId[];
  feedText: string;
} {
  const offer = MERCHANT_OFFERS.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, reason: 'Oferta inválida.', inventory, stats, unlockedWeapons, feedText: '' };
  }
  if (offerId === 'unlock_rifle' && unlockedWeapons.includes('rifle')) {
    return {
      ok: false,
      reason: 'Você já possui o Fuzil Caçador desbloqueado.',
      inventory,
      stats,
      unlockedWeapons,
      feedText: '',
    };
  }
  if (offerId === 'unlock_sniper' && unlockedWeapons.includes('sniper')) {
    return {
      ok: false,
      reason: 'Você já possui o Rifle Longo desbloqueado.',
      inventory,
      stats,
      unlockedWeapons,
      feedText: '',
    };
  }
  if (inventory.scrap < offer.scrapCost) {
    return {
      ok: false,
      reason: `Sucata insuficiente (precisa de ${offer.scrapCost}).`,
      inventory,
      stats,
      unlockedWeapons,
      feedText: '',
    };
  }

  const nextInv: InventoryState = {
    ...inventory,
    scrap: inventory.scrap - offer.scrapCost,
    ammo: { ...inventory.ammo },
    mag: { ...inventory.mag },
  };
  const nextStats: SurvivalStats = { ...stats, injuries: { ...stats.injuries } };
  let nextWeapons = [...unlockedWeapons];
  let feedText = '';

  if (offerId === 'medkit_pack') {
    nextInv.medkits += 1;
    nextStats.hunger = Math.min(100, nextStats.hunger + 25);
    nextStats.thirst = Math.min(100, nextStats.thirst + 25);
    feedText = 'Mercador: +1 Kit Médico e Ração (-15 Sucata)';
  } else if (offerId === 'ammo_crate') {
    nextInv.ammo.pistol += 16;
    nextInv.ammo.rifle += 28;
    nextInv.ammo.sniper += 5;
    feedText = 'Mercador: +Caixa de Munição (-12 Sucata)';
  } else if (offerId === 'trap_ration') {
    nextInv.traps += 1;
    nextInv.ammo.grenade += 1;
    nextInv.throwables += 2;
    feedText = 'Mercador: +1 Armadilha, +1 Frag e +2 Latas (-14 Sucata)';
  } else if (offerId === 'unlock_rifle') {
    nextWeapons = [...nextWeapons, 'rifle'];
    nextInv.ammo.rifle += 30;
    feedText = 'Mercador: Fuzil Caçador desbloqueado! (-26 Sucata)';
  } else if (offerId === 'unlock_sniper') {
    nextWeapons = [...nextWeapons, 'sniper'];
    nextInv.ammo.sniper += 10;
    feedText = 'Mercador: Rifle Longo desbloqueado! (-34 Sucata)';
  }

  return {
    ok: true,
    inventory: nextInv,
    stats: nextStats,
    unlockedWeapons: nextWeapons,
    feedText,
  };
}

export interface TacticalPalette {
  enemy: string;
  elite: string;
  merchant: string;
  intel: string;
  beacon: string;
  hazardFill: string;
  warningFill: string;
  hazardHex: number;
  positiveText: string;
  dangerText: string;
}

export function getTacticalPalette(mode: ColorblindMode): TacticalPalette {
  switch (mode) {
    case 'deuteranopia':
    case 'protanopia':
      return {
        enemy: '#f97316',
        elite: '#ec4899',
        merchant: '#38bdf8',
        intel: '#fde047',
        beacon: '#f59e0b',
        hazardFill: 'rgba(236,72,153,0.42)',
        warningFill: 'rgba(250,204,21,0.34)',
        hazardHex: 0xdb2777,
        positiveText: '#38bdf8',
        dangerText: '#fb923c',
      };
    case 'tritanopia':
      return {
        enemy: '#ef4444',
        elite: '#f43f5e',
        merchant: '#2dd4bf',
        intel: '#f8fafc',
        beacon: '#fb7185',
        hazardFill: 'rgba(239,68,68,0.45)',
        warningFill: 'rgba(45,212,191,0.34)',
        hazardHex: 0xdc2626,
        positiveText: '#2dd4bf',
        dangerText: '#f87171',
      };
    case 'none':
    default:
      return {
        enemy: '#ef4444',
        elite: '#f97316',
        merchant: '#22c55e',
        intel: '#38bdf8',
        beacon: '#f59e0b',
        hazardFill: 'rgba(220,38,38,0.45)',
        warningFill: 'rgba(245,158,11,0.35)',
        hazardHex: 0xdc2626,
        positiveText: '#86efac',
        dangerText: '#ef4444',
      };
  }
}

export interface VehicleSpec {
  kind: VehicleKind;
  name: string;
  isBoat?: boolean;
  maxSpeed: number;
  reverseSpeed: number;
  accel: number;
  brakeDecel: number;
  turnRate: number;
  maxHp: number;
  collisionRadius: number;
}

export const VEHICLE_SPECS: Record<VehicleKind, VehicleSpec> = {
  sedan: {
    kind: 'sedan',
    name: 'Sedã do Bairro',
    maxSpeed: 24,
    reverseSpeed: 10,
    accel: 20,
    brakeDecel: 30,
    turnRate: 2.4,
    maxHp: 185,
    collisionRadius: 1.9,
  },
  taxi: {
    kind: 'taxi',
    name: 'Táxi Antigo',
    maxSpeed: 23,
    reverseSpeed: 10,
    accel: 21,
    brakeDecel: 31,
    turnRate: 2.55,
    maxHp: 170,
    collisionRadius: 1.75,
  },
  pickup: {
    kind: 'pickup',
    name: 'Picape 4x4 da Oficina',
    maxSpeed: 22,
    reverseSpeed: 11,
    accel: 18,
    brakeDecel: 28,
    turnRate: 2.2,
    maxHp: 265,
    collisionRadius: 2.0,
  },
  hatchback: {
    kind: 'hatchback',
    name: 'Compacto Residencial',
    maxSpeed: 26,
    reverseSpeed: 11,
    accel: 23,
    brakeDecel: 33,
    turnRate: 2.8,
    maxHp: 155,
    collisionRadius: 1.65,
  },
  boat: {
    kind: 'boat',
    name: 'Barco a Motor do Lago',
    isBoat: true,
    maxSpeed: 18,
    reverseSpeed: 7,
    accel: 14,
    brakeDecel: 18,
    turnRate: 2.1,
    maxHp: 200,
    collisionRadius: 1.85,
  },
};

export function stepVehiclePhysics(params: {
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  throttle: number;
  steer: number;
  handbrake: boolean;
  spec: VehicleSpec;
  dt: number;
}): {
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  forwardSpeed: number;
  speedKmh: number;
  drifting: boolean;
} {
  const { dt, spec, throttle, steer, handbrake } = params;
  const fwdX = Math.sin(params.yaw);
  const fwdZ = Math.cos(params.yaw);
  const rightX = Math.cos(params.yaw);
  const rightZ = -Math.sin(params.yaw);

  let forwardSpeed = params.vx * fwdX + params.vz * fwdZ;
  let lateralSpeed = params.vx * rightX + params.vz * rightZ;

  if (throttle > 0.05) {
    forwardSpeed += throttle * spec.accel * dt;
  } else if (throttle < -0.05) {
    if (forwardSpeed > 1.0) {
      forwardSpeed -= Math.abs(throttle) * spec.brakeDecel * dt;
    } else {
      forwardSpeed += throttle * (spec.accel * 0.65) * dt;
    }
  } else {
    const drag = Math.exp((spec.isBoat ? -1.3 : -1.9) * dt);
    forwardSpeed *= drag;
  }

  if (handbrake && !spec.isBoat) {
    forwardSpeed *= Math.exp(-3.6 * dt);
  }

  forwardSpeed = Math.max(-spec.reverseSpeed, Math.min(spec.maxSpeed, forwardSpeed));

  const absSpeed = Math.abs(forwardSpeed);
  const steerFactor = spec.isBoat ? Math.max(0.35, Math.min(1, absSpeed / 3.0)) : Math.min(1, absSpeed / 4.5);
  const directionSign = forwardSpeed >= -0.2 ? 1 : -1;
  const driftTurnBoost = handbrake && !spec.isBoat && absSpeed > 5 ? 1.38 : 1.0;
  const yawDelta = steer * spec.turnRate * steerFactor * driftTurnBoost * directionSign * dt;
  const yaw = params.yaw + yawDelta;

  const nextFwdX = Math.sin(yaw);
  const nextFwdZ = Math.cos(yaw);
  const nextRightX = Math.cos(yaw);
  const nextRightZ = -Math.sin(yaw);

  const lateralGrip = spec.isBoat ? 3.2 : handbrake ? 2.4 : 8.5;
  lateralSpeed *= Math.exp(-lateralGrip * dt);
  const drifting = !spec.isBoat && handbrake && absSpeed > 6 && Math.abs(steer) > 0.2;

  const vx = nextFwdX * forwardSpeed + nextRightX * lateralSpeed;
  const vz = nextFwdZ * forwardSpeed + nextRightZ * lateralSpeed;
  const speed = Math.hypot(vx, vz);

  return {
    x: params.x + vx * dt,
    z: params.z + vz * dt,
    vx,
    vz,
    yaw,
    forwardSpeed,
    speedKmh: Math.round(speed * 3.8),
    drifting,
  };
}
