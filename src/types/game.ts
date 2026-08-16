export type CardType = 
  // Attack Cards (Yellow)
  | 'TARGETED_ATTACK'
  | 'PERSONAL_ATTACK'
  | 'ATTACK'
  // Defense Cards (Blue)
  | 'SKIP'
  | 'SUPER_SKIP'
  | 'REVERSE'
  | 'DRAW_FROM_BOTTOM'
  | 'SWAP_TOP_BOTTOM'
  // Utility Cards (Purple)
  | 'SEE_FUTURE'
  | 'ALTER_FUTURE'
  | 'SHUFFLE'
  // Special Cards (Green / Black / Red / Amber)
  | 'EXPLODING_KITTEN'
  | 'SOBRIETY_DEFUSE'
  | 'FAVOR'
  | 'NOPE'
  | 'KITTEN_TREASURY'
  // Treasury Pool Unique Cards
  | 'KAMPAI'
  | 'NUKE_TOWN'
  | 'TRUCE';

export type CardCategory = 'attack' | 'defense' | 'utility' | 'special';

export type CardColorScheme = 'yellow' | 'blue' | 'purple' | 'green' | 'black' | 'red' | 'amber';

export interface Card {
  id: string;
  type: CardType;
  title: string;
  subtitle: string;
  description: string;
  ruleText: string;
  drinkPenalty?: string;
  category: CardCategory;
  colorScheme: CardColorScheme;
  imageUrl?: string;
  playedByPlayerName?: string;
  playedByAvatarColor?: string;
  targetPlayerName?: string;
  targetAvatarColor?: string;
  customLogText?: string;
}

export interface DeckPreset {
  id: string;
  name: string;
  description: string;
  isCustom?: boolean;
  cardCounts: Partial<Record<CardType, number>>;
}

export interface Player {
  id: string;
  name: string;
  avatarColor: string;
  isHost: boolean;
  isReady: boolean;
  isAlive: boolean;
  isBot?: boolean;
  drinksTaken: number;
  hand: Card[];
  turnsLeft: number;
}

export type GamePhase = 
  | 'LOBBY' 
  | 'PLAYING' 
  | 'DEFUSING' 
  | 'SEEING_FUTURE' 
  | 'ALTERING_FUTURE'
  | 'FAVOR_REQUEST' 
  | 'NOPE_WINDOW'
  | 'GAME_OVER';

export interface NopeState {
  actionCard: Card;
  playedByPlayerId: string;
  targetId?: string;
  nopesCount: number;
  nopeHistory: { playerId: string; playerName: string; avatarColor: string }[];
  expiresAt: number;
}

export interface GameLog {
  id: string;
  timestamp: string;
  message: string;
  type: 'action' | 'kitten' | 'defuse' | 'drink' | 'system';
  playerName?: string;
  playerAvatarColor?: string;
  actionVerb?: string;
  cardTitle?: string;
  targetPlayerName?: string;
  targetAvatarColor?: string;
}

export interface GameLobby {
  id: string;
  name: string;
  hostName: string;
  deckName: string;
  maxPlayers: number;
  playerCount: number;
  drinkingMode: boolean;
}

export interface GameState {
  roomId: string;
  roomName: string;
  phase: GamePhase;
  players: Player[];
  currentTurnPlayerId: string;
  isReversed: boolean; // Turn direction (false = clockwise, true = counter-clockwise)
  drawPile: Card[];
  discardPile: Card[];
  logs: GameLog[];
  selectedDeckName: string;
  activeAction: {
    type: CardType;
    playedBy: string;
    targetId?: string;
  } | null;
  defusingState: {
    playerId: string;
    kittenCard: Card;
    expiresAt?: number;
  } | null;
  seeFutureCards: Card[] | null;
  alterFutureCards: Card[] | null;
  favorState: {
    requesterId: string;
    targetId: string;
  } | null;
  nopeState: NopeState | null;
  receivedFavorCard?: {
    receiverId: string;
    card: Card;
    giverName: string;
  } | null;
  truceState?: {
    active: boolean;
    playerUntilId: string;
    playerUntilName: string;
  } | null;
  treasuryDrawState?: {
    playerId: string;
    drawnCard: Card;
    resultMessage: string;
    isInstantEffect: boolean;
  } | null;
  partyModeDrinking: boolean;
  isPaused?: boolean;
  disconnectedPlayerName?: string | null;
  winner: Player | null;
}
