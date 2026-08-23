import { Card, CardType, Player, DeckPreset, DeckCustomCardEntry, CustomCardDefinition } from '../types/game';
import { CARD_TEMPLATES, DEFAULT_DECK_PRESETS } from './cardDefinitions';

export function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createCard(type: CardType): Card {
  const template = CARD_TEMPLATES[type];
  return {
    id: `${type}_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`,
    type: template.type,
    title: template.title,
    subtitle: template.subtitle,
    description: template.description,
    ruleText: template.ruleText,
    category: template.category,
    colorScheme: template.colorScheme,
  };
}

/** Build a playable card from a player-authored definition. */
export function createCustomCard(definition: CustomCardDefinition): Card {
  const template = CARD_TEMPLATES.CUSTOM;
  return {
    id: `CUSTOM_${definition.id}_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`,
    type: 'CUSTOM',
    customCardId: definition.id,
    title: definition.title || template.title,
    subtitle: template.subtitle,
    description: definition.description || template.description,
    ruleText: definition.description || template.ruleText,
    category: template.category,
    colorScheme: template.colorScheme,
  };
}

/** Bombs are drawn, never dealt or played — they are handled apart everywhere. */
export const BOMB_CARD_TYPES: CardType[] = ['EXPLODING_KITTEN', 'SUPER_EXPLODING_KITTEN'];

/** The standard types a deck is built from, in deck-builder display order. */
export const BUILDABLE_CARD_TYPES: CardType[] = [
  'TARGETED_ATTACK', 'PERSONAL_ATTACK', 'ATTACK',
  'SKIP', 'SUPER_SKIP', 'REVERSE', 'DRAW_FROM_BOTTOM', 'SWAP_TOP_BOTTOM',
  'SEE_FUTURE', 'ALTER_FUTURE', 'SHUFFLE',
  'FAVOR', 'KITTEN_TREASURY'
];

const CUSTOM_DECKS_KEY = 'bk_custom_decks';
const DECK_OVERRIDES_KEY = 'bk_deck_overrides';

/** Decks the player built from scratch — fully theirs, own id, own lifecycle. */
export function loadCustomDeckList(): DeckPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved = localStorage.getItem(CUSTOM_DECKS_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function saveCustomDeckList(decks: DeckPreset[]): void {
  try {
    localStorage.setItem(CUSTOM_DECKS_KEY, JSON.stringify(decks));
  } catch (e) {
    console.error('Failed to save custom decks', e);
  }
}

/**
 * Edits to a *built-in* deck (Standard/Party/Chaos). Stored separately from
 * custom decks, keyed by the built-in deck's own id, so editing "Standard
 * Kitten Deck" tunes that same deck in place rather than forking a copy of
 * it — the dropdown still shows exactly the original three deck slots.
 */
export function loadDeckOverrides(): Record<string, DeckPreset> {
  if (typeof window === 'undefined') return {};
  try {
    const saved = localStorage.getItem(DECK_OVERRIDES_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

export function saveDeckOverrides(overrides: Record<string, DeckPreset>): void {
  try {
    localStorage.setItem(DECK_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch (e) {
    console.error('Failed to save deck overrides', e);
  }
}

export function isBuiltInDeckId(deckId: string): boolean {
  return DEFAULT_DECK_PRESETS.some(d => d.id === deckId);
}

/**
 * The full deck list as the rest of the app should see it: built-in decks
 * with any saved edits applied on top, followed by the player's own custom
 * decks. This is the single source of truth — the lobby dropdown, the deck
 * collection browser, and match start (via getDeckPresetByNameOrId) all read
 * through this so an edited deck behaves identically everywhere.
 */
export function getEffectiveDeckPresets(): DeckPreset[] {
  const overrides = loadDeckOverrides();
  const effectiveDefaults = DEFAULT_DECK_PRESETS.map(d => {
    const override = overrides[d.id];
    return override ? { ...override, id: d.id, isModifiedDefault: true } : d;
  });
  return [...effectiveDefaults, ...loadCustomDeckList()];
}

export function getDeckPresetByNameOrId(deckNameOrId?: string): DeckPreset {
  const allDecks = getEffectiveDeckPresets();
  if (!deckNameOrId) return allDecks[0];

  return (
    allDecks.find(d => d.name === deckNameOrId || d.id === deckNameOrId) ||
    allDecks[0]
  );
}

function countOf(deck: DeckPreset, type: CardType): number {
  const explicit = deck.cardCounts?.[type];
  if (explicit !== undefined) return Math.max(0, explicit);
  // A deck saved before a card existed simply inherits that card's default.
  return CARD_TEMPLATES[type]?.countInStandardDeck ?? 0;
}

export function getDeckCustomCards(deck: DeckPreset): DeckCustomCardEntry[] {
  return (deck.customCards || []).filter(c => c && c.count > 0);
}

/** Card totals for a deck, split by the roles they play during a match. */
export function getDeckTotals(deck: DeckPreset): {
  playable: number;
  bombs: number;
  custom: number;
  total: number;
} {
  const playable = BUILDABLE_CARD_TYPES.reduce((sum, type) => sum + countOf(deck, type), 0);
  const bombs = BOMB_CARD_TYPES.reduce((sum, type) => sum + countOf(deck, type), 0);
  const custom = getDeckCustomCards(deck).reduce((sum, c) => sum + c.count, 0);

  return { playable, bombs, custom, total: playable + bombs + custom };
}

export const DEFAULT_HAND_SIZE = 5;
export const MIN_HAND_SIZE = 1;

/**
 * Ceiling for the starting hand: the deck's cards divided by the number of
 * players, so the table is never dealt more than the deck holds. Bombs are
 * excluded from the division because they are never dealt — counting them
 * would promise a hand size the deal could not actually honour.
 */
export function getMaxHandSize(deck: DeckPreset, playerCount: number): number {
  const { playable, custom } = getDeckTotals(deck);
  const players = Math.max(1, playerCount);
  return Math.max(MIN_HAND_SIZE, Math.floor((playable + custom) / players));
}

export function clampHandSize(deck: DeckPreset, playerCount: number, handSize: number): number {
  const max = getMaxHandSize(deck, playerCount);
  if (!Number.isFinite(handSize)) return Math.min(DEFAULT_HAND_SIZE, max);
  return Math.min(max, Math.max(MIN_HAND_SIZE, Math.round(handSize)));
}

export function prepareInitialGame(
  players: Player[],
  deckNameOrId?: string,
  handSize: number = DEFAULT_HAND_SIZE
): {
  updatedPlayers: Player[];
  drawPile: Card[];
} {
  const playerCount = players.length;
  const selectedPreset = getDeckPresetByNameOrId(deckNameOrId);

  // Everything that can legitimately sit in a hand: standard cards plus the
  // deck's own custom cards. Bombs are deliberately excluded — they only ever
  // reach a player by being drawn.
  let dealablePool: Card[] = [];

  BUILDABLE_CARD_TYPES.forEach(type => {
    const count = countOf(selectedPreset, type);
    for (let i = 0; i < count; i++) {
      dealablePool.push(createCard(type));
    }
  });

  getDeckCustomCards(selectedPreset).forEach(entry => {
    for (let i = 0; i < entry.count; i++) {
      dealablePool.push(createCustomCard(entry));
    }
  });

  dealablePool = shuffleArray(dealablePool);

  // Honour the host's choice, but never deal past what the deck can support.
  const requested = clampHandSize(selectedPreset, playerCount, handSize);
  const cardsPerPlayer = Math.max(0, Math.min(requested, Math.floor(dealablePool.length / Math.max(1, playerCount))));

  let poolIndex = 0;
  const updatedPlayers = players.map(player => {
    const hand: Card[] = [];

    for (let c = 0; c < cardsPerPlayer; c++) {
      if (poolIndex < dealablePool.length) {
        hand.push(dealablePool[poolIndex]);
        poolIndex++;
      }
    }

    return {
      ...player,
      hand: shuffleArray(hand),
      isAlive: true,
      turnsLeft: 1,
      drinksTaken: 0,
      shotsTaken: 0
    };
  });

  const remainingCards = dealablePool.slice(poolIndex);

  const bombCards: Card[] = [];
  BOMB_CARD_TYPES.forEach(type => {
    const count = countOf(selectedPreset, type);
    for (let i = 0; i < count; i++) {
      bombCards.push(createCard(type));
    }
  });

  const finalDrawPile = shuffleArray([
    ...remainingCards,
    ...bombCards
  ]);

  return {
    updatedPlayers,
    drawPile: finalDrawPile
  };
}
