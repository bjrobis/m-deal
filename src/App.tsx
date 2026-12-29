import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  GameState,
  Card,
  PropertyColor,
  PropertySet,
} from './types/game';
import { TableView } from './components/TableView';
import { PlayerHand } from './components/PlayerHand';
import { PropertyOrganizer } from './components/PropertyOrganizer';
import { ActionModal } from './components/ActionModal';
import { DefenseAndPaymentModal } from './components/DefenseAndPaymentModal';
import { LobbyView } from './components/LobbyView';
import { GameRulesModal } from './components/GameRulesModal';
import { ChatModal } from './components/ChatModal';
import { sound } from './utils/sound';
import {
  Tv,
  Layers,
  Sparkles,
  Info,
  Smartphone,
  Trophy,
  ArrowRight,
  LogOut,
  Users,
  CheckCircle,
  Wifi,
  WifiOff,
  RotateCcw,
  MessageSquare,
  Trash2,
} from 'lucide-react';

export default function App() {
  const [roomCode, setRoomCode] = useState<string>('');
  const [playerName, setPlayerName] = useState<string>(() => {
    return localStorage.getItem('md_player_name') || `Player_${Math.floor(Math.random() * 900 + 100)}`;
  });
  const [playerId] = useState<string>(() => {
    let id = localStorage.getItem('md_player_id');
    if (!id) {
      id = `p_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      localStorage.setItem('md_player_id', id);
    }
    return id;
  });

  const [isSpectator, setIsSpectator] = useState<boolean>(false);
  const [inRoom, setInRoom] = useState<boolean>(false);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [actionCardToPlay, setActionCardToPlay] = useState<Card | null>(null);
  const [showRules, setShowRules] = useState<boolean>(false);
  const [showChat, setShowChat] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isEndingTurn, setIsEndingTurn] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'table' | 'my_properties'>('table');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  const socketRef = useRef<WebSocket | null>(null);
  const winCelebratedRef = useRef<boolean>(false);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const currentRoomCodeRef = useRef<string>('');
  const isSpectatorRef = useRef<boolean>(false);
  const lastSeenMsgCountRef = useRef<number>(0);

  // Connect & Join Room with automatic re-establishment
  const joinRoom = useCallback((code: string, spectator: boolean = false) => {
    if (!code) return;
    const cleanCode = code.trim().toUpperCase();
    setRoomCode(cleanCode);
    setIsSpectator(spectator);
    currentRoomCodeRef.current = cleanCode;
    isSpectatorRef.current = spectator;

    if (socketRef.current) {
      socketRef.current.onclose = null;
      socketRef.current.close();
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      setIsConnected(true);
      setErrorMessage(null);
      ws.send(
        JSON.stringify({
          type: 'join_room',
          roomCode: cleanCode,
          playerId,
          playerName,
          isSpectator: spectator,
        })
      );
      setInRoom(true);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'state_update') {
          setGameState(data.state);

          const msgs = data.state.messages || [];
          if (!showChat) {
            const diff = msgs.length - lastSeenMsgCountRef.current;
            if (diff > 0) {
              setUnreadCount(diff);
              const lastMsg = msgs[msgs.length - 1];
              if (lastMsg && lastMsg.senderId !== playerId && !lastMsg.isSystem) {
                sound.chatMessageSound();
              }
            }
          } else {
            lastSeenMsgCountRef.current = msgs.length;
            setUnreadCount(0);
          }

          if (data.state.status === 'game_over' && data.state.winner && !winCelebratedRef.current) {
            winCelebratedRef.current = true;
            sound.winSound();
            confetti({
              particleCount: 130,
              spread: 75,
              origin: { y: 0.6 },
            });
          } else if (data.state.status === 'playing') {
            winCelebratedRef.current = false;
          }
        } else if (data.type === 'error') {
          setErrorMessage(data.message);
        }
      } catch (err) {
        console.error('Error parsing server message', err);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      // Auto-reconnect on mobile if user was inside an active room
      if (currentRoomCodeRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = setTimeout(() => {
          if (currentRoomCodeRef.current) {
            joinRoom(currentRoomCodeRef.current, isSpectatorRef.current);
          }
        }, 1500);
      }
    };

    socketRef.current = ws;
  }, [playerId, playerName]);

  // Check URL parameters on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('room');
    const specParam = params.get('spectator') === 'true' || params.get('view') === 'table';

    if (codeParam) {
      joinRoom(codeParam.toUpperCase(), specParam);
    }
  }, [joinRoom]);

  // Handle mobile visibility change (when phone screen unlocks or user switches back to tab)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && currentRoomCodeRef.current) {
        if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
          joinRoom(currentRoomCodeRef.current, isSpectatorRef.current);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
    };
  }, [joinRoom]);

  // Save player name
  useEffect(() => {
    localStorage.setItem('md_player_name', playerName);
  }, [playerName]);

  const createRoom = async () => {
    try {
      const res = await fetch('/api/rooms/create', { method: 'POST' });
      const data = await res.json();
      joinRoom(data.roomCode, false);
    } catch {
      const randomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
      joinRoom(randomCode, false);
    }
  };

  const sendAction = (type: string, payload: any = {}) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type, ...payload }));
    } else {
      setErrorMessage('Reconnecting to server... Please retry in a moment.');
      if (currentRoomCodeRef.current) {
        joinRoom(currentRoomCodeRef.current, isSpectatorRef.current);
      }
    }
  };

  const handleBankCard = (cardId: string) => {
    sound.cardBank();
    sendAction('play_bank', { cardId });
  };

  const handlePlayProperty = (cardId: string, chosenColor?: PropertyColor, targetSetId?: string) => {
    sound.cardPlay();
    sendAction('play_property', { cardId, chosenColor, targetSetId });
  };

  const handlePlayBuilding = (cardId: string, targetSetId: string) => {
    sound.cardPlay();
    sendAction('play_building', { cardId, targetSetId });
  };

  const handlePlayPassGo = (cardId: string) => {
    sound.actionSound();
    sendAction('play_pass_go', { cardId });
  };

  const handleConfirmActionModal = (payload: any) => {
    if (!actionCardToPlay) return;
    sound.actionSound();
    sendAction('play_action', {
      cardId: actionCardToPlay.id,
      payload,
    });
    setActionCardToPlay(null);
  };

  const handleReorganizeProperty = (
    cardId: string,
    fromSetId: string,
    toSetId: string | 'new',
    chosenColor?: PropertyColor
  ) => {
    sound.cardPlay();
    sendAction('reorganize_property', {
      cardId,
      fromSetId,
      toSetId,
      chosenColor,
    });
  };

  const handleDefenseResponse = (useJustSayNo: boolean, cardId?: string) => {
    if (useJustSayNo) {
      sound.noSound();
    } else {
      sound.actionSound();
    }
    sendAction('handle_defense', { useJustSayNo, cardId });
  };

  const handlePayDebt = (
    bankCardIds: string[],
    propertyCardIds: { setId: string; cardId: string }[]
  ) => {
    sound.cardBank();
    sendAction('pay_debt', { bankCardIds, propertyCardIds });
  };

  const handleDiscard = (cardId: string) => {
    sound.cardPlay();
    sendAction('discard_card', { cardId });
  };

  const handleEndTurn = () => {
    if (!isMyTurn || !me) return;
    if (me.hand.length > 7) {
      setIsEndingTurn(true);
      return;
    }
    setIsEndingTurn(false);
    sound.cardPlay();
    sendAction('end_turn');
  };

  const handleRestartGame = () => {
    sendAction('restart_game');
  };

  const handleOpenChat = () => {
    setShowChat(true);
    setUnreadCount(0);
    lastSeenMsgCountRef.current = gameState?.messages?.length || 0;
  };

  const handleSendMessage = (text: string) => {
    sendAction('send_chat', { text });
  };

  const me = gameState?.players.find((p) => p.id === playerId);
  const activePlayer = gameState?.players[gameState?.activePlayerIndex ?? 0];
  const isMyTurn = Boolean(gameState && activePlayer && activePlayer.id === playerId);
  const hasExcessCards = Boolean(me && me.hand.length > 7);

  // Official Monopoly Deal Rule: The 7-card hand limit applies ONLY at the end of your turn,
  // NOT at the beginning of your turn! At the start of a turn, players draw 2 cards and can freely
  // play up to 3 cards. Discarding is only required when turn plays are finished (0 plays left) OR
  // when the player chooses to end their turn while holding more than 7 cards.
  const mustDiscard = Boolean(
    isMyTurn &&
    hasExcessCards &&
    (gameState?.turnPlaysRemaining === 0 || isEndingTurn)
  );

  // Automatically reset isEndingTurn when turn changes
  useEffect(() => {
    if (!isMyTurn) {
      setIsEndingTurn(false);
    }
  }, [isMyTurn, gameState?.activePlayerIndex, gameState?.turnCount]);

  // 1. Initial Landing / Join Screen
  if (!inRoom || !gameState) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-slate-100 flex flex-col justify-between p-4 md:p-8">
        <header className="max-w-xl mx-auto w-full flex items-center justify-between py-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 via-rose-500 to-indigo-600 flex items-center justify-center font-black text-slate-950 shadow-lg">
              MD
            </div>
            <div>
              <div className="text-lg font-black tracking-tight text-white leading-tight">
                Monopoly Deal Live
              </div>
              <div className="text-xs text-amber-400 font-semibold">
                Authentic 106-Card Multiplayer
              </div>
            </div>
          </div>

          <button
            onClick={() => setShowRules(true)}
            className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl flex items-center gap-1.5 transition-colors border border-slate-700"
          >
            <Info className="w-3.5 h-3.5 text-amber-400" /> Game Rules
          </button>
        </header>

        <main className="max-w-md mx-auto w-full bg-slate-900/95 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-md my-8">
          <div className="text-center mb-6">
            <h2 className="text-xl font-black text-white">Join or Create Room</h2>
            <p className="text-xs text-slate-400 mt-1">
              Supports 2 to 5 players with automated dealer & TV spectator table mode.
            </p>
          </div>

          {errorMessage && (
            <div className="mb-4 p-3 bg-rose-950/60 border border-rose-800 rounded-xl text-xs text-rose-300">
              {errorMessage}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Your Nickname
              </label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                maxLength={20}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-hidden focus:border-amber-400 font-medium"
                placeholder="Enter player name"
              />
            </div>

            <div className="pt-2">
              <button
                onClick={createRoom}
                className="w-full py-4 px-4 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transform active:scale-98 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 fill-current" />
                Create New Match
              </button>
            </div>

            <div className="relative flex py-2 items-center">
              <div className="grow border-t border-slate-800" />
              <span className="shrink-0 mx-3 text-[10px] text-slate-500 uppercase font-bold">
                Or Join With Code
              </span>
              <div className="grow border-t border-slate-800" />
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                maxLength={4}
                placeholder="4-LETTER CODE"
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-center font-mono font-bold tracking-widest text-amber-400 focus:outline-hidden focus:border-amber-400"
              />
              <button
                disabled={roomCode.trim().length < 3}
                onClick={() => joinRoom(roomCode, false)}
                className={`px-5 py-3 rounded-xl font-bold text-xs flex items-center gap-1 transition-all ${
                  roomCode.trim().length >= 3
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-md active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                Join <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="pt-2">
              <button
                disabled={roomCode.trim().length < 3}
                onClick={() => joinRoom(roomCode, true)}
                className={`w-full py-3 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  roomCode.trim().length >= 3
                    ? 'border-indigo-600/60 bg-indigo-950/30 text-indigo-300 hover:bg-indigo-900/40 cursor-pointer active:scale-98'
                    : 'border-slate-800 bg-slate-950/40 text-slate-600 cursor-not-allowed'
                }`}
              >
                <Tv className="w-4 h-4 text-indigo-400" /> Join as TV Spectator Table
              </button>
            </div>
          </div>
        </main>

        <footer className="max-w-xl mx-auto w-full text-center text-[11px] text-slate-500 pb-2">
          Monopoly Deal Live • Authentic official Hasbro rules faithfully adapted • 106-card deck
        </footer>

        {showRules && <GameRulesModal onClose={() => setShowRules(false)} />}
      </div>
    );
  }

  // 2. Standalone TV / Spectator Board Mode
  if (isSpectator) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
        <TableView
          gameState={gameState}
          isStandalone
          onRestart={handleRestartGame}
          onOpenRules={() => setShowRules(true)}
          currentUserId={playerId}
          onOpenChat={handleOpenChat}
          unreadCount={unreadCount}
        />
        {showRules && <GameRulesModal onClose={() => setShowRules(false)} />}
        {showChat && (
          <ChatModal
            messages={gameState.messages || []}
            currentUserId={playerId}
            currentUserName={playerName}
            players={gameState.players}
            isOpen={showChat}
            onClose={() => {
              setShowChat(false);
              setUnreadCount(0);
              lastSeenMsgCountRef.current = gameState.messages?.length || 0;
            }}
            onSendMessage={handleSendMessage}
          />
        )}
      </div>
    );
  }

  // 3. Lobby Mode (Waiting for game to start)
  if (gameState.status === 'lobby') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-slate-100 p-4 md:p-8 flex flex-col justify-between">
        <header className="max-w-2xl mx-auto w-full flex items-center justify-between pb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-400 flex items-center justify-center font-black text-slate-950">
              MD
            </div>
            <span className="font-extrabold text-white text-sm">Monopoly Deal Live</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenChat}
              className="relative px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors border border-slate-700"
            >
              <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
              <span>Chat</span>
              {unreadCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <span className="text-[11px] flex items-center gap-1 text-slate-400">
              {isConnected ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
              )}
            </span>
            <button
              onClick={() => {
                currentRoomCodeRef.current = '';
                if (socketRef.current) socketRef.current.close();
                setInRoom(false);
              }}
              className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" /> Leave Lobby
            </button>
          </div>
        </header>

        <LobbyView
          gameState={gameState}
          currentUserId={playerId}
          onStartGame={() => sendAction('start_game')}
          onAddBot={() => sendAction('add_bot')}
          onRemovePlayer={(targetId) => sendAction('remove_player', { playerId: targetId })}
          onOpenRules={() => setShowRules(true)}
          onOpenChat={handleOpenChat}
          unreadCount={unreadCount}
        />

        <div className="text-center text-[11px] text-slate-500 py-4">
          Open this room on your living room TV or tablet by using the invite link with Spectator Mode!
        </div>

        {showRules && <GameRulesModal onClose={() => setShowRules(false)} />}
        {showChat && (
          <ChatModal
            messages={gameState.messages || []}
            currentUserId={playerId}
            currentUserName={me?.name || playerName}
            players={gameState.players}
            isOpen={showChat}
            onClose={() => {
              setShowChat(false);
              setUnreadCount(0);
              lastSeenMsgCountRef.current = gameState.messages?.length || 0;
            }}
            onSendMessage={handleSendMessage}
          />
        )}
      </div>
    );
  }

  // 4. Playing & Game Over Modes
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col pb-48">
      {/* Top Application Navbar */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-3 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-400 flex items-center justify-center font-black text-slate-950 text-xs shadow-xs">
            MD
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <span>Room {gameState.roomCode}</span>
              <span className="text-[10px] text-slate-400">({gameState.players.length}P)</span>
              {isConnected ? (
                <span className="w-2 h-2 rounded-full bg-emerald-400" title="Connected" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" title="Reconnecting..." />
              )}
            </div>
          </div>
        </div>

        {/* View Switcher Tabs (For mobile & phone convenience) */}
        <div className="flex items-center bg-slate-950 p-0.5 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('table')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
              activeTab === 'table'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Table Arena
          </button>
          <button
            onClick={() => setActiveTab('my_properties')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
              activeTab === 'my_properties'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            My Sets ({me?.propertySets.length || 0})
          </button>
        </div>

        {/* Turn Status & Controls */}
        <div className="flex items-center gap-2">
          {isMyTurn && (
            mustDiscard ? (
              <button
                onClick={() => {
                  setErrorMessage(
                    `You hold ${me?.hand.length || 0} cards. Monopoly Deal rules require discarding down to 7 cards at the end of your turn (${(me?.hand.length || 0) - 7} more to discard).`
                  );
                }}
                className="px-3 py-1.5 rounded-xl font-bold text-xs shadow-md transition-all bg-rose-950 border border-rose-700 text-rose-300 hover:bg-rose-900 cursor-pointer flex items-center gap-1.5 animate-pulse"
                title="End of turn: Tap cards below to discard down to 7"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Discard ({me?.hand.length || 0}/7)
              </button>
            ) : (
              <button
                onClick={handleEndTurn}
                className="px-3 py-1.5 rounded-xl font-black text-xs shadow-md transition-all active:scale-95 bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer animate-pulse"
              >
                End Turn
              </button>
            )
          )}

          <button
            onClick={handleOpenChat}
            className="relative p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 transition-colors"
            title="Chat"
          >
            <MessageSquare className="w-4 h-4 text-amber-400" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setShowRules(true)}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300"
            title="Rules"
          >
            <Info className="w-4 h-4 text-amber-400" />
          </button>
        </div>
      </header>

      {/* Main Viewport Content */}
      <main className="max-w-6xl mx-auto w-full p-2 sm:p-4 space-y-4">
        {/* Table Arena View */}
        {activeTab === 'table' && (
          <div className="space-y-4">
            <TableView
              gameState={gameState}
              currentUserId={playerId}
              onRestart={handleRestartGame}
              onOpenRules={() => setShowRules(true)}
              onOpenChat={handleOpenChat}
              unreadCount={unreadCount}
            />

            {/* Quick Property View below table */}
            {me && me.propertySets.length > 0 && (
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                <PropertyOrganizer
                  propertySets={me.propertySets}
                  isMyTurn={isMyTurn}
                  onReorganize={handleReorganizeProperty}
                />
              </div>
            )}
          </div>
        )}

        {/* Dedicated My Properties Organizer Tab */}
        {activeTab === 'my_properties' && me && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <PropertyOrganizer
              propertySets={me.propertySets}
              isMyTurn={isMyTurn}
              onReorganize={handleReorganizeProperty}
            />
          </div>
        )}
      </main>

      {/* Persistent Bottom Hand Dock with Mobile Action Sheet */}
      {me && (
        <PlayerHand
          hand={me.hand}
          isMyTurn={isMyTurn}
          playsRemaining={gameState.turnPlaysRemaining}
          mustDiscard={mustDiscard}
          activePlayerName={activePlayer?.name}
          hasPendingAction={Boolean(gameState.pendingAction)}
          myPropertySets={me.propertySets}
          onBankCard={handleBankCard}
          onPlayProperty={(cardId, chosenColor, targetSetId) =>
            handlePlayProperty(cardId, chosenColor, targetSetId)
          }
          onPlayBuilding={handlePlayBuilding}
          onPlayPassGo={handlePlayPassGo}
          onPlayActionModal={(card) => setActionCardToPlay(card)}
          onDiscardCard={handleDiscard}
          onCancelDiscard={() => setIsEndingTurn(false)}
        />
      )}

      {/* Floating Action Button for Chat (Easy thumb reach on mobile) */}
      <button
        onClick={handleOpenChat}
        className="fixed bottom-24 right-3 z-35 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black p-3.5 rounded-full shadow-2xl flex items-center justify-center border-2 border-slate-900 active:scale-95 transition-all cursor-pointer"
        title="Open Table Chat"
      >
        <MessageSquare className="w-5 h-5 fill-current" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-600 text-white rounded-full text-[10px] font-black flex items-center justify-center animate-bounce shadow-md">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Action Target Modal (when playing Rent, Deal Breaker, Sly Deal, etc.) */}
      {actionCardToPlay && me && (
        <ActionModal
          cardToPlay={actionCardToPlay}
          me={me}
          allPlayers={gameState.players}
          playsRemaining={gameState.turnPlaysRemaining}
          onConfirmPlay={handleConfirmActionModal}
          onClose={() => setActionCardToPlay(null)}
        />
      )}

      {/* Defense & Debt Payment Modal */}
      {me && gameState.pendingAction && (
        <DefenseAndPaymentModal
          gameState={gameState}
          me={me}
          onRespondDefense={handleDefenseResponse}
          onPayDebt={handlePayDebt}
        />
      )}

      {/* Victory Celebration Modal */}
      {gameState.status === 'game_over' && gameState.winner && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-amber-400 rounded-3xl max-w-md w-full p-6 text-center shadow-2xl animate-scaleUp">
            <div className="w-16 h-16 rounded-full bg-amber-400/20 border-2 border-amber-400 text-amber-300 flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-8 h-8" />
            </div>

            <h2 className="text-2xl font-black text-white">GAME OVER!</h2>
            <div className="text-lg font-extrabold text-amber-400 my-2">
              🏆 {gameState.winner.name} WINS!
            </div>
            <p className="text-xs text-slate-300 mb-6">
              Successfully completed 3 full sets of properties!
            </p>

            <button
              onClick={handleRestartGame}
              className="w-full py-4 px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm rounded-xl shadow-lg transition-all active:scale-98"
            >
              Play Again
            </button>
          </div>
        </div>
      )}

      {/* Rules Modal */}
      {showRules && <GameRulesModal onClose={() => setShowRules(false)} />}

      {/* Table Chat Modal */}
      {showChat && (
        <ChatModal
          messages={gameState.messages || []}
          currentUserId={playerId}
          currentUserName={me?.name || playerName}
          players={gameState.players}
          isOpen={showChat}
          onClose={() => {
            setShowChat(false);
            setUnreadCount(0);
            lastSeenMsgCountRef.current = gameState.messages?.length || 0;
          }}
          onSendMessage={handleSendMessage}
        />
      )}
    </div>
  );
}
