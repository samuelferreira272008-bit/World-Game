import React from 'react';
import { classifyReputationProfile } from '../game/emergentAi';
import { ArenaPlugin, GameMode, SurvivorProfile } from '../game/types';

interface TitleScreenProps {
  profile: SurvivorProfile;
  plugins: ArenaPlugin[];
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  gamepadName: string | null;
  onStart: () => void;
  onOpenHub: () => void;
  onOpenControls: () => void;
}

const MODE_OPTIONS: Array<{ id: GameMode; label: string; desc: string }> = [
  {
    id: 'survival',
    label: 'Sobrevivência Livre',
    desc: 'Explore as 6 zonas, sobreviva aos setores ou sabote a Torre Vermelha.',
  },
  {
    id: 'mission1',
    label: 'Missão 1 · Bem-vindo',
    desc: 'Acorde na Casa Amarela, teste o Gancho e enfrente a 1ª escolha moral.',
  },
  {
    id: 'mission2',
    label: 'Missão 2 · A Torre',
    desc: 'Escolha Fuga, Campeão ou Mundo e derrube a transmissão dos Ricos.',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  profile,
  plugins,
  selectedMode,
  onSelectMode,
  gamepadName,
  onStart,
  onOpenHub,
  onOpenControls,
}) => {
  const activePluginCount = plugins.filter((p) => p.enabled).length;
  const repLabel = classifyReputationProfile(profile.reputation);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-5 md:p-10 pointer-events-none">
      {/* Top quiet profile / controller line over calm upper negative space */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs md:text-sm text-[#cfc8b8]">
        <div className="flex flex-wrap items-center gap-2.5 font-mono-num">
          <span>Vega · Nível {profile.level}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#fbbf24]">Perfil: {repLabel}</span>
          <span aria-hidden="true">·</span>
          <span>Vitórias {profile.championWins + profile.escapeWins + profile.missionsCompleted}</span>
          {activePluginCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#f59e0b]">
                {activePluginCount} {activePluginCount === 1 ? 'Plugin Ativo' : 'Plugins Ativos'}
              </span>
            </>
          )}
        </div>
        {gamepadName && (
          <div className="font-mono-num text-[#38bdf8]">
            Controle Conectado: {gamepadName}
          </div>
        )}
      </div>

      {/* Left-third asymmetric lockup over calm negative space */}
      <div className="max-w-xl my-auto pointer-events-auto">
        <div className="bg-[rgba(14,16,15,0.84)] border border-[#3a362e] p-5 md:p-7 shadow-2xl">
          {/* Bespoke inline SVG Emblem & Title Lockup */}
          <svg
            viewBox="0 0 430 88"
            className="w-full max-w-[360px] h-auto mb-3"
            role="img"
            aria-label="The Arena — O Bairro"
          >
            <polygon
              points="18,12 42,12 52,43 42,74 18,74 8,43"
              fill="#1c1917"
              stroke="#d97706"
              strokeWidth="3"
            />
            <polygon
              points="30,22 39,43 30,64 21,43"
              fill="#ef4444"
            />
            <text
              x="68"
              y="52"
              fill="#f3efe6"
              fontFamily="'Barlow Condensed', sans-serif"
              fontWeight="800"
              fontSize="48"
              letterSpacing="2"
            >
              THE ARENA
            </text>
            <text
              x="70"
              y="74"
              fill="#d97706"
              fontFamily="'Plus Jakarta Sans', sans-serif"
              fontWeight="600"
              fontSize="12"
              letterSpacing="1.2"
            >
              O BAIRRO · SOBREVIVÊNCIA 3D
            </text>
          </svg>

          <p className="text-xs sm:text-sm text-[#d6cfc0] leading-relaxed mb-4">
            Assuma o papel de Vega, A Catadora. Entre em casas, use objetos do bairro como distração sonora, lance o Gancho de Sucata, navegue pelo rio e enfrente sobreviventes com emoções reais.
          </p>

          {/* Mode Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-5" role="radiogroup" aria-label="Modo de jogo">
            {MODE_OPTIONS.map((mode) => {
              const active = selectedMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  data-mode-option={mode.id}
                  onClick={() => onSelectMode(mode.id)}
                  className={`p-2.5 text-left border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2a2013] border-[#f59e0b] text-[#fef3c7]'
                      : 'bg-[#171917] hover:bg-[#222522] border-[#333630] text-[#cfc8b8]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#fbbf24] leading-snug">{mode.label}</div>
                  <div className="text-[11px] text-[#b7b0a0] mt-1 leading-snug">{mode.desc}</div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="px-6 py-3 bg-[#d97706] hover:bg-[#f59e0b] text-[#111210] font-display font-bold text-xl tracking-wide transition-colors cursor-pointer whitespace-nowrap"
            >
              Entrar no Bairro
            </button>
            <button
              type="button"
              data-open-hub="true"
              onClick={onOpenHub}
              className="px-4 py-3 bg-[#1d201d] hover:bg-[#2a2e2a] border border-[#3f443d] text-[#f3efe6] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Hub &amp; Habilidades
            </button>
            <button
              type="button"
              data-open-controls="true"
              onClick={onOpenControls}
              className="px-4 py-3 bg-[#1d201d] hover:bg-[#2a2e2a] border border-[#3f443d] text-[#f3efe6] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Controles
            </button>
          </div>
        </div>
      </div>

      {/* Single flat control hint line */}
      <div className="text-center text-xs md:text-sm text-[#cfc8b8]/90 text-stroke-dark truncate">
        <span className="hidden sm:inline">
          WASD Mover · Mouse Mirar/Atirar · Q Gancho de Sucata (Z Modo) · E Interagir/Veículos/Barco · H Lata · B Câmara · Esc Pausar
        </span>
        <span className="sm:hidden">
          Joystick Duplo + Gancho Touch + Pedais de Carro/Barco + Controle Bluetooth
        </span>
      </div>
    </div>
  );
};
