import {
  Card,
  GameState,
  Player,
  PropertyColor,
  PropertySet,
  PendingAction,
  GameLog,
  COLOR_CONFIG,
} from '../types/game';
import { createStandardDeck, shuffleDeck } from './deck';

export function createInitialGameState(roomId: string, roomCode: string): GameState {
  return {
    roomId,
    roomCode,
    status: 'lobby',
    players: [],
    activePlayerIndex: 0,
    turnPlaysRemaining: 3,
    turnCardsDrawn: false,
    drawPileCount: 0,
    discardPile: [],
    pendingAction: null,
    winner: null,
    logs: [
      {
        id: `log_${Date.now()}`,
        timestamp: Date.now(),
        text: 'Lobby created. Ready for 2 to 5 players.',
        type: 'dealer',
      },
    ],
    turnCount: 0,
    messages: [
      {
        id: `msg_${Date.now()}`,
        senderId: 'system',
        senderName: 'Dealer',
        text: 'Welcome to Monopoly Deal Live! Chat here with your fellow players.',
        timestamp: Date.now(),
        isSystem: true,
      },
    ],
  };
}

export function logEvent(
  gameState: GameState,
  text: string,
  type: GameLog['type']
): GameState {
  return {
    ...gameState,
    logs: [
      {
        id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        timestamp: Date.now(),
        text,
        type,
      },
      ...gameState.logs.slice(0, 49),
    ],
  };
}

export function resetGameStateForLobby(gameState: GameState): GameState {
  const currentHostId =
    gameState.players.find((p) => p.isHost && !p.isBot)?.id ||
    gameState.players.find((p) => !p.isBot)?.id ||
    gameState.players[0]?.id;

  const players = gameState.players.map((p) => ({
    ...p,
    isHost: p.id === currentHostId,
    hand: [] as Card[],
    handCount: 0,
    bank: [] as Card[],
    propertySets: [] as PropertySet[],
  }));

  return {
    ...gameState,
    status: 'lobby',
    players,
    activePlayerIndex: 0,
    turnPlaysRemaining: 3,
    turnCardsDrawn: false,
    drawPileCount: 0,
    discardPile: [],
    pendingAction: null,
    winner: null,
    turnCount: 0,
    logs: [
      {
        id: `log_${Date.now()}`,
        timestamp: Date.now(),
        text: 'Game reset! Players returned to lobby. Host can configure bots and start a new match.',
        type: 'dealer',
      },
    ],
  };
}

export function checkWinCondition(player: Player): boolean {
  // A player wins when they hold 3 completed property sets
  const completeSets = player.propertySets.filter((s) => s.isComplete);
  return completeSets.length >= 3;
}

export function recomputePropertySets(sets: PropertySet[]): PropertySet[] {
  return sets
    .filter((set) => set.cards.length > 0)
    .map((set) => {
      const config = COLOR_CONFIG[set.color];
      const propertyCards = set.cards.filter(
        (c) => c.type === 'property' || c.type === 'wildcard'
      );
      const propertyCardsCount = propertyCards.length;
      const standardPropertyCardsCount = set.cards.filter((c) => c.type === 'property').length;

      // Official Monopoly Deal rule: A set cannot be comprised entirely of wildcards!
      // In order for a set of cards to count as a complete set, it is required to have
      // at least ONE standard property card that is NOT a wild card as part of the set.
      const isComplete =
        propertyCardsCount >= config.fullSetSize && standardPropertyCardsCount >= 1;
      const isEligibleForBuildings =
        isComplete && set.color !== 'railroad' && set.color !== 'utility';

      const hasHouseCard = set.cards.some((c) => c.actionType === 'house');
      const hasHotelCard = set.cards.some((c) => c.actionType === 'hotel');

      const hasHouse = isEligibleForBuildings && hasHouseCard;
      const hasHotel = isEligibleForBuildings && hasHouse && hasHotelCard;

      return {
        ...set,
        isComplete,
        hasHouse,
        hasHotel,
      };
    });
}

export function calculateRent(
  set: PropertySet,
  isDoubled: boolean = false,
  multiplier?: number
): number {
  const config = COLOR_CONFIG[set.color];
  const propertyCardsCount = set.cards.filter(
    (c) => c.type === 'property' || c.type === 'wildcard'
  ).length;

  if (propertyCardsCount === 0) return 0;
  const index = Math.min(propertyCardsCount, config.fullSetSize) - 1;
  let rent = config.rents[index] || 0;

  // Add house and hotel value before doubling/multiplying
  if (set.hasHouse) rent += 3;
  if (set.hasHotel) rent += 4;

  if (multiplier && multiplier > 1) {
    rent *= multiplier;
  } else if (isDoubled) {
    rent *= 2;
  }
  return rent;
}

export function dealInitialGame(
  gameState: GameState,
  authoritativeDeck: Card[]
): { state: GameState; deck: Card[] } {
  let deck = shuffleDeck(authoritativeDeck.length > 0 ? authoritativeDeck : createStandardDeck());
  const players = gameState.players.map((p) => ({
    ...p,
    hand: [] as Card[],
    bank: [] as Card[],
    propertySets: [] as PropertySet[],
  }));

  // Deal 5 cards each
  for (let i = 0; i < 5; i++) {
    for (const player of players) {
      if (deck.length > 0) {
        player.hand.push(deck.shift()!);
      }
    }
  }

  players.forEach((p) => {
    p.handCount = p.hand.length;
  });

  const activePlayer = players[0];
  let updatedState: GameState = {
    ...gameState,
    status: 'playing',
    players,
    activePlayerIndex: 0,
    turnPlaysRemaining: 3,
    turnCardsDrawn: false,
    drawPileCount: deck.length,
    discardPile: [],
    pendingAction: null,
    winner: null,
    turnCount: 1,
  };

  updatedState = logEvent(
    updatedState,
    `Automated Dealer: Shuffled 106 cards and dealt 5 cards each! Game begins with ${activePlayer.name}.`,
    'dealer'
  );

  return automatedDealerDraw(updatedState, deck, activePlayer.id);
}

export function automatedDealerDraw(
  gameState: GameState,
  deck: Card[],
  playerId: string
): { state: GameState; deck: Card[] } {
  const playerIndex = gameState.players.findIndex((p) => p.id === playerId);
  if (playerIndex === -1) return { state: gameState, deck };

  let currentDeck = [...deck];
  let discardPile = [...gameState.discardPile];

  const ensureDeckCards = (countNeeded: number) => {
    if (currentDeck.length < countNeeded && discardPile.length > 0) {
      const reshuffled = shuffleDeck(discardPile);
      currentDeck = [...currentDeck, ...reshuffled];
      discardPile = [];
    }
  };

  const player = gameState.players[playerIndex];
  const cardsToDraw = player.hand.length === 0 ? 5 : 2;
  ensureDeckCards(cardsToDraw);

  const drawnCards: Card[] = [];
  for (let i = 0; i < cardsToDraw && currentDeck.length > 0; i++) {
    drawnCards.push(currentDeck.shift()!);
  }

  const updatedPlayer = {
    ...player,
    hand: [...player.hand, ...drawnCards],
    handCount: player.hand.length + drawnCards.length,
  };

  const updatedPlayers = [...gameState.players];
  updatedPlayers[playerIndex] = updatedPlayer;

  let state: GameState = {
    ...gameState,
    players: updatedPlayers,
    turnCardsDrawn: true,
    drawPileCount: currentDeck.length,
    discardPile,
  };

  state = logEvent(
    state,
    `Automated Dealer: ${player.name} drew ${drawnCards.length} cards (${player.hand.length === 0 ? 'Empty hand bonus 5 cards!' : '2 cards'}).`,
    'dealer'
  );

  return { state, deck: currentDeck };
}

export function playCardToBank(
  gameState: GameState,
  playerId: string,
  cardId: string
): GameState {
  const pIndex = gameState.players.findIndex((p) => p.id === playerId);
  if (pIndex === -1 || pIndex !== gameState.activePlayerIndex) return gameState;
  if (gameState.turnPlaysRemaining <= 0) return gameState;

  const player = gameState.players[pIndex];
  const cardIndex = player.hand.findIndex((c) => c.id === cardId);
  const card = player.hand[cardIndex];

  // Official Monopoly Deal rule: Property cards and Wildcards cannot be placed into the bank!
  if (card.type === 'property' || card.type === 'wildcard') {
    return gameState;
  }

  const updatedHand = [...player.hand];
  updatedHand.splice(cardIndex, 1);

  const updatedBank = [...player.bank, card];
  const updatedPlayer = {
    ...player,
    hand: updatedHand,
    handCount: updatedHand.length,
    bank: updatedBank,
  };

  const updatedPlayers = [...gameState.players];
  updatedPlayers[pIndex] = updatedPlayer;

  let state: GameState = {
    ...gameState,
    players: updatedPlayers,
    turnPlaysRemaining: gameState.turnPlaysRemaining - 1,
  };

  return logEvent(
    state,
    `${player.name} banked ${card.name} ($${card.value}M). Plays remaining: ${state.turnPlaysRemaining}.`,
    'bank'
  );
}

export function playPropertyCard(
  gameState: GameState,
  playerId: string,
  cardId: string,
  targetSetId?: string,
  chosenColor?: PropertyColor
): GameState {
  const pIndex = gameState.players.findIndex((p) => p.id === playerId);
  if (pIndex === -1 || pIndex !== gameState.activePlayerIndex) return gameState;
  if (gameState.turnPlaysRemaining <= 0) return gameState;

  const player = gameState.players[pIndex];
  const cardIndex = player.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) return gameState;

  const card = { ...player.hand[cardIndex] };
  if (card.type !== 'property' && card.type !== 'wildcard') return gameState;

  // Determine target color
  let assignedColor: PropertyColor = card.color || chosenColor || 'brown';
  if (card.type === 'wildcard') {
    if (chosenColor) {
      card.selectedColor = chosenColor;
      assignedColor = chosenColor;
    } else if (card.wildColors && card.wildColors.length > 0) {
      assignedColor = card.selectedColor || card.wildColors[0];
    }
  }

  const updatedHand = [...player.hand];
  updatedHand.splice(cardIndex, 1);

  let sets = [...player.propertySets];
  if (targetSetId) {
    const sIdx = sets.findIndex((s) => s.id === targetSetId);
    if (sIdx !== -1) {
      sets[sIdx] = {
        ...sets[sIdx],
        cards: [...sets[sIdx].cards, card],
      };
    } else {
      sets.push({
        id: `set_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        color: assignedColor,
        cards: [card],
        hasHouse: false,
        hasHotel: false,
        isComplete: false,
      });
    }
  } else {
    // Look for matching color set or create new
    const existingSetIdx = sets.findIndex((s) => s.color === assignedColor && !s.isComplete);
    if (existingSetIdx !== -1) {
      sets[existingSetIdx] = {
        ...sets[existingSetIdx],
        cards: [...sets[existingSetIdx].cards, card],
      };
    } else {
      sets.push({
        id: `set_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        color: assignedColor,
        cards: [card],
        hasHouse: false,
        hasHotel: false,
        isComplete: false,
      });
    }
  }

  sets = recomputePropertySets(sets);

  const updatedPlayer = {
    ...player,
    hand: updatedHand,
    handCount: updatedHand.length,
    propertySets: sets,
  };

  const updatedPlayers = [...gameState.players];
  updatedPlayers[pIndex] = updatedPlayer;

  let state: GameState = {
    ...gameState,
    players: updatedPlayers,
    turnPlaysRemaining: gameState.turnPlaysRemaining - 1,
  };

  state = logEvent(
    state,
    `${player.name} played ${card.name} into ${COLOR_CONFIG[assignedColor].name} set. Plays remaining: ${state.turnPlaysRemaining}.`,
    'play'
  );

  // Check win condition
  if (checkWinCondition(updatedPlayer)) {
    state = {
      ...state,
      status: 'game_over',
      winner: updatedPlayer,
    };
    state = logEvent(
      state,
      `🏆 ${updatedPlayer.name} has completed 3 full sets and WON THE GAME!`,
      'win'
    );
  }

  return state;
}

export function playBuilding(
  gameState: GameState,
  playerId: string,
  cardId: string,
  targetSetId: string
): GameState {
  const pIndex = gameState.players.findIndex((p) => p.id === playerId);
  if (pIndex === -1 || pIndex !== gameState.activePlayerIndex) return gameState;
  if (gameState.turnPlaysRemaining <= 0) return gameState;

  const player = gameState.players[pIndex];
  const cardIndex = player.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) return gameState;

  const card = player.hand[cardIndex];
  if (card.actionType !== 'house' && card.actionType !== 'hotel') return gameState;

  const setIndex = player.propertySets.findIndex((s) => s.id === targetSetId);
  if (setIndex === -1) return gameState;

  const targetSet = player.propertySets[setIndex];
  if (!targetSet.isComplete) return gameState;
  if (targetSet.color === 'railroad' || targetSet.color === 'utility') return gameState;

  if (card.actionType === 'hotel' && !targetSet.hasHouse) {
    return gameState; // Hotel requires a House first!
  }

  const updatedHand = [...player.hand];
  updatedHand.splice(cardIndex, 1);

  let updatedSets = [...player.propertySets];
  updatedSets[setIndex] = {
    ...targetSet,
    cards: [...targetSet.cards, card],
    hasHouse: card.actionType === 'house' ? true : targetSet.hasHouse,
    hasHotel: card.actionType === 'hotel' ? true : targetSet.hasHotel,
  };

  updatedSets = recomputePropertySets(updatedSets);

  const updatedPlayer = {
    ...player,
    hand: updatedHand,
    handCount: updatedHand.length,
    propertySets: updatedSets,
  };

  const updatedPlayers = [...gameState.players];
  updatedPlayers[pIndex] = updatedPlayer;

  let state: GameState = {
    ...gameState,
    players: updatedPlayers,
    turnPlaysRemaining: gameState.turnPlaysRemaining - 1,
  };

  return logEvent(
    state,
    `${player.name} built a ${card.name} on ${COLOR_CONFIG[targetSet.color].name} set!`,
    'play'
  );
}

export function reorganizeProperty(
  gameState: GameState,
  playerId: string,
  cardId: string,
  fromSetId: string,
  toSetId: string | 'new',
  chosenColor?: PropertyColor
): GameState {
  // Reorganizing property sets is a free action during player's turn!
  const pIndex = gameState.players.findIndex((p) => p.id === playerId);
  if (pIndex === -1 || pIndex !== gameState.activePlayerIndex) return gameState;

  const player = gameState.players[pIndex];
  const fromSet = player.propertySets.find((s) => s.id === fromSetId);
  if (!fromSet) return gameState;

  const card = fromSet.cards.find((c) => c.id === cardId);
  if (!card) return gameState;

  // Clone sets
  let sets = player.propertySets.map((s) => ({
    ...s,
    cards: s.cards.filter((c) => c.id !== cardId),
  }));

  const modifiedCard = { ...card };
  if (chosenColor) {
    modifiedCard.selectedColor = chosenColor;
  }

  if (toSetId === 'new') {
    const newColor = chosenColor || modifiedCard.selectedColor || modifiedCard.color || 'brown';
    sets.push({
      id: `set_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      color: newColor,
      cards: [modifiedCard],
      hasHouse: false,
      hasHotel: false,
      isComplete: false,
    });
  } else {
    const toSetIndex = sets.findIndex((s) => s.id === toSetId);
    if (toSetIndex !== -1) {
      sets[toSetIndex].cards.push(modifiedCard);
    }
  }

  sets = recomputePropertySets(sets);

  const updatedPlayer = {
    ...player,
    propertySets: sets,
  };

  const updatedPlayers = [...gameState.players];
  updatedPlayers[pIndex] = updatedPlayer;

  let state: GameState = {
    ...gameState,
    players: updatedPlayers,
  };

  state = logEvent(
    state,
    `${player.name} reorganized properties on table.`,
    'play'
  );

  if (checkWinCondition(updatedPlayer)) {
    state = {
      ...state,
      status: 'game_over',
      winner: updatedPlayer,
    };
    state = logEvent(
      state,
      `🏆 ${updatedPlayer.name} reorganized to complete 3 full sets and WON THE GAME!`,
      'win'
    );
  }

  return state;
}

export function playPassGo(
  gameState: GameState,
  deck: Card[],
  playerId: string,
  cardId: string
): { state: GameState; deck: Card[] } {
  const pIndex = gameState.players.findIndex((p) => p.id === playerId);
  if (pIndex === -1 || pIndex !== gameState.activePlayerIndex) return { state: gameState, deck };
  if (gameState.turnPlaysRemaining <= 0) return { state: gameState, deck };

  const player = gameState.players[pIndex];
  const cardIndex = player.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) return { state: gameState, deck };

  const card = player.hand[cardIndex];
  const updatedHand = [...player.hand];
  updatedHand.splice(cardIndex, 1);

  let currentDeck = [...deck];
  let discardPile = [...gameState.discardPile, card];

  if (currentDeck.length < 2 && discardPile.length > 0) {
    const reshuffled = shuffleDeck(discardPile);
    currentDeck = [...currentDeck, ...reshuffled];
    discardPile = [];
  }

  const drawn: Card[] = [];
  for (let i = 0; i < 2 && currentDeck.length > 0; i++) {
    drawn.push(currentDeck.shift()!);
  }

  const updatedPlayer = {
    ...player,
    hand: [...updatedHand, ...drawn],
    handCount: updatedHand.length + drawn.length,
  };

  const updatedPlayers = [...gameState.players];
  updatedPlayers[pIndex] = updatedPlayer;

  let state: GameState = {
    ...gameState,
    players: updatedPlayers,
    discardPile,
    drawPileCount: currentDeck.length,
    turnPlaysRemaining: gameState.turnPlaysRemaining - 1,
  };

  state = logEvent(
    state,
    `${player.name} played Pass Go and drew 2 cards! Plays remaining: ${state.turnPlaysRemaining}.`,
    'play'
  );

  return { state, deck: currentDeck };
}

export function playActionCard(
  gameState: GameState,
  playerId: string,
  cardId: string,
  payload: {
    targetPlayerId?: string;
    rentSetId?: string;
    rentColor?: PropertyColor;
    isDoubled?: boolean;
    doubleRentCardId?: string;
    doubleRentCardIds?: string[];
    rentCardId?: string; // When playing Double The Rent directly from hand
    doubleMultiplier?: number;
    stolenCardId?: string;
    stolenSetId?: string;
    offeredCardId?: string;
    offeredSetId?: string;
  }
): GameState {
  const pIndex = gameState.players.findIndex((p) => p.id === playerId);
  if (pIndex === -1 || pIndex !== gameState.activePlayerIndex) return gameState;
  if (gameState.turnPlaysRemaining <= 0) return gameState;

  const player = gameState.players[pIndex];
  const cardIndex = player.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) return gameState;

  const card = player.hand[cardIndex];
  let updatedHand = [...player.hand];
  updatedHand.splice(cardIndex, 1);

  let playsUsed = 1;
  const discardCards: Card[] = [card];

  let isDoubled = false;
  let doubleMultiplier = 1;
  let rentCard: Card | undefined = undefined;

  // Case A: Playing Double The Rent card directly with a chosen Rent card from hand
  if (card.actionType === 'double_the_rent') {
    if (gameState.turnPlaysRemaining < 2) return gameState;

    const rIndex = payload.rentCardId
      ? updatedHand.findIndex((c) => c.id === payload.rentCardId && c.type === 'rent')
      : updatedHand.findIndex((c) => c.type === 'rent');

    if (rIndex === -1) return gameState; // Double The Rent must be paired with a Rent card!

    rentCard = updatedHand[rIndex];
    discardCards.push(rentCard);
    updatedHand.splice(rIndex, 1);
    playsUsed = 2;
    isDoubled = true;
    doubleMultiplier = 2;

    // Optional 2nd Double Rent if requested and player has 3 plays remaining
    if (payload.doubleRentCardIds && payload.doubleRentCardIds.length > 1 && gameState.turnPlaysRemaining >= 3) {
      const extraDoubleId = payload.doubleRentCardIds.find((id) => id !== card.id);
      if (extraDoubleId) {
        const extraIdx = updatedHand.findIndex((c) => c.id === extraDoubleId && c.actionType === 'double_the_rent');
        if (extraIdx !== -1) {
          discardCards.push(updatedHand[extraIdx]);
          updatedHand.splice(extraIdx, 1);
          playsUsed = 3;
          doubleMultiplier = 4;
        }
      }
    }
  }

  // Case B: Playing a Rent card, optionally bundled with Double The Rent card(s)
  if (card.type === 'rent' && payload.isDoubled && gameState.turnPlaysRemaining >= 2) {
    if (payload.doubleRentCardIds && payload.doubleRentCardIds.length > 0) {
      for (const dId of payload.doubleRentCardIds) {
        if (playsUsed < gameState.turnPlaysRemaining) {
          const dIdx = updatedHand.findIndex((c) => c.id === dId && c.actionType === 'double_the_rent');
          if (dIdx !== -1) {
            discardCards.push(updatedHand[dIdx]);
            updatedHand.splice(dIdx, 1);
            playsUsed++;
          }
        }
      }
    } else if (payload.doubleRentCardId) {
      const dIdx = updatedHand.findIndex((c) => c.id === payload.doubleRentCardId && c.actionType === 'double_the_rent');
      if (dIdx !== -1) {
        discardCards.push(updatedHand[dIdx]);
        updatedHand.splice(dIdx, 1);
        playsUsed = 2;
      }
    } else {
      const dIdx = updatedHand.findIndex((c) => c.actionType === 'double_the_rent');
      if (dIdx !== -1) {
        discardCards.push(updatedHand[dIdx]);
        updatedHand.splice(dIdx, 1);
        playsUsed = 2;
      }
    }

    const doubleCount = playsUsed - 1;
    if (doubleCount > 0) {
      isDoubled = true;
      doubleMultiplier = doubleCount >= 2 ? 4 : 2;
    }
  }

  const updatedPlayer = {
    ...player,
    hand: updatedHand,
    handCount: updatedHand.length,
  };

  const updatedPlayers = [...gameState.players];
  updatedPlayers[pIndex] = updatedPlayer;

  let pendingAction: PendingAction | null = null;
  let logText = '';
  let logType: GameLog['type'] = 'play';

  if (card.actionType === 'debt_collector') {
    const target = gameState.players.find((p) => p.id === payload.targetPlayerId);
    if (!target) return gameState;
    pendingAction = {
      id: `act_${Date.now()}`,
      initiatorId: playerId,
      actionCard: card,
      targetPlayerId: target.id,
      rentAmount: 5,
      status: 'waiting_defense',
      defendingPlayerId: target.id,
      defenseHistory: [],
    };
    logText = `${player.name} played Debt Collector on ${target.name} for $5M!`;
    logType = 'rent';
  } else if (card.actionType === 'its_my_birthday') {
    // Targets all other players
    const targets = gameState.players.filter((p) => p.id !== playerId).map((p) => p.id);
    pendingAction = {
      id: `act_${Date.now()}`,
      initiatorId: playerId,
      actionCard: card,
      targetPlayerIds: targets,
      rentAmount: 2,
      status: 'waiting_defense',
      defendingPlayerId: targets[0], // Handle first defender
      defenseHistory: [],
    };
    logText = `🎉 ${player.name} played It's My Birthday! All players must pay $2M!`;
    logType = 'rent';
  } else if (card.type === 'rent' || card.actionType === 'double_the_rent') {
    const actualRentCard = card.type === 'rent' ? card : rentCard!;
    const set = player.propertySets.find(
      (s) => s.id === payload.rentSetId || s.color === payload.rentColor
    );
    if (!set || set.cards.length === 0) return gameState;

    const amount = calculateRent(set, isDoubled, doubleMultiplier);
    const colorName = COLOR_CONFIG[set.color].name;

    if (actualRentCard.isWildRent) {
      const target = gameState.players.find((p) => p.id === payload.targetPlayerId);
      if (!target) return gameState;
      pendingAction = {
        id: `act_${Date.now()}`,
        initiatorId: playerId,
        actionCard: actualRentCard,
        targetPlayerId: target.id,
        rentAmount: amount,
        rentColor: set.color,
        isDoubled,
        doubleMultiplier,
        status: 'waiting_defense',
        defendingPlayerId: target.id,
        defenseHistory: [],
      };
      logText = `${player.name} charged ${target.name} $${amount}M rent for ${colorName}${
        isDoubled ? ` (${doubleMultiplier > 2 ? `${doubleMultiplier}x QUADRUPLED!` : 'DOUBLED!'})` : ''
      }!`;
    } else {
      const targets = gameState.players.filter((p) => p.id !== playerId).map((p) => p.id);
      pendingAction = {
        id: `act_${Date.now()}`,
        initiatorId: playerId,
        actionCard: actualRentCard,
        targetPlayerIds: targets,
        rentAmount: amount,
        rentColor: set.color,
        isDoubled,
        doubleMultiplier,
        status: 'waiting_defense',
        defendingPlayerId: targets[0],
        defenseHistory: [],
      };
      logText = `${player.name} charged ALL players $${amount}M rent for ${colorName}${
        isDoubled ? ` (${doubleMultiplier > 2 ? `${doubleMultiplier}x QUADRUPLED!` : 'DOUBLED!'})` : ''
      }!`;
    }
    logType = 'rent';
  } else if (card.actionType === 'sly_deal') {
    const target = gameState.players.find((p) => p.id === payload.targetPlayerId);
    if (!target) return gameState;
    const targetSet = target.propertySets.find((s) => s.id === payload.stolenSetId);
    const stolenCard = targetSet?.cards.find((c) => c.id === payload.stolenCardId);
    if (!targetSet || !stolenCard || targetSet.isComplete) return gameState;

    pendingAction = {
      id: `act_${Date.now()}`,
      initiatorId: playerId,
      actionCard: card,
      targetPlayerId: target.id,
      stolenCard,
      stolenSetId: targetSet.id,
      status: 'waiting_defense',
      defendingPlayerId: target.id,
      defenseHistory: [],
    };
    logText = `${player.name} used Sly Deal to steal ${stolenCard.name} from ${target.name}!`;
    logType = 'steal';
  } else if (card.actionType === 'forced_deal') {
    const target = gameState.players.find((p) => p.id === payload.targetPlayerId);
    if (!target) return gameState;
    const targetSet = target.propertySets.find((s) => s.id === payload.stolenSetId);
    const stolenCard = targetSet?.cards.find((c) => c.id === payload.stolenCardId);
    const mySet = player.propertySets.find((s) => s.id === payload.offeredSetId);
    const offeredCard = mySet?.cards.find((c) => c.id === payload.offeredCardId);

    if (!targetSet || !stolenCard || targetSet.isComplete || !mySet || !offeredCard || mySet.isComplete) {
      return gameState;
    }

    pendingAction = {
      id: `act_${Date.now()}`,
      initiatorId: playerId,
      actionCard: card,
      targetPlayerId: target.id,
      stolenCard,
      stolenSetId: targetSet.id,
      offeredCard,
      status: 'waiting_defense',
      defendingPlayerId: target.id,
      defenseHistory: [],
    };
    logText = `${player.name} used Forced Deal to swap ${offeredCard.name} with ${target.name}'s ${stolenCard.name}!`;
    logType = 'steal';
  } else if (card.actionType === 'deal_breaker') {
    const target = gameState.players.find((p) => p.id === payload.targetPlayerId);
    if (!target) return gameState;
    const targetSet = target.propertySets.find((s) => s.id === payload.stolenSetId);
    if (!targetSet || !targetSet.isComplete) return gameState;

    pendingAction = {
      id: `act_${Date.now()}`,
      initiatorId: playerId,
      actionCard: card,
      targetPlayerId: target.id,
      stolenSetId: targetSet.id,
      status: 'waiting_defense',
      defendingPlayerId: target.id,
      defenseHistory: [],
    };
    logText = `💥 ${player.name} played DEAL BREAKER to steal ${target.name}'s COMPLETE ${COLOR_CONFIG[targetSet.color].name} SET!`;
    logType = 'steal';
  }

  let state: GameState = {
    ...gameState,
    players: updatedPlayers,
    discardPile: [...gameState.discardPile, ...discardCards],
    turnPlaysRemaining: Math.max(0, gameState.turnPlaysRemaining - playsUsed),
    pendingAction,
  };

  return logEvent(state, logText, logType);
}

export function handleDefense(
  gameState: GameState,
  playerId: string,
  useJustSayNo: boolean,
  justSayNoCardId?: string
): GameState {
  if (!gameState.pendingAction) return gameState;
  const action = gameState.pendingAction;
  if (action.defendingPlayerId !== playerId) return gameState;

  const player = gameState.players.find((p) => p.id === playerId);
  if (!player) return gameState;

  let state = { ...gameState };

  // Case 1: Player plays "Just Say No!"
  if (useJustSayNo && justSayNoCardId) {
    const jIndex = player.hand.findIndex((c) => c.id === justSayNoCardId);
    if (jIndex !== -1) {
      const jCard = player.hand[jIndex];
      const updatedHand = [...player.hand];
      updatedHand.splice(jIndex, 1);

      const updatedPlayers = state.players.map((p) =>
        p.id === playerId
          ? { ...p, hand: updatedHand, handCount: updatedHand.length }
          : p
      );

      state.players = updatedPlayers;
      state.discardPile = [...state.discardPile, jCard];

      const isInitiator = playerId === action.initiatorId;
      const lastDefenderPlayedNo = [...action.defenseHistory]
        .reverse()
        .find((h) => h.playerId !== action.initiatorId)?.playerId;

      const opponentId = isInitiator
        ? (lastDefenderPlayedNo || action.targetPlayerId || action.defendingPlayerId)
        : action.initiatorId;

      const opponent = state.players.find((p) => p.id === opponentId);
      const opponentHasNo = opponent?.hand.some((c) => c.actionType === 'just_say_no');

      state = logEvent(
        state,
        `🚫 ${player.name} played Just Say No! (${isInitiator ? `countering ${opponent?.name || 'defense'}` : `blocking ${action.actionCard.name}`})`,
        'defense'
      );

      const updatedHistory = [
        ...action.defenseHistory,
        { playerId, action: 'played_no' as const, cardId: justSayNoCardId },
      ];

      if (opponent && opponentHasNo) {
        // Opponent has a Just Say No in hand and can counter!
        state.pendingAction = {
          ...action,
          defendingPlayerId: opponent.id,
          defenseHistory: updatedHistory,
        };
        state = logEvent(
          state,
          `${opponent.name} holds a Just Say No card and can counter!`,
          'defense'
        );
        return state;
      } else {
        // Opponent does not hold a Just Say No to counter
        if (isInitiator) {
          // Initiator countered defender's Just Say No and defender cannot counter back.
          // The attack takes effect on defender!
          state = logEvent(
            state,
            `🚫 ${player.name}'s Just Say No countered the defense! ${action.actionCard.name} takes effect!`,
            'defense'
          );
          return executeActionAfterDefense(state, {
            ...action,
            defenseHistory: updatedHistory,
          });
        } else {
          // Defender played Just Say No and initiator cannot counter back.
          // The action is cancelled for this defender!
          state = logEvent(
            state,
            `🚫 ${player.name}'s Just Say No successfully cancelled ${action.actionCard.name}!`,
            'defense'
          );
          return cancelActionForDefender(state, action, playerId);
        }
      }
    }
  }

  // Case 2: Player chose NOT to play Just Say No (Accepted or declined to counter)
  if (action.defenseHistory.length > 0) {
    const lastDefense = action.defenseHistory[action.defenseHistory.length - 1];
    if (lastDefense.playerId !== action.initiatorId) {
      // Defender played Just Say No, and initiator passed/declined countering.
      // Attack is CANCELLED!
      state = logEvent(
        state,
        `${player.name} accepted the Just Say No defense. ${action.actionCard.name} was cancelled!`,
        'defense'
      );
      return cancelActionForDefender(state, action, lastDefense.playerId);
    } else {
      // Initiator countered with Just Say No, and defender passed/cannot counter back.
      // Attack takes effect on defender!
      state = logEvent(
        state,
        `${player.name} could not counter. ${action.actionCard.name} takes effect!`,
        'defense'
      );
      return executeActionAfterDefense(state, action);
    }
  }

  // Case 3: Initial attack accepted without playing Just Say No
  return executeActionAfterDefense(state, action);
}

function cancelActionForDefender(
  state: GameState,
  action: PendingAction,
  defenderId: string
): GameState {
  if (action.targetPlayerIds && action.targetPlayerIds.length > 1) {
    const remaining = action.targetPlayerIds.filter((id) => id !== defenderId);
    if (remaining.length > 0) {
      return {
        ...state,
        pendingAction: {
          ...action,
          targetPlayerIds: remaining,
          defendingPlayerId: remaining[0],
          status: 'waiting_defense',
          defenseHistory: [],
        },
      };
    }
  }
  return { ...state, pendingAction: null };
}

function executeActionAfterDefense(state: GameState, action: PendingAction): GameState {
  if (action.actionCard.actionType === 'sly_deal') {
    return executeSlyDeal(state, action);
  } else if (action.actionCard.actionType === 'forced_deal') {
    return executeForcedDeal(state, action);
  } else if (action.actionCard.actionType === 'deal_breaker') {
    return executeDealBreaker(state, action);
  } else {
    // Debt, Rent, Birthday: Transition to waiting payment
    const targetId =
      action.defendingPlayerId || action.targetPlayerId || action.targetPlayerIds?.[0];
    return {
      ...state,
      pendingAction: {
        ...action,
        status: 'waiting_payment',
        defendingPlayerId: targetId,
      },
    };
  }
}

function executeSlyDeal(state: GameState, action: PendingAction): GameState {
  const target = state.players.find((p) => p.id === action.targetPlayerId);
  const initiator = state.players.find((p) => p.id === action.initiatorId);
  if (!target || !initiator || !action.stolenCard || !action.stolenSetId) {
    return { ...state, pendingAction: null };
  }

  // Remove card from target
  let targetSets = target.propertySets.map((s) => ({
    ...s,
    cards: s.cards.filter((c) => c.id !== action.stolenCard!.id),
  }));
  targetSets = recomputePropertySets(targetSets);

  // Add card to initiator
  const stolenCard = { ...action.stolenCard };
  const targetColor = stolenCard.selectedColor || stolenCard.color || 'brown';
  let initiatorSets = [...initiator.propertySets];
  const matchingSet = initiatorSets.find((s) => s.color === targetColor && !s.isComplete);

  if (matchingSet) {
    matchingSet.cards.push(stolenCard);
  } else {
    initiatorSets.push({
      id: `set_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      color: targetColor,
      cards: [stolenCard],
      hasHouse: false,
      hasHotel: false,
      isComplete: false,
    });
  }
  initiatorSets = recomputePropertySets(initiatorSets);

  const updatedPlayers = state.players.map((p) => {
    if (p.id === target.id) return { ...p, propertySets: targetSets };
    if (p.id === initiator.id) return { ...p, propertySets: initiatorSets };
    return p;
  });

  let nextState: GameState = {
    ...state,
    players: updatedPlayers,
    pendingAction: null,
  };

  nextState = logEvent(
    nextState,
    `${initiator.name} successfully stole ${stolenCard.name} from ${target.name}!`,
    'steal'
  );

  const updatedInitiator = updatedPlayers.find((p) => p.id === initiator.id)!;
  if (checkWinCondition(updatedInitiator)) {
    nextState = { ...nextState, status: 'game_over', winner: updatedInitiator };
    nextState = logEvent(
      nextState,
      `🏆 ${updatedInitiator.name} completed 3 full sets and WON THE GAME!`,
      'win'
    );
  }

  return nextState;
}

function executeForcedDeal(state: GameState, action: PendingAction): GameState {
  const target = state.players.find((p) => p.id === action.targetPlayerId);
  const initiator = state.players.find((p) => p.id === action.initiatorId);
  if (!target || !initiator || !action.stolenCard || !action.offeredCard) {
    return { ...state, pendingAction: null };
  }

  // Remove offeredCard from initiator, add stolenCard
  let initiatorSets = initiator.propertySets.map((s) => ({
    ...s,
    cards: s.cards.filter((c) => c.id !== action.offeredCard!.id),
  }));
  const stolenColor = action.stolenCard.selectedColor || action.stolenCard.color || 'brown';
  const initMatch = initiatorSets.find((s) => s.color === stolenColor && !s.isComplete);
  if (initMatch) {
    initMatch.cards.push(action.stolenCard);
  } else {
    initiatorSets.push({
      id: `set_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      color: stolenColor,
      cards: [action.stolenCard],
      hasHouse: false,
      hasHotel: false,
      isComplete: false,
    });
  }
  initiatorSets = recomputePropertySets(initiatorSets);

  // Remove stolenCard from target, add offeredCard
  let targetSets = target.propertySets.map((s) => ({
    ...s,
    cards: s.cards.filter((c) => c.id !== action.stolenCard!.id),
  }));
  const offeredColor = action.offeredCard.selectedColor || action.offeredCard.color || 'brown';
  const targetMatch = targetSets.find((s) => s.color === offeredColor && !s.isComplete);
  if (targetMatch) {
    targetMatch.cards.push(action.offeredCard);
  } else {
    targetSets.push({
      id: `set_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      color: offeredColor,
      cards: [action.offeredCard],
      hasHouse: false,
      hasHotel: false,
      isComplete: false,
    });
  }
  targetSets = recomputePropertySets(targetSets);

  const updatedPlayers = state.players.map((p) => {
    if (p.id === target.id) return { ...p, propertySets: targetSets };
    if (p.id === initiator.id) return { ...p, propertySets: initiatorSets };
    return p;
  });

  let nextState: GameState = {
    ...state,
    players: updatedPlayers,
    pendingAction: null,
  };

  nextState = logEvent(
    nextState,
    `${initiator.name} swapped ${action.offeredCard.name} for ${target.name}'s ${action.stolenCard.name}!`,
    'steal'
  );

  const updatedInitiator = updatedPlayers.find((p) => p.id === initiator.id)!;
  const updatedTarget = updatedPlayers.find((p) => p.id === target.id)!;
  if (checkWinCondition(updatedInitiator)) {
    nextState = { ...nextState, status: 'game_over', winner: updatedInitiator };
    nextState = logEvent(
      nextState,
      `🏆 ${updatedInitiator.name} completed 3 full sets and WON THE GAME!`,
      'win'
    );
  } else if (checkWinCondition(updatedTarget)) {
    nextState = { ...nextState, status: 'game_over', winner: updatedTarget };
    nextState = logEvent(
      nextState,
      `🏆 ${updatedTarget.name} completed 3 full sets and WON THE GAME!`,
      'win'
    );
  }

  return nextState;
}

function executeDealBreaker(state: GameState, action: PendingAction): GameState {
  const target = state.players.find((p) => p.id === action.targetPlayerId);
  const initiator = state.players.find((p) => p.id === action.initiatorId);
  if (!target || !initiator || !action.stolenSetId) {
    return { ...state, pendingAction: null };
  }

  const stolenSet = target.propertySets.find((s) => s.id === action.stolenSetId);
  if (!stolenSet) return { ...state, pendingAction: null };

  const targetSets = target.propertySets.filter((s) => s.id !== action.stolenSetId);
  const initiatorSets = recomputePropertySets([...initiator.propertySets, stolenSet]);

  const updatedPlayers = state.players.map((p) => {
    if (p.id === target.id) return { ...p, propertySets: targetSets };
    if (p.id === initiator.id) return { ...p, propertySets: initiatorSets };
    return p;
  });

  let nextState: GameState = {
    ...state,
    players: updatedPlayers,
    pendingAction: null,
  };

  nextState = logEvent(
    nextState,
    `💥 DEAL BREAKER SUCCESS! ${initiator.name} stole ${target.name}'s COMPLETE ${COLOR_CONFIG[stolenSet.color].name} set!`,
    'steal'
  );

  const updatedInitiator = updatedPlayers.find((p) => p.id === initiator.id)!;
  if (checkWinCondition(updatedInitiator)) {
    nextState = { ...nextState, status: 'game_over', winner: updatedInitiator };
    nextState = logEvent(
      nextState,
      `🏆 ${updatedInitiator.name} completed 3 full sets and WON THE GAME!`,
      'win'
    );
  }

  return nextState;
}

export function payDebt(
  gameState: GameState,
  payingPlayerId: string,
  payment: {
    bankCardIds: string[];
    propertyCardIds: { setId: string; cardId: string }[];
  }
): GameState {
  if (!gameState.pendingAction) return gameState;
  const action = gameState.pendingAction;
  const payer = gameState.players.find((p) => p.id === payingPlayerId);
  const recipient = gameState.players.find((p) => p.id === action.initiatorId);
  if (!payer || !recipient) return gameState;

  // Extract bank cards to transfer
  const transferredBankCards: Card[] = [];
  const updatedBank = payer.bank.filter((c) => {
    if (payment.bankCardIds.includes(c.id)) {
      transferredBankCards.push(c);
      return false;
    }
    return true;
  });

  // Extract property cards to transfer
  const transferredPropCards: Card[] = [];
  let updatedSets = payer.propertySets.map((s) => {
    const cardsToRemove = payment.propertyCardIds
      .filter((p) => p.setId === s.id)
      .map((p) => p.cardId);

    const remainingCards = s.cards.filter((c) => {
      if (cardsToRemove.includes(c.id)) {
        transferredPropCards.push(c);
        return false;
      }
      return true;
    });

    return { ...s, cards: remainingCards };
  });
  updatedSets = recomputePropertySets(updatedSets);

  // Recipient receives bank cards into bank
  const recipientBank = [...recipient.bank, ...transferredBankCards];

  // Recipient receives property cards into their property area
  let recipientSets = [...recipient.propertySets];
  for (const card of transferredPropCards) {
    const color = card.selectedColor || card.color || 'brown';
    const match = recipientSets.find((s) => s.color === color && !s.isComplete);
    if (match) {
      match.cards.push(card);
    } else {
      recipientSets.push({
        id: `set_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        color,
        cards: [card],
        hasHouse: false,
        hasHotel: false,
        isComplete: false,
      });
    }
  }
  recipientSets = recomputePropertySets(recipientSets);

  const updatedPlayers = gameState.players.map((p) => {
    if (p.id === payer.id) {
      return { ...p, bank: updatedBank, propertySets: updatedSets };
    }
    if (p.id === recipient.id) {
      return { ...p, bank: recipientBank, propertySets: recipientSets };
    }
    return p;
  });

  const totalPaid =
    transferredBankCards.reduce((acc, c) => acc + c.value, 0) +
    transferredPropCards.reduce((acc, c) => acc + c.value, 0);

  let nextState: GameState = {
    ...gameState,
    players: updatedPlayers,
  };

  nextState = logEvent(
    nextState,
    `${payer.name} paid ${recipient.name} with ${transferredBankCards.length} bank cards and ${transferredPropCards.length} property cards ($${totalPaid}M total value).`,
    'rent'
  );

  // If there are more defenders in multi-target action (e.g. Birthday or Multi Rent)
  if (action.targetPlayerIds && action.targetPlayerIds.length > 0) {
    const remainingTargets = action.targetPlayerIds.filter((id) => id !== payingPlayerId);
    if (remainingTargets.length > 0) {
      nextState.pendingAction = {
        ...action,
        targetPlayerIds: remainingTargets,
        defendingPlayerId: remainingTargets[0],
        status: 'waiting_defense',
        defenseHistory: [],
      };
      return nextState;
    }
  }

  // Action complete
  nextState.pendingAction = null;

  // Check win condition for recipient in case they received winning property
  const updatedRecipient = updatedPlayers.find((p) => p.id === recipient.id)!;
  if (checkWinCondition(updatedRecipient)) {
    nextState = { ...nextState, status: 'game_over', winner: updatedRecipient };
    nextState = logEvent(
      nextState,
      `🏆 ${updatedRecipient.name} completed 3 full sets and WON THE GAME!`,
      'win'
    );
  }

  return nextState;
}

export function discardCard(
  gameState: GameState,
  playerId: string,
  cardId: string
): GameState {
  const pIndex = gameState.players.findIndex((p) => p.id === playerId);
  if (pIndex === -1) return gameState;

  const player = gameState.players[pIndex];
  const cIndex = player.hand.findIndex((c) => c.id === cardId);
  if (cIndex === -1) return gameState;

  const card = player.hand[cIndex];
  const updatedHand = [...player.hand];
  updatedHand.splice(cIndex, 1);

  const updatedPlayer = {
    ...player,
    hand: updatedHand,
    handCount: updatedHand.length,
  };

  const updatedPlayers = [...gameState.players];
  updatedPlayers[pIndex] = updatedPlayer;

  let state: GameState = {
    ...gameState,
    players: updatedPlayers,
    discardPile: [...gameState.discardPile, card],
  };

  return logEvent(state, `${player.name} discarded ${card.name}.`, 'play');
}

export function endTurn(
  gameState: GameState,
  deck: Card[],
  playerId: string
): { state: GameState; deck: Card[] } {
  const pIndex = gameState.players.findIndex((p) => p.id === playerId);
  if (pIndex === -1 || pIndex !== gameState.activePlayerIndex) return { state: gameState, deck };

  const player = gameState.players[pIndex];

  // Official rule: At end of turn, player cannot hold more than 7 cards!
  if (player.hand.length > 7) {
    return { state: gameState, deck };
  }

  // Advance turn to next connected player
  const nextPlayerIndex = (gameState.activePlayerIndex + 1) % gameState.players.length;
  const nextPlayer = gameState.players[nextPlayerIndex];

  let state: GameState = {
    ...gameState,
    activePlayerIndex: nextPlayerIndex,
    turnPlaysRemaining: 3,
    turnCardsDrawn: false,
    turnCount: gameState.turnCount + 1,
    pendingAction: null,
  };

  state = logEvent(
    state,
    `--- Turn passed to ${nextPlayer.name} ---`,
    'dealer'
  );

  // Automated dealer draws cards for next player!
  return automatedDealerDraw(state, deck, nextPlayer.id);
}

export function sanitizeGameState(
  gameState: GameState,
  viewerPlayerId: string | null
): GameState {
  return {
    ...gameState,
    players: gameState.players.map((p) => {
      if (viewerPlayerId === null || p.id !== viewerPlayerId) {
        // Obscure hand cards from other players and table spectator screen!
        return {
          ...p,
          hand: [],
          handCount: p.hand.length,
        };
      }
      return {
        ...p,
        handCount: p.hand.length,
      };
    }),
  };
}
