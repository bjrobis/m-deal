import express from 'express';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  Card,
  GameState,
  Player,
  PropertyColor,
  ChatMessage,
} from './src/types/game.ts';
import {
  createInitialGameState,
  resetGameStateForLobby,
  checkWinCondition,
  dealInitialGame,
  playCardToBank,
  playPropertyCard,
  playBuilding,
  reorganizeProperty,
  playPassGo,
  playActionCard,
  handleDefense,
  payDebt,
  discardCard,
  endTurn,
  sanitizeGameState,
  logEvent,
} from './src/game/engine.ts';
import { runBotAction } from './src/game/bot.ts';
import { createStandardDeck } from './src/game/deck.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

app.use(express.json());

interface ClientSocket extends WebSocket {
  roomId?: string;
  playerId?: string;
  isSpectator?: boolean;
}

interface Room {
  id: string;
  code: string;
  state: GameState;
  deck: Card[];
  clients: Set<ClientSocket>;
  botTimer?: NodeJS.Timeout;
}

const rooms = new Map<string, Room>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function getOrCreateRoom(code: string): Room {
  const upperCode = code.toUpperCase();
  let room = rooms.get(upperCode);
  if (!room) {
    const id = `room_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    room = {
      id,
      code: upperCode,
      state: createInitialGameState(id, upperCode),
      deck: createStandardDeck(),
      clients: new Set(),
    };
    rooms.set(upperCode, room);
  }
  return room;
}

function checkRoomForWinner(room: Room) {
  if (room.state.status === 'playing') {
    for (const player of room.state.players) {
      if (checkWinCondition(player)) {
        room.state.status = 'game_over';
        room.state.winner = player;
        room.state = logEvent(
          room.state,
          `🏆 ${player.name} completed 3 full sets and WON THE GAME!`,
          'win'
        );
        break;
      }
    }
  }
}

function broadcastRoomState(room: Room) {
  // Authoritative win check before broadcasting
  checkRoomForWinner(room);

  for (const client of room.clients) {
    if (client.readyState === WebSocket.OPEN) {
      const viewerId = client.isSpectator ? null : (client.playerId || null);
      const sanitized = sanitizeGameState(room.state, viewerId);
      client.send(
        JSON.stringify({
          type: 'state_update',
          state: sanitized,
          playerId: client.playerId,
          isSpectator: client.isSpectator,
        })
      );
    }
  }

  // Trigger bot tick if needed
  checkAndTriggerBot(room);
}

function checkAndTriggerBot(room: Room) {
  if (room.state.status !== 'playing') return;

  // Clear existing timer if any
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = undefined;
  }

  // Determine if a bot needs to act
  let targetBotId: string | null = null;

  if (room.state.pendingAction) {
    const defender = room.state.players.find(
      (p) => p.id === room.state.pendingAction?.defendingPlayerId
    );
    if (defender && defender.isBot) {
      targetBotId = defender.id;
    }
  } else {
    const activePlayer = room.state.players[room.state.activePlayerIndex];
    if (activePlayer && activePlayer.isBot) {
      targetBotId = activePlayer.id;
    }
  }

  if (targetBotId) {
    room.botTimer = setTimeout(() => {
      if (room.state.status === 'playing') {
        const botRes = runBotAction(room.state, room.deck, targetBotId!);
        if (botRes.acted) {
          room.state = botRes.state;
          room.deck = botRes.deck;
          broadcastRoomState(room);
        }
      }
    }, 1200);
  }
}

// REST endpoints
app.post('/api/rooms/create', (req, res) => {
  let code = generateRoomCode();
  while (rooms.has(code)) {
    code = generateRoomCode();
  }
  const room = getOrCreateRoom(code);
  res.json({ roomCode: room.code });
});

app.get('/api/rooms/:code', (req, res) => {
  const room = rooms.get(req.params.code.toUpperCase());
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  res.json({
    roomCode: room.code,
    playerCount: room.state.players.length,
    status: room.state.status,
  });
});

// WebSocket message handling
wss.on('connection', (ws: ClientSocket) => {
  ws.on('message', (message: string) => {
    try {
      const data = JSON.parse(message.toString());
      const type = data.type;

      switch (type) {
        case 'join_room': {
          const roomCode = (data.roomCode || '').toUpperCase();
          const room = getOrCreateRoom(roomCode);
          ws.roomId = room.id;
          ws.isSpectator = Boolean(data.isSpectator);
          room.clients.add(ws);

          if (!ws.isSpectator) {
            let existingPlayer = room.state.players.find(
              (p) => p.id === data.playerId
            );

            if (!existingPlayer) {
              if (room.state.players.length >= 5) {
                ws.send(
                  JSON.stringify({
                    type: 'error',
                    message: 'Room is full (max 5 players allowed in Monopoly Deal).',
                  })
                );
                return;
              }

              const newPlayer: Player = {
                id: data.playerId || `p_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                name: data.playerName || `Player ${room.state.players.length + 1}`,
                avatar: data.avatar || `avatar_${(room.state.players.length % 5) + 1}`,
                isHost: room.state.players.length === 0,
                isBot: false,
                hand: [],
                handCount: 0,
                bank: [],
                propertySets: [],
                connected: true,
              };
              ws.playerId = newPlayer.id;
              room.state.players.push(newPlayer);
              room.state = logEvent(
                room.state,
                `${newPlayer.name} joined the room.`,
                'dealer'
              );
            } else {
              ws.playerId = existingPlayer.id;
              existingPlayer.connected = true;
              if (data.playerName) existingPlayer.name = data.playerName;
            }
          }

          broadcastRoomState(room);
          break;
        }

        case 'add_bot': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || room.state.players.length >= 5) return;

          const botIndex = room.state.players.length + 1;
          const botNames = ['Robo-Tycoon', 'Mr. DealBot', 'Banker AI', 'Capitalist Copilot', 'Monopoly Master'];
          const botName = data.name || botNames[(botIndex - 1) % botNames.length];

          const botPlayer: Player = {
            id: `bot_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            name: `${botName} 🤖`,
            avatar: `avatar_${(botIndex % 5) + 1}`,
            isHost: false,
            isBot: true,
            hand: [],
            handCount: 0,
            bank: [],
            propertySets: [],
            connected: true,
          };

          room.state.players.push(botPlayer);
          room.state = logEvent(room.state, `Added ${botPlayer.name} to the match.`, 'dealer');
          broadcastRoomState(room);
          break;
        }

        case 'remove_player': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || room.state.status === 'playing') return;

          const targetId = data.playerId;
          const target = room.state.players.find((p) => p.id === targetId);
          if (target) {
            room.state.players = room.state.players.filter((p) => p.id !== targetId);
            room.state = logEvent(room.state, `${target.name} left the room.`, 'dealer');
            broadcastRoomState(room);
          }
          break;
        }

        case 'start_game': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room) return;
          if (room.state.players.length < 2) {
            ws.send(
              JSON.stringify({
                type: 'error',
                message: 'Need at least 2 players to start! Add an AI Bot or invite a friend.',
              })
            );
            return;
          }

          const dealRes = dealInitialGame(room.state, room.deck);
          room.state = dealRes.state;
          room.deck = dealRes.deck;
          broadcastRoomState(room);
          break;
        }

        case 'play_bank': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || !ws.playerId) return;

          room.state = playCardToBank(room.state, ws.playerId, data.cardId);
          broadcastRoomState(room);
          break;
        }

        case 'play_property': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || !ws.playerId) return;

          room.state = playPropertyCard(
            room.state,
            ws.playerId,
            data.cardId,
            data.targetSetId,
            data.chosenColor as PropertyColor
          );
          broadcastRoomState(room);
          break;
        }

        case 'play_building': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || !ws.playerId) return;

          room.state = playBuilding(
            room.state,
            ws.playerId,
            data.cardId,
            data.targetSetId
          );
          broadcastRoomState(room);
          break;
        }

        case 'play_pass_go': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || !ws.playerId) return;

          const res = playPassGo(room.state, room.deck, ws.playerId, data.cardId);
          room.state = res.state;
          room.deck = res.deck;
          broadcastRoomState(room);
          break;
        }

        case 'play_action': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || !ws.playerId) return;

          room.state = playActionCard(
            room.state,
            ws.playerId,
            data.cardId,
            data.payload || {}
          );
          broadcastRoomState(room);
          break;
        }

        case 'reorganize_property': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || !ws.playerId) return;

          room.state = reorganizeProperty(
            room.state,
            ws.playerId,
            data.cardId,
            data.fromSetId,
            data.toSetId,
            data.chosenColor as PropertyColor
          );
          broadcastRoomState(room);
          break;
        }

        case 'handle_defense': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || !ws.playerId) return;

          room.state = handleDefense(
            room.state,
            ws.playerId,
            Boolean(data.useJustSayNo),
            data.cardId
          );
          broadcastRoomState(room);
          break;
        }

        case 'pay_debt': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || !ws.playerId) return;

          room.state = payDebt(room.state, ws.playerId, {
            bankCardIds: data.bankCardIds || [],
            propertyCardIds: data.propertyCardIds || [],
          });
          broadcastRoomState(room);
          break;
        }

        case 'discard_card': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || !ws.playerId) return;

          room.state = discardCard(room.state, ws.playerId, data.cardId);
          broadcastRoomState(room);
          break;
        }

        case 'end_turn': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room || !ws.playerId) return;

          const res = endTurn(room.state, room.deck, ws.playerId);
          room.state = res.state;
          room.deck = res.deck;
          broadcastRoomState(room);
          break;
        }

        case 'restart_game': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room) return;

          room.state = resetGameStateForLobby(room.state);
          room.deck = createStandardDeck();
          broadcastRoomState(room);
          break;
        }

        case 'send_chat': {
          const room = ws.roomId ? Array.from(rooms.values()).find((r) => r.id === ws.roomId) : null;
          if (!room) return;
          const text = (data.text || '').trim();
          if (!text) return;

          const player = room.state.players.find((p) => p.id === ws.playerId);
          const senderName = player ? player.name : (ws.isSpectator ? 'Spectator' : 'Player');

          const newMsg: ChatMessage = {
            id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            senderId: ws.playerId || (ws.isSpectator ? 'spectator' : 'anonymous'),
            senderName,
            text: text.slice(0, 300),
            timestamp: Date.now(),
            isSystem: false,
          };

          room.state.messages = [...(room.state.messages || []).slice(-99), newMsg];
          broadcastRoomState(room);
          break;
        }
      }
    } catch (err) {
      console.error('Error handling WebSocket message:', err);
    }
  });

  ws.on('close', () => {
    if (ws.roomId) {
      const room = Array.from(rooms.values()).find((r) => r.id === ws.roomId);
      if (room) {
        room.clients.delete(ws);
        if (ws.playerId) {
          const p = room.state.players.find((player) => player.id === ws.playerId);
          if (p) p.connected = false;
        }
        broadcastRoomState(room);
      }
    }
  });
});

// Dev vs Prod Vite mounting
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction) {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Monopoly Deal Live server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
