import React from 'react';
import { classifyReputationProfile } from '../game/emergentAi';
import { ArenaPlugin, GameMode, SurvivorProfile } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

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
  const totalWins = profile.championWins + profile.escapeWins + profile.missionsCompleted;
  const xpInLevel = profile.xp % 350;
  const xpPct = Math.max(4, Math.min(100, Math.round((xpInLevel / 350) * 100)));

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* TF2-Style Top Utility Strip */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2 bg-[#231f1b]/95 border-b-2 border-[#5b5046] shadow-md">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-num text-[#ece5d3]">
          <span className="font-bold text-[#e87d2f]">O BAIRRO · TEMPORADA DE ARENA</span>
          <span className="text-[#7c7062]" aria-hidden="true">|</span>
          <span>Vitórias: {totalWins}</span>
          {activePluginCount > 0 && (
            <>
              <span className="text-[#7c7062]" aria-hidden="true">|</span>
              <span className="text-[#fbbf24]">
                {activePluginCount} {activePluginCount === 1 ? 'Plugin Ativo' : 'Plugins Ativos'}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {gamepadName && (
            <span className="hidden sm:inline font-mono-num text-[11px] px-2 py-0.5 bg-[#1a1714] border border-[#5885a2] text-[#93c5fd]">
              Controle: {gamepadName}
            </span>
          )}
          <span className="text-[11px] font-mono-num text-[#c9bfa9]">
            Nível {profile.level} · {repLabel}
          </span>
        </div>
      </header>

      {/* Main Left-Column TF2 Command Menu (Right half kept open for sunlit 3D Vega Hero Showcase) */}
      <div className="flex-1 flex items-center px-4 sm:px-8 md:px-10 py-3 overflow-y-auto">
        <div className="pointer-events-auto w-full max-w-[430px] flex flex-col gap-3">
          {/* Stylized TF2-Inspired Display Title Lockup */}
          <div className="px-1">
            <svg
              viewBox="0 0 460 92"
              className="w-full max-w-[385px] h-auto drop-shadow-[0_3px_0_rgba(20,16,13,0.95)]"
              role="img"
              aria-label="The Arena — O Bairro"
            >
              <rect x="6" y="12" width="54" height="54" rx="4" fill="#26221e" stroke="#cf6a32" strokeWidth="3.5" />
              <circle cx="33" cy="39" r="16" fill="none" stroke="#ece5d3" strokeWidth="3" />
              <rect x="31" y="16" width="4" height="46" fill="#26221e" />
              <rect x="10" y="37" width="46" height="4" fill="#26221e" />
              <circle cx="33" cy="39" r="5" fill="#cf6a32" />
              <text
                x="74"
                y="50"
                fill="#ece5d3"
                stroke="#1c1815"
                strokeWidth="5"
                paintOrder="stroke fill"
                fontFamily="var(--font-display)"
                fontWeight="800"
                fontSize="44"
                letterSpacing="1.2"
              >
                THE ARENA
              </text>
              <text
                x="75"
                y="74"
                fill="#e87d2f"
                stroke="#1c1815"
                strokeWidth="3"
                paintOrder="stroke fill"
                fontFamily="var(--font-body)"
                fontWeight="700"
                fontSize="12"
                letterSpacing="1.1"
              >
                O BAIRRO · SOBREVIVÊNCIA 3D
              </text>
            </svg>
          </div>

          {/* TF2 Profile & Rank Card */}
          <div className="tf2-panel p-3.5 flex items-center gap-3.5">
            <svg viewBox="0 0 56 56" className="w-12 h-12 shrink-0" aria-hidden="true">
              <circle cx="28" cy="28" r="24" fill="#1a1714" stroke="#85a6bd" strokeWidth="3" />
              <circle cx="28" cy="28" r="18" fill="#5885a2" />
              <path d="M28 11 L32 23 L45 23 L34 31 L38 43 L28 35 L18 43 L22 31 L11 23 L24 23 Z" fill="#ece5d3" />
            </svg>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display font-bold text-xl tracking-wide text-[#ece5d3] truncate">
                  VEGA, A CATADORA
                </span>
                <span className="font-mono-num text-xs font-bold text-[#e87d2f] shrink-0">
                  NV. {profile.level}
                </span>
              </div>
              <div className="text-[11px] text-[#c9bfa9] mb-1.5 flex items-center justify-between">
                <span>Perfil: <strong className="text-[#93c5fd]">{repLabel}</strong></span>
                <span className="font-mono-num">{xpInLevel}/350 XP</span>
              </div>
              <div className="h-2 tf2-inset overflow-hidden">
                <div className="h-full bg-[#689a49]" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>

          {/* Mode Selection & Primary Green CTA Panel */}
          <div className="tf2-panel p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#4d453c] pb-2">
              <span className="font-display font-bold text-base tracking-wider uppercase text-[#ece5d3]">
                Selecionar Modo de Jogo
              </span>
              <span className="text-[11px] font-mono-num text-[#c9bfa9]">6 Zonas</span>
            </div>

            <div className="space-y-1.5" role="radiogroup" aria-label="Modo de jogo">
              {MODE_OPTIONS.map((mode) => {
                const active = selectedMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    data-mode-option={mode.id}
                    onClick={() => onSelectMode(mode.id)}
                    className={`w-full p-2.5 text-left border-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#362c22] border-[#cf6a32] text-[#ece5d3]'
                        : 'bg-[#1a1714] hover:bg-[#2d2722] border-[#4d453c] text-[#c9bfa9]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-bold ${active ? 'text-[#f4a261]' : 'text-[#ece5d3]'}`}>
                        {mode.label}
                      </span>
                      {active && (
                        <span className="text-[10px] font-mono-num font-bold uppercase text-[#88b566]">
                          Ativo
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#b8ae9b] mt-0.5 leading-snug">{mode.desc}</div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="w-full py-3 px-5 tf2-btn-olive font-display font-extrabold text-2xl tracking-wider uppercase transition-colors cursor-pointer"
            >
              Entrar no Bairro
            </button>
          </div>
        </div>
      </div>

      {/* TF2-Style Bottom Action Tray (Hub, Controls & Hint) */}
      <footer className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2.5 bg-[#231f1b]/95 border-t-2 border-[#5b5046]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-open-hub="true"
            onClick={onOpenHub}
            className="px-4 py-2 tf2-btn-taupe font-display font-bold text-base tracking-wide uppercase transition-colors cursor-pointer whitespace-nowrap"
          >
            Hub &amp; Habilidades
          </button>
          <button
            type="button"
            data-open-controls="true"
            onClick={onOpenControls}
            className="px-4 py-2 tf2-btn-taupe font-display font-bold text-base tracking-wide uppercase transition-colors cursor-pointer whitespace-nowrap"
          >
            Controles
          </button>
          <PWAInstallButton />
        </div>

        <div className="text-[11px] sm:text-xs text-[#d6cebc] truncate">
          <span className="hidden md:inline">
            WASD Mover · Mouse Mirar/Atirar · Q Gancho (Z Modo) · E Interagir/Carros/Barco · H Lata · B Câmara · Esc Pausar
          </span>
          <span className="md:hidden">
            Joystick Duplo + Gancho Touch + Pedais + Controle Bluetooth
          </span>
        </div>
      </footer>
    </div>
  );
};
