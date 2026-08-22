import { Card, CardType, Player, DeckPreset } from '../types/game';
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

export function getDeckPresetByNameOrId(deckNameOrId?: string): DeckPreset {
  let customDecks: DeckPreset[] = [];
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('bk_custom_decks');
      if (saved) {
        customDecks = JSON.parse(saved);
      }
    } catch {
      customDecks = [];
    }
  }

  const allDecks = [...DEFAULT_DECK_PRESETS, ...customDecks];

  if (!deckNameOrId) return DEFAULT_DECK_PRESETS[0];

  return (
    allDecks.find(d => d.name === deckNameOrId || d.id === deckNameOrId) ||
    DEFAULT_DECK_PRESETS[0]
  );
}

/** Cards dealt to every player at the start of the match. */
export const STARTING_HAND_SIZE = 5;

export function prepareInitialGame(players: Player[], deckNameOrId?: string): {
  updatedPlayers: Player[];
  drawPile: Card[];
} {
  const playerCount = players.length;
  let actionPool: Card[] = [];

  const selectedPreset = getDeckPresetByNameOrId(deckNameOrId);
  const cardCounts = selectedPreset.cardCounts || {};

  const playableCardTypes: CardType[] = [
    'TARGETED_ATTACK', 'PERSONAL_ATTACK', 'ATTACK',
    'SKIP', 'SUPER_SKIP', 'REVERSE', 'DRAW_FROM_BOTTOM', 'SWAP_TOP_BOTTOM',
    'SEE_FUTURE', 'ALTER_FUTURE', 'SHUFFLE',
    'FAVOR', 'KITTEN_TREASURY'
  ];

  playableCardTypes.forEach(type => {
    const template = CARD_TEMPLATES[type];
    if (!template) return;
    const count = cardCounts[type] !== undefined
      ? cardCounts[type]!
      : template.countInStandardDeck;

    for (let i = 0; i < count; i++) {
      actionPool.push(createCard(type));
    }
  });

  actionPool = shuffleArray(actionPool);

  let poolIndex = 0;
  const updatedPlayers = players.map(player => {
    const hand: Card[] = [];

    for (let c = 0; c < STARTING_HAND_SIZE; c++) {
      if (poolIndex < actionPool.length) {
        hand.push(actionPool[poolIndex]);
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

  const remainingActionCards = actionPool.slice(poolIndex);

  // Bombs no longer knock anyone out, so the deck can afford plenty of them —
  // each one is simply a drink handed to whoever is unlucky enough to draw it.
  const bombCount = playerCount + 2;
  const superBombCount = Math.max(1, Math.ceil(playerCount / 3));

  const bombCards: Card[] = [];
  for (let k = 0; k < bombCount; k++) {
    bombCards.push(createCard('EXPLODING_KITTEN'));
  }
  for (let k = 0; k < superBombCount; k++) {
    bombCards.push(createCard('SUPER_EXPLODING_KITTEN'));
  }

  const finalDrawPile = shuffleArray([
    ...remainingActionCards,
    ...bombCards
  ]);

  return {
    updatedPlayers,
    drawPile: finalDrawPile
  };
}
