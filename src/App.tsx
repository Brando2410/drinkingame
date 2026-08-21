import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { GameState, Player, GameLobby, Card } from './types/game';
import { Language, translations } from './lib/i18n';
import { 
  createInitialState, 
  addPlayerToLobby, 
  removePlayerFromLobby,
  addBotToLobby,
  togglePlayerReady, 
  startGameEngine, 
  handlePlayCard, 
  handleDrawCard, 
  handleDefuseKitten, 
  handleRespondFavor, 
  handleCloseSeeFuture,
  handleReorderAlterFuture,
  handleCloseTreasuryModal,
  handlePlayNope,
  handleResolveNopeWindow,
  handleQuitGame,
  clearReceivedFavorCard,
  processBotTurn
} from './lib/gameStateManager';
import { realtime, NetworkMessage } from './lib/realtime';
import { saveActiveSession, loadActiveSession, clearActiveSession, ActiveSession } from './lib/session';
import { preloadImage, prefetchResource, runWhenIdle } from './lib/preload';
import cardBackImg from './assets/cards/card_back.jpg';
import defaultCardImg from './assets/cards/default_card.jpg';
import explosionVideoUrl from './assets/rendi_la_faccia_un_po_piu_ador.mp4';
import { SettingsModal } from './components/SettingsModal';
import { CreateLobbyModal } from './components/CreateLobbyModal';
import { JoinLobbyModal } from './components/JoinLobbyModal';
import { CollectionModal } from './components/CollectionModal';
import { ReconnectModal } from './components/ReconnectModal';
import { GamePausedOverlay } from './components/GamePausedOverlay';
import { Settings, Plus, LogIn, Layers, Flame, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

// Code-split: LobbyView/GameBoard (and everything they pull in — card art,
// the exploding-kitten video, every in-game modal) only need to download
// once a game actually starts, not on first paint of the main menu.
const LobbyView = lazy(() => import('./components/LobbyView').then(m => ({ default: m.LobbyView })));
const GameBoard = lazy(() => import('./components/GameBoard').then(m => ({ default: m.GameBoard })));

const ScreenLoadingFallback: React.FC = () => (
  <div className="w-full h-screen h-[100dvh] flex items-center justify-center bg-dark-950">
    <div className="w-10 h-10 rounded-full border-2 border-slate-700 border-t-brand-500 animate-spin" />
  </div>
);

export function App() {
  const [lang, setLang] = useState<Language>('EN');
  const t = translations[lang];

  // Global state management
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [savedSession, setSavedSession] = useState<ActiveSession | null>(() => loadActiveSession());

  const [localPlayer, setLocalPlayer] = useState<Player>({
    id: `player_${Math.random().toString(36).substr(2, 6)}`,
    name: `KittenFan_${Math.floor(Math.random() * 899 + 100)}`,
    avatarColor: 'rose',
    isHost: false,
    isReady: false,
    hand: [],
    turnsLeft: 1,
    isAlive: true,
    drinksTaken: 0,
    isBot: false
  });

  const [activeLobbies, setActiveLobbies] = useState<GameLobby[]>([]);
  const isHostRef = useRef(localPlayer.isHost);
  const gameStateRef = useRef(gameState);

  // Modals state
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showCollectionModal, setShowCollectionModal] = useState(false);

  // Keep refs of host status & latest game state for use inside stable
  // network message handlers (subscribed once, so their closures go stale)
  useEffect(() => {
    isHostRef.current = localPlayer.isHost;
  }, [localPlayer.isHost]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Warm the browser's cache for the two card images every game needs
  // (face-down back + generic fallback) once the menu is idle, so by the
  // time GameBoard's chunk loads they're already cached instead of racing it.
  useEffect(() => {
    runWhenIdle(() => {
      preloadImage(cardBackImg);
      preloadImage(defaultCardImg);
    });
  }, []);

  // Once a match actually starts, quietly prefetch the exploding-kitten
  // video in the background — it's only shown on elimination, which rarely
  // happens in the first seconds, so there's time to have it cached already.
  useEffect(() => {
    if (gameState?.phase === 'PLAYING') {
      runWhenIdle(() => prefetchResource(explosionVideoUrl, 'video'));
    }
  }, [gameState?.phase]);

  /**
   * Host-authoritative state mutation: the host is the only client that ever
   * runs game logic. It applies the reducer to the latest known state,
   * broadcasts the result to every other player, and commits it locally.
   * Non-host clients never call this directly — they send an action request
   * instead and wait for the resulting SYNC_STATE to arrive.
   */
  const applyHostAction = (updater: (state: GameState) => GameState) => {
    const current = gameStateRef.current;
    if (!current) return;
    const next = updater(current);
    gameStateRef.current = next;
    realtime.send({ type: 'SYNC_STATE', state: next });
    setGameState(next);
  };

  // Open the realtime relay connection and keep the public lobby list in sync
  useEffect(() => {
    realtime.connect();
    realtime.requestLobbyList();
    const unsub = realtime.onLobbyListUpdate(setActiveLobbies);
    return () => unsub();
  }, []);

  // Refresh the lobby list whenever the "Join Lobby" browser is opened
  useEffect(() => {
    if (showJoinModal) {
      realtime.requestLobbyList();
    }
  }, [showJoinModal]);

  // Host: keep the publicly listed lobby metadata (player count, deck) in sync
  useEffect(() => {
    if (!gameState || gameState.phase !== 'LOBBY' || !localPlayer.isHost) return;
    realtime.updateLobby(gameState.roomId, {
      playerCount: gameState.players.length,
      deckName: gameState.selectedDeckName,
      drinkingMode: gameState.partyModeDrinking
    });
  }, [gameState, localPlayer.isHost]);

  // Save Session when active in game or lobby
  useEffect(() => {
    if (gameState && gameState.phase !== 'GAME_OVER') {
      saveActiveSession(gameState, localPlayer);
    } else if (gameState?.phase === 'GAME_OVER') {
      clearActiveSession();
      setSavedSession(null);
    }
  }, [gameState, localPlayer]);

  // Page reload / unload disconnect handler (Triggers Pause for others)
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (gameState && gameState.phase !== 'LOBBY' && gameState.phase !== 'GAME_OVER') {
        realtime.send({
          type: 'PAUSE_GAME',
          playerName: localPlayer.name
        });
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [gameState, localPlayer.name]);

  // Network message handling
  useEffect(() => {
    const unsub = realtime.onMessage((msg) => {
      if (msg.type === 'SYNC_STATE') {
        gameStateRef.current = msg.state;
        setGameState(msg.state);
        return;
      }

      if (msg.type === 'PAUSE_GAME') {
        setGameState(prev => {
          if (!prev) return prev;
          const next = { ...prev, isPaused: true, disconnectedPlayerName: msg.playerName };
          gameStateRef.current = next;
          return next;
        });
        return;
      }

      if (msg.type === 'RESUME_GAME') {
        setGameState(prev => {
          if (!prev) return prev;
          const next = { ...prev, isPaused: false, disconnectedPlayerName: null };
          gameStateRef.current = next;
          return next;
        });
        return;
      }

      // Every other message type is an action request that only the host
      // is allowed to apply; everyone else's copy of these events is ignored.
      if (!isHostRef.current) return;

      switch (msg.type) {
        case 'JOIN_LOBBY':
          applyHostAction(state => addPlayerToLobby(state, msg.player));
          break;
        case 'PLAYER_LEAVE':
          applyHostAction(state => removePlayerFromLobby(state, msg.playerId));
          break;
        case 'TOGGLE_READY':
          applyHostAction(state => togglePlayerReady(state, msg.playerId));
          break;
        case 'UPDATE_PROFILE':
          applyHostAction(state => ({
            ...state,
            players: state.players.map(p =>
              p.id === msg.playerId ? { ...p, name: msg.name, avatarColor: msg.avatarColor } : p
            )
          }));
          break;
        case 'PLAY_CARD':
          applyHostAction(state => handlePlayCard(state, msg.playerId, msg.cardIds, msg.targetId));
          break;
        case 'DRAW_CARD':
          applyHostAction(state => handleDrawCard(state, msg.playerId));
          break;
        case 'DEFUSE_KITTEN':
          applyHostAction(state => handleDefuseKitten(state, msg.playerId, msg.insertPosition));
          break;
        case 'RESPOND_FAVOR':
          applyHostAction(state => handleRespondFavor(state, msg.playerId, msg.cardId));
          break;
        case 'CLOSE_SEE_FUTURE':
          applyHostAction(state => handleCloseSeeFuture(state));
          break;
        case 'REORDER_ALTER_FUTURE':
          applyHostAction(state => handleReorderAlterFuture(state, msg.cards));
          break;
        case 'CLOSE_TREASURY':
          applyHostAction(state => handleCloseTreasuryModal(state));
          break;
        case 'PLAY_NOPE':
          applyHostAction(state => handlePlayNope(state, msg.playerId, msg.nopeCardId));
          break;
        case 'PASS_NOPE':
          applyHostAction(state => handleResolveNopeWindow(state));
          break;
        case 'CLEAR_RECEIVED_FAVOR':
          applyHostAction(state => clearReceivedFavorCard(state, msg.playerId));
          break;
        case 'ACKNOWLEDGE_ELIMINATION':
          applyHostAction(state => ({
            ...state,
            phase: 'PLAYING',
            defusingState: null,
            players: state.players.map(p =>
              p.id === msg.playerId ? { ...p, isAlive: false, hand: [] } : p
            )
          }));
          break;
        case 'QUIT_GAME':
          applyHostAction(state => handleQuitGame(state, msg.playerId));
          break;
        case 'REQUEST_SYNC':
          if (gameStateRef.current) {
            realtime.send({ type: 'SYNC_STATE', state: gameStateRef.current });
          }
          break;
      }
    });
    return () => unsub();
  }, []);

  // Automatic Bot Turn AI Runner (Paused when game is paused)
  // Host-only: every client would otherwise run its own independent
  // simulation and drift apart (bot moves, random defuse/nope outcomes, ...).
  useEffect(() => {
    if (!gameState || !localPlayer.isHost || gameState.phase === 'GAME_OVER' || gameState.isPaused) return;

    const currentTurnPlayer = gameState.players.find(p => p.id === gameState.currentTurnPlayerId);
    const isBotTurn = currentTurnPlayer?.isBot && currentTurnPlayer.isAlive;
    const isBotDefusing = gameState.phase === 'DEFUSING' && gameState.players.find(p => p.id === gameState.defusingState?.playerId)?.isBot;
    const isBotFavor = gameState.phase === 'FAVOR_REQUEST' && gameState.players.find(p => p.id === gameState.favorState?.targetId)?.isBot;
    const isBotFuture = (gameState.phase === 'SEEING_FUTURE' || gameState.phase === 'ALTERING_FUTURE') && currentTurnPlayer?.isBot;
    const isBotNope = gameState.phase === 'NOPE_WINDOW';

    if (!isBotTurn && !isBotDefusing && !isBotFavor && !isBotFuture && !isBotNope) return;

    const timer = setTimeout(() => {
      applyHostAction(state => processBotTurn(state));
    }, 1100);

    return () => clearTimeout(timer);
  }, [gameState, localPlayer.isHost]);

  // Automatic Defuse Window Countdown Resolver (10s auto-insert fallback) — host-only
  useEffect(() => {
    if (!gameState || !localPlayer.isHost || gameState.phase !== 'DEFUSING' || !gameState.defusingState) return;

    const delayMs = gameState.defusingState.expiresAt
      ? Math.max(100, gameState.defusingState.expiresAt - Date.now())
      : 10000;

    const timer = setTimeout(() => {
      applyHostAction(state => {
        if (state.phase !== 'DEFUSING' || !state.defusingState) return state;
        const randomPos = Math.floor(Math.random() * (state.drawPile.length + 1));
        return handleDefuseKitten(state, state.defusingState.playerId, randomPos);
      });
    }, delayMs);

    return () => clearTimeout(timer);
  }, [gameState?.phase, gameState?.defusingState?.expiresAt, gameState?.defusingState?.playerId, localPlayer.isHost]);

  // Automatic Nope Window Countdown Resolver — host-only
  useEffect(() => {
    if (!gameState || !localPlayer.isHost || gameState.phase !== 'NOPE_WINDOW' || !gameState.nopeState) return;

    const delayMs = gameState.nopeState.expiresAt
      ? Math.max(100, gameState.nopeState.expiresAt - Date.now())
      : 4500;

    const timer = setTimeout(() => {
      applyHostAction(state => {
        if (state.phase !== 'NOPE_WINDOW' || !state.nopeState) return state;
        return handleResolveNopeWindow(state);
      });
    }, delayMs);

    return () => clearTimeout(timer);
  }, [gameState?.phase, gameState?.nopeState?.expiresAt, gameState?.nopeState?.nopesCount, localPlayer.isHost]);

  // Handlers for lobby flow
  const handleCreateLobbySubmit = (lobbyName: string) => {
    const newHostPlayer: Player = { ...localPlayer, isHost: true, isReady: true };
    setLocalPlayer(newHostPlayer);
    const newRoomId = Math.random().toString(36).substr(2, 6).toUpperCase();

    const initialState = createInitialState(
      newRoomId,
      newHostPlayer,
      lobbyName
    );

    setGameState(initialState);
    saveActiveSession(initialState, newHostPlayer);
    realtime.initRoom(newRoomId, newHostPlayer, true);
    realtime.registerLobby({
      id: newRoomId,
      name: lobbyName,
      hostName: newHostPlayer.name,
      deckName: initialState.selectedDeckName,
      maxPlayers: 6,
      playerCount: 1,
      drinkingMode: initialState.partyModeDrinking
    });
    setShowCreateModal(false);
  };

  const handleSelectDeckNameInLobby = (deckName: string) => {
    if (!gameState || !localPlayer.isHost) return;
    applyHostAction(state => ({ ...state, selectedDeckName: deckName }));
  };

  const handleJoinRoomById = (roomId: string) => {
    // Always join as a fresh non-host, even if this tab previously hosted
    // or was ready in an earlier lobby — never trust leftover local state.
    const joiningPlayer: Player = { ...localPlayer, isHost: false, isReady: false };
    setLocalPlayer(joiningPlayer);
    realtime.initRoom(roomId, joiningPlayer, false);
    // Local placeholder until the host's authoritative SYNC_STATE arrives
    // (sent automatically in response to this client's presence join).
    const placeholder = createInitialState(roomId, joiningPlayer, `Room ${roomId}`);
    gameStateRef.current = placeholder;
    setGameState(placeholder);
    saveActiveSession(placeholder, joiningPlayer);
    setShowJoinModal(false);
  };

  const handleReconnectToSession = () => {
    if (!savedSession) return;
    setLocalPlayer(savedSession.player);

    const restoredState: GameState = {
      ...savedSession.gameState,
      isPaused: false,
      disconnectedPlayerName: null
    };

    gameStateRef.current = restoredState;
    setGameState(restoredState);
    realtime.initRoom(savedSession.roomId, savedSession.player, savedSession.player.isHost);

    // Tell everyone (including the host) that this player is back, so the
    // game drops out of "paused" regardless of who disconnected.
    realtime.send({ type: 'RESUME_GAME', playerName: savedSession.player.name });

    if (savedSession.player.isHost) {
      // The host's own copy is authoritative — broadcast it too so everyone
      // is fully in sync, not just un-paused.
      realtime.send({ type: 'SYNC_STATE', state: restoredState });
    } else {
      // Non-host: our local copy may be stale — ask the host for the
      // current authoritative state instead of trusting what we saved.
      realtime.send({ type: 'REQUEST_SYNC' });
    }

    setSavedSession(null);
  };

  const handleAbandonSession = () => {
    clearActiveSession();
    setSavedSession(null);
  };

  const handleLeaveLobbyExplicit = () => {
    if (gameState) {
      if (localPlayer.isHost) {
        realtime.unregisterLobby(gameState.roomId);
      } else {
        realtime.send({ type: 'PLAYER_LEAVE', playerId: localPlayer.id });
      }
    }
    clearActiveSession();
    setSavedSession(null);
    realtime.leave();
    setGameState(null);
    // Never carry host/ready status over into the next lobby this tab joins or creates.
    setLocalPlayer(prev => ({ ...prev, isHost: false, isReady: false }));
  };

  const handleUpdateProfile = (name: string, avatarColor: string) => {
    setLocalPlayer(prev => ({ ...prev, name, avatarColor }));

    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => ({
        ...state,
        players: state.players.map(p => p.id === localPlayer.id ? { ...p, name, avatarColor } : p)
      }));
    } else {
      realtime.send({ type: 'UPDATE_PROFILE', playerId: localPlayer.id, name, avatarColor });
    }
  };

  const handleToggleReady = () => {
    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => togglePlayerReady(state, localPlayer.id));
    } else {
      realtime.send({ type: 'TOGGLE_READY', playerId: localPlayer.id });
    }
  };

  const handleStartGame = () => {
    if (!gameState || !localPlayer.isHost) return;
    realtime.unregisterLobby(gameState.roomId);
    applyHostAction(state => startGameEngine(state));
  };

  const handleAddBot = () => {
    if (!gameState || !localPlayer.isHost) return;
    applyHostAction(state => addBotToLobby(state));
  };

  const handleRemovePlayer = (targetPlayerId: string) => {
    if (!gameState || !localPlayer.isHost) return;
    applyHostAction(state => removePlayerFromLobby(state, targetPlayerId));
  };

  // Handlers for active gameplay actions. The host applies its own actions
  // directly; everyone else sends a request and waits for the host's
  // SYNC_STATE reply so all clients stay in lockstep.
  const handlePlayCardSubmit = (cardIds: string[], targetId?: string) => {
    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => handlePlayCard(state, localPlayer.id, cardIds, targetId));
    } else {
      realtime.send({ type: 'PLAY_CARD', playerId: localPlayer.id, cardIds, targetId });
    }
  };

  const handleDrawCardSubmit = () => {
    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => handleDrawCard(state, localPlayer.id));
    } else {
      realtime.send({ type: 'DRAW_CARD', playerId: localPlayer.id });
    }
  };

  const handleDefuseKittenSubmit = (insertPosition: number) => {
    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => handleDefuseKitten(state, localPlayer.id, insertPosition));
    } else {
      realtime.send({ type: 'DEFUSE_KITTEN', playerId: localPlayer.id, insertPosition });
    }
  };

  const handleAcknowledgeElimination = () => {
    if (!gameState) return;
    const eliminate = (state: GameState): GameState => ({
      ...state,
      phase: 'PLAYING',
      defusingState: null,
      players: state.players.map(p => p.id === localPlayer.id ? { ...p, isAlive: false, hand: [] } : p)
    });

    if (localPlayer.isHost) {
      applyHostAction(eliminate);
    } else {
      realtime.send({ type: 'ACKNOWLEDGE_ELIMINATION', playerId: localPlayer.id });
    }
  };

  const handleRespondFavorSubmit = (cardId: string) => {
    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => handleRespondFavor(state, localPlayer.id, cardId));
    } else {
      realtime.send({ type: 'RESPOND_FAVOR', playerId: localPlayer.id, cardId });
    }
  };

  const handleCloseSeeFutureSubmit = () => {
    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => handleCloseSeeFuture(state));
    } else {
      realtime.send({ type: 'CLOSE_SEE_FUTURE', playerId: localPlayer.id });
    }
  };

  const handleReorderAlterFutureSubmit = (reorderedCards: Card[]) => {
    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => handleReorderAlterFuture(state, reorderedCards));
    } else {
      realtime.send({ type: 'REORDER_ALTER_FUTURE', playerId: localPlayer.id, cards: reorderedCards });
    }
  };

  const handleCloseTreasurySubmit = () => {
    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => handleCloseTreasuryModal(state));
    } else {
      realtime.send({ type: 'CLOSE_TREASURY', playerId: localPlayer.id });
    }
  };

  const handleClearReceivedFavorSubmit = () => {
    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => clearReceivedFavorCard(state, localPlayer.id));
    } else {
      realtime.send({ type: 'CLEAR_RECEIVED_FAVOR', playerId: localPlayer.id });
    }
  };

  const handlePlayNopeSubmit = (nopeCardId: string) => {
    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => handlePlayNope(state, localPlayer.id, nopeCardId));
    } else {
      realtime.send({ type: 'PLAY_NOPE', playerId: localPlayer.id, nopeCardId });
    }
  };

  const handlePassNopeSubmit = () => {
    if (!gameState) return;
    if (localPlayer.isHost) {
      applyHostAction(state => handleResolveNopeWindow(state));
    } else {
      realtime.send({ type: 'PASS_NOPE', playerId: localPlayer.id });
    }
  };

  const handleQuitGameSubmit = () => {
    if (gameState) {
      if (localPlayer.isHost) {
        applyHostAction(state => handleQuitGame(state, localPlayer.id));
      } else {
        realtime.send({ type: 'QUIT_GAME', playerId: localPlayer.id });
      }
    }

    clearActiveSession();
    setSavedSession(null);
    realtime.leave();
    setGameState(null);
    setLocalPlayer(prev => ({ ...prev, isHost: false, isReady: false }));
  };

  // Screen 1: Main Menu
  if (!gameState) {
    return (
      <div className="w-full min-h-screen flex flex-col justify-between items-center bg-dark-950 text-white relative overflow-y-auto px-4 safe-pt safe-pb">
        
        {/* Glowing Background Orbs */}
        <div className="absolute top-1/4 -left-20 w-80 h-80 rounded-full bg-brand-600/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/3 -right-20 w-80 h-80 rounded-full bg-purple-600/20 blur-3xl pointer-events-none" />

        {/* Top Header Bar with Language & Settings */}
        <header className="w-full max-w-md flex items-center justify-between z-10 pt-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-slate-400 bg-dark-900/80 px-3 py-1 rounded-full border border-slate-800 backdrop-blur-md">
              🌐 {lang}
            </span>
          </div>

          <button
            onClick={() => setShowSettingsModal(true)}
            className="p-2.5 rounded-2xl bg-dark-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-all touch-btn backdrop-blur-md shadow-lg"
            title={t.settings}
          >
            <Settings size={20} />
          </button>
        </header>

        {/* Hero Banner Section */}
        <main className="w-full max-w-md flex flex-col items-center gap-8 z-10 my-auto py-6">
          
          {/* Animated 3D Floating Hero Logo */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, type: 'spring' }}
            className="flex flex-col items-center gap-3 text-center"
          >
            <div className="relative">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-brand-600 via-purple-600 to-rose-500 p-0.5 shadow-2xl shadow-brand-500/40 animate-pulse">
                <div className="w-full h-full bg-dark-950 rounded-[22px] flex items-center justify-center border border-white/20">
                  <Flame size={44} className="text-brand-400 animate-bounce" />
                </div>
              </div>
              <span className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[9px] uppercase tracking-widest shadow-lg border border-amber-300 flex items-center gap-1">
                <Sparkles size={10} /> Party
              </span>
            </div>

            <div className="flex flex-col gap-1 mt-2">
              <h1 className="font-heading font-black text-3xl sm:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-purple-300 to-rose-400 tracking-tight uppercase">
                DrinkInGame
              </h1>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                The Drunken Kitten Edition
              </p>
            </div>
          </motion.div>

          {/* Action CTAs */}
          <div className="w-full flex flex-col gap-3.5 pt-2">
            
            {/* BUTTON 1: CREATE LOBBY */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowCreateModal(true)}
              className="w-full py-4 bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 hover:from-brand-500 hover:to-purple-500 text-white font-heading font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl shadow-indigo-500/25 flex items-center justify-center gap-2.5 touch-btn border border-white/15 relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              <Plus size={20} strokeWidth={3} className="text-amber-300" />
              <span>{t.createLobby}</span>
            </motion.button>

            {/* BUTTON 2: JOIN LOBBY */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowJoinModal(true)}
              className="w-full py-4 bg-dark-900/90 hover:bg-dark-800 text-slate-100 border border-slate-700/80 font-heading font-black text-sm uppercase tracking-wider rounded-2xl shadow-lg flex items-center justify-center gap-2.5 touch-btn backdrop-blur-md relative"
            >
              <LogIn size={20} className="text-cyan-400" />
              <span>{t.joinLobby}</span>
              {activeLobbies.length > 0 && (
                <span className="absolute right-4 px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 text-[9px] font-mono font-bold animate-pulse">
                  {activeLobbies.length} online
                </span>
              )}
            </motion.button>

            {/* BUTTON 3: DECK COLLECTION / COLLEZIONE */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowCollectionModal(true)}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-950/80 via-dark-900 to-emerald-950/80 hover:border-cyan-400 text-cyan-300 border border-cyan-500/40 font-heading font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg flex items-center justify-center gap-2.5 touch-btn backdrop-blur-md"
            >
              <Layers size={18} className="text-cyan-400" />
              <span>{lang === 'ITA' ? 'Collezione Mazzi' : 'Deck Collection'}</span>
            </motion.button>

          </div>

        </main>

        {/* Footer */}
        <footer className="text-[10px] text-slate-500 font-bold uppercase tracking-widest z-10 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
          <span>DrinkInGame · {lang}</span>
        </footer>

        {/* Reconnect Prompt Modal */}
        {savedSession && (
          <ReconnectModal
            lang={lang}
            roomName={savedSession.roomName}
            roomId={savedSession.roomId}
            onReconnect={handleReconnectToSession}
            onAbandon={handleAbandonSession}
          />
        )}

        {/* Modals */}
        {showSettingsModal && (
          <SettingsModal
            lang={lang}
            onSelectLanguage={setLang}
            onClose={() => setShowSettingsModal(false)}
          />
        )}

        {showCreateModal && (
          <CreateLobbyModal
            lang={lang}
            onCreateLobby={handleCreateLobbySubmit}
            onClose={() => setShowCreateModal(false)}
          />
        )}

        {showJoinModal && (
          <JoinLobbyModal
            lang={lang}
            lobbies={activeLobbies}
            onJoinRoom={handleJoinRoomById}
            onClose={() => setShowJoinModal(false)}
          />
        )}

        {showCollectionModal && (
          <CollectionModal
            lang={lang}
            onClose={() => setShowCollectionModal(false)}
          />
        )}

      </div>
    );
  }

  // Screen 2: Lobby Room Screen
  if (gameState.phase === 'LOBBY') {
    return (
      <div className="w-full h-screen h-[100dvh] max-h-[100dvh] flex flex-col bg-dark-950 text-white relative overflow-hidden safe-pt safe-pb">
        <Suspense fallback={<ScreenLoadingFallback />}>
          <LobbyView
            lang={lang}
            player={localPlayer}
            players={gameState.players}
            roomId={gameState.roomId}
            roomName={gameState.roomName}
            deckName={gameState.selectedDeckName}
            isHost={localPlayer.isHost}
            onUpdatePlayer={handleUpdateProfile}
            onToggleReady={handleToggleReady}
            onStartGame={handleStartGame}
            onAddBot={handleAddBot}
            onRemovePlayer={handleRemovePlayer}
            onLeaveLobby={handleLeaveLobbyExplicit}
            onSelectDeckName={handleSelectDeckNameInLobby}
            partyModeDrinking={gameState.partyModeDrinking}
          />
        </Suspense>
      </div>
    );
  }

  // Screen 3: Game Board Screen
  return (
    <>
      <Suspense fallback={<ScreenLoadingFallback />}>
        <GameBoard
          lang={lang}
          onSelectLanguage={setLang}
          gameState={gameState}
          localPlayerId={localPlayer.id}
          onPlayCard={handlePlayCardSubmit}
          onDrawCard={handleDrawCardSubmit}
          onDefuseKitten={handleDefuseKittenSubmit}
          onAcknowledgeElimination={handleAcknowledgeElimination}
          onRespondFavor={handleRespondFavorSubmit}
          onCloseSeeFuture={handleCloseSeeFutureSubmit}
          onReorderAlterFuture={handleReorderAlterFutureSubmit}
          onCloseTreasuryModal={handleCloseTreasurySubmit}
          onPlayNope={handlePlayNopeSubmit}
          onPassNope={handlePassNopeSubmit}
          onPlayAgain={handleLeaveLobbyExplicit}
          onQuitGame={handleQuitGameSubmit}
          onClearReceivedFavor={handleClearReceivedFavorSubmit}
        />
      </Suspense>

      {/* Game Paused Overlay */}
      {gameState.isPaused && (
        <GamePausedOverlay
          lang={lang}
          disconnectedPlayerName={gameState.disconnectedPlayerName}
        />
      )}
    </>
  );
}
