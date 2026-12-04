import React, { useMemo, useState } from 'react';
import { MERCHANT_OFFERS, MERCHANT_VOICE_LINES } from '../game/rules';
import { MerchantOfferId, WeaponId } from '../game/types';

interface MerchantModalProps {
  scrap: number;
  hp: number;
  maxHp: number;
  unlockedWeapons: WeaponId[];
  onBuyOffer: (offerId: MerchantOfferId) => { ok: boolean; message: string };
  onClose: () => void;
}

export const MerchantModal: React.FC<MerchantModalProps> = ({
  scrap,
  hp,
  maxHp,
  unlockedWeapons,
  onBuyOffer,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const voiceLine = useMemo(
    () => MERCHANT_VOICE_LINES[Math.floor(Math.random() * MERCHANT_VOICE_LINES.length)],
    [],
  );

  const handleBuy = (offerId: MerchantOfferId) => {
    const res = onBuyOffer(offerId);
    setFeedback({ ok: res.ok, text: res.message });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(22,19,16,0.82)] p-4">
      <div className="w-full max-w-lg tf2-panel">
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b-2 border-[#4d453c] bg-[#1e1a17]">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#e87d2f]">
              Mercador Nômade · Posto Avançado
            </div>
            <h2 className="font-display font-bold text-2xl text-[#ece5d3] leading-tight">
              Balcão de Trocas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 tf2-btn-taupe text-xs font-bold cursor-pointer"
          >
            Voltar (Esc)
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="tf2-inset p-3.5 text-xs text-[#d6cebc] leading-relaxed">
            “{voiceLine}”
          </div>

          <div className="flex items-center justify-between text-xs font-mono-num tf2-inset px-3.5 py-2.5">
            <span className="text-[#e87d2f] font-bold">Sucata Disponível: {scrap}</span>
            <span className="text-[#ece5d3]">Vida: {hp}/{maxHp}</span>
          </div>

          {feedback && (
            <div
              className={`px-3.5 py-2 border-2 text-xs font-bold ${
                feedback.ok
                  ? 'bg-[#21331c] border-[#58853c] text-[#bce39e]'
                  : 'bg-[#3b1b19] border-[#9f3632] text-[#fca5a5]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="space-y-2.5">
            {MERCHANT_OFFERS.map((offer) => {
              const alreadyOwned =
                (offer.id === 'unlock_rifle' && unlockedWeapons.includes('rifle')) ||
                (offer.id === 'unlock_sniper' && unlockedWeapons.includes('sniper'));
              const affordable = scrap >= offer.scrapCost && !alreadyOwned;
              return (
                <div
                  key={offer.id}
                  className="tf2-inset p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#ece5d3] truncate">{offer.title}</div>
                    <div className="text-[11px] text-[#b8ae9b]">{offer.subtitle}</div>
                  </div>
                  <button
                    type="button"
                    data-merchant-offer={offer.id}
                    disabled={!affordable}
                    onClick={() => handleBuy(offer.id)}
                    className={`px-3.5 py-2 text-xs font-mono-num font-bold shrink-0 transition-colors ${
                      alreadyOwned
                        ? 'bg-[#1a1714] border border-[#4d453c] text-[#9e9484] cursor-not-allowed'
                        : affordable
                          ? 'tf2-btn-amber cursor-pointer'
                          : 'bg-[#2a2520] border border-[#4d453c] text-[#857b6d] cursor-not-allowed'
                    }`}
                  >
                    {alreadyOwned ? 'Obtido' : `${offer.scrapCost} Sucata`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
