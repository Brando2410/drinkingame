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
  // Bombs — never eliminate, they are pure drink penalties (Black / Red)
  | 'EXPLODING_KITTEN'
  | 'SUPER_EXPLODING_KITTEN'
  // Special Cards (Black / Amber)
  | 'FAVOR'
  | 'KITTEN_TREASURY'
  // Treasury Pool Unique Cards
  | 'KAMPAI'
  | 'NUKE_TOWN'
  | 'TRUCE'
  // Player-authored house rule cards. Every instance carries its own title and
  // description, so the type alone never identifies a specific custom card —
  // `customCardId` does.
  | 'CUSTOM';

export type CardCategory = 'attack' | 'defense' | 'utility' | 'special' | 'custom';

export type CardColorScheme = 'yellow' | 'blue' | 'purple' | 'green' | 'black' | 'red' | 'amber' | 'custom';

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
  /** Set on CUSTOM cards: which entry of the player's custom card library this is. */
  customCardId?: string;
}

/** A house rule card written by the player, stored in their local library. */
export interface CustomCardDefinition {
  id: string;
  title: string;
  description: string;
}

/** A custom card as included in a deck: its definition plus how many copies. */
export interface DeckCustomCardEntry extends CustomCardDefinition {
  count: number;
}

export interface DeckPreset {
  id: string;
  name: string;
  description: string;
  isCustom?: boolean;
  /** Set only on the merged, in-memory view of an edited built-in deck — never persisted. */
  isModifiedDefault?: boolean;
  cardCounts: Partial<Record<CardType, number>>;
  /**
   * Snapshot of the custom cards this deck includes. Denormalised on purpose:
   * a deck keeps working after its source cards are edited or deleted from
   * the library.
   */
  customCards?: DeckCustomCardEntry[];
}

export interface Player {
  id: string;
  name: string;
  avatarColor: string;
  isHost: boolean;
  isReady: boolean;
  isAlive: boolean;
  isBot?: boolean;
  /** Sips accumulated over the match (bombs, attacks, Kampai, ...). */
  drinksTaken: number;
  /** Full glasses downed: Super Bombs during play + the end-of-game shot. */
  shotsTaken: number;
  hand: Card[];
  turnsLeft: number;
}

export type GamePhase =
  | 'LOBBY'
  | 'PLAYING'
  | 'SEEING_FUTURE'
  | 'ALTERING_FUTURE'
  | 'FAVOR_REQUEST'
  | 'GAME_OVER';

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
  /** Cards dealt to each player at the start, chosen by the host in the lobby. */
  handSize: number;
  activeAction: {
    type: CardType;
    playedBy: string;
    targetId?: string;
  } | null;
  /**
   * Set the moment someone draws a Bomb, so every client can play the
   * explosion cutscene for that exact event. `eventId` changes on every draw
   * so a repeated bomb by the same player still re-triggers the video.
   */
  bombDrawState?: {
    eventId: string;
    playerId: string;
    playerName: string;
    isSuper: boolean;
  } | null;
  seeFutureCards: Card[] | null;
  alterFutureCards: Card[] | null;
  favorState: {
    requesterId: string;
    targetId: string;
  } | null;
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
