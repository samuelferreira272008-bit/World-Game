import React from 'react';
import { RunSummary } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onOpenControls: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onOpenControls,
  onRestart,
  onReturnTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(10,12,11,0.78)] p-4">
      <div className="w-full max-w-sm bg-[#161816] border border-[#3f3a31] p-6 shadow-2xl">
        <h2 className="font-display font-bold text-3xl text-[#f3efe6] mb-1">Jogo Pausado</h2>
        <p className="text-xs text-[#a8a295] mb-6">Simulação e física congeladas. Pressione Esc ou P para continuar.</p>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 bg-[#d97706] hover:bg-[#f59e0b] text-[#111210] font-display font-bold text-lg cursor-pointer"
          >
            Continuar Partida
          </button>
          <button
            type="button"
            data-pause-controls="true"
            onClick={onOpenControls}
            className="w-full py-2.5 bg-[#232623] hover:bg-[#2f332f] border border-[#3a3e38] text-[#f3efe6] text-sm font-semibold cursor-pointer"
          >
            Controles, Câmara &amp; Acessibilidade
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 bg-[#232623] hover:bg-[#2f332f] border border-[#3a3e38] text-[#f3efe6] text-sm font-semibold cursor-pointer"
          >
            Reiniciar no Bairro
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 bg-transparent hover:bg-[#232623] border border-[#3a362e] text-[#cfc8b8] text-sm font-medium cursor-pointer"
          >
            Voltar ao Título
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  summary: RunSummary;
  canRestoreCheckpoint: boolean;
  onPlayAgain: () => void;
  onRestoreCheckpoint: () => void;
  onReturnTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  summary,
  canRestoreCheckpoint,
  onPlayAgain,
  onRestoreCheckpoint,
  onReturnTitle,
}) => {
  const isWin = summary.outcome !== 'defeat';
  const mins = Math.floor(summary.timeSurvivedSec / 60);
  const secs = Math.floor(summary.timeSurvivedSec % 60);
  const timeStr = `${mins}m ${String(secs).padStart(2, '0')}s`;

  const outcomeTag =
    summary.outcome === 'escape'
      ? 'ROTA SECRETA · TORRE SABOTADA'
      : summary.outcome === 'champion'
        ? 'ROTA DO CAMPEÃO · ÚLTIMA DE PÉ'
        : summary.outcome === 'mission_complete'
          ? 'MISSÃO CONCLUÍDA · O BAIRRO'
          : 'ELIMINADA NO BAIRRO';

  const outcomeHeadline =
    summary.outcome === 'escape'
      ? 'Você Derrubou a Torre'
      : summary.outcome === 'champion'
        ? 'Campeã da Arena'
        : summary.outcome === 'mission_complete'
          ? 'Objetivo Alcançado'
          : 'Fim da Linha';

  const showCheckpoint = summary.outcome === 'defeat' && summary.mode !== 'survival' && canRestoreCheckpoint;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(10,12,11,0.84)] p-4">
      <div className="w-full max-w-md bg-[#161816] border border-[#3f3a31] p-6 md:p-8 shadow-2xl">
        <div className={`text-xs font-semibold tracking-wider mb-1 ${isWin ? 'text-[#f59e0b]' : 'text-[#ef4444]'}`}>
          {outcomeTag}
        </div>
        <h2 className="font-display font-extrabold text-4xl text-[#f3efe6] mb-2">{outcomeHeadline}</h2>
        <p className="text-sm text-[#cfc8b8] mb-5">{summary.causeOfEnd}</p>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-[#1e211e] border border-[#2f322e] p-3">
            <div className="text-[11px] text-[#a8a295]">TEMPO SOBREVIVIDO</div>
            <div className="font-display font-bold text-2xl text-[#f3efe6] font-mono-num">{timeStr}</div>
          </div>
          <div className="bg-[#1e211e] border border-[#2f322e] p-3">
            <div className="text-[11px] text-[#a8a295]">ELIMINAÇÕES</div>
            <div className="font-display font-bold text-2xl text-[#f3efe6] font-mono-num">{summary.kills}</div>
          </div>
          <div className="bg-[#1e211e] border border-[#2f322e] p-3">
            <div className="text-[11px] text-[#a8a295]">INTEL COLETADAS</div>
            <div className="font-display font-bold text-2xl text-[#38bdf8] font-mono-num">{summary.intelCollected}/3</div>
          </div>
          <div className="bg-[#1e211e] border border-[#2f322e] p-3">
            <div className="text-[11px] text-[#a8a295]">XP OBTIDO</div>
            <div className="font-display font-bold text-2xl text-[#f59e0b] font-mono-num">+{summary.xpEarned}</div>
          </div>
        </div>

        {/* Reputation deltas */}
        <div className="bg-[#121412] border border-[#2c2f2b] px-3.5 py-2.5 mb-5 flex items-center justify-between text-xs font-mono-num">
          <span className="text-[#f97316]">Campeã {summary.repDeltas.champion >= 0 ? `+${summary.repDeltas.champion}` : summary.repDeltas.champion}</span>
          <span className="text-[#c084fc]">Fugitiva {summary.repDeltas.fugitive >= 0 ? `+${summary.repDeltas.fugitive}` : summary.repDeltas.fugitive}</span>
          <span className="text-[#38bdf8]">Exploradora {summary.repDeltas.explorer >= 0 ? `+${summary.repDeltas.explorer}` : summary.repDeltas.explorer}</span>
        </div>

        <div className="flex flex-col gap-2.5">
          {showCheckpoint && (
            <button
              type="button"
              data-restore-checkpoint="true"
              onClick={onRestoreCheckpoint}
              className="w-full py-3 bg-[#0284c7] hover:bg-[#0ea5e9] text-[#f8fafc] font-display font-bold text-xl cursor-pointer"
            >
              Voltar ao Checkpoint
            </button>
          )}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onPlayAgain}
              className="flex-1 py-3 bg-[#d97706] hover:bg-[#f59e0b] text-[#111210] font-display font-bold text-xl cursor-pointer"
            >
              Jogar Novamente
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="py-3 px-4 bg-[#232623] hover:bg-[#2f332f] border border-[#3a3e38] text-[#f3efe6] text-sm font-semibold cursor-pointer"
            >
              Voltar ao Título
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
