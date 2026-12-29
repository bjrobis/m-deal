export type PropertyColor =
  | 'brown'
  | 'dark_blue'
  | 'green'
  | 'light_blue'
  | 'orange'
  | 'pink'
  | 'red'
  | 'railroad'
  | 'utility'
  | 'yellow';

export type CardType =
  | 'property'
  | 'wildcard'
  | 'action'
  | 'rent'
  | 'money'
  | 'building';

export type ActionType =
  | 'deal_breaker'
  | 'just_say_no'
  | 'sly_deal'
  | 'forced_deal'
  | 'debt_collector'
  | 'its_my_birthday'
  | 'pass_go'
  | 'house'
  | 'hotel'
  | 'double_the_rent';

export interface Card {
  id: string;
  name: string;
  type: CardType;
  value: number; // Value in millions ($M)
  color?: PropertyColor;
  wildColors?: PropertyColor[]; // for wildcards, or ['all']
  isAllColorWildcard?: boolean;
  selectedColor?: PropertyColor; // currently chosen color for wildcards
  actionType?: ActionType;
  rentColors?: PropertyColor[];
  isWildRent?: boolean;
  description: string;
}

export interface PropertySet {
  id: string;
  color: PropertyColor;
  cards: Card[];
  hasHouse: boolean;
  hasHotel: boolean;
  isComplete: boolean;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  isBot: boolean;
  hand: Card[]; // Authoritative on server, masked for opponents on client
  handCount: number;
  bank: Card[];
  propertySets: PropertySet[];
  connected: boolean;
}

export interface PendingAction {
  id: string;
  initiatorId: string;
  actionCard: Card;
  targetPlayerId?: string; // for targeted actions (sly deal, deal breaker, debt collector, single rent)
  targetPlayerIds?: string[]; // for global actions (birthday, multi rent)
  rentColor?: PropertyColor;
  rentAmount?: number;
  isDoubled?: boolean;
  doubleMultiplier?: number;
  stolenCard?: Card;
  stolenSetId?: string;
  offeredCard?: Card; // for forced deal
  status: 'waiting_defense' | 'waiting_payment' | 'resolved' | 'cancelled';
  defendingPlayerId?: string;
  defenseHistory: {
    playerId: string;
    action: 'played_no' | 'accepted';
    cardId?: string;
  }[];
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export interface GameState {
  roomId: string;
  roomCode: string;
  status: 'lobby' | 'playing' | 'game_over';
  players: Player[];
  activePlayerIndex: number;
  turnPlaysRemaining: number;
  turnCardsDrawn: boolean;
  drawPileCount: number;
  discardPile: Card[];
  pendingAction: PendingAction | null;
  winner: Player | null;
  logs: GameLog[];
  turnCount: number;
  messages: ChatMessage[];
}

export interface GameLog {
  id: string;
  timestamp: number;
  text: string;
  type: 'play' | 'steal' | 'bank' | 'rent' | 'defense' | 'dealer' | 'win';
}

export const COLOR_CONFIG: Record<
  PropertyColor,
  {
    name: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    badgeClass: string;
    fullSetSize: number;
    rents: number[];
  }
> = {
  brown: {
    name: 'Brown',
    bgClass: 'bg-amber-900',
    textClass: 'text-amber-100',
    borderClass: 'border-amber-800',
    badgeClass: 'bg-amber-800 text-amber-100',
    fullSetSize: 2,
    rents: [1, 2],
  },
  dark_blue: {
    name: 'Dark Blue',
    bgClass: 'bg-blue-900',
    textClass: 'text-blue-100',
    borderClass: 'border-blue-800',
    badgeClass: 'bg-blue-800 text-blue-100',
    fullSetSize: 2,
    rents: [3, 8],
  },
  green: {
    name: 'Green',
    bgClass: 'bg-emerald-700',
    textClass: 'text-emerald-100',
    borderClass: 'border-emerald-600',
    badgeClass: 'bg-emerald-800 text-emerald-100',
    fullSetSize: 3,
    rents: [2, 4, 7],
  },
  light_blue: {
    name: 'Light Blue',
    bgClass: 'bg-sky-400',
    textClass: 'text-sky-950',
    borderClass: 'border-sky-300',
    badgeClass: 'bg-sky-500 text-sky-950',
    fullSetSize: 3,
    rents: [1, 2, 3],
  },
  orange: {
    name: 'Orange',
    bgClass: 'bg-orange-500',
    textClass: 'text-orange-950',
    borderClass: 'border-orange-400',
    badgeClass: 'bg-orange-600 text-white',
    fullSetSize: 3,
    rents: [1, 3, 5],
  },
  pink: {
    name: 'Pink',
    bgClass: 'bg-pink-500',
    textClass: 'text-pink-950',
    borderClass: 'border-pink-400',
    badgeClass: 'bg-pink-600 text-white',
    fullSetSize: 3,
    rents: [1, 2, 4],
  },
  red: {
    name: 'Red',
    bgClass: 'bg-rose-600',
    textClass: 'text-rose-100',
    borderClass: 'border-rose-500',
    badgeClass: 'bg-rose-700 text-white',
    fullSetSize: 3,
    rents: [2, 3, 6],
  },
  railroad: {
    name: 'Railroad',
    bgClass: 'bg-slate-800',
    textClass: 'text-slate-100',
    borderClass: 'border-slate-700',
    badgeClass: 'bg-slate-700 text-slate-100',
    fullSetSize: 4,
    rents: [1, 2, 3, 4],
  },
  utility: {
    name: 'Utility',
    bgClass: 'bg-teal-700',
    textClass: 'text-teal-100',
    borderClass: 'border-teal-600',
    badgeClass: 'bg-teal-800 text-teal-100',
    fullSetSize: 2,
    rents: [1, 2],
  },
  yellow: {
    name: 'Yellow',
    bgClass: 'bg-amber-400',
    textClass: 'text-amber-950',
    borderClass: 'border-amber-300',
    badgeClass: 'bg-amber-500 text-amber-950',
    fullSetSize: 3,
    rents: [2, 4, 6],
  },
};
