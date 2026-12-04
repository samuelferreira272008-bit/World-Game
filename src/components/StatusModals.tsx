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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(22,19,16,0.78)] p-4">
      <div className="w-full max-w-sm tf2-panel p-6">
        <div className="text-center border-b border-[#4d453c] pb-3 mb-4">
          <div className="font-display font-extrabold text-xl tracking-widest uppercase text-[#d65a47]">
            ATENÇÃO
          </div>
          <h2 className="font-display font-bold text-3xl text-[#ece5d3] mt-0.5">JOGO PAUSADO</h2>
          <p className="text-xs text-[#c9bfa9] mt-1">
            Simulação congelada. Pressione Esc ou P para voltar ao bairro.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 tf2-btn-olive font-display font-bold text-xl tracking-wide uppercase cursor-pointer"
          >
            Continuar Partida
          </button>
          <button
            type="button"
            data-pause-controls="true"
            onClick={onOpenControls}
            className="w-full py-2.5 tf2-btn-taupe text-sm font-bold tracking-wide cursor-pointer"
          >
            Controles, Câmara &amp; Acessibilidade
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 tf2-btn-amber font-display font-bold text-lg tracking-wide uppercase cursor-pointer"
          >
            Reiniciar no Bairro
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 tf2-btn-red text-sm font-bold tracking-wide cursor-pointer"
          >
            Sair para o Menu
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
      ? 'TORRE DERRUBADA!'
      : summary.outcome === 'champion'
        ? 'CAMPEÃ DA ARENA!'
        : summary.outcome === 'mission_complete'
          ? 'MISSÃO CONCLUÍDA!'
          : 'FIM DA LINHA';

  const showCheckpoint = summary.outcome === 'defeat' && summary.mode !== 'survival' && canRestoreCheckpoint;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(22,19,16,0.84)] p-4">
      <div className="w-full max-w-md tf2-panel p-6 md:p-7">
        <div
          className={`text-xs font-bold uppercase tracking-widest mb-1 ${
            isWin ? 'text-[#88b566]' : 'text-[#d65a47]'
          }`}
        >
          {outcomeTag}
        </div>
        <h2 className="font-display font-extrabold text-4xl text-[#ece5d3] mb-1.5">{outcomeHeadline}</h2>
        <p className="text-sm text-[#c9bfa9] mb-5">{summary.causeOfEnd}</p>

        <div className="grid grid-cols-2 gap-2.5 mb-4">
          <div className="tf2-inset p-3">
            <div className="text-[11px] text-[#a89d8b]">TEMPO SOBREVIVIDO</div>
            <div className="font-display font-bold text-2xl text-[#ece5d3] font-mono-num">{timeStr}</div>
          </div>
          <div className="tf2-inset p-3">
            <div className="text-[11px] text-[#a89d8b]">ELIMINAÇÕES</div>
            <div className="font-display font-bold text-2xl text-[#ece5d3] font-mono-num">{summary.kills}</div>
          </div>
          <div className="tf2-inset p-3">
            <div className="text-[11px] text-[#a89d8b]">INTEL COLETADAS</div>
            <div className="font-display font-bold text-2xl text-[#85b2d4] font-mono-num">{summary.intelCollected}/3</div>
          </div>
          <div className="tf2-inset p-3">
            <div className="text-[11px] text-[#a89d8b]">XP OBTIDO</div>
            <div className="font-display font-bold text-2xl text-[#e87d2f] font-mono-num">+{summary.xpEarned}</div>
          </div>
        </div>

        {/* Reputation deltas */}
        <div className="tf2-inset px-3.5 py-2.5 mb-5 flex items-center justify-between text-xs font-mono-num">
          <span className="text-[#e87d2f]">
            Campeã {summary.repDeltas.champion >= 0 ? `+${summary.repDeltas.champion}` : summary.repDeltas.champion}
          </span>
          <span className="text-[#c084fc]">
            Fugitiva {summary.repDeltas.fugitive >= 0 ? `+${summary.repDeltas.fugitive}` : summary.repDeltas.fugitive}
          </span>
          <span className="text-[#85b2d4]">
            Exploradora {summary.repDeltas.explorer >= 0 ? `+${summary.repDeltas.explorer}` : summary.repDeltas.explorer}
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          {showCheckpoint && (
            <button
              type="button"
              data-restore-checkpoint="true"
              onClick={onRestoreCheckpoint}
              className="w-full py-3 bg-[#47718d] hover:bg-[#5885a2] border-2 border-[#85b2d4] text-[#ece5d3] font-display font-bold text-xl uppercase cursor-pointer"
            >
              Voltar ao Checkpoint
            </button>
          )}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onPlayAgain}
              className="flex-1 py-3 tf2-btn-olive font-display font-bold text-xl uppercase cursor-pointer"
            >
              Jogar Novamente
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="py-3 px-4 tf2-btn-taupe text-sm font-bold cursor-pointer"
            >
              Menu Principal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
