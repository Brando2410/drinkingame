import { Player, GameState } from '../types/game';

const SESSION_KEY = 'bk_active_session';

/**
 * Bump whenever the rules change the shape of a saved GameState. A session
 * stored under an older version is dropped instead of being restored into an
 * engine that no longer understands it (bombs/defuses/nopes reshuffle, 2;
 * deck-driven bombs, custom cards and hand size, 3).
 */
const RULES_VERSION = 3;

export interface ActiveSession {
  roomId: string;
  roomName: string;
  player: Player;
  gameState: GameState;
}

interface StoredSession extends ActiveSession {
  rulesVersion?: number;
}

export function saveActiveSession(gameState: GameState, player: Player): void {
  try {
    const session: StoredSession = {
      rulesVersion: RULES_VERSION,
      roomId: gameState.roomId,
      roomName: gameState.roomName,
      player,
      gameState
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (e) {
    console.error('Failed to save session', e);
  }
}

export function loadActiveSession(): ActiveSession | null {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (!saved) return null;

    const parsed = JSON.parse(saved) as StoredSession;
    if (parsed.rulesVersion !== RULES_VERSION) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function clearActiveSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch (e) {
    console.error('Failed to clear session', e);
  }
}
