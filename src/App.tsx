import React, { useState, useEffect } from 'react';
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
import { LobbyView } from './components/LobbyView';
import { GameBoard } from './components/GameBoard';
import { SettingsModal } from './components/SettingsModal';
import { CreateLobbyModal } from './components/CreateLobbyModal';
import { JoinLobbyModal } from './components/JoinLobbyModal';
import { CollectionModal } from './components/CollectionModal';
import { ReconnectModal } from './components/ReconnectModal';
import { GamePausedOverlay } from './components/GamePausedOverlay';
import { Settings, Plus, LogIn, Layers, Flame, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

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

  const [activeLobbies] = useState<GameLobby[]>([]);

  // Modals state
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showCollectionModal, setShowCollectionModal] = useState(false);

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
        setGameState(msg.state);
      } else if (msg.type === 'PAUSE_GAME') {
        setGameState(prev => prev ? {
          ...prev,
          isPaused: true,
          disconnectedPlayerName: msg.playerName
        } : prev);
      } else if (msg.type === 'RESUME_GAME') {
        setGameState(prev => prev ? {
          ...prev,
          isPaused: false,
          disconnectedPlayerName: null
        } : prev);
      }
    });
    return () => unsub();
  }, []);

  // Automatic Bot Turn AI Runner (Paused when game is paused)
  useEffect(() => {
    if (!gameState || gameState.phase === 'GAME_OVER' || gameState.isPaused) return;

    const currentTurnPlayer = gameState.players.find(p => p.id === gameState.currentTurnPlayerId);
    const isBotTurn = currentTurnPlayer?.isBot && currentTurnPlayer.isAlive;
    const isBotDefusing = gameState.phase === 'DEFUSING' && gameState.players.find(p => p.id === gameState.defusingState?.playerId)?.isBot;
    const isBotFavor = gameState.phase === 'FAVOR_REQUEST' && gameState.players.find(p => p.id === gameState.favorState?.targetId)?.isBot;
    const isBotFuture = (gameState.phase === 'SEEING_FUTURE' || gameState.phase === 'ALTERING_FUTURE') && currentTurnPlayer?.isBot;
    const isBotNope = gameState.phase === 'NOPE_WINDOW';

    if (!isBotTurn && !isBotDefusing && !isBotFavor && !isBotFuture && !isBotNope) return;

    const timer = setTimeout(() => {
      setGameState(prev => prev ? processBotTurn(prev) : prev);
    }, 1100);

    return () => clearTimeout(timer);
  }, [gameState]);

  // Automatic Defuse Window Countdown Resolver (10s auto-insert fallback)
  useEffect(() => {
    if (!gameState || gameState.phase !== 'DEFUSING' || !gameState.defusingState) return;

    const delayMs = gameState.defusingState.expiresAt 
      ? Math.max(100, gameState.defusingState.expiresAt - Date.now())
      : 10000;

    const timer = setTimeout(() => {
      setGameState(prev => {
        if (!prev || prev.phase !== 'DEFUSING' || !prev.defusingState) return prev;
        const randomPos = Math.floor(Math.random() * (prev.drawPile.length + 1));
        return handleDefuseKitten(prev, prev.defusingState.playerId, randomPos);
      });
    }, delayMs);

    return () => clearTimeout(timer);
  }, [gameState?.phase, gameState?.defusingState?.expiresAt, gameState?.defusingState?.playerId]);

  // Automatic Nope Window Countdown Resolver
  useEffect(() => {
    if (!gameState || gameState.phase !== 'NOPE_WINDOW' || !gameState.nopeState) return;

    const delayMs = gameState.nopeState.expiresAt 
      ? Math.max(100, gameState.nopeState.expiresAt - Date.now())
      : 4500;

    const timer = setTimeout(() => {
      setGameState(prev => {
        if (!prev || prev.phase !== 'NOPE_WINDOW' || !prev.nopeState) return prev;
        return handleResolveNopeWindow(prev);
      });
    }, delayMs);

    return () => clearTimeout(timer);
  }, [gameState?.phase, gameState?.nopeState?.expiresAt, gameState?.nopeState?.nopesCount]);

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
    setShowCreateModal(false);
  };

  const handleSelectDeckNameInLobby = (deckName: string) => {
    if (!gameState) return;
    setGameState(prev => prev ? { ...prev, selectedDeckName: deckName } : prev);
  };

  const handleJoinRoomById = (roomId: string) => {
    realtime.initRoom(roomId, localPlayer, false);
    setGameState(prev => {
      const next = prev ? addPlayerToLobby(prev, localPlayer) : createInitialState(roomId, localPlayer, `Room ${roomId}`);
      saveActiveSession(next, localPlayer);
      return next;
    });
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

    setGameState(restoredState);
    realtime.initRoom(savedSession.roomId, savedSession.player, savedSession.player.isHost);
    realtime.send({
      type: 'SYNC_STATE',
      state: restoredState
    });

    setSavedSession(null);
  };

  const handleAbandonSession = () => {
    clearActiveSession();
    setSavedSession(null);
  };

  const handleLeaveLobbyExplicit = () => {
    clearActiveSession();
    setSavedSession(null);
    realtime.leave();
    setGameState(null);
  };

  const handleUpdateProfile = (name: string, avatarColor: string) => {
    setLocalPlayer(prev => ({ ...prev, name, avatarColor: avatarColor as Player['avatarColor'] }));
    setGameState(prev => {
      if (!prev) return null;
      const updated = {
        ...prev,
        players: prev.players.map(p => 
          p.id === localPlayer.id ? { ...p, name, avatarColor: avatarColor as Player['avatarColor'] } : p
        )
      };
      saveActiveSession(updated, updated.players.find(p => p.id === localPlayer.id) || localPlayer);
      return updated;
    });
  };

  const handleToggleReady = () => {
    if (!gameState) return;
    setGameState(prev => prev ? togglePlayerReady(prev, localPlayer.id) : prev);
  };

  const handleStartGame = () => {
    if (!gameState) return;
    setGameState(prev => prev ? startGameEngine(prev) : prev);
  };

  const handleAddBot = () => {
    if (!gameState) return;
    setGameState(prev => prev ? addBotToLobby(prev) : prev);
  };

  const handleRemovePlayer = (targetPlayerId: string) => {
    if (!gameState) return;
    setGameState(prev => prev ? removePlayerFromLobby(prev, targetPlayerId) : prev);
  };

  // Handlers for active gameplay actions
  const handlePlayCardSubmit = (cardIds: string[], targetId?: string) => {
    if (!gameState) return;
    setGameState(prev => prev ? handlePlayCard(prev, localPlayer.id, cardIds, targetId) : prev);
  };

  const handleDrawCardSubmit = () => {
    if (!gameState) return;
    setGameState(prev => prev ? handleDrawCard(prev, localPlayer.id) : prev);
  };

  const handleDefuseKittenSubmit = (insertPosition: number) => {
    if (!gameState) return;
    setGameState(prev => prev ? handleDefuseKitten(prev, localPlayer.id, insertPosition) : prev);
  };

  const handleAcknowledgeElimination = () => {
    if (!gameState) return;
    setGameState(prev => {
      if (!prev) return prev;
      const updatedPlayers = prev.players.map(p => 
        p.id === localPlayer.id ? { ...p, isAlive: false, hand: [] } : p
      );
      return {
        ...prev,
        phase: 'PLAYING',
        defusingState: null,
        players: updatedPlayers
      };
    });
  };

  const handleRespondFavorSubmit = (cardId: string) => {
    if (!gameState) return;
    setGameState(prev => prev ? handleRespondFavor(prev, localPlayer.id, cardId) : prev);
  };

  const handleCloseSeeFutureSubmit = () => {
    if (!gameState) return;
    setGameState(prev => prev ? handleCloseSeeFuture(prev) : prev);
  };

  const handleReorderAlterFutureSubmit = (reorderedCards: Card[]) => {
    if (!gameState) return;
    setGameState(prev => prev ? handleReorderAlterFuture(prev, reorderedCards) : prev);
  };

  const handleCloseTreasurySubmit = () => {
    if (!gameState) return;
    setGameState(prev => prev ? handleCloseTreasuryModal(prev) : prev);
  };

  const handleClearReceivedFavorSubmit = () => {
    if (!gameState) return;
    setGameState(prev => prev ? clearReceivedFavorCard(prev, localPlayer.id) : prev);
  };

  const handlePlayNopeSubmit = (nopeCardId: string) => {
    if (!gameState) return;
    setGameState(prev => prev ? handlePlayNope(prev, localPlayer.id, nopeCardId) : prev);
  };

  const handlePassNopeSubmit = () => {
    if (!gameState) return;
    setGameState(prev => prev ? handleResolveNopeWindow(prev) : prev);
  };

  const handleQuitGameSubmit = () => {
    if (!gameState) return;
    const nextState = handleQuitGame(gameState, localPlayer.id);

    // Sync updated state (with elimination & turn advancement) to other players
    realtime.send({
      type: 'SYNC_STATE',
      state: nextState
    });

    clearActiveSession();
    setSavedSession(null);
    realtime.leave();
    setGameState(null);
  };

  // Screen 1: Main Menu
  if (!gameState) {
    return (
      <div className="w-full min-h-screen flex flex-col justify-between items-center bg-dark-950 text-white relative overflow-y-auto p-4">
        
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
      <div className="w-full min-h-screen flex flex-col bg-dark-950 text-white relative overflow-y-auto">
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
      </div>
    );
  }

  // Screen 3: Game Board Screen
  return (
    <>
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
