import { CardType, CardCategory, CardColorScheme, DeckPreset } from '../types/game';

export interface CardTemplate {
  type: CardType;
  title: string;
  subtitle: string;
  description: string;
  ruleText: string;
  category: CardCategory;
  colorScheme: CardColorScheme;
  countInStandardDeck: number;
}

export const CARD_TEMPLATES: Record<CardType, CardTemplate> = {
  // --- ATTACK CARDS (YELLOW) ---
  TARGETED_ATTACK: {
    type: 'TARGETED_ATTACK',
    title: 'Targeted Attack',
    subtitle: 'DIRECT STRIKE',
    description: 'Force any player to take 3 turns and skip your turn.',
    ruleText: 'TARGET PLAYER TAKES 3 TURNS & YOU SKIP YOUR TURN',
    category: 'attack',
    colorScheme: 'yellow',
    countInStandardDeck: 3,
  },
  PERSONAL_ATTACK: {
    type: 'PERSONAL_ATTACK',
    title: 'Personal Attack',
    subtitle: 'SELF MULTIPLIER',
    description: 'Take 4 extra turns after this one.',
    ruleText: 'TAKE 4 EXTRA TURNS AFTER THIS ONE',
    category: 'attack',
    colorScheme: 'yellow',
    countInStandardDeck: 3,
  },
  ATTACK: {
    type: 'ATTACK',
    title: 'Attack',
    subtitle: 'UNLEASH STRIKE',
    description: 'Skip your turn and force next player to take 3 turns.',
    ruleText: 'SKIP YOUR TURN & NEXT PLAYER TAKES 3 TURNS',
    category: 'attack',
    colorScheme: 'yellow',
    countInStandardDeck: 4,
  },

  // --- DEFENSE CARDS (BLUE) ---
  SKIP: {
    type: 'SKIP',
    title: 'Skip',
    subtitle: 'DODGE TURN',
    description: 'End 1 of your turns without drawing a card.',
    ruleText: 'SKIP 1 TURN WITHOUT DRAWING',
    category: 'defense',
    colorScheme: 'blue',
    countInStandardDeck: 6,
  },
  SUPER_SKIP: {
    type: 'SUPER_SKIP',
    title: 'Super Skip',
    subtitle: 'TOTAL EVASION',
    description: 'Skip all remaining turns without drawing.',
    ruleText: 'SKIP ALL REMAINING TURNS',
    category: 'defense',
    colorScheme: 'blue',
    countInStandardDeck: 3,
  },
  REVERSE: {
    type: 'REVERSE',
    title: 'Reverse',
    subtitle: 'FLIP DIRECTION',
    description: 'Skip your turn and reverse play direction.',
    ruleText: 'SKIP TURN & REVERSE PLAY DIRECTION',
    category: 'defense',
    colorScheme: 'blue',
    countInStandardDeck: 5,
  },
  DRAW_FROM_BOTTOM: {
    type: 'DRAW_FROM_BOTTOM',
    title: 'Draw From Bottom',
    subtitle: 'SNEAK DRAW',
    description: 'Draw bottom card of the pile and end your turn.',
    ruleText: 'DRAW BOTTOM CARD & END YOUR TURN',
    category: 'defense',
    colorScheme: 'blue',
    countInStandardDeck: 5,
  },
  SWAP_TOP_BOTTOM: {
    type: 'SWAP_TOP_BOTTOM',
    title: 'Swap Top & Bottom',
    subtitle: 'DECK SWAP',
    description: 'Swap the top card with the bottom card.',
    ruleText: 'SWAP TOP & BOTTOM CARDS OF THE PILE',
    category: 'defense',
    colorScheme: 'blue',
    countInStandardDeck: 3,
  },

  // --- UTILITY CARDS (PURPLE) ---
  SEE_FUTURE: {
    type: 'SEE_FUTURE',
    title: 'See The Future',
    subtitle: 'PEEK DESTINY',
    description: 'Privately view top 3 cards of the deck.',
    ruleText: 'PRIVATELY VIEW TOP 3 CARDS OF THE DECK',
    category: 'utility',
    colorScheme: 'purple',
    countInStandardDeck: 5,
  },
  ALTER_FUTURE: {
    type: 'ALTER_FUTURE',
    title: 'Alter The Future',
    subtitle: 'REWRITE DESTINY',
    description: 'View and rearrange top 3 cards of the deck.',
    ruleText: 'VIEW & REORDER TOP 3 CARDS OF THE DECK',
    category: 'utility',
    colorScheme: 'purple',
    countInStandardDeck: 4,
  },
  SHUFFLE: {
    type: 'SHUFFLE',
    title: 'Shuffle',
    subtitle: 'CHAOS REORDER',
    description: 'Randomly shuffle the entire draw pile.',
    ruleText: 'SHUFFLE THE ENTIRE DRAW PILE',
    category: 'utility',
    colorScheme: 'purple',
    countInStandardDeck: 4,
  },

  // --- BOMBS (BLACK / RED) ---
  // Drawn, never held: they cost a drink and go straight to the discard pile.
  // How many end up in the deck is entirely up to the deck's own counts.
  EXPLODING_KITTEN: {
    type: 'EXPLODING_KITTEN',
    title: 'Bomb',
    subtitle: 'KA-BOOM!',
    description: 'Whoever draws it takes 3 sips. Nobody is eliminated.',
    ruleText: 'DRAW IT AND DRINK 3 SIPS',
    category: 'special',
    colorScheme: 'black',
    countInStandardDeck: 6,
  },
  SUPER_EXPLODING_KITTEN: {
    type: 'SUPER_EXPLODING_KITTEN',
    title: 'Super Bomb',
    subtitle: 'TOTAL MELTDOWN',
    description: 'Whoever draws it downs the whole glass. Shot!',
    ruleText: 'DRAW IT AND SHOT YOUR ENTIRE GLASS',
    category: 'special',
    colorScheme: 'red',
    countInStandardDeck: 2,
  },

  // --- PLAYER-AUTHORED CARDS ---
  // A placeholder template only: each real custom card carries its own title
  // and description, taken from the deck's snapshot of the player's library.
  CUSTOM: {
    type: 'CUSTOM',
    title: 'Custom Card',
    subtitle: 'HOUSE RULE',
    description: 'A house rule written by the players. Read it out and do what it says.',
    ruleText: 'PLAYER-WRITTEN HOUSE RULE',
    category: 'custom',
    colorScheme: 'custom',
    countInStandardDeck: 0,
  },

  // --- SPECIAL CARDS (BLACK / AMBER) ---
  FAVOR: {
    type: 'FAVOR',
    title: 'Favor',
    subtitle: 'DEMAND CARD',
    description: 'Force a player to give you 1 card of their choice.',
    ruleText: 'TARGET PLAYER GIVES YOU 1 CARD OF THEIR CHOICE',
    category: 'special',
    colorScheme: 'black',
    countInStandardDeck: 4,
  },
  KITTEN_TREASURY: {
    type: 'KITTEN_TREASURY',
    title: 'Kitten Treasury',
    subtitle: 'TREASURE CHEST',
    description: 'Pick at random a card from a special pool of unique and normal cards!',
    ruleText: 'DRAW A RANDOM CARD FROM SPECIAL TREASURY POOL',
    category: 'special',
    colorScheme: 'amber',
    countInStandardDeck: 3,
  },
  KAMPAI: {
    type: 'KAMPAI',
    title: 'Kampai!',
    subtitle: 'CHEERS EVERYONE',
    description: 'Everyone discards a card and drinks 1 sip — except you.',
    ruleText: 'ALL DISCARD 1 CARD; EVERYONE BUT YOU DRINKS 1 SIP',
    category: 'special',
    colorScheme: 'amber',
    countInStandardDeck: 0,
  },
  NUKE_TOWN: {
    type: 'NUKE_TOWN',
    title: 'Nuke Town',
    subtitle: 'BOMB TAKEOVER',
    description: 'Move all Bombs to the top of the draw pile and skip your turn.',
    ruleText: 'MOVE ALL BOMBS TO TOP OF DECK & SKIP TURN',
    category: 'special',
    colorScheme: 'black',
    countInStandardDeck: 0,
  },
  TRUCE: {
    type: 'TRUCE',
    title: 'Truce',
    subtitle: 'PEACE PACT',
    description: 'Players cannot play Attack cards until your next turn.',
    ruleText: 'DISABLE ALL ATTACK CARDS UNTIL YOUR NEXT TURN',
    category: 'special',
    colorScheme: 'blue',
    countInStandardDeck: 0,
  },
};

export const DEFAULT_DECK_PRESETS: DeckPreset[] = [
  {
    id: 'standard',
    name: 'Standard Kitten Deck',
    description: 'Balanced classic deck with Attacks, Defenses, Utilities & Special cards.',
    cardCounts: {
      TARGETED_ATTACK: 3,
      PERSONAL_ATTACK: 3,
      ATTACK: 4,
      SKIP: 6,
      SUPER_SKIP: 3,
      REVERSE: 5,
      DRAW_FROM_BOTTOM: 5,
      SWAP_TOP_BOTTOM: 3,
      SEE_FUTURE: 5,
      ALTER_FUTURE: 4,
      SHUFFLE: 4,
      FAVOR: 4,
      KITTEN_TREASURY: 3,
      EXPLODING_KITTEN: 6,
      SUPER_EXPLODING_KITTEN: 2,
    }
  },
  {
    id: 'party',
    name: 'Party Drinking Deck',
    description: 'High intensity deck packed with Attacks, Personal Attacks & Alter Futures.',
    cardCounts: {
      TARGETED_ATTACK: 5,
      PERSONAL_ATTACK: 5,
      ATTACK: 6,
      SKIP: 5,
      SUPER_SKIP: 4,
      REVERSE: 6,
      DRAW_FROM_BOTTOM: 5,
      SWAP_TOP_BOTTOM: 4,
      SEE_FUTURE: 3,
      ALTER_FUTURE: 5,
      SHUFFLE: 3,
      FAVOR: 5,
      KITTEN_TREASURY: 4,
      EXPLODING_KITTEN: 8,
      SUPER_EXPLODING_KITTEN: 3,
    }
  },
  {
    id: 'chaos',
    name: 'Chaos Deck',
    description: 'Extreme deck with maximum Shuffles, Reverses & Swap Top & Bottom.',
    cardCounts: {
      TARGETED_ATTACK: 4,
      PERSONAL_ATTACK: 4,
      ATTACK: 4,
      SKIP: 6,
      SUPER_SKIP: 5,
      REVERSE: 6,
      DRAW_FROM_BOTTOM: 6,
      SWAP_TOP_BOTTOM: 6,
      SEE_FUTURE: 4,
      ALTER_FUTURE: 6,
      SHUFFLE: 6,
      FAVOR: 4,
      KITTEN_TREASURY: 5,
      EXPLODING_KITTEN: 8,
      SUPER_EXPLODING_KITTEN: 4,
    }
  }
];
