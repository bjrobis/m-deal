import React, { useState } from 'react';
import { GameState, Player } from '../types/game';
import {
  Users,
  Copy,
  Check,
  Bot,
  Play,
  Tv,
  Sparkles,
  Shield,
  Smartphone,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';

interface LobbyViewProps {
  gameState: GameState;
  currentUserId: string;
  onStartGame: () => void;
  onAddBot: () => void;
  onRemovePlayer: (playerId: string) => void;
  onOpenRules: () => void;
  onOpenChat?: () => void;
  unreadCount?: number;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  gameState,
  currentUserId,
  onStartGame,
  onAddBot,
  onRemovePlayer,
  onOpenRules,
  onOpenChat,
  unreadCount = 0,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const me = gameState.players.find((p) => p.id === currentUserId);
  const isHost = me?.isHost ?? false;

  const handleCopyLink = () => {
    const url = `${window.location.origin}?room=${gameState.roomCode}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleOpenTVView = () => {
    const url = `${window.location.origin}?room=${gameState.roomCode}&spectator=true`;
    window.open(url, '_blank');
  };

  const maxPlayers = 5;
  const currentCount = gameState.players.length;

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-6 bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl">
      {/* Lobby Header */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-full text-xs font-bold mb-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Authentic Monopoly Deal
        </div>
        <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
          Game Room Lobby
        </h1>
        <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
          Supports 2 to 5 players with secure deck management and automated dealer.
        </p>
      </div>

      {/* Room Code Card */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-center sm:text-left">
          <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
            Room Code
          </div>
          <div className="text-3xl font-black font-mono text-amber-400 tracking-widest">
            {gameState.roomCode}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenChat && (
            <button
              onClick={onOpenChat}
              className="relative px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors border border-slate-700"
            >
              <MessageSquare className="w-4 h-4 text-amber-400" />
              <span>Table Chat</span>
              {unreadCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          )}

          <button
            onClick={handleCopyLink}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors border border-slate-700"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copiedLink ? 'Link Copied!' : 'Copy Invite Link'}
          </button>

          <button
            onClick={handleOpenTVView}
            className="px-3.5 py-2 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors"
            title="Open Table View on a TV, tablet, or separate window"
          >
            <Tv className="w-4 h-4 text-indigo-400" /> Open TV Board <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Players List */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs font-bold text-slate-300 mb-3">
          <div className="flex items-center gap-1.5">
            <Users className="w-4 h-4 text-amber-400" />
            <span>Players Joined ({currentCount} / {maxPlayers})</span>
          </div>
          {currentCount < 2 && (
            <span className="text-amber-400 text-[11px] font-normal">
              Need at least 2 players to start
            </span>
          )}
        </div>

        <div className="space-y-2">
          {gameState.players.map((player, idx) => (
            <div
              key={player.id}
              className="flex items-center justify-between p-3 bg-slate-950/60 border border-slate-800 rounded-xl"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-sm text-amber-300">
                  {player.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>{player.name}</span>
                    {player.id === currentUserId && (
                      <span className="text-[9px] bg-amber-500 text-slate-950 font-bold px-1.5 rounded">
                        YOU
                      </span>
                    )}
                    {player.isHost && (
                      <span className="text-[9px] bg-rose-900/80 text-rose-200 font-bold px-1.5 rounded flex items-center gap-0.5">
                        <Shield className="w-2.5 h-2.5" /> HOST
                      </span>
                    )}
                    {player.isBot && (
                      <span className="text-[9px] bg-blue-900/80 text-blue-200 font-bold px-1.5 rounded flex items-center gap-0.5">
                        <Bot className="w-2.5 h-2.5" /> BOT
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Slot {idx + 1}
                  </div>
                </div>
              </div>

              {isHost && player.id !== currentUserId && (
                <button
                  onClick={() => onRemovePlayer(player.id)}
                  className="text-xs text-rose-400 hover:text-rose-300 px-2 py-1 rounded hover:bg-rose-950/40"
                >
                  Remove
                </button>
              )}
            </div>
          ))}

          {/* Empty Slots */}
          {Array.from({ length: maxPlayers - currentCount }).map((_, i) => (
            <div
              key={`empty_${i}`}
              className="p-3 border border-dashed border-slate-800 rounded-xl text-center text-xs text-slate-500 flex items-center justify-between"
            >
              <span>Empty Slot {currentCount + i + 1}</span>
              {isHost && (
                <button
                  onClick={onAddBot}
                  className="px-2.5 py-1 text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <Bot className="w-3.5 h-3.5 text-blue-400" /> + Add AI Bot
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Feature notice */}
      <div className="p-3 bg-emerald-950/20 border border-emerald-800/40 rounded-xl mb-6 text-xs text-emerald-300 flex items-start gap-2.5">
        <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <strong>Automated Dealer Feature:</strong> Deals initial 5 cards each, automatically draws turn cards (2 or 5 if hand empty), handles 106-card deck reshuffling, enforces the 3-play turn limit, and checks the 3-full-set win condition!
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-800">
        <button
          onClick={onOpenRules}
          className="text-xs text-slate-400 hover:text-white underline"
        >
          View Monopoly Deal Rules
        </button>

        {isHost ? (
          <button
            disabled={currentCount < 2}
            onClick={onStartGame}
            className={`w-full sm:w-auto px-6 py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all ${
              currentCount >= 2
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 transform hover:scale-102 cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            Start Match ({currentCount}/5 Players)
          </button>
        ) : (
          <div className="text-xs text-amber-300 font-semibold animate-pulse">
            Waiting for host to start the game...
          </div>
        )}
      </div>
    </div>
  );
};
