import React, { useState } from 'react';
import {
  Card,
  Player,
  PropertyColor,
  PropertySet,
  COLOR_CONFIG,
} from '../types/game';
import { calculateRent } from '../game/engine';
import { CardView } from './CardView';
import {
  ShieldAlert,
  Zap,
  DollarSign,
  Gift,
  ArrowRightLeft,
  Repeat,
  CheckCircle2,
  AlertTriangle,
  Users,
  Sparkles,
} from 'lucide-react';

interface ActionModalProps {
  cardToPlay?: Card | null;
  me: Player;
  allPlayers: Player[];
  playsRemaining: number;
  onConfirmPlay: (payload: any) => void;
  onClose: () => void;
}

export const ActionModal: React.FC<ActionModalProps> = ({
  cardToPlay,
  me,
  allPlayers,
  playsRemaining,
  onConfirmPlay,
  onClose,
}) => {
  if (!cardToPlay) return null;

  const opponents = allPlayers.filter((p) => p.id !== me.id);
  const [selectedTargetId, setSelectedTargetId] = useState<string>(
    opponents[0]?.id || ''
  );

  const isDoubleRentPrimary = cardToPlay.actionType === 'double_the_rent';
  const rentCardsInHand = me.hand.filter((c) => c.type === 'rent');
  const [selectedRentCardId, setSelectedRentCardId] = useState<string>(
    rentCardsInHand[0]?.id || ''
  );

  const effectiveRentCard = isDoubleRentPrimary
    ? rentCardsInHand.find((c) => c.id === selectedRentCardId)
    : cardToPlay.type === 'rent'
    ? cardToPlay
    : undefined;

  // Eligible sets for Rent
  const eligibleRentSets = me.propertySets.filter((set) => {
    if (!effectiveRentCard) return false;
    if (effectiveRentCard.isWildRent) return set.cards.length > 0;
    return (
      effectiveRentCard.rentColors &&
      effectiveRentCard.rentColors.includes(set.color) &&
      set.cards.length > 0
    );
  });

  const [selectedRentSetId, setSelectedRentSetId] = useState<string>(
    eligibleRentSets[0]?.id || ''
  );

  // Active set
  const selectedSet =
    eligibleRentSets.find((s) => s.id === selectedRentSetId) || eligibleRentSets[0];

  // Double Rent options
  const allDoubleRentCards = me.hand.filter((c) => c.actionType === 'double_the_rent');
  const secondDoubleRentCard = isDoubleRentPrimary
    ? me.hand.find((c) => c.actionType === 'double_the_rent' && c.id !== cardToPlay.id)
    : allDoubleRentCards[1];

  const [isDoubled, setIsDoubled] = useState<boolean>(isDoubleRentPrimary);
  const [isQuadrupled, setIsQuadrupled] = useState<boolean>(false);

  // Other Action States
  const [selectedStolenSetId, setSelectedStolenSetId] = useState<string>('');
  const [selectedStolenCardId, setSelectedStolenCardId] = useState<string>('');
  const [selectedOfferedSetId, setSelectedOfferedSetId] = useState<string>('');
  const [selectedOfferedCardId, setSelectedOfferedCardId] = useState<string>('');

  const targetPlayer = opponents.find((p) => p.id === selectedTargetId);

  // Rent multiplier calculation
  let rentMultiplier = 1;
  let rentPlaysCost = 1;
  if (isDoubleRentPrimary) {
    if (isQuadrupled && secondDoubleRentCard && playsRemaining >= 3) {
      rentMultiplier = 4;
      rentPlaysCost = 3;
    } else {
      rentMultiplier = 2;
      rentPlaysCost = 2;
    }
  } else if (cardToPlay.type === 'rent') {
    if (isQuadrupled && allDoubleRentCards.length >= 2 && playsRemaining >= 3) {
      rentMultiplier = 4;
      rentPlaysCost = 3;
    } else if (isDoubled && allDoubleRentCards.length >= 1 && playsRemaining >= 2) {
      rentMultiplier = 2;
      rentPlaysCost = 2;
    } else {
      rentMultiplier = 1;
      rentPlaysCost = 1;
    }
  }

  // Validation
  let canConfirm = true;
  let validationMessage = '';

  if (isDoubleRentPrimary) {
    if (rentCardsInHand.length === 0) {
      canConfirm = false;
      validationMessage =
        'Double The Rent must be played with a Rent card from hand. You have no Rent cards right now. You can bank this card for $1M instead.';
    } else if (playsRemaining < 2) {
      canConfirm = false;
      validationMessage =
        'Playing Double The Rent with a Rent card requires at least 2 plays remaining on your turn.';
    } else if (!effectiveRentCard) {
      canConfirm = false;
      validationMessage = 'Please select a Rent card from your hand.';
    } else if (eligibleRentSets.length === 0) {
      canConfirm = false;
      validationMessage =
        'You do not own any property sets matching the selected Rent card.';
    } else if (!selectedSet) {
      canConfirm = false;
      validationMessage = 'Please select which property set to charge rent for.';
    } else if (effectiveRentCard.isWildRent && !selectedTargetId) {
      canConfirm = false;
      validationMessage = 'Please select an opponent to charge.';
    }
  } else if (cardToPlay.type === 'rent') {
    if (eligibleRentSets.length === 0) {
      canConfirm = false;
      validationMessage = 'You do not own any properties matching this rent card.';
    } else if (!selectedSet) {
      canConfirm = false;
      validationMessage = 'Please select which property set to charge rent for.';
    }
    if (cardToPlay.isWildRent && !selectedTargetId) {
      canConfirm = false;
      validationMessage = 'Please select an opponent to charge rent.';
    }
  } else if (cardToPlay.actionType === 'debt_collector') {
    if (!selectedTargetId) {
      canConfirm = false;
      validationMessage = 'Please select a player to target for $5M.';
    }
  } else if (cardToPlay.actionType === 'sly_deal') {
    if (!selectedTargetId || !selectedStolenCardId) {
      canConfirm = false;
      validationMessage = 'Select an opponent and an incomplete property to steal.';
    }
  } else if (cardToPlay.actionType === 'forced_deal') {
    if (!selectedOfferedCardId || !selectedTargetId || !selectedStolenCardId) {
      canConfirm = false;
      validationMessage =
        'Select one of your properties to give and one of opponent’s to take.';
    }
  } else if (cardToPlay.actionType === 'deal_breaker') {
    if (!selectedTargetId || !selectedStolenSetId) {
      canConfirm = false;
      validationMessage = 'Select an opponent with a complete set to steal.';
    }
  }

  const handleSubmit = () => {
    if (!canConfirm) return;

    if (isDoubleRentPrimary && effectiveRentCard && selectedSet) {
      const doubleIds = [cardToPlay.id];
      if (isQuadrupled && secondDoubleRentCard && playsRemaining >= 3) {
        doubleIds.push(secondDoubleRentCard.id);
      }
      onConfirmPlay({
        targetPlayerId: effectiveRentCard.isWildRent ? selectedTargetId : undefined,
        rentSetId: selectedSet.id,
        rentColor: selectedSet.color,
        rentCardId: effectiveRentCard.id,
        isDoubled: true,
        doubleRentCardId: cardToPlay.id,
        doubleRentCardIds: doubleIds,
        doubleMultiplier: doubleIds.length >= 2 ? 4 : 2,
      });
    } else if (cardToPlay.type === 'rent' && selectedSet) {
      const doubleIds: string[] = [];
      if (isDoubled && allDoubleRentCards[0] && playsRemaining >= 2) {
        doubleIds.push(allDoubleRentCards[0].id);
        if (isQuadrupled && allDoubleRentCards[1] && playsRemaining >= 3) {
          doubleIds.push(allDoubleRentCards[1].id);
        }
      }
      onConfirmPlay({
        targetPlayerId: cardToPlay.isWildRent ? selectedTargetId : undefined,
        rentSetId: selectedSet.id,
        rentColor: selectedSet.color,
        isDoubled: doubleIds.length > 0,
        doubleRentCardId: doubleIds[0],
        doubleRentCardIds: doubleIds,
        doubleMultiplier: doubleIds.length >= 2 ? 4 : doubleIds.length === 1 ? 2 : 1,
      });
    } else if (cardToPlay.actionType === 'debt_collector') {
      onConfirmPlay({ targetPlayerId: selectedTargetId });
    } else if (cardToPlay.actionType === 'its_my_birthday') {
      onConfirmPlay({});
    } else if (cardToPlay.actionType === 'sly_deal') {
      onConfirmPlay({
        targetPlayerId: selectedTargetId,
        stolenSetId: selectedStolenSetId,
        stolenCardId: selectedStolenCardId,
      });
    } else if (cardToPlay.actionType === 'forced_deal') {
      onConfirmPlay({
        targetPlayerId: selectedTargetId,
        stolenSetId: selectedStolenSetId,
        stolenCardId: selectedStolenCardId,
        offeredSetId: selectedOfferedSetId,
        offeredCardId: selectedOfferedCardId,
      });
    } else if (cardToPlay.actionType === 'deal_breaker') {
      onConfirmPlay({
        targetPlayerId: selectedTargetId,
        stolenSetId: selectedStolenSetId,
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full p-5 shadow-2xl flex flex-col max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
          <div className="flex items-center gap-2">
            <span className="font-black text-base text-white">
              {isDoubleRentPrimary
                ? 'Play Double The Rent Combo'
                : `Play ${cardToPlay.name}`}
            </span>
            {isDoubleRentPrimary && (
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/50">
                2x Combo
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 flex-1">
          {/* CASE 1: PLAYING DOUBLE THE RENT CARD DIRECTLY FROM HAND */}
          {isDoubleRentPrimary && (
            <div className="space-y-3.5">
              <div className="p-3 bg-orange-950/40 border border-orange-800/70 rounded-2xl text-xs text-orange-200 flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-orange-400 shrink-0" />
                <span>
                  <strong>Official Rule:</strong> Double The Rent is played in combination with a Rent card from your hand (costs 2 plays) to double the rent owed!
                </span>
              </div>

              {/* 1. Choose Rent Card */}
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-2">
                  1. Select a Rent card from your hand to double:
                </label>
                {rentCardsInHand.length === 0 ? (
                  <div className="text-xs text-rose-300 p-3 bg-rose-950/50 border border-rose-800/80 rounded-xl">
                    You have no Rent cards in your hand right now! Double The Rent must be paired with a Rent card. You can bank this card for $1M instead.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {rentCardsInHand.map((rCard) => {
                      const isSelected = selectedRentCardId === rCard.id;
                      return (
                        <div
                          key={rCard.id}
                          onClick={() => {
                            setSelectedRentCardId(rCard.id);
                            // Auto reset selected set to first matching
                            const newEligible = me.propertySets.filter((set) => {
                              if (rCard.isWildRent) return set.cards.length > 0;
                              return (
                                rCard.rentColors &&
                                rCard.rentColors.includes(set.color) &&
                                set.cards.length > 0
                              );
                            });
                            if (newEligible[0]) {
                              setSelectedRentSetId(newEligible[0].id);
                            }
                          }}
                          className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/50 shadow-md'
                              : 'bg-slate-800/80 border-slate-700 hover:border-slate-600'
                          }`}
                        >
                          <div className="font-bold text-xs text-white truncate">
                            {rCard.name}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {rCard.isWildRent
                              ? 'Charges 1 target player (Any color)'
                              : 'Charges all opponents'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. Choose Property Set */}
              {effectiveRentCard && (
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-2">
                    2. Select your property set to charge rent for:
                  </label>
                  {eligibleRentSets.length === 0 ? (
                    <div className="text-xs text-rose-300 p-3 bg-rose-950/50 border border-rose-800/80 rounded-xl">
                      You do not own any property sets on the table matching the selected Rent card!
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {eligibleRentSets.map((set) => {
                        const cfg = COLOR_CONFIG[set.color];
                        const baseRent = calculateRent(set, false, 1);
                        const multipliedRent = calculateRent(set, true, rentMultiplier);
                        const isSelected = selectedSet?.id === set.id;

                        return (
                          <div
                            key={set.id}
                            onClick={() => setSelectedRentSetId(set.id)}
                            className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/50 shadow-md'
                                : 'bg-slate-800/80 border-slate-700 hover:border-slate-600'
                            }`}
                          >
                            <div
                              className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase mb-1 ${cfg.bgClass} ${cfg.textClass}`}
                            >
                              {cfg.name} Set ({set.cards.length} cards)
                            </div>
                            <div className="text-xs font-mono text-slate-400 line-through">
                              Base: ${baseRent}M
                            </div>
                            <div className="text-sm font-mono text-amber-300 font-extrabold flex items-center gap-1">
                              ${multipliedRent}M
                              <span className="text-[10px] text-orange-400 font-sans font-black">
                                ({rentMultiplier}x)
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 3. Wild Rent Target */}
              {effectiveRentCard?.isWildRent && (
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">
                    3. Select opponent to charge:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {opponents.map((opp) => (
                      <div
                        key={opp.id}
                        onClick={() => setSelectedTargetId(opp.id)}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                          selectedTargetId === opp.id
                            ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/50'
                            : 'bg-slate-800/80 border-slate-700 hover:border-slate-600'
                        }`}
                      >
                        <div className="font-bold text-xs text-white truncate">
                          {opp.name}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Bank: ${opp.bank.reduce((s, c) => s + c.value, 0)}M
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. Optional 2nd Double The Rent Checkbox */}
              {secondDoubleRentCard && playsRemaining >= 3 && (
                <div className="p-3 bg-yellow-950/40 border border-yellow-700/60 rounded-xl flex items-center justify-between">
                  <div className="text-xs text-yellow-200">
                    <strong className="block text-yellow-300 font-bold">
                      Add 2nd "Double The Rent" (Quadruple 4x Rent!)
                    </strong>
                    Play 2nd Double Rent card from hand (3 plays total)
                  </div>
                  <input
                    type="checkbox"
                    checked={isQuadrupled}
                    onChange={(e) => setIsQuadrupled(e.target.checked)}
                    className="w-5 h-5 accent-amber-400 rounded cursor-pointer"
                  />
                </div>
              )}

              {/* Live Rent Summary Box */}
              {selectedSet && effectiveRentCard && (
                <div className="p-3 bg-slate-950 rounded-xl border border-amber-500/40 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold">
                      Rent Demanded from {effectiveRentCard.isWildRent ? targetPlayer?.name || 'Opponent' : 'ALL Opponents'}
                    </div>
                    <div className="text-sm font-black text-white">
                      {COLOR_CONFIG[selectedSet.color].name} Property Set
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-black font-mono text-amber-400">
                      ${calculateRent(selectedSet, true, rentMultiplier)}M
                    </div>
                    <div className="text-[10px] text-orange-400 font-bold">
                      {rentMultiplier}x Multiplier ({rentPlaysCost} Plays)
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CASE 2: PLAYING A RENT CARD DIRECTLY */}
          {cardToPlay.type === 'rent' && (
            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-2">
                  1. Select your property set to charge rent for:
                </label>

                {eligibleRentSets.length === 0 ? (
                  <div className="text-xs text-rose-300 p-3 bg-rose-950/50 border border-rose-800/80 rounded-xl">
                    You do not have any property sets on the table matching this rent card!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {eligibleRentSets.map((set) => {
                      const cfg = COLOR_CONFIG[set.color];
                      const baseRent = calculateRent(set, false, 1);
                      const multipliedRent = calculateRent(set, rentMultiplier > 1, rentMultiplier);
                      const isSelected = selectedSet?.id === set.id;

                      return (
                        <div
                          key={set.id}
                          onClick={() => setSelectedRentSetId(set.id)}
                          className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/50 shadow-md'
                              : 'bg-slate-800/80 border-slate-700 hover:border-slate-600'
                          }`}
                        >
                          <div
                            className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase mb-1 ${cfg.bgClass} ${cfg.textClass}`}
                          >
                            {cfg.name} Set ({set.cards.length} cards)
                          </div>
                          {rentMultiplier > 1 ? (
                            <>
                              <div className="text-xs font-mono text-slate-400 line-through">
                                Base: ${baseRent}M
                              </div>
                              <div className="text-sm font-mono text-amber-300 font-black">
                                ${multipliedRent}M ({rentMultiplier}x)
                              </div>
                            </>
                          ) : (
                            <div className="text-xs font-mono text-amber-300 font-bold">
                              Rent: ${baseRent}M
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Double The Rent Combo Controls */}
              {allDoubleRentCards.length > 0 && playsRemaining >= 2 && eligibleRentSets.length > 0 && (
                <div className="space-y-2 p-3 bg-yellow-950/30 border border-yellow-700/60 rounded-xl">
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-yellow-200">
                      <strong className="block text-yellow-300 font-bold flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        Double The Rent (+1 play cost)
                      </strong>
                      Play "Double The Rent" from your hand for 2x rent
                    </div>
                    <input
                      type="checkbox"
                      checked={isDoubled}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setIsDoubled(checked);
                        if (!checked) setIsQuadrupled(false);
                      }}
                      className="w-5 h-5 accent-amber-400 rounded cursor-pointer"
                    />
                  </div>

                  {/* 2nd Double Rent Option (Quadruple 4x) */}
                  {isDoubled && allDoubleRentCards.length >= 2 && playsRemaining >= 3 && (
                    <div className="pt-2 border-t border-yellow-800/60 flex items-center justify-between">
                      <div className="text-xs text-orange-200">
                        <strong className="block text-orange-300 font-bold">
                          Quadruple Rent (4x Rent total!)
                        </strong>
                        Play 2nd "Double The Rent" from hand (+2 plays cost)
                      </div>
                      <input
                        type="checkbox"
                        checked={isQuadrupled}
                        onChange={(e) => setIsQuadrupled(e.target.checked)}
                        className="w-5 h-5 accent-orange-500 rounded cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Wild Rent Target */}
              {cardToPlay.isWildRent && (
                <div className="mt-3">
                  <label className="text-xs font-bold text-slate-300 block mb-1">
                    2. Select target player to charge:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {opponents.map((opp) => (
                      <div
                        key={opp.id}
                        onClick={() => setSelectedTargetId(opp.id)}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                          selectedTargetId === opp.id
                            ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/50'
                            : 'bg-slate-800/80 border-slate-700'
                        }`}
                      >
                        <div className="font-bold text-xs text-white truncate">
                          {opp.name}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Bank: ${opp.bank.reduce((s, c) => s + c.value, 0)}M
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* DEBT COLLECTOR */}
          {cardToPlay.actionType === 'debt_collector' && (
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-2">
                Select target player to demand $5M from:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {opponents.map((opp) => (
                  <div
                    key={opp.id}
                    onClick={() => setSelectedTargetId(opp.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      selectedTargetId === opp.id
                        ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/50 shadow-md'
                        : 'bg-slate-800/80 border-slate-700 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-bold text-xs text-white truncate">{opp.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Bank: ${opp.bank.reduce((s, c) => s + c.value, 0)}M
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* IT'S MY BIRTHDAY */}
          {cardToPlay.actionType === 'its_my_birthday' && (
            <div className="p-4 bg-pink-950/30 border border-pink-700/60 rounded-2xl text-center space-y-2">
              <Gift className="w-10 h-10 text-pink-400 mx-auto" />
              <div className="font-black text-sm text-white">It's My Birthday!</div>
              <p className="text-xs text-pink-200">
                All {opponents.length} opponent players must give you $2M each as a birthday gift!
              </p>
            </div>
          )}

          {/* SLY DEAL */}
          {cardToPlay.actionType === 'sly_deal' && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  1. Select opponent to steal from:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {opponents.map((opp) => (
                    <div
                      key={opp.id}
                      onClick={() => {
                        setSelectedTargetId(opp.id);
                        setSelectedStolenSetId('');
                        setSelectedStolenCardId('');
                      }}
                      className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                        selectedTargetId === opp.id
                          ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/50'
                          : 'bg-slate-800/80 border-slate-700 hover:border-slate-600'
                      }`}
                    >
                      <div className="font-bold text-xs text-white truncate">
                        {opp.name}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {opp.propertySets.filter((s) => !s.isComplete && s.cards.length > 0)
                          .length}{' '}
                        stealable sets
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {targetPlayer && (
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1.5">
                    2. Select incomplete property to steal from {targetPlayer.name}:
                  </label>
                  {targetPlayer.propertySets.filter(
                    (s) => !s.isComplete && s.cards.length > 0
                  ).length === 0 ? (
                    <div className="text-xs text-amber-300 p-3 bg-amber-950/50 border border-amber-800 rounded-xl">
                      This player has no incomplete property sets to steal from!
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {targetPlayer.propertySets
                        .filter((s) => !s.isComplete && s.cards.length > 0)
                        .map((set) => {
                          const cfg = COLOR_CONFIG[set.color];
                          return (
                            <div
                              key={set.id}
                              className="p-2 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1.5"
                            >
                              <div
                                className={`px-2 py-0.5 rounded text-[10px] font-black uppercase inline-block ${cfg.bgClass} ${cfg.textClass}`}
                              >
                                {cfg.name} Set ({set.cards.length}/{cfg.fullSetSize})
                              </div>
                              <div className="grid grid-cols-2 gap-1.5">
                                {set.cards.map((c) => (
                                  <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedStolenSetId(set.id);
                                      setSelectedStolenCardId(c.id);
                                    }}
                                    className={`p-2 rounded-lg text-left text-xs transition-all border ${
                                      selectedStolenCardId === c.id
                                        ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold ring-2 ring-amber-400/50'
                                        : 'bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-600'
                                    }`}
                                  >
                                    <div className="truncate font-semibold">{c.name}</div>
                                    <div className="text-[10px] opacity-75 font-mono">
                                      ${c.value}M
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* FORCED DEAL */}
          {cardToPlay.actionType === 'forced_deal' && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  1. Select your property card to give away:
                </label>
                {me.propertySets.filter((s) => !s.isComplete && s.cards.length > 0)
                  .length === 0 ? (
                  <div className="text-xs text-rose-300 p-2 bg-rose-950/50 border border-rose-800 rounded-xl">
                    You do not own any incomplete property cards to offer in exchange!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto p-1">
                    {me.propertySets
                      .filter((s) => !s.isComplete)
                      .flatMap((s) => s.cards.map((c) => ({ set: s, card: c })))
                      .map(({ set, card }) => (
                        <div
                          key={card.id}
                          onClick={() => {
                            setSelectedOfferedSetId(set.id);
                            setSelectedOfferedCardId(card.id);
                          }}
                          className={`p-2 rounded-lg border cursor-pointer text-xs transition-all ${
                            selectedOfferedCardId === card.id
                              ? 'bg-amber-950/60 border-amber-400 ring-2 ring-amber-400/50 text-white font-bold'
                              : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="truncate">{card.name}</div>
                          <div className="text-[10px] text-amber-300 font-mono">
                            {COLOR_CONFIG[set.color].name}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  2. Select opponent to swap with:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {opponents.map((opp) => (
                    <div
                      key={opp.id}
                      onClick={() => {
                        setSelectedTargetId(opp.id);
                        setSelectedStolenSetId('');
                        setSelectedStolenCardId('');
                      }}
                      className={`p-2 rounded-xl border cursor-pointer text-xs transition-all ${
                        selectedTargetId === opp.id
                          ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/50 font-bold text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {opp.name}
                    </div>
                  ))}
                </div>
              </div>

              {targetPlayer && (
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">
                    3. Select card to take from {targetPlayer.name}:
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto p-1">
                    {targetPlayer.propertySets
                      .filter((s) => !s.isComplete)
                      .flatMap((s) => s.cards.map((c) => ({ set: s, card: c })))
                      .map(({ set, card }) => (
                        <div
                          key={card.id}
                          onClick={() => {
                            setSelectedStolenSetId(set.id);
                            setSelectedStolenCardId(card.id);
                          }}
                          className={`p-2 rounded-lg border cursor-pointer text-xs transition-all ${
                            selectedStolenCardId === card.id
                              ? 'bg-amber-950/60 border-amber-400 ring-2 ring-amber-400/50 text-white font-bold'
                              : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="truncate">{card.name}</div>
                          <div className="text-[10px] text-amber-300 font-mono">
                            {COLOR_CONFIG[set.color].name}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* DEAL BREAKER */}
          {cardToPlay.actionType === 'deal_breaker' && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  1. Select opponent with a complete set:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {opponents.map((opp) => (
                    <div
                      key={opp.id}
                      onClick={() => {
                        setSelectedTargetId(opp.id);
                        setSelectedStolenSetId('');
                      }}
                      className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                        selectedTargetId === opp.id
                          ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/50 font-bold'
                          : 'bg-slate-800 border-slate-700'
                      }`}
                    >
                      <div className="text-xs text-white truncate font-bold">
                        {opp.name}
                      </div>
                      <div className="text-[10px] text-amber-400">
                        {opp.propertySets.filter((s) => s.isComplete).length} complete sets
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {targetPlayer && (
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">
                    2. Select complete set to steal from {targetPlayer.name}:
                  </label>
                  {targetPlayer.propertySets.filter((s) => s.isComplete).length === 0 ? (
                    <div className="text-xs text-amber-300 p-3 bg-amber-950/50 border border-amber-800 rounded-xl">
                      {targetPlayer.name} does not have any complete sets to steal!
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {targetPlayer.propertySets
                        .filter((s) => s.isComplete)
                        .map((set) => {
                          const cfg = COLOR_CONFIG[set.color];
                          return (
                            <div
                              key={set.id}
                              onClick={() => setSelectedStolenSetId(set.id)}
                              className={`p-3 rounded-xl border cursor-pointer transition-all ${
                                selectedStolenSetId === set.id
                                  ? 'bg-amber-950/50 border-amber-400 ring-2 ring-amber-400/50'
                                  : 'bg-slate-800 border-slate-700 hover:border-slate-600'
                              }`}
                            >
                              <div
                                className={`px-2 py-0.5 rounded text-[10px] font-black uppercase mb-1 inline-block ${cfg.bgClass} ${cfg.textClass}`}
                              >
                                {cfg.name} Set
                              </div>
                              <div className="text-[10px] text-slate-300">
                                {set.cards.length} cards {set.hasHouse ? '+ House' : ''}{' '}
                                {set.hasHotel ? '+ Hotel' : ''}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Validation Warning */}
          {!canConfirm && validationMessage && (
            <div className="p-3 bg-amber-950/40 border border-amber-800/60 rounded-xl text-xs text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{validationMessage}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="w-1/3 py-3 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            disabled={!canConfirm}
            onClick={handleSubmit}
            className={`w-2/3 py-3.5 text-xs font-black rounded-xl shadow-lg transition-all ${
              canConfirm
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer active:scale-98'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {isDoubleRentPrimary
              ? `Confirm & Play Double Rent (${rentPlaysCost} Plays)`
              : cardToPlay.type === 'rent' && rentMultiplier > 1
              ? `Confirm & Play Rent (${rentPlaysCost} Plays - $${selectedSet ? calculateRent(selectedSet, true, rentMultiplier) : 0}M)`
              : 'Confirm & Play Action'}
          </button>
        </div>
      </div>
    </div>
  );
};
