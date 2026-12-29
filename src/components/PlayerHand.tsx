import React, { useState } from 'react';
import { Card, PropertyColor, PropertySet, COLOR_CONFIG } from '../types/game';
import { CardView } from './CardView';
import {
  DollarSign,
  Play,
  Trash2,
  ChevronUp,
  ChevronDown,
  Layers,
  Sparkles,
  Home,
  Building,
  RefreshCw,
  AlertCircle,
  Clock,
  ArrowRight,
  X,
} from 'lucide-react';

interface PlayerHandProps {
  hand: Card[];
  isMyTurn: boolean;
  playsRemaining: number;
  mustDiscard: boolean;
  activePlayerName?: string;
  hasPendingAction?: boolean;
  myPropertySets: PropertySet[];
  onBankCard: (cardId: string) => void;
  onPlayProperty: (cardId: string, chosenColor?: PropertyColor, targetSetId?: string) => void;
  onPlayBuilding: (cardId: string, targetSetId: string) => void;
  onPlayPassGo: (cardId: string) => void;
  onPlayActionModal: (card: Card) => void;
  onDiscardCard: (cardId: string) => void;
  onCancelDiscard?: () => void;
}

export const PlayerHand: React.FC<PlayerHandProps> = ({
  hand,
  isMyTurn,
  playsRemaining,
  mustDiscard,
  activePlayerName = 'Opponent',
  hasPendingAction = false,
  myPropertySets,
  onBankCard,
  onPlayProperty,
  onPlayBuilding,
  onPlayPassGo,
  onPlayActionModal,
  onDiscardCard,
  onCancelDiscard,
}) => {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const selectedCard = hand.find((c) => c.id === selectedCardId);

  // Eligible complete sets for House / Hotel
  const eligibleSetsForHouse = myPropertySets.filter(
    (s) => s.isComplete && !s.hasHouse && s.color !== 'railroad' && s.color !== 'utility'
  );
  const eligibleSetsForHotel = myPropertySets.filter(
    (s) => s.isComplete && s.hasHouse && !s.hasHotel && s.color !== 'railroad' && s.color !== 'utility'
  );

  const handleCardClick = (card: Card) => {
    setSelectedCardId(card.id);
  };

  const handleCloseModal = () => {
    setSelectedCardId(null);
  };

  return (
    <>
      {/* Floating Bottom Card Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 transition-all duration-300">
        <div className="max-w-5xl mx-auto px-2 pb-2">
          <div className="bg-slate-900/98 backdrop-blur-lg border border-slate-700/80 rounded-2xl shadow-2xl p-2 sm:p-3 overflow-hidden">
            {/* Header / Status Bar */}
            <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-white flex items-center gap-1.5 text-xs sm:text-sm">
                  <Layers className="w-4 h-4 text-amber-400" />
                  My Hand ({hand.length})
                </span>
                {mustDiscard ? (
                  <span className="bg-rose-900 text-rose-200 border border-rose-700 text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
                    Discard {hand.length - 7} to End Turn!
                  </span>
                ) : (
                  isMyTurn && hand.length > 7 && (
                    <span
                      className="bg-slate-800 text-amber-300 border border-slate-700 text-[10px] font-medium px-2 py-0.5 rounded-full"
                      title="Monopoly Deal rule: 7-card limit applies only at the end of your turn"
                    >
                      {hand.length} cards (Limit 7 at turn end)
                    </span>
                  )
                )}
              </div>

              <div className="flex items-center gap-2">
                {isMyTurn ? (
                  mustDiscard ? (
                    <span className="text-[11px] font-mono font-black text-rose-300 bg-rose-950/80 border border-rose-800 px-2 py-0.5 rounded-md">
                      Discard Phase ({hand.length}/7)
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono font-black text-amber-300 bg-amber-950/80 border border-amber-800/80 px-2 py-0.5 rounded-md">
                      Plays: {playsRemaining} / 3
                    </span>
                  )
                ) : (
                  <span className="text-[10px] text-slate-400 font-medium truncate max-w-[140px] sm:max-w-none">
                    Turn: {activePlayerName}
                  </span>
                )}

                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="p-1 hover:bg-slate-800 rounded-md text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title={isExpanded ? 'Minimize hand' : 'Expand hand'}
                >
                  {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Instruction Banner */}
            {isExpanded && (
              <div className="text-[10px] text-slate-400 mb-1.5 flex flex-wrap items-center justify-between gap-1 px-1">
                {mustDiscard ? (
                  <span className="text-rose-300 font-bold flex items-center gap-1">
                    <Trash2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    End of turn: tap card to discard down to 7 ({hand.length - 7} remaining)
                  </span>
                ) : (
                  <span>Tap any card to play, bank, or view actions:</span>
                )}
                {isMyTurn && !mustDiscard && playsRemaining > 0 && (
                  <span className="text-emerald-400 font-semibold">Your turn to play!</span>
                )}
                {mustDiscard && playsRemaining > 0 && onCancelDiscard && (
                  <button
                    onClick={onCancelDiscard}
                    className="text-amber-400 hover:text-amber-300 text-[10px] font-bold underline cursor-pointer"
                  >
                    Cancel & Keep Playing ({playsRemaining} plays left)
                  </button>
                )}
              </div>
            )}

            {/* Scrollable Hand Tray */}
            {isExpanded && (
              <div
                className="flex items-center gap-2.5 overflow-x-auto pb-2 pt-1 scrollbar-thin scrollbar-thumb-slate-700 select-none"
                style={{ touchAction: 'pan-x' }}
              >
                {hand.length === 0 ? (
                  <div className="w-full py-5 text-center text-xs text-slate-400 italic">
                    Your hand is empty. The automated dealer will draw cards on your next turn!
                  </div>
                ) : (
                  hand.map((card) => (
                    <div
                      key={card.id}
                      onClick={() => handleCardClick(card)}
                      className="shrink-0 cursor-pointer active:scale-95 transition-transform"
                    >
                      <CardView
                        card={card}
                        size="sm"
                        isSelectable
                        isSelected={selectedCardId === card.id}
                      />
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dedicated Thumb-Friendly Mobile Card Action Modal */}
      {selectedCard && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full p-5 shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            {/* Header with Close */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-white truncate max-w-[220px]">
                  {selectedCard.name}
                </span>
                <span className="text-xs font-mono font-bold bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full">
                  ${selectedCard.value}M
                </span>
              </div>
              <button
                onClick={handleCloseModal}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Card Preview and Description */}
            <div className="flex items-center gap-4 bg-slate-950/80 p-3 rounded-2xl border border-slate-800">
              <div className="shrink-0">
                <CardView card={selectedCard} size="sm" showRentTable={false} />
              </div>
              <div className="flex-1 text-xs text-slate-300 space-y-1">
                <div className="text-[10px] uppercase font-bold text-slate-500">
                  Card Type: {selectedCard.type.toUpperCase()}
                </div>
                <p className="leading-snug">{selectedCard.description}</p>
                <div className="text-[11px] text-amber-300 font-mono font-bold pt-1">
                  Bankable Cash Value: ${selectedCard.value}M
                </div>
              </div>
            </div>

            {/* Turn Status Warnings */}
            {!isMyTurn && (
              <div className="p-3 bg-blue-950/40 border border-blue-800/60 rounded-xl text-xs text-blue-200 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-400 shrink-0" />
                <span>
                  Waiting for <strong>{activePlayerName}</strong>'s turn. You can inspect cards now and play when your turn begins.
                </span>
              </div>
            )}

            {isMyTurn && playsRemaining <= 0 && !mustDiscard && (
              <div className="p-3 bg-amber-950/40 border border-amber-800/60 rounded-xl text-xs text-amber-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  You have used all <strong>3 plays</strong> for this turn. Tap <strong>End Turn</strong> at the top to pass.
                </span>
              </div>
            )}

            {hasPendingAction && (
              <div className="p-3 bg-rose-950/40 border border-rose-800/60 rounded-xl text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  An action is currently resolving. Please wait for defense/payment to complete.
                </span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-1">
              {mustDiscard ? (
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      onDiscardCard(selectedCard.id);
                      handleCloseModal();
                    }}
                    className="w-full py-4 px-4 bg-rose-600 hover:bg-rose-500 text-white font-black text-sm rounded-2xl flex items-center justify-center gap-2 shadow-lg active:scale-98 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-5 h-5" /> Discard This Card (End of Turn Limit)
                  </button>

                  {playsRemaining > 0 && onCancelDiscard && (
                    <button
                      onClick={() => {
                        onCancelDiscard();
                        handleCloseModal();
                      }}
                      className="w-full py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs rounded-xl transition-all cursor-pointer text-center"
                    >
                      Cancel Discard & Keep Playing ({playsRemaining} plays remaining)
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* PROPERTY CARD PLAY ACTIONS */}
                  {selectedCard.type === 'property' && (
                    <button
                      disabled={!isMyTurn || playsRemaining <= 0 || hasPendingAction}
                      onClick={() => {
                        onPlayProperty(selectedCard.id, selectedCard.color);
                        handleCloseModal();
                      }}
                      className={`w-full py-4 px-4 font-black text-sm rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all ${
                        isMyTurn && playsRemaining > 0 && !hasPendingAction
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer active:scale-98'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Lay Down Property ({COLOR_CONFIG[selectedCard.color || 'brown'].name})
                    </button>
                  )}

                  {/* DUAL WILDCARD PLAY OPTIONS */}
                  {selectedCard.type === 'wildcard' && !selectedCard.isAllColorWildcard && selectedCard.wildColors && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold text-slate-400 text-center">
                        Select color to play as:
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {selectedCard.wildColors.map((color) => {
                          const cfg = COLOR_CONFIG[color];
                          return (
                            <button
                              key={color}
                              disabled={!isMyTurn || playsRemaining <= 0 || hasPendingAction}
                              onClick={() => {
                                onPlayProperty(selectedCard.id, color);
                                handleCloseModal();
                              }}
                              className={`py-3.5 px-3 rounded-xl font-black text-xs uppercase flex items-center justify-center gap-1 shadow-md transition-all ${
                                isMyTurn && playsRemaining > 0 && !hasPendingAction
                                  ? `${cfg.bgClass} ${cfg.textClass} hover:opacity-90 active:scale-98 cursor-pointer`
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              Play as {cfg.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 10-COLOR MULTI-WILDCARD */}
                  {selectedCard.type === 'wildcard' && selectedCard.isAllColorWildcard && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-400 text-center">
                        Choose color for this Wildcard:
                      </div>
                      <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-1">
                        {Object.entries(COLOR_CONFIG).map(([colorKey, cfg]) => (
                          <button
                            key={colorKey}
                            disabled={!isMyTurn || playsRemaining <= 0 || hasPendingAction}
                            onClick={() => {
                              onPlayProperty(selectedCard.id, colorKey as PropertyColor);
                              handleCloseModal();
                            }}
                            className={`py-2 px-2 rounded-lg font-bold text-[11px] uppercase truncate text-center ${
                              isMyTurn && playsRemaining > 0 && !hasPendingAction
                                ? `${cfg.bgClass} ${cfg.textClass} hover:opacity-90 active:scale-98 cursor-pointer`
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {cfg.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ACTION CARD (PASS GO) */}
                  {selectedCard.actionType === 'pass_go' && (
                    <button
                      disabled={!isMyTurn || playsRemaining <= 0 || hasPendingAction}
                      onClick={() => {
                        onPlayPassGo(selectedCard.id);
                        handleCloseModal();
                      }}
                      className={`w-full py-4 px-4 font-black text-sm rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all ${
                        isMyTurn && playsRemaining > 0 && !hasPendingAction
                          ? 'bg-blue-600 hover:bg-blue-500 text-white cursor-pointer active:scale-98'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <RefreshCw className="w-5 h-5" /> Play Pass Go (Draw 2 Cards)
                    </button>
                  )}

                  {/* DOUBLE THE RENT CARD */}
                  {selectedCard.actionType === 'double_the_rent' && (() => {
                    const hasRentInHand = hand.some((c) => c.type === 'rent');
                    const hasEnoughPlays = playsRemaining >= 2;
                    const canPlayDouble = isMyTurn && !hasPendingAction && hasRentInHand && hasEnoughPlays;

                    return (
                      <div className="space-y-2">
                        {!hasRentInHand ? (
                          <div className="p-3 bg-amber-950/40 border border-amber-800/60 rounded-xl text-xs text-amber-300">
                            <strong>Needs Rent Card:</strong> Double The Rent must be played alongside a Rent card on a property you own. You have no Rent cards in hand right now. You can bank this card for $1M instead.
                          </div>
                        ) : !hasEnoughPlays ? (
                          <div className="p-3 bg-amber-950/40 border border-amber-800/60 rounded-xl text-xs text-amber-300">
                            <strong>Needs 2 Plays:</strong> Playing Double The Rent with a Rent card requires at least 2 plays remaining on your turn.
                          </div>
                        ) : null}

                        <button
                          disabled={!canPlayDouble}
                          onClick={() => {
                            onPlayActionModal(selectedCard);
                            handleCloseModal();
                          }}
                          className={`w-full py-4 px-4 font-black text-sm rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all ${
                            canPlayDouble
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer active:scale-98'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Play className="w-4 h-4 fill-current" />
                          Play with Rent Card (Costs 2 Plays)
                        </button>
                      </div>
                    );
                  })()}

                  {/* ACTION CARDS (RENT, SLY, FORCED, DEAL BREAKER, BIRTHDAY, DEBT) */}
                  {(selectedCard.type === 'action' || selectedCard.type === 'rent') &&
                    selectedCard.actionType !== 'pass_go' &&
                    selectedCard.actionType !== 'just_say_no' &&
                    selectedCard.actionType !== 'double_the_rent' && (
                      <button
                        disabled={!isMyTurn || playsRemaining <= 0 || hasPendingAction}
                        onClick={() => {
                          onPlayActionModal(selectedCard);
                          handleCloseModal();
                        }}
                        className={`w-full py-4 px-4 font-black text-sm rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all ${
                          isMyTurn && playsRemaining > 0 && !hasPendingAction
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer active:scale-98'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Configure & Play {selectedCard.name}
                      </button>
                    )}

                  {/* JUST SAY NO CARD */}
                  {selectedCard.actionType === 'just_say_no' && (
                    <div className="p-3 bg-amber-950/40 border border-amber-700/60 rounded-xl text-center text-xs text-amber-200">
                      "Just Say No" is played in defense when an opponent plays an action card against you.
                    </div>
                  )}

                  {/* BUILDING CARDS (HOUSE / HOTEL) */}
                  {selectedCard.actionType === 'house' && (
                    <div>
                      {eligibleSetsForHouse.length > 0 ? (
                        <div className="space-y-2">
                          <div className="text-[11px] font-bold text-slate-400">
                            Select complete set to build House on:
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {eligibleSetsForHouse.map((s) => (
                              <button
                                key={s.id}
                                disabled={!isMyTurn || playsRemaining <= 0 || hasPendingAction}
                                onClick={() => {
                                  onPlayBuilding(selectedCard.id, s.id);
                                  handleCloseModal();
                                }}
                                className="py-2.5 px-3 bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 shadow-md active:scale-98"
                              >
                                <Home className="w-3.5 h-3.5" />
                                {COLOR_CONFIG[s.color].name}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 bg-slate-800 rounded-xl text-xs text-slate-400 text-center">
                          A House can only be built on a completed property set (excluding Railroads & Utilities).
                        </div>
                      )}
                    </div>
                  )}

                  {selectedCard.actionType === 'hotel' && (
                    <div>
                      {eligibleSetsForHotel.length > 0 ? (
                        <div className="space-y-2">
                          <div className="text-[11px] font-bold text-slate-400">
                            Select complete set with House to build Hotel on:
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {eligibleSetsForHotel.map((s) => (
                              <button
                                key={s.id}
                                disabled={!isMyTurn || playsRemaining <= 0 || hasPendingAction}
                                onClick={() => {
                                  onPlayBuilding(selectedCard.id, s.id);
                                  handleCloseModal();
                                }}
                                className="py-2.5 px-3 bg-red-700 hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 shadow-md active:scale-98"
                              >
                                <Building className="w-3.5 h-3.5" />
                                {COLOR_CONFIG[s.color].name}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 bg-slate-800 rounded-xl text-xs text-slate-400 text-center">
                          A Hotel requires a completed set that already has a House.
                        </div>
                      )}
                    </div>
                  )}

                  {/* BANK CARD BUTTON (MONEY, ACTION, RENT, BUILDING CARDS ONLY - PROPERTIES CANNOT BE BANKED) */}
                  {selectedCard.value > 0 && selectedCard.type !== 'property' && selectedCard.type !== 'wildcard' ? (
                    <button
                      disabled={!isMyTurn || playsRemaining <= 0 || hasPendingAction}
                      onClick={() => {
                        onBankCard(selectedCard.id);
                        handleCloseModal();
                      }}
                      className={`w-full py-3.5 px-4 font-bold text-xs rounded-2xl flex items-center justify-center gap-2 shadow-md transition-all ${
                        isMyTurn && playsRemaining > 0 && !hasPendingAction
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer active:scale-98'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <DollarSign className="w-4 h-4" />
                      Deposit into Bank Pile (${selectedCard.value}M Cash)
                    </button>
                  ) : (selectedCard.type === 'property' || selectedCard.type === 'wildcard') && (
                    <div className="p-2.5 bg-slate-800/60 border border-slate-700/60 rounded-xl text-[11px] text-slate-400 text-center">
                      ℹ️ Official Rule: Properties & Wildcards cannot be deposited into the bank pile.
                    </div>
                  )}

                  {/* Optional early voluntary discard if player holds more than 7 cards */}
                  {isMyTurn && hand.length > 7 && (
                    <button
                      onClick={() => {
                        onDiscardCard(selectedCard.id);
                        handleCloseModal();
                      }}
                      className="w-full py-2.5 px-3 bg-slate-800/80 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-700 text-slate-300 hover:text-rose-200 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                      Discard This Card Early (Current Hand: {hand.length})
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Cancel Button */}
            <div className="pt-2 border-t border-slate-800 flex justify-end">
              <button
                onClick={handleCloseModal}
                className="w-full py-2.5 text-xs font-bold text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded-xl transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
