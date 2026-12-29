import React, { useState } from 'react';
import { PropertySet, Card, PropertyColor, COLOR_CONFIG } from '../types/game';
import { CardView } from './CardView';
import {
  GripVertical,
  Plus,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  Home,
  Building,
} from 'lucide-react';

interface PropertyOrganizerProps {
  propertySets: PropertySet[];
  isMyTurn: boolean;
  onReorganize: (
    cardId: string,
    fromSetId: string,
    toSetId: string | 'new',
    chosenColor?: PropertyColor
  ) => void;
  className?: string;
}

export const PropertyOrganizer: React.FC<PropertyOrganizerProps> = ({
  propertySets,
  isMyTurn,
  onReorganize,
  className = '',
}) => {
  const [draggedCard, setDraggedCard] = useState<{
    card: Card;
    fromSetId: string;
  } | null>(null);

  const [selectedMobileCard, setSelectedMobileCard] = useState<{
    card: Card;
    fromSetId: string;
  } | null>(null);

  const handleDragStart = (e: React.DragEvent, card: Card, fromSetId: string) => {
    if (!isMyTurn) return;
    setDraggedCard({ card, fromSetId });
    e.dataTransfer.setData('text/plain', JSON.stringify({ cardId: card.id, fromSetId }));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, toSetId: string | 'new', targetColor?: PropertyColor) => {
    e.preventDefault();
    if (!draggedCard || !isMyTurn) return;

    onReorganize(
      draggedCard.card.id,
      draggedCard.fromSetId,
      toSetId,
      targetColor
    );
    setDraggedCard(null);
  };

  const handleMobileMove = (toSetId: string | 'new', targetColor?: PropertyColor) => {
    if (!selectedMobileCard || !isMyTurn) return;
    onReorganize(
      selectedMobileCard.card.id,
      selectedMobileCard.fromSetId,
      toSetId,
      targetColor
    );
    setSelectedMobileCard(null);
  };

  const handleFlipWildcard = (card: Card, fromSetId: string) => {
    if (!isMyTurn) return;
    if (card.type !== 'wildcard') return;

    if (card.isAllColorWildcard && card.wildColors) {
      // Rotate through all colors
      const curColor = card.selectedColor || 'brown';
      const curIdx = card.wildColors.indexOf(curColor);
      const nextColor = card.wildColors[(curIdx + 1) % card.wildColors.length];
      onReorganize(card.id, fromSetId, 'new', nextColor);
    } else if (card.wildColors && card.wildColors.length === 2) {
      const curColor = card.selectedColor || card.wildColors[0];
      const nextColor = curColor === card.wildColors[0] ? card.wildColors[1] : card.wildColors[0];
      onReorganize(card.id, fromSetId, 'new', nextColor);
    }
  };

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {/* Header and instruction */}
      <div className="flex items-center justify-between text-xs text-slate-300">
        <div className="flex items-center gap-1.5 font-bold">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>My Property Sets (Drag & Drop or Tap to organize)</span>
        </div>
        {isMyTurn ? (
          <span className="text-[11px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full font-semibold">
            Reorganizing is FREE (0 plays)
          </span>
        ) : (
          <span className="text-[11px] text-slate-400">
            Wait for your turn to reorganize
          </span>
        )}
      </div>

      {/* Property Sets Container */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {propertySets.map((set) => {
          const cfg = COLOR_CONFIG[set.color];
          const isComplete = set.isComplete;

          return (
            <div
              key={set.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, set.id, set.color)}
              className={`rounded-xl border p-2.5 flex flex-col justify-between transition-all ${
                isComplete
                  ? 'bg-amber-950/20 border-amber-400/80 shadow-md ring-1 ring-amber-400/30'
                  : 'bg-slate-900/80 border-slate-700 hover:border-slate-600'
              }`}
            >
              {/* Set Title Banner */}
              <div
                className={`py-1 px-2 rounded-lg font-bold uppercase text-xs flex items-center justify-between mb-2 ${cfg.bgClass} ${cfg.textClass}`}
              >
                <span className="truncate">{cfg.name}</span>
                <div className="flex items-center gap-1.5 font-mono text-[11px]">
                  <span>
                    {set.cards.length}/{cfg.fullSetSize}
                  </span>
                  {isComplete && <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />}
                </div>
              </div>

              {set.cards.length >= cfg.fullSetSize && !isComplete && (
                <div className="mb-2 p-1 bg-amber-950/70 border border-amber-600/60 rounded text-[10px] text-amber-200 text-center font-semibold">
                  ⚠️ Needs 1 standard property card (cannot be all wildcards)
                </div>
              )}

              {/* Set Cards Deck */}
              <div className="space-y-1.5 flex-1 min-h-[70px]">
                {set.cards.map((card) => {
                  const isSelected = selectedMobileCard?.card.id === card.id;
                  const isWild = card.type === 'wildcard';

                  return (
                    <div
                      key={card.id}
                      draggable={isMyTurn}
                      onDragStart={(e) => handleDragStart(e, card, set.id)}
                      onClick={() => {
                        if (!isMyTurn) return;
                        if (isSelected) {
                          setSelectedMobileCard(null);
                        } else {
                          setSelectedMobileCard({ card, fromSetId: set.id });
                        }
                      }}
                      className={`group relative flex items-center justify-between p-1.5 rounded-lg border text-xs transition-all ${
                        isSelected
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-800/90 hover:bg-slate-800 border-slate-700 text-slate-200'
                      } ${isMyTurn ? 'cursor-grab active:cursor-grabbing' : ''}`}
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        {isMyTurn && (
                          <GripVertical className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 shrink-0" />
                        )}
                        <span className="font-semibold truncate">{card.name}</span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-mono text-[10px] text-amber-300 font-bold">
                          ${card.value}M
                        </span>

                        {/* Instant Flip for Wildcards */}
                        {isWild && isMyTurn && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFlipWildcard(card, set.id);
                            }}
                            className="p-1 hover:bg-slate-700 rounded text-slate-300 hover:text-amber-300 transition-colors"
                            title="Flip wildcard color"
                          >
                            <RefreshCw className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Buildings and Status */}
              <div className="mt-2 pt-1.5 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <div className="flex items-center gap-1">
                  {set.hasHouse && (
                    <span className="text-[9px] bg-emerald-700 text-white font-bold px-1.5 py-0.2 rounded flex items-center gap-0.5">
                      <Home className="w-2.5 h-2.5" /> House (+$3M)
                    </span>
                  )}
                  {set.hasHotel && (
                    <span className="text-[9px] bg-rose-700 text-white font-bold px-1.5 py-0.2 rounded flex items-center gap-0.5">
                      <Building className="w-2.5 h-2.5" /> Hotel (+$4M)
                    </span>
                  )}
                </div>

                {/* Mobile tap destination button */}
                {selectedMobileCard && selectedMobileCard.fromSetId !== set.id && (
                  <button
                    onClick={() => handleMobileMove(set.id, set.color)}
                    className="text-[10px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold px-2 py-0.5 rounded shadow-xs"
                  >
                    Move Here
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Start New Set Drop Target */}
        {isMyTurn && (
          <div
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, 'new')}
            onClick={() => {
              if (selectedMobileCard) {
                handleMobileMove('new');
              }
            }}
            className="rounded-xl border-2 border-dashed border-slate-700 hover:border-amber-400/80 bg-slate-900/40 hover:bg-slate-900/80 p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-[140px] group"
          >
            <div className="w-10 h-10 rounded-full bg-slate-800 group-hover:bg-amber-400 group-hover:text-slate-950 text-slate-400 flex items-center justify-center transition-all mb-2">
              <Plus className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold text-slate-300 group-hover:text-amber-300">
              Start New Set
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              Drop or tap here to create a new property pile
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
