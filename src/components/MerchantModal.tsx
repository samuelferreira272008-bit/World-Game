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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(10,12,11,0.82)] p-4">
      <div className="w-full max-w-lg bg-[#161816] border border-[#3f3a31] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-[#2c2f2b]">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#f59e0b]">
              Mercador Nômade · Posto Avançado
            </div>
            <h2 className="font-display font-bold text-2xl text-[#f3efe6] leading-tight">
              Balcão de Trocas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-[#232623] hover:bg-[#313530] border border-[#3a3e38] text-xs font-semibold text-[#f3efe6] cursor-pointer"
          >
            Voltar (Esc)
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Lore quote & current player currency/vitality */}
          <div className="bg-[#1c1f1d] border border-[#2f332e] p-3.5 text-xs text-[#d6cfc0] leading-relaxed">
            “{voiceLine}”
          </div>

          <div className="flex items-center justify-between text-xs font-mono-num bg-[#121412] border border-[#2a2d29] px-3.5 py-2.5">
            <span className="text-[#fbbf24] font-bold">Sucata Disponível: {scrap}</span>
            <span className="text-[#cfc8b8]">Vida: {hp}/{maxHp}</span>
          </div>

          {feedback && (
            <div
              className={`px-3.5 py-2 border text-xs font-medium ${
                feedback.ok
                  ? 'bg-[#17281b] border-[#2e5235] text-[#86efac]'
                  : 'bg-[#2a1717] border-[#5f2a2a] text-[#fca5a5]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Offers Grid */}
          <div className="space-y-2.5">
            {MERCHANT_OFFERS.map((offer) => {
              const alreadyOwned =
                (offer.id === 'unlock_rifle' && unlockedWeapons.includes('rifle')) ||
                (offer.id === 'unlock_sniper' && unlockedWeapons.includes('sniper'));
              const affordable = scrap >= offer.scrapCost && !alreadyOwned;
              return (
                <div
                  key={offer.id}
                  className="bg-[#1c1f1d] border border-[#2f332e] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#f3efe6] truncate">{offer.title}</div>
                    <div className="text-[11px] text-[#a8a295]">{offer.subtitle}</div>
                  </div>
                  <button
                    type="button"
                    data-merchant-offer={offer.id}
                    disabled={!affordable}
                    onClick={() => handleBuy(offer.id)}
                    className={`px-3.5 py-2 text-xs font-mono-num font-bold shrink-0 transition-colors ${
                      alreadyOwned
                        ? 'bg-[#191c1a] border border-[#2d322e] text-[#9e9687] cursor-not-allowed'
                        : affordable
                          ? 'bg-[#d97706] hover:bg-[#f59e0b] text-[#111210] cursor-pointer'
                          : 'bg-[#232623] border border-[#323632] text-[#78716c] cursor-not-allowed'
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
