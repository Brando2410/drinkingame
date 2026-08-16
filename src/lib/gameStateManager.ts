import { GameState, Player, Card, CardType, GameLog, DeckPreset } from '../types/game';
import { prepareInitialGame, shuffleArray, insertCardAtPosition, createCard } from './deck';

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
    activeAction: null,
    defusingState: null,
    seeFutureCards: null,
    alterFutureCards: null,
    favorState: null,
    nopeState: null,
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

export function addPlayerToLobby(state: GameState, newPlayer: Player): GameState {
  if (state.phase !== 'LOBBY') return state;
  if (state.players.some(p => p.id === newPlayer.id)) return state;

  const updatedPlayers = [...state.players, newPlayer];
  return {
    ...state,
    players: updatedPlayers,
    logs: [createLog(`${newPlayer.name} joined the room.`, 'system'), ...state.logs]
  };
}

export function removePlayerFromLobby(state: GameState, targetId: string): GameState {
  if (state.phase !== 'LOBBY') return state;
  const targetPlayer = state.players.find(p => p.id === targetId);
  if (!targetPlayer || targetPlayer.isHost) return state;

  const updatedPlayers = state.players.filter(p => p.id !== targetId);
  return {
    ...state,
    players: updatedPlayers,
    logs: [createLog(`${targetPlayer.name} left the room.`, 'system'), ...state.logs]
  };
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
    hand: [],
    turnsLeft: 1
  };

  return {
    ...state,
    players: [...state.players, botPlayer],
    logs: [createLog(`Bot ${botCount} added.`, 'system'), ...state.logs]
  };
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

export function startGameEngine(state: GameState): GameState {
  if (state.players.length < 2) return state;

  const { updatedPlayers, drawPile } = prepareInitialGame(state.players, state.selectedDeckName);

  return {
    ...state,
    phase: 'PLAYING',
    players: updatedPlayers,
    currentTurnPlayerId: updatedPlayers[0].id,
    isReversed: false,
    drawPile,
    discardPile: [],
    logs: [
      createLog(`Game started with ${state.selectedDeckName || 'Standard Kitten Deck'}! Cards dealt to all players.`, 'system'),
      createLog(`Turn: ${updatedPlayers[0].name}`, 'action'),
      ...state.logs
    ]
  };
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

      return {
        ...state,
        currentTurnPlayerId: targetId,
        players: state.players.map(p => {
          if (p.id === playerId && !isSelfTarget) {
            return { ...p, turnsLeft: 0 };
          }
          if (p.id === targetId) {
            return { 
              ...p, 
              turnsLeft: (isSelfTarget ? Math.max(0, p.turnsLeft - 1) : p.turnsLeft) + 2, 
              drinksTaken: p.drinksTaken + 1 
            };
          }
          return p;
        }),
        logs: [
          createLog(`${player.name} launched Targeted Attack on ${targetPlayer.name} (2 turns + 1 Drink)!`, 'drink'),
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
            turnsLeft: p.turnsLeft + 3, 
            drinksTaken: p.drinksTaken + 1 
          };
          return p;
        }),
        logs: [
          createLog(`${player.name} played Personal Attack (+3 turns to self & 1 Drink)!`, 'drink'),
          ...state.logs
        ]
      };
    }

    case 'ATTACK': {
      const nextPlayerId = getNextAlivePlayerId(state, playerId);
      const nextPlayer = state.players.find(p => p.id === nextPlayerId);
      const addedTurns = (player.turnsLeft > 1 ? player.turnsLeft : 0) + 2;

      return {
        ...state,
        currentTurnPlayerId: nextPlayerId,
        players: state.players.map(p => {
          if (p.id === playerId) return { ...p, turnsLeft: 0 };
          if (p.id === nextPlayerId) return { 
            ...p, 
            turnsLeft: p.turnsLeft + addedTurns,
            drinksTaken: p.drinksTaken + 1
          };
          return p;
        }),
        logs: [
          createLog(`${player.name} attacked ${nextPlayer?.name} (${addedTurns} turns + 1 Drink forced)!`, 'drink'),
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

      if (drawnCard.type === 'EXPLODING_KITTEN') {
        const hasDefuse = player.hand.some(c => c.type === 'SOBRIETY_DEFUSE');

        if (hasDefuse) {
          if (player.isBot) {
            const randomPos = Math.floor(Math.random() * (remainingDrawPile.length + 1));
            const defuseCard = player.hand.find(c => c.type === 'SOBRIETY_DEFUSE')!;
            const updatedHand = player.hand.filter(c => c.id !== defuseCard.id);
            const updatedDiscard = [defuseCard, ...state.discardPile];
            const updatedDrawPile = insertCardAtPosition(remainingDrawPile, drawnCard, randomPos);

            let botState: GameState = {
              ...state,
              drawPile: updatedDrawPile,
              discardPile: updatedDiscard,
              players: state.players.map(p => p.id === playerId ? { ...p, hand: updatedHand, turnsLeft: Math.max(0, p.turnsLeft - 1) } : p),
              logs: [createLog(`${player.name} (Bot) drew Kitten from bottom & Defused it!`, 'defuse'), ...state.logs]
            };

            return advanceTurn(botState);
          }

          return {
            ...state,
            phase: 'DEFUSING',
            drawPile: remainingDrawPile,
            defusingState: { playerId, kittenCard: drawnCard, expiresAt: Date.now() + 10000 },
            logs: [
              createLog(`${player.name} drew Exploding Kitten from the bottom!`, 'kitten'),
              ...state.logs
            ]
          };
        } else {
          const updatedPlayers = state.players.map(p => 
            p.id === playerId ? { 
              ...p, 
              isAlive: false, 
              drinksTaken: p.drinksTaken + 1, 
              hand: [] 
            } : p
          );

          const alivePlayers = updatedPlayers.filter(p => p.isAlive);
          if (alivePlayers.length === 1) {
            return {
              ...state,
              phase: 'GAME_OVER',
              players: updatedPlayers,
              drawPile: remainingDrawPile,
              winner: alivePlayers[0],
              logs: [
                createLog(`${player.name} drew Kitten from bottom & exploded!`, 'drink'),
                createLog(`${alivePlayers[0].name} won the game!`, 'system'),
                ...state.logs
              ]
            };
          }

          const nextTurnState: GameState = {
            ...state,
            players: updatedPlayers,
            drawPile: remainingDrawPile,
            logs: [
              createLog(`${player.name} drew Kitten from bottom & exploded!`, 'drink'),
              ...state.logs
            ]
          };

          return advanceTurn(nextTurnState);
        }
      }

      // Safe card drawn from bottom
      const updatedHand = [...player.hand, drawnCard];
      const updatedTurnsLeft = player.turnsLeft - 1;

      let updatedState: GameState = {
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
        'SOBRIETY_DEFUSE',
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
      const discardedDefuses: Card[] = [];
      const updatedPlayers = state.players.map(p => {
        if (!p.isAlive) return p;
        const defuseIndex = p.hand.findIndex(c => c.type === 'SOBRIETY_DEFUSE');
        let newHand = [...p.hand];
        if (defuseIndex !== -1) {
          discardedDefuses.push(newHand[defuseIndex]);
          newHand.splice(defuseIndex, 1);
        }
        return { ...p, hand: newHand, drinksTaken: p.drinksTaken + 1 };
      });
      const msg = `${player.name} played KAMPAI! All players discarded a Defuse (if held) & took 1 Drink!`;
      return {
        ...state,
        players: updatedPlayers,
        discardPile: [...discardedDefuses, ...state.discardPile],
        logs: [createLog(msg, 'drink'), ...state.logs]
      };
    }

    case 'NUKE_TOWN': {
      const kittens = state.drawPile.filter(c => c.type === 'EXPLODING_KITTEN');
      const nonKittens = state.drawPile.filter(c => c.type !== 'EXPLODING_KITTEN');
      const msg = `${player.name} played NUKE TOWN! All Exploding Kittens moved to top of deck & turn skipped!`;
      const stateWithNuke: GameState = {
        ...state,
        drawPile: [...kittens, ...nonKittens],
        logs: [createLog(msg, 'kitten'), ...state.logs],
        players: state.players.map(p => p.id === playerId ? { ...p, turnsLeft: 0 } : p)
      };
      return advanceTurn(stateWithNuke);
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
  if (card.type === 'SOBRIETY_DEFUSE' || card.type === 'NOPE' || card.type === 'EXPLODING_KITTEN') {
    return state;
  }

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

  const remainingHand = player.hand.filter(c => !cardIds.includes(c.id));
  const newDiscardPile = [...cardsToPlay, ...state.discardPile];

  let nextState: GameState = {
    ...state,
    players: state.players.map(p => p.id === playerId ? { ...p, hand: remainingHand } : p),
    discardPile: newDiscardPile,
    activeAction: {
      type: card.type,
      playedBy: playerId,
      targetId
    }
  };

  // Check if ANY OPPONENT (alive player other than the card player) holds a NOPE card
  const opponentsHaveNope = nextState.players.some(p => p.id !== playerId && p.isAlive && p.hand.some(c => c.type === 'NOPE'));

  if (opponentsHaveNope) {
    return {
      ...nextState,
      phase: 'NOPE_WINDOW',
      nopeState: {
        actionCard: card,
        playedByPlayerId: playerId,
        targetId,
        nopesCount: 0,
        nopeHistory: [],
        expiresAt: Date.now() + 4500
      }
    };
  }

  // If no opponent holds a NOPE card, resolve the card effect immediately!
  return resolveCardEffect(nextState, playerId, card, targetId);
}

export function handlePlayNope(state: GameState, playerId: string, nopeCardId: string): GameState {
  if (!state.nopeState) return state;
  const player = state.players.find(p => p.id === playerId);
  if (!player || !player.isAlive) return state;

  const lastPlayedById = state.nopeState.nopeHistory.length > 0
    ? state.nopeState.nopeHistory[state.nopeState.nopeHistory.length - 1].playerId
    : state.nopeState.playedByPlayerId;

  // Cannot Nope your own card or your own Nope
  if (playerId === lastPlayedById) return state;

  const nopeCard = player.hand.find(c => c.id === nopeCardId);
  if (!nopeCard) return state;

  const newNopesCount = state.nopeState.nopesCount + 1;
  const isTargetingNope = newNopesCount > 1;

  const targetCardTitle = isTargetingNope ? 'NOPE' : state.nopeState.actionCard.title;

  const stampedNope: Card = {
    ...nopeCard,
    playedByPlayerName: player.name,
    playedByAvatarColor: player.avatarColor,
    targetPlayerName: targetCardTitle,
    customLogText: isTargetingNope ? 'noped_nope' : 'noped'
  };

  const updatedHand = player.hand.filter(c => c.id !== nopeCardId);
  const updatedDiscard = [stampedNope, ...state.discardPile];

  const newHistory = [
    ...state.nopeState.nopeHistory,
    { playerId, playerName: player.name, avatarColor: player.avatarColor }
  ];

  const logMessage = isTargetingNope
    ? `${player.name} NOPED the NOPE! (${state.nopeState.actionCard.title} is ACTIVE again)`
    : `${player.name} NOPED ${state.nopeState.actionCard.title}!`;

  return {
    ...state,
    players: state.players.map(p => p.id === playerId ? { ...p, hand: updatedHand } : p),
    discardPile: updatedDiscard,
    nopeState: {
      ...state.nopeState,
      nopesCount: newNopesCount,
      nopeHistory: newHistory,
      expiresAt: Date.now() + 3500
    },
    logs: [
      createLog(logMessage, 'action'),
      ...state.logs
    ]
  };
}

export function handleResolveNopeWindow(state: GameState): GameState {
  if (state.phase !== 'NOPE_WINDOW' || !state.nopeState) return state;

  const { actionCard, playedByPlayerId, targetId, nopesCount } = state.nopeState;
  const isNoped = nopesCount % 2 === 1;

  const stateWithoutNope: GameState = {
    ...state,
    phase: 'PLAYING',
    nopeState: null
  };

  if (isNoped) {
    const playedByPlayer = state.players.find(p => p.id === playedByPlayerId);
    return {
      ...stateWithoutNope,
      logs: [
        createLog(`${actionCard.title} played by ${playedByPlayer?.name || 'Player'} was NOPED and cancelled!`, 'kitten'),
        ...state.logs
      ]
    };
  }

  // Nopes count is even (0, 2...) -> Action proceeds!
  const proceedLogs = nopesCount > 0
    ? [createLog(`NOPE on ${actionCard.title} was NOPED! ${actionCard.title} proceeds!`, 'action'), ...state.logs]
    : state.logs;

  const stateForProceed: GameState = {
    ...stateWithoutNope,
    logs: proceedLogs
  };

  return resolveCardEffect(stateForProceed, playedByPlayerId, actionCard, targetId);
}

export function handleDrawCard(state: GameState, playerId: string): GameState {
  if (state.phase !== 'PLAYING') return state;
  if (state.currentTurnPlayerId !== playerId) return state;
  if (state.drawPile.length === 0) return state;

  const player = state.players.find(p => p.id === playerId);
  if (!player || !player.isAlive) return state;

  const drawnCard = state.drawPile[0];
  const remainingDrawPile = state.drawPile.slice(1);

  if (drawnCard.type === 'EXPLODING_KITTEN') {
    const hasDefuse = player.hand.some(c => c.type === 'SOBRIETY_DEFUSE');

    if (hasDefuse) {
      if (player.isBot) {
        const randomPos = Math.floor(Math.random() * (remainingDrawPile.length + 1));
        const defuseCard = player.hand.find(c => c.type === 'SOBRIETY_DEFUSE')!;
        const updatedHand = player.hand.filter(c => c.id !== defuseCard.id);
        const updatedDiscard = [defuseCard, ...state.discardPile];
        const updatedDrawPile = insertCardAtPosition(remainingDrawPile, drawnCard, randomPos);

        let botState: GameState = {
          ...state,
          drawPile: updatedDrawPile,
          discardPile: updatedDiscard,
          players: state.players.map(p => p.id === playerId ? { ...p, hand: updatedHand, turnsLeft: Math.max(0, p.turnsLeft - 1) } : p),
          logs: [createLog(`${player.name} (Bot) drew Kitten & Defused it!`, 'defuse'), ...state.logs]
        };

        return advanceTurn(botState);
      }

      return {
        ...state,
        phase: 'DEFUSING',
        drawPile: remainingDrawPile,
        defusingState: { playerId, kittenCard: drawnCard, expiresAt: Date.now() + 10000 },
        logs: [
          createLog(`${player.name} drew an Exploding Kitten!`, 'kitten'),
          ...state.logs
        ]
      };
    } else {
      const updatedPlayers = state.players.map(p => 
        p.id === playerId ? { 
          ...p, 
          isAlive: false, 
          drinksTaken: p.drinksTaken + 1, 
          hand: [] 
        } : p
      );

      const alivePlayers = updatedPlayers.filter(p => p.isAlive);
      if (alivePlayers.length === 1) {
        return {
          ...state,
          phase: 'GAME_OVER',
          players: updatedPlayers,
          drawPile: remainingDrawPile,
          winner: alivePlayers[0],
          logs: [
            createLog(`${player.name} exploded & was eliminated!`, 'drink'),
            createLog(`${alivePlayers[0].name} won the game!`, 'system'),
            ...state.logs
          ]
        };
      }

      const nextTurnState: GameState = {
        ...state,
        players: updatedPlayers,
        drawPile: remainingDrawPile,
        logs: [
          createLog(`${player.name} exploded and was eliminated!`, 'drink'),
          ...state.logs
        ]
      };

      return advanceTurn(nextTurnState);
    }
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

  let updatedState: GameState = {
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

export function handleDefuseKitten(
  state: GameState, 
  playerId: string, 
  insertPosition: number
): GameState {
  if (state.phase !== 'DEFUSING' || !state.defusingState) return state;
  if (state.defusingState.playerId !== playerId) return state;

  const player = state.players.find(p => p.id === playerId);
  if (!player) return state;

  const defuseCard = player.hand.find(c => c.type === 'SOBRIETY_DEFUSE');
  if (!defuseCard) return state;

  const updatedHand = player.hand.filter(c => c.id !== defuseCard.id);
  const updatedDiscard = [defuseCard, ...state.discardPile];

  const updatedDrawPile = insertCardAtPosition(state.drawPile, state.defusingState.kittenCard, insertPosition);
  const updatedTurnsLeft = Math.max(0, player.turnsLeft - 1);

  let nextState: GameState = {
    ...state,
    phase: 'PLAYING',
    drawPile: updatedDrawPile,
    discardPile: updatedDiscard,
    defusingState: null,
    players: state.players.map(p => 
      p.id === playerId ? { ...p, hand: updatedHand, turnsLeft: updatedTurnsLeft } : p
    ),
    logs: [
      createLog(`${player.name} defused the Kitten & put it back into the deck.`, 'defuse'),
      ...state.logs
    ]
  };

  if (updatedTurnsLeft <= 0) {
    return advanceTurn(nextState);
  }

  return nextState;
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

export function advanceTurn(state: GameState): GameState {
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

  // 1. NOPE_WINDOW phase bot handling
  if (state.phase === 'NOPE_WINDOW' && state.nopeState) {
    const lastPlayedById = state.nopeState.nopeHistory.length > 0
      ? state.nopeState.nopeHistory[state.nopeState.nopeHistory.length - 1].playerId
      : state.nopeState.playedByPlayerId;

    const eligibleBotsWithNope = state.players.filter(p => 
      p.isBot && 
      p.isAlive && 
      p.id !== lastPlayedById && 
      p.hand.some(c => c.type === 'NOPE')
    );

    if (eligibleBotsWithNope.length > 0 && Math.random() < 0.45) {
      const bot = eligibleBotsWithNope[Math.floor(Math.random() * eligibleBotsWithNope.length)];
      const nopeCard = bot.hand.find(c => c.type === 'NOPE');
      if (nopeCard) {
        return handlePlayNope(state, bot.id, nopeCard.id);
      }
    }
  }

  // 2. DEFUSING phase bot handling
  if (state.phase === 'DEFUSING' && state.defusingState) {
    const defusingPlayer = state.players.find(p => p.id === state.defusingState?.playerId);
    if (defusingPlayer && defusingPlayer.isBot) {
      const hasDefuse = defusingPlayer.hand.some(c => c.type === 'SOBRIETY_DEFUSE');
      if (hasDefuse) {
        const randomPos = Math.floor(Math.random() * (state.drawPile.length + 1));
        return handleDefuseKitten(state, defusingPlayer.id, randomPos);
      } else {
        // Explode & eliminate
        const alivePlayers = state.players.filter(p => p.id !== defusingPlayer.id && p.isAlive);
        const updatedPlayers = state.players.map(p => 
          p.id === defusingPlayer.id ? { ...p, isAlive: false } : p
        );

        if (alivePlayers.length === 1) {
          return {
            ...state,
            phase: 'GAME_OVER',
            players: updatedPlayers,
            winner: alivePlayers[0],
            logs: [
              createLog(`${defusingPlayer.name} exploded & was eliminated!`, 'drink'),
              createLog(`${alivePlayers[0].name} won the game!`, 'system'),
              ...state.logs
            ]
          };
        }

        return advanceTurn({
          ...state,
          phase: 'PLAYING',
          defusingState: null,
          players: updatedPlayers,
          logs: [
            createLog(`${defusingPlayer.name} exploded and was eliminated!`, 'drink'),
            ...state.logs
          ]
        });
      }
    }
  }

  // 2. FAVOR_REQUEST phase bot handling
  if (state.phase === 'FAVOR_REQUEST' && state.favorState) {
    const targetPlayer = state.players.find(p => p.id === state.favorState?.targetId);
    if (targetPlayer && targetPlayer.isBot && targetPlayer.hand.length > 0) {
      const randomCard = targetPlayer.hand[Math.floor(Math.random() * targetPlayer.hand.length)];
      return handleRespondFavor(state, targetPlayer.id, randomCard.id);
    }
  }

  // 3. SEEING_FUTURE / ALTERING_FUTURE bot handling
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

  // 4. PLAYING phase bot handling
  if (state.phase === 'PLAYING') {
    const currentTurnPlayer = state.players.find(p => p.id === state.currentTurnPlayerId);
    if (currentTurnPlayer && currentTurnPlayer.isBot && currentTurnPlayer.isAlive) {
      // 85% chance bot plays an action card if available
      let playableCards = currentTurnPlayer.hand.filter(c => 
        c.type !== 'SOBRIETY_DEFUSE' && c.type !== 'EXPLODING_KITTEN' && c.type !== 'NOPE'
      );

      if (state.truceState?.active) {
        playableCards = playableCards.filter(c => 
          c.type !== 'ATTACK' && c.type !== 'TARGETED_ATTACK' && c.type !== 'PERSONAL_ATTACK'
        );
      }

      if (playableCards.length > 0 && Math.random() < 0.85) {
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
  let updatedDefusingState = state.defusingState;

  if (state.defusingState?.playerId === playerId) {
    updatedDiscardPile.unshift(state.defusingState.kittenCard);
    updatedDefusingState = null;
  }

  let updatedFavorState = state.favorState;
  if (state.favorState && (state.favorState.requesterId === playerId || state.favorState.targetId === playerId)) {
    updatedFavorState = null;
  }

  let updatedNopeState = state.nopeState;
  if (state.nopeState && (state.nopeState.playedByPlayerId === playerId || state.nopeState.targetId === playerId)) {
    updatedNopeState = null;
  }

  const newLogs = [
    createLog(`${player.name} quit the game and was eliminated!`, 'drink'),
    ...state.logs
  ];

  // 4. Check remaining alive players
  const alivePlayers = updatedPlayers.filter(p => p.isAlive);

  if (alivePlayers.length <= 1) {
    const winner = alivePlayers.length === 1 ? alivePlayers[0] : null;
    if (winner) {
      newLogs.unshift(createLog(`${winner.name} won the game!`, 'system'));
    }
    return {
      ...state,
      phase: 'GAME_OVER',
      players: updatedPlayers,
      discardPile: updatedDiscardPile,
      defusingState: null,
      favorState: null,
      nopeState: null,
      seeFutureCards: null,
      alterFutureCards: null,
      receivedFavorCard: null,
      winner,
      logs: newLogs
    };
  }

  // 5. If game continues, adjust phase and turn
  let nextPhase = state.phase;
  if (
    (state.phase === 'DEFUSING' && state.defusingState?.playerId === playerId) ||
    (state.phase === 'FAVOR_REQUEST' && (state.favorState?.requesterId === playerId || state.favorState?.targetId === playerId)) ||
    (state.phase === 'NOPE_WINDOW' && state.nopeState?.playedByPlayerId === playerId) ||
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
    defusingState: updatedDefusingState,
    favorState: updatedFavorState,
    nopeState: updatedNopeState,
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

