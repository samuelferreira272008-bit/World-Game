import {
  BotArchetype,
  BotEmotionalState,
  ReputationProfileKind,
  ReputationState,
} from './types';

export interface BotTemperament {
  archetype: BotArchetype;
  baseAggression: number; // 0..1
  patience: number; // 0..1
  greed: number; // 0..1
  fearfulness: number; // 0..1
}

export type BotMemoryKind =
  | 'enemy_seen'
  | 'damage_taken'
  | 'loot_missed'
  | 'ally_died'
  | 'sound_heard';

export interface BotMemoryEntry {
  kind: BotMemoryKind;
  x: number;
  z: number;
  timestampSec: number;
  weight: number;
  note: string;
}

export type EmotionTriggerKind =
  | 'killed_player'
  | 'killed_bot'
  | 'found_rare_weapon'
  | 'high_hp_streak'
  | 'saw_bot_flee'
  | 'heard_shots_near'
  | 'saw_distant_enemy'
  | 'zone_closing'
  | 'lost_ally'
  | 'entered_unknown_building'
  | 'took_heavy_damage'
  | 'chased_10s'
  | 'out_of_ammo'
  | 'low_hp_25'
  | 'saw_rare_loot'
  | 'saw_corpse_loot'
  | 'heard_crate_open'
  | 'no_loot_90s'
  | 'critical_hp_15'
  | 'zone_trapped'
  | 'out_of_ammo_facing_enemy'
  | 'surrounded_2plus';

export interface EmergentBotBrain {
  archetype: BotArchetype;
  temperament: BotTemperament;
  emotion: BotEmotionalState;
  stateWeights: Record<BotEmotionalState, number>;
  lastStateChangeSec: number;
  hesitationTimer: number;
  memory: BotMemoryEntry[];
  lastStoryLog: string;
  historyCount: number;
}

export const STATE_PRIORITY: BotEmotionalState[] = [
  'desesperado',
  'assustado',
  'ganancioso',
  'cauteloso',
  'confiante',
];

export const STATE_CHANGE_COOLDOWN_SEC = 5.0;
export const MEMORY_WINDOW_SEC = 180; // 3 minutes

export function getBaseTemperament(archetype: BotArchetype): BotTemperament {
  switch (archetype) {
    case 'cacador':
      return { archetype, baseAggression: 0.85, patience: 0.3, greed: 0.25, fearfulness: 0.18 };
    case 'fantasma':
      return { archetype, baseAggression: 0.45, patience: 0.9, greed: 0.35, fearfulness: 0.45 };
    case 'loot_goblin':
      return { archetype, baseAggression: 0.28, patience: 0.35, greed: 0.95, fearfulness: 0.72 };
    case 'camper':
      return { archetype, baseAggression: 0.52, patience: 0.92, greed: 0.3, fearfulness: 0.42 };
    case 'seguranca':
      return { archetype, baseAggression: 0.78, patience: 0.5, greed: 0.1, fearfulness: 0.15 };
    case 'mercador':
    case 'contato':
    default:
      return { archetype, baseAggression: 0.1, patience: 0.9, greed: 0.5, fearfulness: 0.5 };
  }
}

export function classifyReputationProfile(rep: ReputationState): ReputationProfileKind {
  const { champion, fugitive, explorer } = rep;
  if (champion < 30 && fugitive < 30 && explorer < 30) return 'Neutro';
  if (champion >= 80 && fugitive < 30 && explorer < 30) return 'Predador';
  if (fugitive >= 80 && champion < 30 && explorer < 30) return 'Fantasma';
  if (explorer >= 80 && champion < 30 && fugitive < 30) return 'Detetive';

  const maxVal = Math.max(champion, fugitive, explorer);
  const minVal = Math.min(champion, fugitive, explorer);
  if (champion >= 55 && fugitive >= 55 && explorer >= 55 && maxVal - minVal <= 15) {
    return 'Estratega';
  }
  if (champion >= 40 && champion <= 65 && fugitive >= 40 && fugitive <= 65 && explorer >= 40 && explorer <= 65) {
    return 'Equilibrado';
  }
  if (maxVal - minVal >= 25) {
    return 'Imprevisível';
  }
  return 'Equilibrado';
}

export function computeInitialBotState(
  archetype: BotArchetype,
  rep: ReputationState,
): { emotion: BotEmotionalState; initialHesitation: number } {
  const profile = classifyReputationProfile(rep);
  let emotion: BotEmotionalState =
    archetype === 'cacador' || archetype === 'seguranca'
      ? 'confiante'
      : archetype === 'loot_goblin'
        ? 'ganancioso'
        : 'cauteloso';

  // Reputation thresholds activate at >= 30 and strongly at >= 70
  const champHigh = rep.champion >= 70;
  const fugHigh = rep.fugitive >= 70;
  const expHigh = rep.explorer >= 70;
  const champMid = rep.champion >= 30;
  const fugMid = rep.fugitive >= 30;
  const expMid = rep.explorer >= 30;

  if (archetype === 'cacador') {
    if (champHigh || champMid) emotion = 'confiante';
    else if (expHigh) emotion = 'ganancioso';
    else if (fugHigh) emotion = 'cauteloso';
  } else if (archetype === 'fantasma') {
    if (champHigh) emotion = 'assustado';
    else if (expHigh) emotion = 'confiante';
    else if (fugHigh || fugMid || champMid || expMid) emotion = 'cauteloso';
  } else if (archetype === 'loot_goblin') {
    if (champHigh) emotion = 'assustado';
    else if (fugHigh || fugMid) emotion = 'ganancioso';
    else if (expHigh || expMid) emotion = 'cauteloso';
  } else if (archetype === 'camper') {
    if (champHigh) emotion = 'desesperado';
    else if (expHigh) emotion = 'confiante';
    else if (fugHigh || fugMid) emotion = 'cauteloso';
  }

  // Imprevisivel reputation grants +1s bot hesitation on encounter
  const initialHesitation = profile === 'Imprevisível' ? 1.0 : 0.0;
  return { emotion, initialHesitation };
}

export function createEmergentBotBrain(
  archetype: BotArchetype,
  rep: ReputationState,
): EmergentBotBrain {
  const { emotion, initialHesitation } = computeInitialBotState(archetype, rep);
  return {
    archetype,
    temperament: getBaseTemperament(archetype),
    emotion,
    stateWeights: {
      confiante: 0,
      cauteloso: 0,
      assustado: 0,
      ganancioso: 0,
      desesperado: 0,
    },
    lastStateChangeSec: -10,
    hesitationTimer: initialHesitation,
    memory: [],
    lastStoryLog: `Nasceu ${archetype} (${emotion})`,
    historyCount: 0,
  };
}

const TRIGGER_EFFECTS: Record<
  EmotionTriggerKind,
  { target: BotEmotionalState; weight: number; label: string }
> = {
  killed_player: { target: 'confiante', weight: 2, label: 'eliminou alvo' },
  killed_bot: { target: 'confiante', weight: 1, label: 'abateu rival' },
  found_rare_weapon: { target: 'confiante', weight: 2, label: 'equipou arma rara' },
  high_hp_streak: { target: 'confiante', weight: 1, label: 'vida alta estável' },
  saw_bot_flee: { target: 'confiante', weight: 1, label: 'viu rival fugir' },

  heard_shots_near: { target: 'cauteloso', weight: 1, label: 'ouviu tiros perto' },
  saw_distant_enemy: { target: 'cauteloso', weight: 1, label: 'avistou alvo ao longe' },
  zone_closing: { target: 'cauteloso', weight: 1, label: 'setor a fechar' },
  lost_ally: { target: 'cauteloso', weight: 2, label: 'perdeu aliado' },
  entered_unknown_building: { target: 'cauteloso', weight: 1, label: 'entrou em casa desconhecida' },

  took_heavy_damage: { target: 'assustado', weight: 2, label: 'levou dano pesado' },
  chased_10s: { target: 'assustado', weight: 2, label: 'perseguido por 10s' },
  out_of_ammo: { target: 'assustado', weight: 3, label: 'sem munição' },
  low_hp_25: { target: 'assustado', weight: 3, label: 'vida crítica (<25%)' },

  saw_rare_loot: { target: 'ganancioso', weight: 2, label: 'avistou caixa rara' },
  saw_corpse_loot: { target: 'ganancioso', weight: 2, label: 'viu saque disponível' },
  heard_crate_open: { target: 'ganancioso', weight: 1, label: 'ouviu caixa abrir' },
  no_loot_90s: { target: 'ganancioso', weight: 1, label: 'sem saque há 90s' },

  critical_hp_15: { target: 'desesperado', weight: 3, label: 'vida <15%' },
  zone_trapped: { target: 'desesperado', weight: 3, label: 'encurralado pela névoa' },
  out_of_ammo_facing_enemy: { target: 'desesperado', weight: 3, label: 'sem balas frente a inimigo' },
  surrounded_2plus: { target: 'desesperado', weight: 2, label: 'cercado por múltiplos inimigos' },
};

export function applyEmotionTrigger(
  brain: EmergentBotBrain,
  trigger: EmotionTriggerKind,
  timeSec: number,
): { changed: boolean; previous: BotEmotionalState; next: BotEmotionalState } {
  const effect = TRIGGER_EFFECTS[trigger];
  const previous = brain.emotion;

  // Temperament subtly scales trigger weight
  let mult = 1.0;
  if (effect.target === 'confiante') mult = 0.8 + brain.temperament.baseAggression * 0.5;
  if (effect.target === 'assustado') mult = 0.75 + brain.temperament.fearfulness * 0.55;
  if (effect.target === 'ganancioso') mult = 0.75 + brain.temperament.greed * 0.65;

  brain.stateWeights[effect.target] = Math.min(6, brain.stateWeights[effect.target] + effect.weight * mult);

  if (timeSec - brain.lastStateChangeSec < STATE_CHANGE_COOLDOWN_SEC) {
    return { changed: false, previous, next: previous };
  }

  // Pick highest priority state whose accumulated weight reached >= 3
  let candidate: BotEmotionalState | null = null;
  for (const state of STATE_PRIORITY) {
    if (brain.stateWeights[state] >= 3) {
      candidate = state;
      break;
    }
  }

  if (!candidate || candidate === previous) {
    return { changed: false, previous, next: previous };
  }

  brain.emotion = candidate;
  brain.lastStateChangeSec = timeSec;
  brain.hesitationTimer = Math.max(brain.hesitationTimer, 1.15); // 1-2s readable transition hesitation
  brain.stateWeights[candidate] = 0;
  brain.historyCount += 1;
  brain.lastStoryLog = `${effect.label} → ${candidate}`;
  return { changed: true, previous, next: candidate };
}

export function recordBotMemory(
  brain: EmergentBotBrain,
  kind: BotMemoryKind,
  x: number,
  z: number,
  timestampSec: number,
  note: string,
): void {
  brain.memory.push({ kind, x, z, timestampSec, weight: 3, note });
  if (brain.memory.length > 10) {
    brain.memory.shift();
  }
}

export function pruneBotMemory(brain: EmergentBotBrain, currentSec: number): void {
  for (let i = brain.memory.length - 1; i >= 0; i--) {
    const age = currentSec - brain.memory[i].timestampSec;
    if (age >= MEMORY_WINDOW_SEC) {
      brain.memory.splice(i, 1);
    } else {
      // Weight decays by 1 per minute
      brain.memory[i].weight = Math.max(0.2, 3 - age / 60);
    }
  }
}

export function getApparentArchetypeLabel(
  archetype: BotArchetype,
  emotion: BotEmotionalState,
): string {
  if (emotion === 'desesperado') {
    return archetype === 'loot_goblin' ? 'Ladrão (Desesperado)' : 'Berserker (Desesperado)';
  }
  switch (archetype) {
    case 'cacador':
      if (emotion === 'assustado') return 'Fantasma (Recuando)';
      if (emotion === 'ganancioso') return 'Loot-goblin (Saque)';
      if (emotion === 'cauteloso') return 'Caçador Tático';
      return 'Caçador';
    case 'fantasma':
      if (emotion === 'confiante') return 'Caçador Sombrio';
      if (emotion === 'assustado') return 'Camper (Escondido)';
      if (emotion === 'ganancioso') return 'Saqueador Furtivo';
      return 'Fantasma';
    case 'loot_goblin':
      if (emotion === 'confiante') return 'Caçador Armado';
      if (emotion === 'cauteloso') return 'Furtivo';
      return 'Loot-goblin';
    case 'camper':
      if (emotion === 'confiante') return 'Caçador de Zona';
      if (emotion === 'assustado') return 'Fantasma em Fuga';
      if (emotion === 'ganancioso') return 'Colecionador';
      return 'Camper';
    case 'mercador':
      return 'Mercador Nômade';
    case 'seguranca':
      return 'Segurança dos Ricos';
    case 'contato':
      return 'Sobrevivente Neutro';
  }
}

export interface EmotionTellMeta {
  badge: string;
  label: string;
  colorHex: number;
  colorCss: string;
  speedMult: number;
  accuracyMult: number;
  aggressionBoost: number;
  seeksCover: boolean;
  zigzagFlee: boolean;
}

export function getEmotionTell(emotion: BotEmotionalState): EmotionTellMeta {
  switch (emotion) {
    case 'confiante':
      return {
        badge: '😎',
        label: 'Confiante',
        colorHex: 0xf97316,
        colorCss: '#f97316',
        speedMult: 1.12,
        accuracyMult: 1.15,
        aggressionBoost: 0.3,
        seeksCover: false,
        zigzagFlee: false,
      };
    case 'cauteloso':
      return {
        badge: '🤔',
        label: 'Cauteloso',
        colorHex: 0x38bdf8,
        colorCss: '#38bdf8',
        speedMult: 0.85,
        accuracyMult: 1.05,
        aggressionBoost: -0.1,
        seeksCover: true,
        zigzagFlee: false,
      };
    case 'assustado':
      return {
        badge: '😰',
        label: 'Assustado',
        colorHex: 0xa855f7,
        colorCss: '#c084fc',
        speedMult: 1.18,
        accuracyMult: 0.72,
        aggressionBoost: -0.45,
        seeksCover: true,
        zigzagFlee: true,
      };
    case 'ganancioso':
      return {
        badge: '🤑',
        label: 'Ganancioso',
        colorHex: 0xfacc15,
        colorCss: '#facc15',
        speedMult: 1.14,
        accuracyMult: 0.85,
        aggressionBoost: -0.15,
        seeksCover: false,
        zigzagFlee: false,
      };
    case 'desesperado':
      return {
        badge: '😤',
        label: 'Desesperado',
        colorHex: 0xef4444,
        colorCss: '#ef4444',
        speedMult: 1.24,
        accuracyMult: 0.78,
        aggressionBoost: 0.45,
        seeksCover: false,
        zigzagFlee: false,
      };
  }
}
