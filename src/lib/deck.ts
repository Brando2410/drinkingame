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
    'FAVOR', 'NOPE', 'KITTEN_TREASURY'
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
    const hand: Card[] = [createCard('SOBRIETY_DEFUSE')];
    
    for (let c = 0; c < 4; c++) {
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
      drinksTaken: 0
    };
  });

  const remainingActionCards = actionPool.slice(poolIndex);

  const kittenCount = Math.max(1, playerCount - 1);
  const kittenCards: Card[] = [];
  for (let k = 0; k < kittenCount; k++) {
    kittenCards.push(createCard('EXPLODING_KITTEN'));
  }

  const extraDefuseCount = Math.max(2, 6 - playerCount);
  const extraDefuses: Card[] = [];
  for (let d = 0; d < extraDefuseCount; d++) {
    extraDefuses.push(createCard('SOBRIETY_DEFUSE'));
  }

  const finalDrawPile = shuffleArray([
    ...remainingActionCards,
    ...kittenCards,
    ...extraDefuses
  ]);

  return {
    updatedPlayers,
    drawPile: finalDrawPile
  };
}

export function insertCardAtPosition(deck: Card[], card: Card, position: number): Card[] {
  const safePosition = Math.max(0, Math.min(position, deck.length));
  const newDeck = [...deck];
  newDeck.splice(safePosition, 0, card);
  return newDeck;
}
