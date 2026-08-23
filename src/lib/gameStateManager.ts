import { GameState, Player, Card, CardType, GameLog } from '../types/game';
import {
  prepareInitialGame,
  shuffleArray,
  createCard,
  clampHandSize,
  getDeckPresetByNameOrId,
  DEFAULT_HAND_SIZE
} from './deck';

/** Sips owed by whoever draws a regular Bomb. A Super Bomb costs a full shot. */
export const BOMB_SIPS = 3;

export function isBombCard(card: Card): boolean {
  return card.type === 'EXPLODING_KITTEN' || card.type === 'SUPER_EXPLODING_KITTEN';
}

export function createInitialState(
  roomId: string,
  hostPlayer: Player,
  roomName: string = 'Kitten Lobby',
  deckName: string = 'Standard Kitten Deck'
): GameState {
  return {
    roomId,
    roomName,
    phase: 'LOBBY',
    players: [hostPlayer],
    currentTurnPlayerId: hostPlayer.id,
    isReversed: false,
    drawPile: [],
    discardPile: [],
    logs: [
      createLog(`Lobby created by ${hostPlayer.name}.`, 'system')
    ],
    selectedDeckName: deckName,
    handSize: DEFAULT_HAND_SIZE,
    activeAction: null,
    bombDrawState: null,
    seeFutureCards: null,
    alterFutureCards: null,
    favorState: null,
    partyModeDrinking: true,
    winner: null
  };
}

export function createLog(
  message: string,
  type: GameLog['type'],
  details?: {
    playerName?: string;
    playerAvatarColor?: string;
    actionVerb?: string;
    cardTitle?: string;
    targetPlayerName?: string;
    targetAvatarColor?: string;
  }
): GameLog {
  return {
    id: `log_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`,
    timestamp: '',
    message,
    type,
    ...details
  };
}

/**
 * Keep the starting hand within what the deck can supply. The ceiling moves
 * whenever the roster or the selected deck changes, so re-apply it there.
 */
function reclampHandSize(state: GameState): GameState {
  if (state.phase !== 'LOBBY') return state;
  const deck = getDeckPresetByNameOrId(state.selectedDeckName);
  const clamped = clampHandSize(deck, state.players.length, state.handSize ?? DEFAULT_HAND_SIZE);
  if (clamped === state.handSize) return state;
  return { ...state, handSize: clamped };
}

export function setSelectedDeck(state: GameState, deckName: string): GameState {
  if (state.phase !== 'LOBBY') return state;
  return reclampHandSize({ ...state, selectedDeckName: deckName });
}

export function addPlayerToLobby(state: GameState, newPlayer: Player): GameState {
  if (state.phase !== 'LOBBY') return state;
  if (state.players.some(p => p.id === newPlayer.id)) return state;

  const updatedPlayers = [...state.players, newPlayer];
  return reclampHandSize({
    ...state,
    players: updatedPlayers,
    logs: [createLog(`${newPlayer.name} joined the room.`, 'system'), ...state.logs]
  });
}

export function removePlayerFromLobby(state: GameState, targetId: string): GameState {
  if (state.phase !== 'LOBBY') return state;
  const targetPlayer = state.players.find(p => p.id === targetId);
  if (!targetPlayer || targetPlayer.isHost) return state;

  const updatedPlayers = state.players.filter(p => p.id !== targetId);
  return reclampHandSize({
    ...state,
    players: updatedPlayers,
    logs: [createLog(`${targetPlayer.name} left the room.`, 'system'), ...state.logs]
  });
}

export function addBotToLobby(state: GameState): GameState {
  if (state.phase !== 'LOBBY') return state;

  const botCount = state.players.filter(p => p.isBot).length + 1;
  const botColors = ['cyan', 'emerald', 'purple', 'rose', 'amber', 'blue'];
  const botColor = botColors[botCount % botColors.length];

  const botPlayer: Player = {
    id: `bot_${Math.random().toString(36).substring(2, 9)}`,
    name: `Bot ${botCount}`,
    avatarColor: botColor,
    isHost: false,
    isReady: true,
    isAlive: true,
    isBot: true,
    drinksTaken: 0,
    shotsTaken: 0,
    hand: [],
    turnsLeft: 1
  };

  return reclampHandSize({
    ...state,
    players: [...state.players, botPlayer],
    logs: [createLog(`Bot ${botCount} added.`, 'system'), ...state.logs]
  });
}

export function togglePlayerReady(state: GameState, playerId: string): GameState {
  if (state.phase !== 'LOBBY') return state;

  const updatedPlayers = state.players.map(p =>
    p.id === playerId ? { ...p, isReady: !p.isReady } : p
  );

  return {
    ...state,
    players: updatedPlayers
  };
}

/**
 * Host-only lobby setting: how many cards each player starts with. Clamped
 * against the selected deck so the table can never be dealt more cards than
 * the deck holds.
 */
export function setHandSize(state: GameState, handSize: number): GameState {
  if (state.phase !== 'LOBBY') return state;
  const deck = getDeckPresetByNameOrId(state.selectedDeckName);
  const clamped = clampHandSize(deck, state.players.length, handSize);
  if (clamped === state.handSize) return state;
  return { ...state, handSize: clamped };
}

export function startGameEngine(state: GameState): GameState {
  if (state.players.length < 2) return state;

  const { updatedPlayers, drawPile } = prepareInitialGame(
    state.players,
    state.selectedDeckName,
    state.handSize ?? DEFAULT_HAND_SIZE
  );

  return {
    ...state,
    phase: 'PLAYING',
    players: updatedPlayers,
    currentTurnPlayerId: updatedPlayers[0].id,
    isReversed: false,
    drawPile,
    discardPile: [],
    bombDrawState: null,
    winner: null,
    logs: [
      createLog(`Game started with ${state.selectedDeckName || 'Standard Kitten Deck'}! Cards dealt to all players.`, 'system'),
      createLog(`Turn: ${updatedPlayers[0].name}`, 'action'),
      ...state.logs
    ]
  };
}

/**
 * Whether a card can actually do something right now. Beyond the obvious
 * (bombs are never held, Truce blocks attacks) this also rules out cards whose
 * effect needs a deck that no longer has enough cards — which matters a lot
 * now, because a player left with only unusable cards is forced to draw and
 * is therefore knocked out.
 */
export function isCardUsable(state: GameState, player: Player, card: Card): boolean {
  if (isBombCard(card)) return false;

  if (
    state.truceState?.active &&
    (card.type === 'ATTACK' || card.type === 'TARGETED_ATTACK' || card.type === 'PERSONAL_ATTACK')
  ) {
    return false;
  }

  const deckSize = state.drawPile.length;

  switch (card.type) {
    case 'DRAW_FROM_BOTTOM':
    case 'SEE_FUTURE':
    case 'ALTER_FUTURE':
    case 'NUKE_TOWN':
      return deckSize >= 1;
    case 'SWAP_TOP_BOTTOM':
    case 'SHUFFLE':
      return deckSize >= 2;
    case 'FAVOR':
      return state.players.some(p => p.id !== player.id && p.isAlive && p.hand.length > 0);
    default:
      return true;
  }
}

export function hasUsableCard(state: GameState, player: Player): boolean {
  return player.hand.some(card => isCardUsable(state, player, card));
}

/**
 * End the match: the last player standing wins, everyone else downs a glass.
 */
function finishGame(state: GameState, winner: Player | null): GameState {
  const playersWithFinalShot = state.players.map(p =>
    winner && p.id === winner.id ? p : { ...p, shotsTaken: p.shotsTaken + 1 }
  );

  const finalWinner = winner
    ? playersWithFinalShot.find(p => p.id === winner.id) || winner
    : null;

  return {
    ...state,
    phase: 'GAME_OVER',
    players: playersWithFinalShot,
    seeFutureCards: null,
    alterFutureCards: null,
    favorState: null,
    receivedFavorCard: null,
    treasuryDrawState: null,
    winner: finalWinner,
    logs: [
      createLog(
        finalWinner
          ? `${finalWinner.name} survived the longest and wins! Everyone else shots their glass.`
          : 'Game over.',
        'system'
      ),
      ...state.logs
    ]
  };
}

/**
 * Knock a player out. Only ever happens once the draw pile is empty and the
 * player has no card left that would let them avoid drawing.
 */
function eliminatePlayer(state: GameState, playerId: string): GameState {
  const player = state.players.find(p => p.id === playerId);
  if (!player || !player.isAlive) return state;

  const updatedPlayers = state.players.map(p =>
    p.id === playerId ? { ...p, isAlive: false, hand: [] } : p
  );

  const withElimination: GameState = {
    ...state,
    players: updatedPlayers,
    discardPile: [...player.hand, ...state.discardPile],
    logs: [
      createLog(`The deck is empty and ${player.name} had nothing left to play — eliminated!`, 'drink'),
      ...state.logs
    ]
  };

  const alivePlayers = updatedPlayers.filter(p => p.isAlive);
  if (alivePlayers.length <= 1) {
    return finishGame(withElimination, alivePlayers[0] || null);
  }

  return withElimination;
}

/**
 * Apply a drawn Bomb: nobody is eliminated any more, the card simply costs a
 * drink and is discarded. `bombDrawState` is what makes every client play the
 * explosion cutscene naming the player who has to drink.
 */
function applyBombDraw(
  state: GameState,
  player: Player,
  bombCard: Card,
  remainingDrawPile: Card[]
): GameState {
  const isSuper = bombCard.type === 'SUPER_EXPLODING_KITTEN';

  const stampedBomb: Card = {
    ...bombCard,
    playedByPlayerName: player.name,
    playedByAvatarColor: player.avatarColor,
    customLogText: isSuper ? 'super_bomb' : 'bomb'
  };

  const turnsLeft = player.turnsLeft - 1;

  const nextState: GameState = {
    ...state,
    drawPile: remainingDrawPile,
    discardPile: [stampedBomb, ...state.discardPile],
    bombDrawState: {
      eventId: `bomb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      playerId: player.id,
      playerName: player.name,
      isSuper
    },
    players: state.players.map(p =>
      p.id === player.id
        ? {
            ...p,
            turnsLeft: Math.max(0, turnsLeft),
            drinksTaken: isSuper ? p.drinksTaken : p.drinksTaken + BOMB_SIPS,
            shotsTaken: isSuper ? p.shotsTaken + 1 : p.shotsTaken
          }
        : p
    ),
    logs: [
      createLog(
        isSuper
          ? `${player.name} drew a SUPER BOMB and shots the whole glass!`
          : `${player.name} drew a Bomb and drinks ${BOMB_SIPS} sips!`,
        'drink'
      ),
      ...state.logs
    ]
  };

  if (turnsLeft <= 0) {
    return advanceTurn(nextState);
  }

  return nextState;
}

export function resolveCardEffect(
  state: GameState,
  playerId: string,
  card: Card,
  targetId?: string
): GameState {
  const player = state.players.find(p => p.id === playerId);
  if (!player) return state;

  switch (card.type) {
    // --- ATTACK CARDS (Yellow) ---
    case 'TARGETED_ATTACK': {
      if (!targetId) return state;
      const targetPlayer = state.players.find(p => p.id === targetId && p.isAlive);
      if (!targetPlayer) return state;

      const isSelfTarget = playerId === targetId;
      const FORCED_TURNS = 3;

      return {
        ...state,
        currentTurnPlayerId: targetId,
        players: state.players.map(p => {
          if (p.id === playerId && !isSelfTarget) {
            return { ...p, turnsLeft: 0 };
          }
          if (p.id === targetId) {
            // Self-target: the player is already mid-turn, so their real
            // remaining turnsLeft rolls into the new total. Otherwise the
            // target isn't currently active — their turnsLeft is just the
            // unused idle baseline (always 1) and must be replaced outright,
            // never added to, or they'd end up doing one turn more than the
            // card says (1 leftover baseline + N forced = N+1, not N).
            return {
              ...p,
              turnsLeft: (isSelfTarget ? Math.max(0, p.turnsLeft - 1) : 0) + FORCED_TURNS,
              drinksTaken: p.drinksTaken + 1
            };
          }
          return p;
        }),
        logs: [
          createLog(`${player.name} launched Targeted Attack on ${targetPlayer.name} (${FORCED_TURNS} turns + 1 Drink)!`, 'drink'),
          ...state.logs
        ]
      };
    }

    case 'PERSONAL_ATTACK': {
      return {
        ...state,
        players: state.players.map(p => {
          if (p.id === playerId) return {
            ...p,
            turnsLeft: p.turnsLeft + 4,
            drinksTaken: p.drinksTaken + 1
          };
          return p;
        }),
        logs: [
          createLog(`${player.name} played Personal Attack (+4 turns to self & 1 Drink)!`, 'drink'),
          ...state.logs
        ]
      };
    }

    case 'ATTACK': {
      const nextPlayerId = getNextAlivePlayerId(state, playerId);
      const nextPlayer = state.players.find(p => p.id === nextPlayerId);
      const FORCED_TURNS = 3;
      // Carry forward any turns the attacker still owed themselves (e.g. they
      // were mid chain-attack) — but the next player isn't currently active,
      // so their own turnsLeft is just the unused idle baseline and must be
      // replaced outright, never added to (see TARGETED_ATTACK above).
      const carriedOverTurns = player.turnsLeft > 1 ? player.turnsLeft : 0;
      const forcedTurns = carriedOverTurns + FORCED_TURNS;

      return {
        ...state,
        currentTurnPlayerId: nextPlayerId,
        players: state.players.map(p => {
          if (p.id === playerId) return { ...p, turnsLeft: 0 };
          if (p.id === nextPlayerId) return {
            ...p,
            turnsLeft: forcedTurns,
            drinksTaken: p.drinksTaken + 1
          };
          return p;
        }),
        logs: [
          createLog(`${player.name} attacked ${nextPlayer?.name} (${forcedTurns} turns + 1 Drink forced)!`, 'drink'),
          ...state.logs
        ]
      };
    }

    // --- DEFENSE CARDS (Blue) ---
    case 'SKIP': {
      const turnsRemaining = player.turnsLeft - 1;
      const logs = [createLog(`${player.name} played Skip.`, 'action'), ...state.logs];

      if (turnsRemaining <= 0) {
        return advanceTurn({
          ...state,
          logs,
          players: state.players.map(p => p.id === playerId ? { ...p, turnsLeft: 0 } : p)
        });
      } else {
        return {
          ...state,
          logs,
          players: state.players.map(p => p.id === playerId ? { ...p, turnsLeft: turnsRemaining } : p)
        };
      }
    }

    case 'SUPER_SKIP': {
      const logs = [createLog(`${player.name} played Super Skip (all turns skipped)!`, 'action'), ...state.logs];
      return advanceTurn({
        ...state,
        logs,
        players: state.players.map(p => p.id === playerId ? { ...p, turnsLeft: 0 } : p)
      });
    }

    case 'REVERSE': {
      const newReversed = !state.isReversed;
      const turnsRemaining = player.turnsLeft - 1;
      const logs = [
        createLog(`${player.name} played Reverse (direction ${newReversed ? 'Counter-Clockwise' : 'Clockwise'})!`, 'action'),
        ...state.logs
      ];

      const stateWithReversed = { ...state, logs, isReversed: newReversed };

      if (turnsRemaining <= 0) {
        return advanceTurn({
          ...stateWithReversed,
          players: stateWithReversed.players.map(p => p.id === playerId ? { ...p, turnsLeft: 0 } : p)
        });
      } else {
        return {
          ...stateWithReversed,
          players: stateWithReversed.players.map(p => p.id === playerId ? { ...p, turnsLeft: turnsRemaining } : p)
        };
      }
    }

    case 'DRAW_FROM_BOTTOM': {
      if (state.drawPile.length === 0) return state;

      const bottomIndex = state.drawPile.length - 1;
      const drawnCard = state.drawPile[bottomIndex];
      const remainingDrawPile = state.drawPile.slice(0, bottomIndex);

      if (isBombCard(drawnCard)) {
        return applyBombDraw(state, player, drawnCard, remainingDrawPile);
      }

      // Safe card drawn from bottom
      const updatedHand = [...player.hand, drawnCard];
      const updatedTurnsLeft = player.turnsLeft - 1;

      const updatedState: GameState = {
        ...state,
        drawPile: remainingDrawPile,
        players: state.players.map(p =>
          p.id === playerId ? { ...p, hand: updatedHand, turnsLeft: Math.max(0, updatedTurnsLeft) } : p
        ),
        logs: [
          createLog(`${player.name} drew a card from the bottom of the pile.`, 'action'),
          ...state.logs
        ]
      };

      if (updatedTurnsLeft <= 0) {
        return advanceTurn(updatedState);
      }

      return updatedState;
    }

    case 'SWAP_TOP_BOTTOM': {
      if (state.drawPile.length < 2) return state;

      const newPile = [...state.drawPile];
      const topCard = newPile[0];
      const bottomIdx = newPile.length - 1;
      newPile[0] = newPile[bottomIdx];
      newPile[bottomIdx] = topCard;

      return {
        ...state,
        drawPile: newPile,
        logs: [
          createLog(`${player.name} swapped the top and bottom cards of the pile.`, 'action'),
          ...state.logs
        ]
      };
    }

    // --- UTILITY CARDS (Purple) ---
    case 'SEE_FUTURE': {
      const top3 = state.drawPile.slice(0, 3);
      return {
        ...state,
        phase: 'SEEING_FUTURE',
        seeFutureCards: top3,
        logs: [createLog(`${player.name} peeked at the top 3 cards.`, 'action'), ...state.logs]
      };
    }

    case 'ALTER_FUTURE': {
      const top3 = state.drawPile.slice(0, 3);
      return {
        ...state,
        phase: 'ALTERING_FUTURE',
        alterFutureCards: top3,
        logs: [createLog(`${player.name} is altering the top 3 cards.`, 'action'), ...state.logs]
      };
    }

    case 'SHUFFLE': {
      const newShuffledPile = shuffleArray(state.drawPile);
      return {
        ...state,
        drawPile: newShuffledPile,
        logs: [createLog(`${player.name} reshuffled the deck.`, 'action'), ...state.logs]
      };
    }

    // --- SPECIAL CARDS (Black / Amber) ---
    case 'FAVOR': {
      if (!targetId) return state;
      const targetPlayer = state.players.find(p => p.id === targetId && p.isAlive);
      if (!targetPlayer) return state;

      if (targetPlayer.hand.length === 0) {
        const emptyMsg = `${player.name} asked a favor to ${targetPlayer.name}, but ${targetPlayer.name} has no cards!`;
        return {
          ...state,
          logs: [createLog(emptyMsg, 'action'), ...state.logs]
        };
      }

      if (targetPlayer.isBot) {
        const randomCard = targetPlayer.hand[Math.floor(Math.random() * targetPlayer.hand.length)];
        const updatedTargetHand = targetPlayer.hand.filter(c => c.id !== randomCard.id);
        const updatedRequesterHand = [...player.hand, randomCard];

        return {
          ...state,
          phase: 'PLAYING',
          favorState: null,
          receivedFavorCard: {
            receiverId: playerId,
            card: randomCard,
            giverName: targetPlayer.name
          },
          players: state.players.map(p => {
            if (p.id === targetId) return { ...p, hand: updatedTargetHand };
            if (p.id === playerId) return { ...p, hand: updatedRequesterHand };
            return p;
          }),
          logs: [
            createLog(`${targetPlayer.name} (Bot) handed ${randomCard.title} to ${player.name}.`, 'action'),
            ...state.logs
          ]
        };
      }

      return {
        ...state,
        phase: 'FAVOR_REQUEST',
        favorState: { requesterId: playerId, targetId },
        logs: [
          createLog(`${player.name} requested a Favor from ${targetPlayer.name}.`, 'action'),
          ...state.logs
        ]
      };
    }

    case 'KITTEN_TREASURY': {
      const pool: CardType[] = [
        'KAMPAI',
        'NUKE_TOWN',
        'TRUCE',
        'SKIP',
        'SUPER_SKIP',
        'ALTER_FUTURE',
        'SWAP_TOP_BOTTOM'
      ];
      const drawnType = pool[Math.floor(Math.random() * pool.length)];
      const drawnCard = createCard(drawnType);

      // All Treasury pool cards are added to the player's hand as playable cards
      const updatedHand = [...player.hand, drawnCard];
      const publicMsg = `${player.name} opened Kitten Treasury & received a secret card!`;
      const privateMsg = `You opened Kitten Treasury and received ${drawnCard.title}!`;
      return {
        ...state,
        players: state.players.map(p => p.id === playerId ? { ...p, hand: updatedHand } : p),
        treasuryDrawState: {
          playerId,
          drawnCard,
          resultMessage: privateMsg,
          isInstantEffect: false
        },
        logs: [createLog(publicMsg, 'action'), ...state.logs]
      };
    }

    case 'KAMPAI': {
      // Everyone still in the game throws away a random card from their hand
      // (nothing happens if a hand is already empty), and everyone but the
      // player who called for the toast drinks a sip.
      const discardedCards: Card[] = [];

      const updatedPlayers = state.players.map(p => {
        if (!p.isAlive) return p;

        let hand = p.hand;
        if (hand.length > 0) {
          const idx = Math.floor(Math.random() * hand.length);
          const discarded = {
            ...hand[idx],
            playedByPlayerName: p.name,
            playedByAvatarColor: p.avatarColor,
            customLogText: 'kampai_discard'
          };
          discardedCards.push(discarded);
          hand = hand.filter(c => c.id !== hand[idx].id);
        }

        const isCaller = p.id === playerId;
        return {
          ...p,
          hand,
          drinksTaken: isCaller ? p.drinksTaken : p.drinksTaken + 1
        };
      });

      // The just-played KAMPAI card is already sitting on top of the discard
      // pile (handlePlayCard put it there); slot the involuntary discards in
      // right behind it so KAMPAI stays the visible "last played" card.
      const [topCard, ...restOfPile] = state.discardPile;
      const updatedDiscardPile = topCard
        ? [topCard, ...discardedCards, ...restOfPile]
        : [...discardedCards, ...restOfPile];

      const msg = `${player.name} played KAMPAI! Everyone discards a card, and everyone but ${player.name} drinks 1 sip!`;
      return {
        ...state,
        players: updatedPlayers,
        discardPile: updatedDiscardPile,
        logs: [createLog(msg, 'drink'), ...state.logs]
      };
    }

    case 'NUKE_TOWN': {
      const bombs = state.drawPile.filter(c => isBombCard(c));
      const nonBombs = state.drawPile.filter(c => !isBombCard(c));
      const msg = `${player.name} played NUKE TOWN! All Bombs moved to top of deck & turn skipped!`;
      const stateWithNuke: GameState = {
        ...state,
        drawPile: [...bombs, ...nonBombs],
        logs: [createLog(msg, 'kitten'), ...state.logs],
        players: state.players.map(p => p.id === playerId ? { ...p, turnsLeft: 0 } : p)
      };
      return advanceTurn(stateWithNuke);
    }

    // --- PLAYER-AUTHORED CARDS ---
    // No engine effect by design: the rule is written by the players, so it is
    // announced to the table and enforced by the table. The turn continues.
    case 'CUSTOM': {
      return {
        ...state,
        logs: [
          createLog(`${player.name} played "${card.title}": ${card.description}`, 'drink'),
          ...state.logs
        ]
      };
    }

    case 'TRUCE': {
      const msg = `${player.name} played TRUCE! Attack cards disabled until ${player.name}'s next turn!`;
      return {
        ...state,
        truceState: {
          active: true,
          playerUntilId: playerId,
          playerUntilName: player.name
        },
        logs: [createLog(msg, 'action'), ...state.logs]
      };
    }

    default:
      return {
        ...state,
        logs: [createLog(`${player.name} played ${card.title}.`, 'action'), ...state.logs]
      };
  }
}

export function handlePlayCard(
  state: GameState,
  playerId: string,
  cardIds: string[],
  targetId?: string
): GameState {
  if (state.phase !== 'PLAYING') return state;
  if (state.currentTurnPlayerId !== playerId) return state;

  const player = state.players.find(p => p.id === playerId);
  if (!player || !player.isAlive) return state;

  const targetPlayer = targetId ? state.players.find(p => p.id === targetId) : undefined;

  const cardsToPlay = player.hand
    .filter(c => cardIds.includes(c.id))
    .map(c => ({
      ...c,
      playedByPlayerName: player.name,
      playedByAvatarColor: player.avatarColor,
      targetPlayerName: targetPlayer?.name,
      targetAvatarColor: targetPlayer?.avatarColor
    }));
  if (cardsToPlay.length === 0) return state;

  const card = cardsToPlay[0];

  // Block Attack cards if Truce is active
  if (state.truceState?.active && (card.type === 'ATTACK' || card.type === 'TARGETED_ATTACK' || card.type === 'PERSONAL_ATTACK')) {
    return {
      ...state,
      logs: [
        createLog(`Truce is active! Attack cards cannot be played until ${state.truceState.playerUntilName}'s next turn.`, 'system'),
        ...state.logs
      ]
    };
  }

  // Bombs can't be played, and a card whose effect needs a deck that no longer
  // has enough cards is a no-op — don't burn it for nothing.
  if (!isCardUsable(state, player, card)) return state;

  const remainingHand = player.hand.filter(c => !cardIds.includes(c.id));
  const newDiscardPile = [...cardsToPlay, ...state.discardPile];

  const nextState: GameState = {
    ...state,
    players: state.players.map(p => p.id === playerId ? { ...p, hand: remainingHand } : p),
    discardPile: newDiscardPile,
    activeAction: {
      type: card.type,
      playedBy: playerId,
      targetId
    }
  };

  return resolveCardEffect(nextState, playerId, card, targetId);
}

export function handleDrawCard(state: GameState, playerId: string): GameState {
  if (state.phase !== 'PLAYING') return state;
  if (state.currentTurnPlayerId !== playerId) return state;

  const player = state.players.find(p => p.id === playerId);
  if (!player || !player.isAlive) return state;

  // Deck exhausted: there is nothing left to draw, so being forced to draw is
  // what knocks you out. The player who goes out last wins the match.
  if (state.drawPile.length === 0) {
    const afterElimination = eliminatePlayer(state, playerId);
    if (afterElimination.phase === 'GAME_OVER') return afterElimination;
    return advanceTurn(afterElimination);
  }

  const drawnCard = state.drawPile[0];
  const remainingDrawPile = state.drawPile.slice(1);

  if (isBombCard(drawnCard)) {
    return applyBombDraw(state, player, drawnCard, remainingDrawPile);
  }

  const updatedHand = [...player.hand, drawnCard];
  const updatedTurnsLeft = player.turnsLeft - 1;

  const drawLogCard: Card = {
    id: `draw_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    type: 'SKIP',
    title: 'Draw Card',
    subtitle: 'CARD DRAWN',
    description: '',
    ruleText: '',
    category: 'special',
    colorScheme: 'blue',
    playedByPlayerName: player.name,
    playedByAvatarColor: player.avatarColor,
    customLogText: 'draw'
  };

  const updatedState: GameState = {
    ...state,
    drawPile: remainingDrawPile,
    discardPile: [drawLogCard, ...state.discardPile],
    players: state.players.map(p =>
      p.id === playerId ? { ...p, hand: updatedHand, turnsLeft: Math.max(0, updatedTurnsLeft) } : p
    ),
    logs: [
      createLog(`${player.name} drew a card.`, 'action'),
      ...state.logs
    ]
  };

  if (updatedTurnsLeft <= 0) {
    return advanceTurn(updatedState);
  }

  return updatedState;
}

export function handleRespondFavor(
  state: GameState,
  targetId: string,
  cardId: string
): GameState {
  if (state.phase !== 'FAVOR_REQUEST' || !state.favorState) return state;
  if (state.favorState.targetId !== targetId) return state;

  const requesterId = state.favorState.requesterId;
  const targetPlayer = state.players.find(p => p.id === targetId);
  const requesterPlayer = state.players.find(p => p.id === requesterId);

  if (!targetPlayer || !requesterPlayer) return state;

  const cardToGive = targetPlayer.hand.find(c => c.id === cardId);
  if (!cardToGive) return state;

  const updatedTargetHand = targetPlayer.hand.filter(c => c.id !== cardId);
  const updatedRequesterHand = [...requesterPlayer.hand, cardToGive];

  return {
    ...state,
    phase: 'PLAYING',
    favorState: null,
    receivedFavorCard: {
      receiverId: requesterId,
      card: cardToGive,
      giverName: targetPlayer.name
    },
    players: state.players.map(p => {
      if (p.id === targetId) return { ...p, hand: updatedTargetHand };
      if (p.id === requesterId) return { ...p, hand: updatedRequesterHand };
      return p;
    }),
    logs: [
      createLog(`${targetPlayer.name} handed ${cardToGive.title} to ${requesterPlayer.name}.`, 'action'),
      ...state.logs
    ]
  };
}

export function handleCloseSeeFuture(state: GameState): GameState {
  return {
    ...state,
    phase: 'PLAYING',
    seeFutureCards: null
  };
}

export function handleReorderAlterFuture(state: GameState, reorderedCards: Card[]): GameState {
  if (state.phase !== 'ALTERING_FUTURE') return state;

  const remainingDeck = state.drawPile.slice(reorderedCards.length);
  const newDrawPile = [...reorderedCards, ...remainingDeck];

  return {
    ...state,
    phase: 'PLAYING',
    drawPile: newDrawPile,
    alterFutureCards: null,
    logs: [
      createLog(`Top 3 cards of the deck were altered.`, 'action'),
      ...state.logs
    ]
  };
}

/** Hand the turn to the next living player, without any elimination logic. */
function rotateTurn(state: GameState): GameState {
  const nextPlayerId = getNextAlivePlayerId(state, state.currentTurnPlayerId);
  const nextPlayer = state.players.find(p => p.id === nextPlayerId);

  let updatedTruceState = state.truceState;
  const newLogs = [...state.logs];

  if (state.truceState?.active && nextPlayerId === state.truceState.playerUntilId) {
    updatedTruceState = null;
    newLogs.unshift(createLog(`The Truce has ended as turn returned to ${nextPlayer?.name}.`, 'system'));
  }

  return {
    ...state,
    truceState: updatedTruceState,
    currentTurnPlayerId: nextPlayerId,
    players: state.players.map(p =>
      p.id === nextPlayerId ? { ...p, turnsLeft: 1 } : p
    ),
    logs: [
      createLog(`Turn: ${nextPlayer?.name}`, 'action'),
      ...newLogs
    ]
  };
}

export function advanceTurn(state: GameState): GameState {
  let next = rotateTurn(state);

  // Once the deck runs dry, a player who holds nothing playable has no way to
  // avoid drawing and goes out on the spot. That can chain through several
  // players in a row, so keep resolving until someone can actually act.
  let guard = 0;
  while (next.phase === 'PLAYING' && next.drawPile.length === 0 && guard < next.players.length + 2) {
    guard++;

    const current = next.players.find(p => p.id === next.currentTurnPlayerId);
    if (!current || !current.isAlive) break;
    if (hasUsableCard(next, current)) break;

    const afterElimination = eliminatePlayer(next, current.id);
    if (afterElimination.phase === 'GAME_OVER') return afterElimination;
    next = rotateTurn(afterElimination);
  }

  return next;
}

export function handleCloseTreasuryModal(state: GameState): GameState {
  return {
    ...state,
    treasuryDrawState: null
  };
}

function getNextAlivePlayerId(state: GameState, currentId: string): string {
  const alivePlayers = state.players.filter(p => p.isAlive);
  if (alivePlayers.length === 0) return currentId;

  const currentIndex = state.players.findIndex(p => p.id === currentId);
  const total = state.players.length;
  const step = state.isReversed ? -1 : 1;

  for (let i = 1; i <= total; i++) {
    const nextIdx = (currentIndex + (i * step) + total * 10) % total;
    if (state.players[nextIdx].isAlive) {
      return state.players[nextIdx].id;
    }
  }
  return currentId;
}

export function processBotTurn(state: GameState): GameState {
  if (!state || state.phase === 'GAME_OVER') return state;

  // 0. Treasury Draw auto-close for bots
  if (state.treasuryDrawState) {
    const drawingPlayer = state.players.find(p => p.id === state.treasuryDrawState?.playerId);
    if (drawingPlayer && drawingPlayer.isBot) {
      return handleCloseTreasuryModal(state);
    }
  }

  // 1. FAVOR_REQUEST phase bot handling
  if (state.phase === 'FAVOR_REQUEST' && state.favorState) {
    const targetPlayer = state.players.find(p => p.id === state.favorState?.targetId);
    if (targetPlayer && targetPlayer.isBot && targetPlayer.hand.length > 0) {
      const randomCard = targetPlayer.hand[Math.floor(Math.random() * targetPlayer.hand.length)];
      return handleRespondFavor(state, targetPlayer.id, randomCard.id);
    }
  }

  // 2. SEEING_FUTURE / ALTERING_FUTURE bot handling
  if ((state.phase === 'SEEING_FUTURE' || state.phase === 'ALTERING_FUTURE')) {
    const currentTurnPlayer = state.players.find(p => p.id === state.currentTurnPlayerId);
    if (currentTurnPlayer && currentTurnPlayer.isBot) {
      return {
        ...state,
        phase: 'PLAYING',
        seeFutureCards: null,
        alterFutureCards: null
      };
    }
  }

  // 3. PLAYING phase bot handling
  if (state.phase === 'PLAYING') {
    const currentTurnPlayer = state.players.find(p => p.id === state.currentTurnPlayerId);
    if (currentTurnPlayer && currentTurnPlayer.isBot && currentTurnPlayer.isAlive) {
      const playableCards = currentTurnPlayer.hand.filter(c =>
        isCardUsable(state, currentTurnPlayer, c)
      );

      // With an empty deck, drawing means going out — so play whatever is left.
      const playChance = state.drawPile.length === 0 ? 1 : 0.85;

      if (playableCards.length > 0 && Math.random() < playChance) {
        const cardToPlay = playableCards[Math.floor(Math.random() * playableCards.length)];
        let targetId: string | undefined = undefined;

        if (cardToPlay.type === 'TARGETED_ATTACK') {
          const opponents = state.players.filter(p => p.id !== currentTurnPlayer.id && p.isAlive);
          if (opponents.length > 0) {
            targetId = opponents[Math.floor(Math.random() * opponents.length)].id;
          }
        } else if (cardToPlay.type === 'FAVOR') {
          const opponentsWithCards = state.players.filter(p => p.id !== currentTurnPlayer.id && p.isAlive && p.hand.length > 0);
          if (opponentsWithCards.length > 0) {
            targetId = opponentsWithCards[Math.floor(Math.random() * opponentsWithCards.length)].id;
          }
        }

        return handlePlayCard(state, currentTurnPlayer.id, [cardToPlay.id], targetId);
      }

      // Default bot action: Draw a card to end turn!
      return handleDrawCard(state, currentTurnPlayer.id);
    }
  }

  return state;
}

export function handleQuitGame(state: GameState, playerId: string): GameState {
  const player = state.players.find(p => p.id === playerId);
  if (!player || !player.isAlive) return state;

  // 1. Discard player's hand cards into discard pile
  const updatedDiscardPile = [...player.hand, ...state.discardPile];

  // 2. Mark player as eliminated (isAlive = false, hand = [])
  const updatedPlayers = state.players.map(p =>
    p.id === playerId ? { ...p, isAlive: false, hand: [] } : p
  );

  // 3. Clear active sub-states if quitting player was part of them
  let updatedFavorState = state.favorState;
  if (state.favorState && (state.favorState.requesterId === playerId || state.favorState.targetId === playerId)) {
    updatedFavorState = null;
  }

  const newLogs = [
    createLog(`${player.name} quit the game and was eliminated!`, 'drink'),
    ...state.logs
  ];

  // 4. Check remaining alive players
  const alivePlayers = updatedPlayers.filter(p => p.isAlive);

  if (alivePlayers.length <= 1) {
    return finishGame(
      {
        ...state,
        players: updatedPlayers,
        discardPile: updatedDiscardPile,
        logs: newLogs
      },
      alivePlayers[0] || null
    );
  }

  // 5. If game continues, adjust phase and turn
  let nextPhase = state.phase;
  if (
    (state.phase === 'FAVOR_REQUEST' && (state.favorState?.requesterId === playerId || state.favorState?.targetId === playerId)) ||
    (state.phase === 'SEEING_FUTURE' && state.currentTurnPlayerId === playerId) ||
    (state.phase === 'ALTERING_FUTURE' && state.currentTurnPlayerId === playerId)
  ) {
    nextPhase = 'PLAYING';
  }

  const baseNextState: GameState = {
    ...state,
    phase: nextPhase,
    players: updatedPlayers,
    discardPile: updatedDiscardPile,
    favorState: updatedFavorState,
    seeFutureCards: state.currentTurnPlayerId === playerId ? null : state.seeFutureCards,
    alterFutureCards: state.currentTurnPlayerId === playerId ? null : state.alterFutureCards,
    receivedFavorCard: state.receivedFavorCard?.receiverId === playerId ? null : state.receivedFavorCard,
    logs: newLogs
  };

  // If it was the quitting player's turn, advance to next alive player
  if (state.currentTurnPlayerId === playerId) {
    return advanceTurn(baseNextState);
  }

  return baseNextState;
}

export function clearReceivedFavorCard(state: GameState, playerId: string): GameState {
  if (!state.receivedFavorCard || state.receivedFavorCard.receiverId !== playerId) return state;
  return {
    ...state,
    receivedFavorCard: null
  };
}
