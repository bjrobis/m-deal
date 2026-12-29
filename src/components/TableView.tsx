import React, { useState } from 'react';
import { GameState, COLOR_CONFIG, PropertySet } from '../types/game';
import { calculateRent } from '../game/engine';
import { CardView } from './CardView';
import {
  Trophy,
  Layers,
  Sparkles,
  Maximize2,
  Tv,
  Users,
  CheckCircle2,
  RotateCcw,
  Smartphone,
  Info,
  MessageSquare,
} from 'lucide-react';

interface TableViewProps {
  gameState: GameState;
  isStandalone?: boolean;
  onRestart?: () => void;
  onOpenRules?: () => void;
  currentUserId?: string;
  onOpenChat?: () => void;
  unreadCount?: number;
}

export const TableView: React.FC<TableViewProps> = ({
  gameState,
  isStandalone = false,
  onRestart,
  onOpenRules,
  currentUserId,
  onOpenChat,
  unreadCount = 0,
}) => {
  const [selectedSet, setSelectedSet] = useState<PropertySet | null>(null);
  const activePlayer = gameState.players[gameState.activePlayerIndex];

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const getRecentLogs = () => {
    return gameState.logs.slice(0, 5);
  };

  return (
    <div
      className={`w-full flex flex-col ${
        isStandalone
          ? 'min-h-screen bg-slate-950 text-slate-100 p-4 md:p-6'
          : 'bg-slate-900/90 text-slate-100 rounded-2xl p-3 md:p-4 border border-slate-800 shadow-xl'
      }`}
    >
      {/* Table Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center font-black text-slate-950 shadow-md">
            MD
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base md:text-lg font-black tracking-tight text-white flex items-center gap-2">
                Monopoly Deal Table
                {isStandalone && (
                  <span className="text-xs bg-amber-400 text-slate-950 font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
                    <Tv className="w-3 h-3" /> TV Spectator Board
                  </span>
                )}
              </h1>
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <span>
                Room: <strong className="text-amber-400 font-mono tracking-widest">{gameState.roomCode}</strong>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                {gameState.players.length} / 5 Players
              </span>
            </div>
          </div>
        </div>

        {/* Status / Action Banner */}
        <div className="flex items-center gap-2">
          {onOpenChat && (
            <button
              onClick={onOpenChat}
              className="relative px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg flex items-center gap-1.5 transition-colors border border-slate-700 font-medium"
            >
              <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
              <span>Chat</span>
              {unreadCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          )}

          {onOpenRules && (
            <button
              onClick={onOpenRules}
              className="px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg flex items-center gap-1.5 transition-colors border border-slate-700"
            >
              <Info className="w-3.5 h-3.5 text-amber-400" /> Rules
            </button>
          )}

          {isStandalone && (
            <button
              onClick={handleFullscreen}
              className="px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg flex items-center gap-1.5 transition-colors border border-slate-700"
              title="Toggle Fullscreen"
            >
              <Maximize2 className="w-3.5 h-3.5" /> Fullscreen
            </button>
          )}

          {gameState.status === 'game_over' && onRestart && (
            <button
              onClick={onRestart}
              className="px-3 py-1.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg flex items-center gap-1.5 transition-colors shadow-md"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Play Again
            </button>
          )}
        </div>
      </div>

      {/* Main Table Felt Arena */}
      <div className="relative w-full rounded-2xl bg-gradient-to-b from-emerald-950 via-emerald-900 to-slate-950 border-2 border-emerald-800/60 p-4 md:p-6 shadow-2xl overflow-hidden flex flex-col justify-between min-h-[460px]">
        {/* Center Arena: Draw Pile, Discard Pile & Live Feed */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-950/60 backdrop-blur-md rounded-xl p-3 border border-emerald-800/40 mb-4">
          {/* Turn status */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-slate-800 border-2 border-amber-400 flex items-center justify-center font-bold text-amber-300 shadow-md">
                {activePlayer ? activePlayer.name.charAt(0).toUpperCase() : '?'}
              </div>
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-slate-900 animate-pulse" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                Current Turn
              </div>
              <div className="text-sm md:text-base font-extrabold text-white flex items-center gap-2">
                {activePlayer?.name}
                {activePlayer?.id === currentUserId && (
                  <span className="text-[10px] bg-amber-500 text-slate-950 font-bold px-1.5 py-0.2 rounded-md">
                    YOU
                  </span>
                )}
              </div>
              <div className="text-xs text-amber-300 font-mono">
                Plays remaining: {gameState.turnPlaysRemaining} / 3
              </div>
            </div>
          </div>

          {/* Central Piles: Draw Deck & Discard Pile */}
          <div className="flex items-center gap-6">
            {/* Draw Pile */}
            <div className="flex flex-col items-center">
              <div className="relative w-20 h-28 bg-gradient-to-br from-rose-700 to-red-950 rounded-xl border-2 border-red-400 shadow-lg flex flex-col items-center justify-center p-2 text-center transform -rotate-1">
                <div className="absolute inset-1 border border-dashed border-red-300/40 rounded-lg pointer-events-none" />
                <div className="text-[9px] font-black uppercase text-red-100 tracking-wider">
                  MONOPOLY
                </div>
                <div className="text-[11px] font-black uppercase text-amber-300">
                  DEAL
                </div>
                <div className="mt-2 text-xs font-mono font-bold bg-black/40 px-1.5 py-0.5 rounded text-white">
                  {gameState.drawPileCount} left
                </div>
              </div>
              <span className="text-[10px] text-slate-300 font-semibold mt-1">
                Draw Deck
              </span>
            </div>

            {/* Discard Pile */}
            <div className="flex flex-col items-center">
              {gameState.discardPile.length > 0 ? (
                <div className="transform rotate-2 shadow-lg">
                  <CardView
                    card={gameState.discardPile[gameState.discardPile.length - 1]}
                    size="sm"
                  />
                </div>
              ) : (
                <div className="w-20 h-28 border-2 border-dashed border-slate-600 rounded-xl flex items-center justify-center text-slate-500 text-xs text-center p-1 font-mono">
                  Discard Empty
                </div>
              )}
              <span className="text-[10px] text-slate-300 font-semibold mt-1 flex items-center gap-1">
                Discard ({gameState.discardPile.length})
              </span>
            </div>
          </div>

          {/* Recent Action Ticker */}
          <div className="w-full md:w-64 bg-slate-900/80 rounded-lg p-2.5 border border-slate-800 text-xs">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" /> Recent Action
            </div>
            <div className="space-y-1">
              {getRecentLogs().map((log) => (
                <div
                  key={log.id}
                  className="text-[11px] text-slate-300 truncate leading-snug"
                  title={log.text}
                >
                  {log.text}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Players Laid Down Cards Section (Table Grid) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 flex-1">
          {gameState.players.map((player, pIdx) => {
            const isTurn = pIdx === gameState.activePlayerIndex;
            const bankTotal = player.bank.reduce((sum, c) => sum + c.value, 0);
            const completeSetsCount = player.propertySets.filter((s) => s.isComplete).length;

            return (
              <div
                key={player.id}
                className={`relative rounded-xl p-3 flex flex-col justify-between transition-all duration-200 border ${
                  isTurn
                    ? 'bg-slate-900/90 border-amber-400/90 shadow-xl ring-2 ring-amber-400/30'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Player Header */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        isTurn
                          ? 'bg-amber-400 text-slate-950 font-black'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {player.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="truncate max-w-[110px]">{player.name}</span>
                        {player.isBot && (
                          <span className="text-[9px] bg-indigo-900/80 text-indigo-200 px-1 rounded">
                            BOT
                          </span>
                        )}
                        {player.id === currentUserId && (
                          <span className="text-[9px] bg-amber-500 text-slate-950 font-bold px-1 rounded">
                            YOU
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {player.handCount} cards in hand
                      </div>
                    </div>
                  </div>

                  {/* Completed Sets Counter */}
                  <div className="flex items-center gap-1.5">
                    <div
                      className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-extrabold ${
                        completeSetsCount >= 3
                          ? 'bg-amber-400 text-slate-950 shadow-md'
                          : completeSetsCount > 0
                          ? 'bg-amber-950/80 border border-amber-500/50 text-amber-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      <Trophy className="w-3 h-3" />
                      {completeSetsCount} / 3 Sets
                    </div>
                  </div>
                </div>

                {/* Bank Section */}
                <div className="my-2 p-2 bg-emerald-950/30 rounded-lg border border-emerald-900/50">
                  <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400 mb-1">
                    <span className="flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5" /> Bank Pile
                    </span>
                    <span className="font-mono text-xs font-black text-emerald-300">
                      ${bankTotal}M Cash
                    </span>
                  </div>

                  {player.bank.length > 0 ? (
                    <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto pr-1">
                      {player.bank.map((c) => (
                        <div
                          key={c.id}
                          className="bg-emerald-800 text-white font-mono text-[10px] font-black px-1.5 py-0.5 rounded shadow-xs"
                          title={`${c.name} ($${c.value}M)`}
                        >
                          ${c.value}M
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-500 italic">
                      No banked cash
                    </div>
                  )}
                </div>

                {/* Property Sets Section */}
                <div className="flex-1 flex flex-col justify-start">
                  <div className="text-[11px] font-bold text-slate-400 mb-1 flex items-center justify-between">
                    <span>Property Sets ({player.propertySets.length})</span>
                  </div>

                  {player.propertySets.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {player.propertySets.map((set) => {
                        const cfg = COLOR_CONFIG[set.color];
                        const rentVal = calculateRent(set);
                        return (
                          <div
                            key={set.id}
                            onClick={() => setSelectedSet(set)}
                            className={`p-1.5 rounded-lg border cursor-pointer transition-all hover:scale-[1.02] ${
                              set.isComplete
                                ? 'bg-amber-950/20 border-amber-400/80 shadow-xs'
                                : 'bg-slate-900/70 border-slate-700'
                            }`}
                          >
                            {/* Color Header & Completion Badge */}
                            <div
                              className={`py-0.5 px-1 rounded text-[9px] font-bold uppercase flex items-center justify-between mb-1 ${cfg.bgClass} ${cfg.textClass}`}
                            >
                              <span className="truncate">{cfg.name}</span>
                              <div className="flex items-center gap-1 font-mono">
                                <span>
                                  {set.cards.length}/{cfg.fullSetSize}
                                </span>
                                {set.isComplete && <span>🏆</span>}
                                {set.cards.length >= cfg.fullSetSize && !set.isComplete && (
                                  <span title="Needs 1 standard property card" className="text-[8px] bg-rose-900 text-rose-200 px-0.5 rounded">
                                    WILDS
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Card Badges in this set */}
                            <div className="space-y-0.5 mb-1">
                              {set.cards.map((c) => (
                                <div
                                  key={c.id}
                                  className="text-[9.5px] truncate font-medium text-slate-200 bg-slate-800/80 px-1 py-0.2 rounded"
                                  title={c.name}
                                >
                                  {c.name}
                                </div>
                              ))}
                            </div>

                            {/* Rent and Buildings */}
                            <div className="flex items-center justify-between text-[9px] font-mono text-slate-300 pt-0.5 border-t border-slate-800">
                              <span className="text-amber-300 font-bold">
                                Rent: ${rentVal}M
                              </span>
                              <div className="flex items-center gap-1">
                                {set.hasHouse && (
                                  <span className="text-[8px] bg-emerald-600 text-white font-bold px-1 rounded">
                                    H
                                  </span>
                                )}
                                {set.hasHotel && (
                                  <span className="text-[8px] bg-rose-600 text-white font-bold px-1 rounded">
                                    HTL
                                  </span>
                                )}
                                {set.isComplete && (
                                  <CheckCircle2 className="w-3 h-3 text-amber-400" />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-500 italic py-2 text-center">
                      No properties laid down yet
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detail Modal for inspecting a property set */}
      {selectedSet && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-black uppercase ${
                    COLOR_CONFIG[selectedSet.color].bgClass
                  } ${COLOR_CONFIG[selectedSet.color].textClass}`}
                >
                  {COLOR_CONFIG[selectedSet.color].name} Set
                </span>
                {selectedSet.isComplete && (
                  <span className="text-xs bg-amber-400 text-slate-950 font-bold px-1.5 py-0.5 rounded">
                    ★ COMPLETE SET
                  </span>
                )}
              </div>
              <button
                onClick={() => setSelectedSet(null)}
                className="text-slate-400 hover:text-white text-lg font-bold px-2 py-0.5 rounded-lg hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-slate-300 mb-3 flex items-center justify-between">
              <span>Cards: {selectedSet.cards.length} / {COLOR_CONFIG[selectedSet.color].fullSetSize}</span>
              <span className="font-mono text-amber-400 font-bold">
                Current Rent: ${calculateRent(selectedSet)}M
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 max-h-80 overflow-y-auto p-1">
              {selectedSet.cards.map((c) => (
                <div key={c.id} className="flex justify-center">
                  <CardView card={c} size="md" />
                </div>
              ))}
            </div>

            <div className="mt-4 pt-2 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedSet(null)}
                className="px-4 py-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
