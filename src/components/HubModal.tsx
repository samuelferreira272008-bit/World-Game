import React, { useState } from 'react';
import { classifyReputationProfile } from '../game/emergentAi';
import { parseCustomPluginJson } from '../game/plugins';
import {
  POLYFORK_ASSETS,
  PolyforkRemoteAsset,
  searchPolyforkCatalog,
} from '../game/polyforkAssets';
import {
  VEGA_PLUGINS,
  VEGA_SKINS,
  VEGA_SKILLS,
  canUnlockSkill,
  getAvailableSkillPoints,
} from '../game/rules';
import {
  AbilityPluginId,
  ArenaPlugin,
  SurvivorProfile,
  VegaSkillId,
  VegaSkinId,
} from '../game/types';

interface HubModalProps {
  profile: SurvivorProfile;
  plugins: ArenaPlugin[];
  onSelectLoadout: (loadout: SurvivorProfile['selectedLoadout']) => void;
  onUnlockSkill: (skillId: VegaSkillId) => void;
  onEquipPlugin: (pluginId: AbilityPluginId | null) => void;
  onSelectSkin: (skinId: VegaSkinId) => void;
  onResetProfile: () => void;
  onTogglePlugin: (id: string) => void;
  onAddPlugin: (plugin: ArenaPlugin) => void;
  onClose: () => void;
}

const SAMPLE_PLUGIN_JSON = JSON.stringify(
  {
    name: 'Arenas em Fúria',
    author: 'Criador',
    description: 'Gravidade 60%, dano +25% e 12 rivais com todas as armas.',
    category: 'rules',
    rules: {
      gravityMultiplier: 0.6,
      timeScale: 1.5,
      damageMultiplier: 1.25,
      knockbackMultiplier: 1.4,
      botCount: 12,
      extraBarrels: 10,
      startWithAllWeapons: true,
    },
  },
  null,
  2,
);

const SKILL_BRANCHES: Array<{ id: 'combate' | 'sobrevivencia' | 'utilidade'; title: string; accent: string }> = [
  { id: 'combate', title: 'Ramo Combate', accent: 'text-[#e06a5c]' },
  { id: 'sobrevivencia', title: 'Ramo Sobrevivência', accent: 'text-[#88b566]' },
  { id: 'utilidade', title: 'Ramo Utilidade (Gancho)', accent: 'text-[#85b2d4]' },
];

export const HubModal: React.FC<HubModalProps> = ({
  profile,
  plugins,
  onSelectLoadout,
  onUnlockSkill,
  onEquipPlugin,
  onSelectSkin,
  onResetProfile,
  onTogglePlugin,
  onAddPlugin,
  onClose,
}) => {
  const [tab, setTab] = useState<'skills' | 'loadout' | 'plugins' | 'models'>('skills');
  const [jsonInput, setJsonInput] = useState(SAMPLE_PLUGIN_JSON);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCreator, setShowCreator] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [pfQuery, setPfQuery] = useState('');
  const [pfResults, setPfResults] = useState<PolyforkRemoteAsset[] | null>(null);
  const [pfLoading, setPfLoading] = useState(false);
  const [pfError, setPfError] = useState<string | null>(null);

  const availablePoints = getAvailableSkillPoints(profile);
  const repProfile = classifyReputationProfile(profile.reputation);

  const handleInstallPlugin = () => {
    const res = parseCustomPluginJson(jsonInput);
    if (res.ok === false) {
      setErrorMsg(res.error);
      return;
    }
    setErrorMsg(null);
    onAddPlugin(res.plugin);
    setShowCreator(false);
  };

  const handleSearchPolyfork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pfQuery.trim()) {
      setPfResults(null);
      setPfError(null);
      return;
    }
    setPfLoading(true);
    setPfError(null);
    try {
      const results = await searchPolyforkCatalog(pfQuery);
      setPfResults(results);
    } catch (err) {
      setPfError(err instanceof Error ? err.message : 'Falha ao consultar API Polyfork.');
    } finally {
      setPfLoading(false);
    }
  };

  const loadouts: Array<{ id: SurvivorProfile['selectedLoadout']; title: string; perk: string }> = [
    { id: 'survivor', title: 'Sobrevivente', perk: 'Começa com +1 Kit Médico e 25 Sucatas para craft rápido.' },
    { id: 'stalker', title: 'Furtiva', perk: 'Vigor máximo aumentado (125) e +1 Armadilha tática inicial.' },
    { id: 'brawler', title: 'Combatente', perk: 'Vida máxima aumentada (120 HP) para aguentar trocas diretas.' },
  ];

  const totalTriangles = POLYFORK_ASSETS.reduce((acc, a) => acc + a.triangles, 0);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(22,19,16,0.84)] p-3 sm:p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col tf2-panel">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b-2 border-[#4d453c] bg-[#1e1a17]">
          <div>
            <h2 className="font-display font-bold text-2xl tracking-wide text-[#ece5d3]">
              CATÁLOGO &amp; HUB DE VEGA
            </h2>
            <div className="text-xs text-[#c9bfa9] font-mono-num">
              Nível {profile.level} · {profile.xp} XP · Perfil {repProfile} · {profile.totalKills} Abates ·{' '}
              {profile.championWins + profile.escapeWins + profile.missionsCompleted} Vitórias
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 tf2-btn-taupe text-xs font-bold cursor-pointer"
          >
            Fechar
          </button>
        </div>

        {/* TF2 Folder-Style Tabs */}
        <div className="flex flex-wrap gap-1.5 px-5 sm:px-6 pt-3 pb-2 border-b-2 border-[#4d453c] bg-[#1a1714]">
          <button
            type="button"
            data-hub-tab="skills"
            onClick={() => setTab('skills')}
            className={`px-3.5 py-2 text-xs font-bold cursor-pointer border-2 transition-colors ${
              tab === 'skills'
                ? 'tf2-btn-amber'
                : 'bg-[#2a2520] border-[#4d453c] text-[#c9bfa9] hover:text-[#ece5d3]'
            }`}
          >
            Habilidades &amp; Skins ({availablePoints} pts)
          </button>
          <button
            type="button"
            data-hub-tab="loadout"
            onClick={() => setTab('loadout')}
            className={`px-3.5 py-2 text-xs font-bold cursor-pointer border-2 transition-colors ${
              tab === 'loadout'
                ? 'tf2-btn-amber'
                : 'bg-[#2a2520] border-[#4d453c] text-[#c9bfa9] hover:text-[#ece5d3]'
            }`}
          >
            Classe &amp; Reputação
          </button>
          <button
            type="button"
            data-hub-tab="plugins"
            onClick={() => setTab('plugins')}
            className={`px-3.5 py-2 text-xs font-bold cursor-pointer border-2 transition-colors ${
              tab === 'plugins'
                ? 'tf2-btn-amber'
                : 'bg-[#2a2520] border-[#4d453c] text-[#c9bfa9] hover:text-[#ece5d3]'
            }`}
          >
            Plugins Sandbox ({plugins.filter((p) => p.enabled).length} ativos)
          </button>
          <button
            type="button"
            data-hub-tab="models"
            onClick={() => setTab('models')}
            className={`px-3.5 py-2 text-xs font-bold cursor-pointer border-2 transition-colors ${
              tab === 'models'
                ? 'tf2-btn-amber'
                : 'bg-[#2a2520] border-[#4d453c] text-[#c9bfa9] hover:text-[#ece5d3]'
            }`}
          >
            Modelos 3D · Offline ({POLYFORK_ASSETS.length})
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {tab === 'skills' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 tf2-inset px-4 py-3">
                <div>
                  <div className="text-sm font-bold text-[#ece5d3]">Árvore de Habilidades de Vega (12 Nós)</div>
                  <div className="text-xs text-[#b8ae9b]">
                    Desbloqueie nós sequenciais para melhorar o Gancho de Sucata, Olho de Sucata e combate.
                  </div>
                </div>
                <div className="px-3 py-1.5 bg-[#36291d] border-2 border-[#cf6a32] text-xs font-mono-num font-bold text-[#f4a261]">
                  Pontos Disponíveis: {availablePoints}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {SKILL_BRANCHES.map((branch) => {
                  const nodes = VEGA_SKILLS.filter((s) => s.branch === branch.id);
                  return (
                    <div key={branch.id} className="tf2-inset p-3 space-y-2">
                      <div className={`text-xs font-bold uppercase tracking-wider ${branch.accent}`}>
                        {branch.title}
                      </div>
                      {nodes.map((node) => {
                        const unlocked = profile.unlockedSkills.includes(node.id);
                        const canUnlock = canUnlockSkill(profile, node.id);
                        return (
                          <button
                            key={node.id}
                            type="button"
                            data-skill-node={node.id}
                            disabled={!canUnlock}
                            onClick={() => onUnlockSkill(node.id)}
                            className={`w-full p-2.5 text-left border-2 transition-colors ${
                              unlocked
                                ? 'bg-[#21331c] border-[#88b566] text-[#ece5d3]'
                                : canUnlock
                                  ? 'bg-[#36291d] hover:bg-[#463423] border-[#cf6a32] text-[#ece5d3] cursor-pointer'
                                  : 'bg-[#1e1a17] border-[#3d362f] text-[#9e9484] opacity-75 cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 text-xs font-bold">
                              <span>{node.title}</span>
                              <span className="font-mono-num text-[10px]">
                                {unlocked ? 'DESBLOQUEADO' : canUnlock ? 'DESBLOQUEAR' : node.requires ? `Req: ${node.requires.toUpperCase()}` : 'BLOQ.'}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#c9bfa9] mt-1 leading-snug">{node.effect}</div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#e87d2f]">
                    Plugins de Habilidade (Escolha 1 Ativo)
                  </div>
                  {profile.equippedPlugin && (
                    <button
                      type="button"
                      onClick={() => onEquipPlugin(null)}
                      className="text-[11px] text-[#c9bfa9] hover:text-[#ece5d3] cursor-pointer"
                    >
                      Desequipar Plugin
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {VEGA_PLUGINS.map((plg) => {
                    const equipped = profile.equippedPlugin === plg.id;
                    return (
                      <button
                        key={plg.id}
                        type="button"
                        data-ability-plugin={plg.id}
                        onClick={() => onEquipPlugin(equipped ? null : plg.id)}
                        className={`p-3 text-left border-2 transition-colors cursor-pointer ${
                          equipped
                            ? 'bg-[#36291d] border-[#cf6a32]'
                            : 'bg-[#1a1714] hover:bg-[#2a2520] border-[#4d453c]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#ece5d3]">{plg.name}</span>
                          <span className={`text-[10px] font-bold ${equipped ? 'text-[#f4a261]' : 'text-[#9e9484]'}`}>
                            {equipped ? 'EQUIPADO' : 'EQUIPAR'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#88b566] mt-1">+ {plg.effect}</div>
                        <div className="text-[11px] text-[#e06a5c]">- {plg.tradeoff}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[#e87d2f]">
                  Aparência de Vega (4 Skins)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                  {VEGA_SKINS.map((skin) => {
                    const selected = profile.selectedSkin === skin.id;
                    const suitCss = `#${skin.suitHex.toString(16).padStart(6, '0')}`;
                    const trimCss = `#${skin.trimHex.toString(16).padStart(6, '0')}`;
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        data-vega-skin={skin.id}
                        onClick={() => onSelectSkin(skin.id)}
                        className={`p-3 text-left border-2 cursor-pointer ${
                          selected
                            ? 'bg-[#36291d] border-[#cf6a32]'
                            : 'bg-[#1a1714] hover:bg-[#2a2520] border-[#4d453c]'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="w-4 h-4 border border-[#7c7062] inline-block" style={{ backgroundColor: suitCss }} />
                          <span className="w-4 h-4 border border-[#7c7062] inline-block" style={{ backgroundColor: trimCss }} />
                          <span className="text-xs font-bold text-[#ece5d3]">{skin.name}</span>
                        </div>
                        <p className="text-[11px] text-[#c9bfa9] leading-snug">{skin.lore}</p>
                        <div className="mt-2 text-[10px] font-bold text-[#f4a261]">
                          {selected ? 'Em Uso' : 'Usar Skin'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'loadout' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {loadouts.map((l) => {
                  const active = profile.selectedLoadout === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onSelectLoadout(l.id)}
                      className={`p-4 text-left border-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#36291d] border-[#cf6a32]'
                          : 'bg-[#1a1714] border-[#4d453c] hover:bg-[#2a2520]'
                      }`}
                    >
                      <div className="font-display font-bold text-xl text-[#ece5d3] mb-1">{l.title}</div>
                      <p className="text-xs text-[#c9bfa9] leading-relaxed">{l.perk}</p>
                      <div className="mt-3 text-[11px] font-bold text-[#f4a261]">
                        {active ? 'Selecionado' : 'Selecionar Classe'}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="tf2-inset p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#ece5d3]">
                      Reputação no Bairro · Perfil Atual: <span className="text-[#f4a261]">{repProfile}</span>
                    </div>
                    <div className="text-xs text-[#b8ae9b]">
                      Os bots emergentes e os Ricos no Megafone adaptam as reações ao seu histórico.
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-[#231f1b] border border-[#4d453c] p-3">
                    <div className="flex justify-between font-bold text-[#e87d2f] mb-1">
                      <span>CAMPEÃ</span>
                      <span className="font-mono-num">{profile.reputation.champion}/100</span>
                    </div>
                    <div className="h-2 bg-[#14120f] overflow-hidden">
                      <div className="h-full bg-[#e87d2f]" style={{ width: `${profile.reputation.champion}%` }} />
                    </div>
                  </div>
                  <div className="bg-[#231f1b] border border-[#4d453c] p-3">
                    <div className="flex justify-between font-bold text-[#c084fc] mb-1">
                      <span>FUGITIVA</span>
                      <span className="font-mono-num">{profile.reputation.fugitive}/100</span>
                    </div>
                    <div className="h-2 bg-[#14120f] overflow-hidden">
                      <div className="h-full bg-[#c084fc]" style={{ width: `${profile.reputation.fugitive}%` }} />
                    </div>
                  </div>
                  <div className="bg-[#231f1b] border border-[#4d453c] p-3">
                    <div className="flex justify-between font-bold text-[#85b2d4] mb-1">
                      <span>EXPLORADORA</span>
                      <span className="font-mono-num">{profile.reputation.explorer}/100</span>
                    </div>
                    <div className="h-2 bg-[#14120f] overflow-hidden">
                      <div className="h-full bg-[#85b2d4]" style={{ width: `${profile.reputation.explorer}%` }} />
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#3d362f] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#b8ae9b]">
                    Deseja começar uma nova jornada zerando reputação, XP e habilidades?
                  </span>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="px-3 py-1.5 tf2-btn-red text-xs font-bold cursor-pointer"
                    >
                      Novo Perfil / Resetar
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onResetProfile();
                          setConfirmReset(false);
                        }}
                        className="px-3 py-1.5 tf2-btn-red text-xs font-bold cursor-pointer"
                      >
                        Confirmar Reset Total
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-2.5 py-1.5 tf2-btn-taupe text-xs cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'models' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 tf2-inset p-3.5">
                <div>
                  <div className="text-xs font-bold text-[#ece5d3]">
                    Catálogo Local Offline · {POLYFORK_ASSETS.length} Modelos 3D (Polyfork + KayKit + Kenney)
                  </div>
                  <div className="text-[11px] text-[#b8ae9b] font-mono-num">
                    {totalTriangles.toLocaleString('pt-BR')} triângulos totais · Embutidos no build para jogo offline
                  </div>
                </div>
                <form onSubmit={handleSearchPolyfork} className="flex gap-2">
                  <input
                    type="text"
                    value={pfQuery}
                    onChange={(e) => setPfQuery(e.target.value)}
                    placeholder="Buscar local / Polyfork..."
                    className="bg-[#14120f] border border-[#4d453c] px-2.5 py-1.5 text-xs text-[#ece5d3] placeholder:text-[#857b6d] w-44"
                  />
                  <button
                    type="submit"
                    disabled={pfLoading}
                    className="px-3 py-1.5 tf2-btn-amber text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {pfLoading ? '...' : 'Buscar'}
                  </button>
                </form>
              </div>

              {pfError && <div className="text-xs text-[#e06a5c]">{pfError}</div>}

              {pfResults && (
                <div className="space-y-2 tf2-inset p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#f4a261]">
                      Resultados ({pfResults.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setPfResults(null)}
                      className="text-[11px] text-[#c9bfa9] hover:text-[#ece5d3] cursor-pointer"
                    >
                      Limpar busca
                    </button>
                  </div>
                  {pfResults.length === 0 ? (
                    <div className="text-xs text-[#b8ae9b]">Nenhum modelo encontrado para "{pfQuery}".</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {pfResults.map((item) => (
                        <div key={item.id} className="p-2.5 bg-[#231f1b] border border-[#4d453c] text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#ece5d3] truncate">{item.title}</span>
                            <span className="text-[10px] font-mono-num text-[#c9bfa9]">
                              {item.triangles ?? '?'} tris
                            </span>
                          </div>
                          <div className="text-[11px] text-[#b8ae9b] mt-0.5 truncate">
                            {item.class} · {item.kit || 'base'} {item.has_skeleton ? '· Esqueleto 3D' : ''}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[11px]">
                            <span className="font-mono-num text-[#857b6d] truncate">{item.id}</span>
                            <a
                              href={`https://polyfork.dev/cdn/${item.id}.glb`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#85b2d4] hover:underline shrink-0"
                            >
                              GLB
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {POLYFORK_ASSETS.map((asset) => (
                  <div
                    key={asset.slot}
                    className="p-3 tf2-inset flex flex-col justify-between gap-1.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-base text-[#ece5d3]">{asset.title}</span>
                        <span className="text-[11px] font-mono-num text-[#f4a261]">
                          {asset.triangles} tris
                        </span>
                      </div>
                      <div className="text-xs text-[#d6cebc]">{asset.roleLabel}</div>
                      <div className="text-[11px] text-[#a89d8b] font-mono-num mt-0.5">
                        {asset.sizeM.x}×{asset.sizeM.y}×{asset.sizeM.z}m
                        {asset.clips.length > 0 ? ` · Animações: ${asset.clips.join('/')}` : ''}
                      </div>
                    </div>
                    <div className="pt-1.5 border-t border-[#3d362f] text-[10px] text-[#9e9484] flex items-center justify-between gap-2">
                      <span className="truncate" title={asset.credit}>
                        {asset.credit}
                      </span>
                      <span className="text-[#88b566] font-mono-num shrink-0">
                        {asset.sourcePack ? asset.sourcePack.toUpperCase() : 'POLYFORK'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'plugins' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[#d6cebc]">
                  Plugins alteram gravidade física, ciclo dia/noite, arsenal e perigos em tempo real.
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreator((s) => !s)}
                  className="px-3 py-1.5 tf2-btn-taupe text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {showCreator ? 'Cancelar JSON' : '+ Criar Plugin JSON'}
                </button>
              </div>

              {showCreator && (
                <div className="tf2-inset p-4 space-y-3">
                  <label htmlFor="plugin-json-input" className="block text-xs font-bold text-[#ece5d3]">
                    Definição JSON do Plugin (Sandbox v1)
                  </label>
                  <textarea
                    id="plugin-json-input"
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                    rows={8}
                    className="w-full bg-[#14120f] border border-[#4d453c] p-2.5 text-xs font-mono text-[#ece5d3]"
                  />
                  {errorMsg && <div className="text-xs text-[#e06a5c]">{errorMsg}</div>}
                  <button
                    type="button"
                    onClick={handleInstallPlugin}
                    className="px-4 py-2 tf2-btn-amber text-xs font-bold cursor-pointer"
                  >
                    Instalar &amp; Ativar Plugin
                  </button>
                </div>
              )}

              <div className="space-y-2.5">
                {plugins.map((p) => (
                  <div
                    key={p.id}
                    className={`p-4 border-2 flex items-center justify-between gap-4 ${
                      p.enabled ? 'bg-[#36291d] border-[#cf6a32]' : 'bg-[#1a1714] border-[#4d453c]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#b8ae9b]">
                        <span className="font-display font-bold text-lg text-[#ece5d3]">{p.name}</span>
                        <span>·</span>
                        <span>v{p.version}</span>
                        <span>·</span>
                        <span>{p.author}</span>
                      </div>
                      <p className="text-xs text-[#d6cebc] mt-1">{p.description}</p>
                      <div className="text-[11px] text-[#a89d8b] font-mono-num mt-1">
                        Gravidade {Math.round(p.rules.gravityMultiplier * 100)}% · Tempo {p.rules.timeScale}x · Bots {p.rules.botCount}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTogglePlugin(p.id)}
                      className={`px-3.5 py-2 text-xs font-bold cursor-pointer shrink-0 ${
                        p.enabled ? 'tf2-btn-amber' : 'tf2-btn-taupe'
                      }`}
                    >
                      {p.enabled ? 'Ativo' : 'Ativar'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
