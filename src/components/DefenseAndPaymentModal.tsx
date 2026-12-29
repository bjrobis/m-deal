import React, { useState } from 'react';
import {
  GameState,
  Player,
  Card,
  COLOR_CONFIG,
} from '../types/game';
import {
  ShieldAlert,
  DollarSign,
  AlertOctagon,
  CheckCircle,
} from 'lucide-react';

interface DefenseAndPaymentModalProps {
  gameState: GameState;
  me: Player;
  onRespondDefense: (useJustSayNo: boolean, cardId?: string) => void;
  onPayDebt: (bankCardIds: string[], propertyCardIds: { setId: string; cardId: string }[]) => void;
}

export const DefenseAndPaymentModal: React.FC<DefenseAndPaymentModalProps> = ({
  gameState,
  me,
  onRespondDefense,
  onPayDebt,
}) => {
  const pendingAction = gameState.pendingAction;
  if (!pendingAction) return null;

  // Is current user the one who needs to act?
  const isMyDefense = pendingAction.defendingPlayerId === me.id;
  if (!isMyDefense) return null;

  const initiator = gameState.players.find((p) => p.id === pendingAction.initiatorId);
  const justSayNoCards = me.hand.filter((c) => c.actionType === 'just_say_no');

  // State for payment selections
  const [selectedBankIds, setSelectedBankIds] = useState<string[]>([]);
  const [selectedPropCards, setSelectedPropCards] = useState<
    { setId: string; cardId: string; value: number }[]
  >([]);

  const amountOwed = pendingAction.rentAmount || 2;

  // Calculate current selected total
  const selectedBankTotal = me.bank
    .filter((c) => selectedBankIds.includes(c.id))
    .reduce((sum, c) => sum + c.value, 0);

  const selectedPropTotal = selectedPropCards.reduce((sum, c) => sum + c.value, 0);
  const currentTotal = selectedBankTotal + selectedPropTotal;

  // Calculate max available wealth on table (bank + properties)
  const maxAvailable =
    me.bank.reduce((sum, c) => sum + c.value, 0) +
    me.propertySets.flatMap((s) => s.cards).reduce((sum, c) => sum + c.value, 0);

  const canSubmitPayment =
    currentTotal >= amountOwed || (maxAvailable < amountOwed && currentTotal === maxAvailable);

  const toggleBankCard = (cardId: string) => {
    setSelectedBankIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    );
  };

  const togglePropCard = (setId: string, card: Card) => {
    setSelectedPropCards((prev) => {
      const exists = prev.some((p) => p.cardId === card.id);
      if (exists) {
        return prev.filter((p) => p.cardId !== card.id);
      } else {
        return [...prev, { setId, cardId: card.id, value: card.value }];
      }
    });
  };

  const handlePaySubmit = () => {
    onPayDebt(
      selectedBankIds,
      selectedPropCards.map((p) => ({ setId: p.setId, cardId: p.cardId }))
    );
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border-2 border-amber-500 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-scaleUp">
        {/* Defense Stage */}
        {pendingAction.status === 'waiting_defense' && (() => {
          const isInitiator = me.id === pendingAction.initiatorId;
          const hasHistory = pendingAction.defenseHistory && pendingAction.defenseHistory.length > 0;
          const lastPlayedNo = hasHistory
            ? [...pendingAction.defenseHistory].reverse().find((h) => h.action === 'played_no')
            : null;
          const lastPlayer = lastPlayedNo
            ? gameState.players.find((p) => p.id === lastPlayedNo.playerId)
            : null;

          return (
            <div className="space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-600/20 border border-rose-500/50 flex items-center justify-center text-rose-400">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-white">
                    {isInitiator
                      ? 'Counter Opponent\'s "Just Say No!"'
                      : hasHistory
                      ? 'Incoming "Just Say No!" Counter!'
                      : 'Incoming Action Card!'}
                  </h2>
                  <p className="text-xs text-slate-300">
                    {isInitiator ? (
                      <>
                        <strong className="text-amber-400">{lastPlayer?.name || 'Opponent'}</strong> played{' '}
                        <strong className="text-rose-400">"JUST SAY NO!"</strong> to cancel your{' '}
                        <strong className="text-amber-300">{pendingAction.actionCard.name}</strong>!
                      </>
                    ) : hasHistory ? (
                      <>
                        <strong className="text-amber-400">{lastPlayer?.name || initiator?.name}</strong> countered
                        your Just Say No with another <strong className="text-rose-400">"JUST SAY NO!"</strong>!
                      </>
                    ) : (
                      <>
                        <strong className="text-amber-400">{initiator?.name}</strong> played{' '}
                        <strong className="text-rose-400">{pendingAction.actionCard.name}</strong> against you!
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-1">
                <div>
                  <strong>Original Action:</strong> {pendingAction.actionCard.name} — {pendingAction.actionCard.description}
                </div>
                {pendingAction.rentAmount && (
                  <div className="flex items-center gap-2">
                    <span className="text-amber-300 font-bold font-mono">
                      Amount Demanded: ${pendingAction.rentAmount}M
                    </span>
                    {pendingAction.isDoubled && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-orange-500/20 text-orange-400 border border-orange-500/50 animate-pulse">
                        {pendingAction.doubleMultiplier && pendingAction.doubleMultiplier > 2
                          ? `🔥 ${pendingAction.doubleMultiplier}x QUADRUPLED`
                          : '🔥 2x DOUBLED'}
                      </span>
                    )}
                  </div>
                )}
                {pendingAction.stolenCard && (
                  <div className="text-rose-300 font-bold">
                    Targeted Property: {pendingAction.stolenCard.name}
                  </div>
                )}
              </div>

              {/* Defense options */}
              <div className="space-y-2 pt-2">
                {justSayNoCards.length > 0 ? (
                  <button
                    onClick={() => onRespondDefense(true, justSayNoCards[0].id)}
                    className="w-full py-3 px-4 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transform active:scale-98 transition-all cursor-pointer"
                  >
                    <ShieldAlert className="w-5 h-5 text-amber-300" />
                    {isInitiator || hasHistory
                      ? `Counter with "JUST SAY NO!" (${justSayNoCards.length} in hand)`
                      : `Play "JUST SAY NO!" (${justSayNoCards.length} in hand)`}
                  </button>
                ) : (
                  <div className="text-[11px] text-slate-400 italic text-center py-1">
                    You have no "Just Say No" cards in your hand.
                  </div>
                )}

                <button
                  onClick={() => onRespondDefense(false)}
                  className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  {isInitiator
                    ? 'Accept Defense (Cancel Your Action)'
                    : hasHistory
                    ? 'Accept Action (Cannot Counter)'
                    : `Accept Action ${pendingAction.rentAmount ? '(Proceed to Pay)' : ''}`}
                </button>
              </div>
            </div>
          );
        })()}

        {/* Payment Stage */}
        {pendingAction.status === 'waiting_payment' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-amber-400" />
                  Pay Debt to {initiator?.name}
                </h2>
                <div className="text-xs text-slate-400 mt-0.5">
                  Select cards from your Bank or Properties to settle. No change given!
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Owed</div>
                <div className="text-lg font-black font-mono text-rose-400 flex items-center justify-end gap-1.5">
                  ${amountOwed}M
                  {pendingAction.isDoubled && (
                    <span className="text-[10px] font-black text-orange-400 bg-orange-950/70 px-1.5 py-0.5 rounded border border-orange-700/60 font-sans">
                      {pendingAction.doubleMultiplier && pendingAction.doubleMultiplier > 2
                        ? `${pendingAction.doubleMultiplier}x`
                        : '2x'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Current Selected Tally */}
            <div className="flex items-center justify-between p-2.5 bg-slate-950/80 rounded-xl border border-slate-800 text-xs font-mono">
              <span className="text-slate-300">Selected Payment Value:</span>
              <span
                className={`text-sm font-black ${
                  currentTotal >= amountOwed ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                ${currentTotal}M / ${amountOwed}M
              </span>
            </div>

            {/* Bank Cards Section */}
            <div>
              <div className="text-xs font-bold text-emerald-400 mb-1 flex items-center justify-between">
                <span>1. Bank Cards (${me.bank.reduce((s, c) => s + c.value, 0)}M available)</span>
              </div>
              {me.bank.length === 0 ? (
                <div className="text-[11px] text-slate-500 italic p-1">No banked cards</div>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
                  {me.bank.map((card) => {
                    const isSelected = selectedBankIds.includes(card.id);
                    return (
                      <div
                        key={card.id}
                        onClick={() => toggleBankCard(card.id)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 ring-2 ring-emerald-300'
                            : 'bg-emerald-950/60 text-emerald-300 border-emerald-800 hover:border-emerald-600'
                        }`}
                      >
                        {card.name} (${card.value}M)
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Property Cards Section */}
            <div>
              <div className="text-xs font-bold text-amber-400 mb-1">
                2. Property Cards (if bank is insufficient)
              </div>
              {me.propertySets.length === 0 ? (
                <div className="text-[11px] text-slate-500 italic p-1">No property cards</div>
              ) : (
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto p-1">
                  {me.propertySets.flatMap((set) =>
                    set.cards.map((card) => {
                      const isSelected = selectedPropCards.some((p) => p.cardId === card.id);
                      return (
                        <div
                          key={card.id}
                          onClick={() => togglePropCard(set.id, card)}
                          className={`p-2 rounded-xl border text-xs cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-amber-500 text-slate-950 border-amber-300 font-bold'
                              : 'bg-slate-800/80 text-slate-200 border-slate-700'
                          }`}
                        >
                          <div
                            className={`text-[9px] uppercase font-bold px-1 rounded mb-1 inline-block ${
                              COLOR_CONFIG[set.color].bgClass
                            } ${COLOR_CONFIG[set.color].textClass}`}
                          >
                            {COLOR_CONFIG[set.color].name}
                          </div>
                          <div className="truncate font-semibold">{card.name}</div>
                          <div className="font-mono text-[10px] text-amber-300 font-bold mt-0.5">
                            ${card.value}M
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Pay Button */}
            <div className="pt-2">
              <button
                disabled={!canSubmitPayment}
                onClick={handlePaySubmit}
                className={`w-full py-3 px-4 font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all ${
                  canSubmitPayment
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <CheckCircle className="w-5 h-5" />
                {maxAvailable === 0
                  ? 'I Have No Money Or Properties (Owe $0)'
                  : `Pay $${currentTotal}M to ${initiator?.name}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
