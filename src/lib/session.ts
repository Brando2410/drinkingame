import { Player, GameState } from '../types/game';

const SESSION_KEY = 'bk_active_session';

export interface ActiveSession {
  roomId: string;
  roomName: string;
  player: Player;
  gameState: GameState;
}

export function saveActiveSession(gameState: GameState, player: Player): void {
  try {
    const session: ActiveSession = {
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
    return saved ? JSON.parse(saved) : null;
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
