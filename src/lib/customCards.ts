import { CustomCardDefinition } from '../types/game';

const CUSTOM_CARDS_KEY = 'bk_custom_cards';

export const CUSTOM_CARD_TITLE_MAX = 24;
export const CUSTOM_CARD_DESCRIPTION_MAX = 140;

/**
 * The player's personal library of house rule cards. It lives only on this
 * device — decks take a snapshot of the cards they use, so a match still works
 * for everyone else even though only the host owns the library.
 */
export function loadCustomCards(): CustomCardDefinition[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved = localStorage.getItem(CUSTOM_CARDS_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is CustomCardDefinition =>
        !!c && typeof c.id === 'string' && typeof c.title === 'string' && typeof c.description === 'string'
    );
  } catch {
    return [];
  }
}

export function saveCustomCards(cards: CustomCardDefinition[]): void {
  try {
    localStorage.setItem(CUSTOM_CARDS_KEY, JSON.stringify(cards));
  } catch (e) {
    console.error('Failed to save custom cards', e);
  }
}

export function createCustomCardDefinition(title: string, description: string): CustomCardDefinition {
  return {
    id: `custom_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    title: title.trim().slice(0, CUSTOM_CARD_TITLE_MAX),
    description: description.trim().slice(0, CUSTOM_CARD_DESCRIPTION_MAX)
  };
}
