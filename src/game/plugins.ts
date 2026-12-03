import { ArenaPlugin } from './types';

export const DEFAULT_PLUGINS: ArenaPlugin[] = [
  {
    id: 'plugin-low-gravity',
    name: 'Órbita Quebrada',
    author: 'Comunidade · Curadoria',
    version: '1.2',
    description: 'Reduz a gravidade da arena para 45% e amplia o impulso de explosões e ricochetes.',
    category: 'rules',
    enabled: false,
    rating: 4.9,
    rules: {
      gravityMultiplier: 0.45,
      timeScale: 1.0,
      damageMultiplier: 1.0,
      knockbackMultiplier: 1.65,
      botCount: 9,
      nightDangerBoost: 1.2,
      extraBarrels: 8,
      extraCrates: 4,
    },
  },
  {
    id: 'plugin-blood-night',
    name: 'Ciclo Eclipse Sombrio',
    author: 'Sindicato · Curadoria',
    version: '1.0',
    description: 'Acelera o ciclo dia/noite em 2x, aumenta a névoa noturna e dobra o risco das patrulhas.',
    category: 'mode',
    enabled: false,
    rating: 4.7,
    rules: {
      gravityMultiplier: 1.0,
      timeScale: 2.0,
      damageMultiplier: 1.15,
      knockbackMultiplier: 1.1,
      botCount: 11,
      nightDangerBoost: 1.45,
      extraBarrels: 4,
      extraCrates: 6,
      fogTint: '#161114',
    },
  },
  {
    id: 'plugin-demolition',
    name: 'Protocolo Demolição',
    author: 'Arsenal Lab',
    version: '1.4',
    description: 'Desbloqueia todo o arsenal desde o início e espalha barris explosivos extras pela arena.',
    category: 'map',
    enabled: false,
    rating: 4.8,
    rules: {
      gravityMultiplier: 0.9,
      timeScale: 1.0,
      damageMultiplier: 1.1,
      knockbackMultiplier: 1.35,
      botCount: 10,
      nightDangerBoost: 1.2,
      extraBarrels: 14,
      extraCrates: 8,
      startWithAllWeapons: true,
    },
  },
];

export interface MergedPluginRules {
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
  startWithAllWeapons: boolean;
}

export function mergeEnabledPlugins(plugins: ArenaPlugin[]): MergedPluginRules {
  const base: MergedPluginRules = {
    gravityMultiplier: 1.0,
    timeScale: 1.0,
    damageMultiplier: 1.0,
    knockbackMultiplier: 1.0,
    botCount: 9,
    nightDangerBoost: 1.2,
    extraBarrels: 0,
    extraCrates: 0,
    startWithAllWeapons: false,
  };

  for (const plugin of plugins) {
    if (!plugin.enabled) continue;
    const r = plugin.rules;
    base.gravityMultiplier *= clampNum(r.gravityMultiplier, 0.2, 2.5);
    base.timeScale *= clampNum(r.timeScale, 0.4, 4.0);
    base.damageMultiplier *= clampNum(r.damageMultiplier, 0.5, 3.0);
    base.knockbackMultiplier *= clampNum(r.knockbackMultiplier, 0.5, 3.0);
    base.botCount = Math.max(base.botCount, Math.min(16, Math.round(r.botCount)));
    base.nightDangerBoost = Math.max(base.nightDangerBoost, clampNum(r.nightDangerBoost, 1.0, 2.5));
    base.extraBarrels += Math.max(0, Math.min(20, Math.round(r.extraBarrels)));
    base.extraCrates += Math.max(0, Math.min(20, Math.round(r.extraCrates)));
    if (r.fogTint) base.fogTint = r.fogTint;
    if (r.groundTint) base.groundTint = r.groundTint;
    if (r.startWithAllWeapons) base.startWithAllWeapons = true;
  }

  base.gravityMultiplier = clampNum(base.gravityMultiplier, 0.2, 2.5);
  base.timeScale = clampNum(base.timeScale, 0.4, 4.0);
  return base;
}

export function parseCustomPluginJson(rawJson: string): { ok: true; plugin: ArenaPlugin } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'JSON deve ser um objeto válido.' };
    }
    const name = typeof parsed.name === 'string' && parsed.name.trim().length >= 2
      ? parsed.name.trim().slice(0, 40)
      : '';
    if (!name) {
      return { ok: false, error: 'Campo "name" obrigatório (mín. 2 caracteres).' };
    }
    const rules = parsed.rules && typeof parsed.rules === 'object' ? parsed.rules : {};
    const plugin: ArenaPlugin = {
      id: `custom-${Date.now().toString(36)}`,
      name,
      author: typeof parsed.author === 'string' && parsed.author.trim() ? parsed.author.trim().slice(0, 32) : 'Criador Local',
      version: typeof parsed.version === 'string' ? parsed.version.slice(0, 12) : '1.0',
      description:
        typeof parsed.description === 'string' && parsed.description.trim()
          ? parsed.description.trim().slice(0, 140)
          : 'Plugin de regras customizadas importado na sandbox.',
      category: parsed.category === 'map' || parsed.category === 'mode' ? parsed.category : 'rules',
      enabled: true,
      rating: 5.0,
      rules: {
        gravityMultiplier: clampNum(Number(rules.gravityMultiplier ?? 1), 0.25, 2.5),
        timeScale: clampNum(Number(rules.timeScale ?? 1), 0.4, 4.0),
        damageMultiplier: clampNum(Number(rules.damageMultiplier ?? 1), 0.5, 2.5),
        knockbackMultiplier: clampNum(Number(rules.knockbackMultiplier ?? 1), 0.5, 3.0),
        botCount: Math.max(4, Math.min(16, Math.round(Number(rules.botCount ?? 9)))),
        nightDangerBoost: clampNum(Number(rules.nightDangerBoost ?? 1.2), 1.0, 2.5),
        extraBarrels: Math.max(0, Math.min(16, Math.round(Number(rules.extraBarrels ?? 0)))),
        extraCrates: Math.max(0, Math.min(16, Math.round(Number(rules.extraCrates ?? 0)))),
        fogTint: typeof rules.fogTint === 'string' ? rules.fogTint : undefined,
        groundTint: typeof rules.groundTint === 'string' ? rules.groundTint : undefined,
        startWithAllWeapons: Boolean(rules.startWithAllWeapons),
      },
    };
    return { ok: true, plugin };
  } catch {
    return { ok: false, error: 'Sintaxe JSON inválida.' };
  }
}

function clampNum(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}
