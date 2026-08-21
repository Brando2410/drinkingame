import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GameState, Player, Card } from '../types/game';
import { Language, translations } from '../lib/i18n';
import { PlayerAvatar } from './PlayerAvatar';
import { AvatarFrame } from './AvatarFrame';
import { CardComponent } from './CardComponent';
import { HandCarousel } from './HandCarousel';
import { ActionLog } from './ActionLog';
import { TopHeader } from './TopHeader';
import { SettingsModal } from './SettingsModal';
import { SelectTargetModal } from './SelectTargetModal';
import { ReceivedFavorModal } from './ReceivedFavorModal';
import { ExplodingKittenModal } from './ExplodingKittenModal';
import { SeeFutureModal } from './SeeFutureModal';
import { AlterFutureModal } from './AlterFutureModal';
import { FavorModal } from './FavorModal';
import { GameOverModal } from './GameOverModal';
import { PartyRulesModal } from './PartyRulesModal';
import { DiscardPileModal } from './DiscardPileModal';
import { NopeWindowModal } from './NopeWindowModal';
import { KittenTreasuryModal } from './KittenTreasuryModal';
import { ExplosionVideoModal } from './ExplosionVideoModal';
import { Layers, Flame, LogOut, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { triggerVibration, VIBRATION_PATTERNS } from '../lib/vibration';
import { playDrawSound, playShuffleSound, playErrorSound, playCardPlaySound, playAttackSound, playCardAcquiredSound } from '../lib/sound';

interface GameBoardProps {
  lang?: Language;
  onSelectLanguage?: (lang: Language) => void;
  gameState: GameState;
  localPlayerId: string;
  onPlayCard: (cardIds: string[], targetId?: string) => void;
  onDrawCard: () => void;
  onDefuseKitten: (insertPosition: number) => void;
  onAcknowledgeElimination: () => void;
  onRespondFavor: (cardId: string) => void;
  onCloseSeeFuture: () => void;
  onReorderAlterFuture: (reorderedCards: Card[]) => void;
  onCloseTreasuryModal?: () => void;
  onPlayNope: (nopeCardId: string) => void;
  onPassNope: () => void;
  onPlayAgain: () => void;
  onQuitGame: () => void;
  onClearReceivedFavor?: () => void;
}

const avatarColorGradients: Record<string, string> = {
  rose: 'from-rose-500 to-pink-600 border-rose-300',
  cyan: 'from-cyan-500 to-blue-600 border-cyan-300',
  amber: 'from-amber-500 to-orange-600 border-amber-300',
  emerald: 'from-emerald-500 to-teal-600 border-emerald-300',
  purple: 'from-purple-500 to-indigo-600 border-purple-300',
  indigo: 'from-indigo-500 to-purple-600 border-indigo-300',
  blue: 'from-blue-600 to-indigo-700 border-blue-300'
};

export const GameBoard: React.FC<GameBoardProps> = ({
  lang = 'EN',
  onSelectLanguage = () => {},
  gameState,
  localPlayerId,
  onPlayCard,
  onDrawCard,
  onDefuseKitten,
  onAcknowledgeElimination,
  onRespondFavor,
  onCloseSeeFuture,
  onReorderAlterFuture,
  onCloseTreasuryModal = () => {},
  onPlayNope,
  onPassNope,
  onPlayAgain,
  onQuitGame,
  onClearReceivedFavor
}) => {
  const t = translations[lang];
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [showQuitModal, setShowQuitModal] = useState(false);

  // Target Selection Modal State for targeted cards
  const [pendingTargetCard, setPendingTargetCard] = useState<{
    cardIds: string[];
    cardType?: string;
  } | null>(null);

  // Dismissed Favor Modal Key tracking
  const [dismissedFavorKey, setDismissedFavorKey] = useState<string | null>(null);

  // Flying Card Animation State (Draw / Local Play / Opponent Play)
  const [flyingCard, setFlyingCard] = useState<{
    type: 'draw' | 'play' | 'opponentPlay';
    card?: Card;
    key: string;
  } | null>(null);

  const prevTopDiscardIdRef = useRef<string | null>(null);
  const prevTurnPlayerRef = useRef<string | null>(null);
  const prevPhaseRef = useRef<string | null>(null);
  const prevDrawPileLengthRef = useRef<number>(gameState.drawPile.length);
  const prevNopeCountRef = useRef<number>(gameState.nopeState?.nopesCount || 0);
  const prevTreasuryCardKeyRef = useRef<string | null>(null);
  const prevFavorCardKeyRef = useRef<string | null>(null);

  // Explosion Video Modal State
  const [showExplosionVideo, setShowExplosionVideo] = useState<{ playerName: string } | null>(null);
  const prevAlivePlayerIdsRef = useRef<string[]>(gameState.players.filter(p => p.isAlive).map(p => p.id));

  // Trigger Explosion Video Modal when ANY player (local, opponent, or bot) is eliminated
  useEffect(() => {
    if (!gameState) return;
    const currentAliveIds = gameState.players.filter(p => p.isAlive).map(p => p.id);

    if (prevAlivePlayerIdsRef.current.length > 0 && prevAlivePlayerIdsRef.current.length > currentAliveIds.length) {
      const eliminatedId = prevAlivePlayerIdsRef.current.find(id => !currentAliveIds.includes(id));
      const eliminatedPlayer = gameState.players.find(p => p.id === eliminatedId);
      if (eliminatedPlayer) {
        setShowExplosionVideo({ playerName: eliminatedPlayer.name });
      }
    }

    prevAlivePlayerIdsRef.current = currentAliveIds;
  }, [gameState.players]);

  const avatarContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll avatar container to keep current turn player smoothly framed and in view
  useEffect(() => {
    if (!gameState) return;
    const activeAvatarEl = document.getElementById(`player_avatar_${gameState.currentTurnPlayerId}`);
    if (activeAvatarEl && avatarContainerRef.current) {
      activeAvatarEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [gameState.currentTurnPlayerId]);

  // Trigger Haptic Vibration when turn starts or Exploding Kitten is drawn
  useEffect(() => {
    if (!gameState) return;

    // Trigger 1: Turn starts for local player
    if (
      gameState.phase === 'PLAYING' &&
      gameState.currentTurnPlayerId === localPlayerId &&
      prevTurnPlayerRef.current !== localPlayerId
    ) {
      triggerVibration(VIBRATION_PATTERNS.YOUR_TURN);
    }
    prevTurnPlayerRef.current = gameState.currentTurnPlayerId;

    // Trigger 2: Exploding Kitten drawn by local player
    if (
      gameState.phase === 'DEFUSING' &&
      gameState.defusingState?.playerId === localPlayerId &&
      prevPhaseRef.current !== 'DEFUSING'
    ) {
      triggerVibration(VIBRATION_PATTERNS.EXPLODING_KITTEN);
    }
    prevPhaseRef.current = gameState.phase;

  }, [gameState.phase, gameState.currentTurnPlayerId, gameState.defusingState, localPlayerId]);

  // 1. Audio Trigger: Play Draw Sound when ANY player (local, opponent, or bot) draws a card
  useEffect(() => {
    if (!gameState) return;
    const currentLength = gameState.drawPile.length;
    if (prevDrawPileLengthRef.current > currentLength && prevDrawPileLengthRef.current > 0) {
      playDrawSound();
    }
    prevDrawPileLengthRef.current = currentLength;
  }, [gameState.drawPile.length]);



  // 3. Audio Trigger: Play Card Acquired Level Up Sound ONLY for the local player receiving a card via Treasury or Favor/Gift
  useEffect(() => {
    if (!gameState) return;

    // Check Treasury Card Acquisition for Local Player
    if (gameState.treasuryDrawState && gameState.treasuryDrawState.playerId === localPlayerId) {
      const treasuryKey = `${gameState.treasuryDrawState.playerId}_${gameState.treasuryDrawState.drawnCard.id}`;
      if (prevTreasuryCardKeyRef.current !== treasuryKey) {
        prevTreasuryCardKeyRef.current = treasuryKey;
        playCardAcquiredSound();
      }
    }

    // Check Favor/Gift Card Acquisition for Local Player
    if (gameState.receivedFavorCard && gameState.receivedFavorCard.receiverId === localPlayerId) {
      const favorKey = `${gameState.receivedFavorCard.receiverId}_${gameState.receivedFavorCard.card.id}`;
      if (prevFavorCardKeyRef.current !== favorKey) {
        prevFavorCardKeyRef.current = favorKey;
        playCardAcquiredSound();
      }
    }
  }, [gameState.treasuryDrawState, gameState.receivedFavorCard, localPlayerId]);

  // 3. Audio & Visual Trigger: Opponents / Bots playing cards (Shuffle, Attacks, Nopes, General)
  useEffect(() => {
    const topDiscard = gameState.discardPile[0];
    if (!topDiscard || topDiscard.id === prevTopDiscardIdRef.current) return;

    prevTopDiscardIdRef.current = topDiscard.id;

    const playedByOther = topDiscard.playedByPlayerName && topDiscard.playedByPlayerName !== gameState.players.find(p => p.id === localPlayerId)?.name;

    if (topDiscard.type === 'SHUFFLE') {
      playShuffleSound();
    } else if (playedByOther) {
      if (topDiscard.type === 'ATTACK' || topDiscard.type === 'TARGETED_ATTACK' || topDiscard.type === 'PERSONAL_ATTACK') {
        playAttackSound();
      } else {
        playCardPlaySound();
      }
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    if (playedByOther && gameState.activeAction) {
      setFlyingCard({
        type: 'opponentPlay',
        card: topDiscard,
        key: `opp_play_${topDiscard.id}_${Date.now()}`
      });

      timer = setTimeout(() => {
        setFlyingCard(null);
      }, 750);
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [gameState.discardPile, gameState.activeAction, localPlayerId, gameState.players]);

  const localPlayer = gameState.players.find(p => p.id === localPlayerId);
  const isCurrentTurn = gameState.currentTurnPlayerId === localPlayerId;
  const currentTurnPlayer = gameState.players.find(p => p.id === gameState.currentTurnPlayerId);

  const topDiscardCard = gameState.discardPile[0];

  // Stable Avatar Ordering: Alive players stay in fixed initial order, dead players move to the end!
  const orderedPlayers = useMemo(() => {
    const alivePlayers = gameState.players.filter(p => p.isAlive);
    const deadPlayers = gameState.players.filter(p => !p.isAlive);
    return [...alivePlayers, ...deadPlayers];
  }, [gameState.players]);

  const executePlayCard = (cardIds: string[], targetId?: string) => {
    const playedCard = localPlayer?.hand.find(c => cardIds.includes(c.id));
    if (playedCard && playedCard.type === 'SHUFFLE') {
      playShuffleSound();
    }
    onPlayCard(cardIds, targetId);
  };

  const handlePlayCardSubmit = (cardIds: string[]) => {
    const playedCard = localPlayer?.hand.find(c => cardIds.includes(c.id));
    if (!playedCard) return;

    // Defuse, Nope, and Kitten cards cannot be played directly during regular turns
    if (playedCard.type === 'SOBRIETY_DEFUSE' || playedCard.type === 'NOPE' || playedCard.type === 'EXPLODING_KITTEN') {
      return;
    }

    // If card requires selecting a target player (e.g. TARGETED_ATTACK, FAVOR), trigger Target Modal!
    if (playedCard.type === 'TARGETED_ATTACK' || playedCard.type === 'FAVOR') {
      const eligibleTargets = playedCard.type === 'TARGETED_ATTACK'
        ? gameState.players.filter(p => p.isAlive)
        : gameState.players.filter(p => p.id !== localPlayerId && p.isAlive && p.hand.length > 0);

      if (eligibleTargets.length === 1) {
        executePlayCard(cardIds, eligibleTargets[0].id);
        return;
      }

      if (eligibleTargets.length > 1) {
        setPendingTargetCard({ cardIds, cardType: playedCard.type });
        return;
      }
    }

    executePlayCard(cardIds);
  };

  const handleConfirmTargetSelection = (targetId: string) => {
    if (pendingTargetCard) {
      executePlayCard(pendingTargetCard.cardIds, targetId);
      setPendingTargetCard(null);
    }
  };

  const handleDrawCardAnimated = () => {
    playDrawSound();
    const topCard = gameState.drawPile[0];
    setFlyingCard({ type: 'draw', card: topCard, key: `draw_${Date.now()}` });
    onDrawCard();
    setTimeout(() => setFlyingCard(null), 1150);
  };

  const currentFavorKey = gameState.receivedFavorCard 
    ? `${gameState.receivedFavorCard.receiverId}_${gameState.receivedFavorCard.card.id}` 
    : null;

  const showReceivedFavorModal = 
    gameState.receivedFavorCard &&
    gameState.receivedFavorCard.receiverId === localPlayerId &&
    currentFavorKey !== dismissedFavorKey;

  if (!localPlayer) return null;

  return (
    <div className="w-full h-screen h-[100dvh] max-h-[100dvh] flex flex-col justify-between items-center relative overflow-hidden bg-gradient-to-b from-black/60 via-black/25 to-black/75 backdrop-blur-[1px] select-none safe-pt safe-pb">
      
      {/* Flying Animated Card Transition (Draw / Local Play / Opponent Play) */}
      <AnimatePresence>
        {flyingCard && (
          <motion.div
            key={flyingCard.key}
            initial={
              flyingCard.type === 'draw'
                ? { x: 75, y: -30, scale: 0.85, rotate: 15, opacity: 1 }
                : flyingCard.type === 'opponentPlay'
                ? { x: -80, y: -210, scale: 0.65, rotate: -20, opacity: 1 }
                : { x: 0, y: 190, scale: 1, rotate: 0, opacity: 1 }
            }
            animate={
              flyingCard.type === 'draw'
                ? { x: 0, y: 190, scale: 0.9, rotate: 0, opacity: 0 }
                : flyingCard.type === 'opponentPlay'
                ? { x: -75, y: -30, scale: 0.85, rotate: -10, opacity: 1 }
                : { x: -75, y: -30, scale: 0.85, rotate: -15, opacity: 1 }
            }
            exit={{ opacity: 0 }}
            transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed z-50 pointer-events-none top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 shadow-2xl ${
              flyingCard.type === 'opponentPlay' ? 'ring-4 ring-cyan-400/80 rounded-2xl shadow-cyan-500/50' : ''
            }`}
          >
            <CardComponent
              card={flyingCard.card || { type: 'EXPLODING_KITTEN', title: 'Kitten', subtitle: '', ruleText: '', description: '', category: 'special', colorScheme: 'black', id: 'fly' }}
              lang={lang}
              size="md"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header */}
      <TopHeader
        lang={lang}
        onOpenSettings={() => setShowSettingsModal(true)}
        unreadLogsCount={gameState.logs.length}
      />

      {/* Active Truce Banner */}
      {gameState.truceState?.active && (
        <div className="w-full bg-gradient-to-r from-blue-950 via-cyan-950 to-blue-950 border-y border-cyan-400/60 py-1.5 px-4 text-center flex items-center justify-center gap-2 shadow-lg z-30 animate-pulse">
          <Shield className="w-4 h-4 text-cyan-300 shrink-0" />
          <span className="text-[11px] font-bold text-cyan-200 uppercase tracking-wide">
            {t.truceBanner || 'TRUCE IN EFFECT: Attack cards disabled until next turn of'} <span className="text-white font-black underline">{gameState.truceState.playerUntilName}</span>
          </span>
        </div>
      )}

      {/* All Players Row (Stable Fixed Order, Active Turn Player Framed & Auto-scrolled) */}
      <div className="w-full max-w-md px-3 pt-1 shrink-0 z-10">
        <div ref={avatarContainerRef} className="flex items-center gap-3 overflow-x-auto pt-3 pb-1 px-1 no-scrollbar scroll-smooth">
          <AnimatePresence mode="popLayout">
            {orderedPlayers.map(p => (
              <motion.div
                key={p.id}
                id={`player_avatar_${p.id}`}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                className="shrink-0"
              >
                <PlayerAvatar player={p} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Center Poker Table Area */}
      <div className="w-full max-w-md my-auto px-4 py-1 flex items-center justify-around shrink-0 z-10">
        
        {/* Discard Pile (Left Side - Clickable to view played cards history) */}
        <div className="flex flex-col items-center gap-2">
          <div
            onClick={() => setShowDiscardModal(true)}
            className="relative cursor-pointer hover:scale-105 transition-transform"
            title={lang === 'ITA' ? 'Vedi carte scartate' : 'View discard pile'}
          >
            {topDiscardCard ? (
              <>
                <CardComponent card={topDiscardCard} lang={lang} size="md" disabled />
                {topDiscardCard.playedByPlayerName && (
                  <div
                    title={`Played by ${topDiscardCard.playedByPlayerName}`}
                    className="absolute -top-3 -right-3 z-30 pointer-events-none"
                  >
                    <AvatarFrame
                      avatarColor={topDiscardCard.playedByAvatarColor}
                      name={topDiscardCard.playedByPlayerName}
                      size="sm"
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="w-32 h-48 rounded-2xl border-2 border-dashed border-slate-800/80 bg-dark-950/40 flex flex-col items-center justify-center text-slate-600 text-xs italic font-bold">
                Empty
              </div>
            )}
          </div>
        </div>

        {/* Draw Pile (Right Side - Draw Button centered inside the Deck) */}
        <div className="flex flex-col items-center gap-2">
          {/* Turn Indicator (moved here from each player avatar) */}
          {currentTurnPlayer?.isAlive && (
            <span className={`px-2.5 py-0.5 text-[9px] font-mono font-black uppercase tracking-tight rounded-full flex items-center justify-center shadow-md ${
              isCurrentTurn ? 'bg-amber-400 text-slate-950 shadow-amber-400/50' : 'bg-cyan-400 text-slate-950'
            }`}>
              {isCurrentTurn ? (lang === 'ITA' ? 'Il tuo turno' : 'Your turn') : currentTurnPlayer.name}
              {currentTurnPlayer.turnsLeft > 1 ? ` ×${currentTurnPlayer.turnsLeft}` : ''}
            </span>
          )}
          <div className={`relative rounded-2xl transition-all ${
            isCurrentTurn && localPlayer.isAlive 
              ? 'p-[1.5px] overflow-hidden shadow-xl shadow-emerald-500/30' 
              : ''
          }`}>
            {isCurrentTurn && localPlayer.isAlive && (
              <div className="absolute -inset-[150%] bg-[conic-gradient(from_0deg,#10b981,#ffffff,#06b6d4,#ffffff,#10b981)] animate-spin-border pointer-events-none opacity-90" />
            )}
            <div className="relative z-10 rounded-[14.5px] overflow-hidden bg-dark-950">
              <CardComponent
                card={gameState.drawPile[0] || { type: 'EXPLODING_KITTEN', title: 'Empty', subtitle: '', ruleText: '', description: '', category: 'special', colorScheme: 'black', id: 'empty' }}
                lang={lang}
                isFaceDown
                onClick={isCurrentTurn && localPlayer.isAlive ? handleDrawCardAnimated : undefined}
                disabled={!isCurrentTurn || !localPlayer.isAlive}
                size="md"
              >
                {/* Base Draw Button inside Draw Pile */}
                {isCurrentTurn && localPlayer.isAlive && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDrawCardAnimated();
                    }}
                    className="w-full py-2 px-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-heading font-black text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 touch-btn transition-colors shadow-xl border border-emerald-300/40"
                  >
                    <Flame size={14} className="text-amber-300 animate-bounce" />
                    <span>{t.drawCard || (lang === 'ITA' ? 'Pesca' : 'Draw')}</span>
                  </button>
                )}
              </CardComponent>
            </div>
          </div>
          <span className="text-xs font-mono font-extrabold text-brand-400 bg-dark-900 px-3 py-0.5 rounded-full border border-slate-800 shadow-md">
            {gameState.drawPile.length} {t.cardsLeft || (lang === 'ITA' ? 'carte' : 'cards')}
          </span>
        </div>

      </div>

      {/* Bottom Hand Carousel */}
      <HandCarousel
        hand={localPlayer.hand}
        lang={lang}
        isCurrentTurn={isCurrentTurn}
        onPlayCard={handlePlayCardSubmit}
        turnsLeft={localPlayer.turnsLeft}
        disabled={!localPlayer.isAlive || gameState.phase !== 'PLAYING'}
        truceActive={gameState.truceState?.active}
        last3PlayedCards={gameState.discardPile.slice(0, 3)}
        defusingInfo={gameState.phase === 'DEFUSING' && gameState.defusingState ? {
          isDefusing: true,
          defusingPlayerName: gameState.players.find(p => p.id === gameState.defusingState?.playerId)?.name,
          isLocalPlayer: gameState.defusingState.playerId === localPlayerId,
          expiresAt: gameState.defusingState.expiresAt
        } : undefined}
      />

      {/* Reworked Action Log Modal */}
      <ActionLog
        lang={lang}
        discardPile={gameState.discardPile}
        isOpen={showLogsModal}
        onClose={() => setShowLogsModal(false)}
      />

      {/* Modals */}
      {showSettingsModal && (
        <SettingsModal
          lang={lang}
          onSelectLanguage={onSelectLanguage}
          onClose={() => setShowSettingsModal(false)}
          onQuitGame={() => setShowQuitModal(true)}
          onOpenLogs={() => setShowLogsModal(true)}
          unreadLogsCount={gameState.logs.length}
        />
      )}

      {/* Quit Game Confirmation Modal */}
      {showQuitModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-dark-900 border border-red-500/40 rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-center animate-in fade-in zoom-in duration-200">
            <div className="w-14 h-14 rounded-2xl bg-red-950/80 border border-red-500/50 flex items-center justify-center text-red-400 mx-auto shadow-lg shadow-red-500/20">
              <LogOut size={28} />
            </div>
            <p className="text-sm font-bold text-slate-100 leading-relaxed px-2">
              {t.confirmQuitDesc}
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                onClick={() => setShowQuitModal(false)}
                className="py-3 px-4 rounded-xl text-xs font-extrabold bg-dark-800 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              >
                {t.cancel}
              </button>
              <button
                onClick={() => {
                  setShowQuitModal(false);
                  onQuitGame();
                }}
                className="py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-lg shadow-red-600/30 border border-red-400/40 touch-btn"
              >
                {t.confirmQuitButton}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingTargetCard && (
        <SelectTargetModal
          opponents={
            pendingTargetCard.cardType === 'TARGETED_ATTACK'
              ? gameState.players.filter(p => p.isAlive)
              : gameState.players.filter(p => p.id !== localPlayerId && p.isAlive && p.hand.length > 0)
          }
          localPlayerId={localPlayerId}
          onSelectTarget={handleConfirmTargetSelection}
          onClose={() => setPendingTargetCard(null)}
        />
      )}

      {showReceivedFavorModal && gameState.receivedFavorCard && (
        <ReceivedFavorModal
          giverName={gameState.receivedFavorCard.giverName}
          card={gameState.receivedFavorCard.card}
          onClose={() => {
            setDismissedFavorKey(currentFavorKey);
            if (onClearReceivedFavor) onClearReceivedFavor();
          }}
        />
      )}

      {gameState.phase === 'DEFUSING' && gameState.defusingState && gameState.defusingState.playerId === localPlayerId && (
        <ExplodingKittenModal
          kittenCard={gameState.defusingState.kittenCard}
          hasDefuseCard={localPlayer.hand.some(c => c.type === 'SOBRIETY_DEFUSE')}
          deckCount={gameState.drawPile.length}
          onDefuse={onDefuseKitten}
          onAcknowledgeElimination={onAcknowledgeElimination}
          expiresAt={gameState.defusingState.expiresAt}
        />
      )}

      {gameState.phase === 'SEEING_FUTURE' && gameState.seeFutureCards && isCurrentTurn && (
        <SeeFutureModal
          cards={gameState.seeFutureCards}
          onClose={onCloseSeeFuture}
        />
      )}

      {gameState.phase === 'ALTERING_FUTURE' && gameState.alterFutureCards && isCurrentTurn && (
        <AlterFutureModal
          lang={lang}
          cards={gameState.alterFutureCards}
          onConfirmReorder={onReorderAlterFuture}
        />
      )}

      {gameState.phase === 'FAVOR_REQUEST' && gameState.favorState && gameState.favorState.targetId === localPlayerId && (
        <FavorModal
          requesterName={gameState.players.find(p => p.id === gameState.favorState?.requesterId)?.name || 'Opponent'}
          targetHand={localPlayer.hand}
          onSelectCard={onRespondFavor}
        />
      )}

      {gameState.phase === 'GAME_OVER' && (
        <GameOverModal
          winner={gameState.winner}
          players={gameState.players}
          onPlayAgain={onPlayAgain}
        />
      )}

      {gameState.phase === 'NOPE_WINDOW' && gameState.nopeState && (
        <NopeWindowModal
          lang={lang}
          nopeState={gameState.nopeState}
          localPlayer={localPlayer}
          onPlayNope={onPlayNope}
          onPassNope={onPassNope}
        />
      )}

      {showRulesModal && (
        <PartyRulesModal onClose={() => setShowRulesModal(false)} />
      )}

      {showDiscardModal && (
        <DiscardPileModal
          lang={lang}
          discardPile={gameState.discardPile}
          onClose={() => setShowDiscardModal(false)}
        />
      )}

      {gameState.treasuryDrawState && gameState.treasuryDrawState.playerId === localPlayerId && (
        <KittenTreasuryModal
          lang={lang}
          drawnCard={gameState.treasuryDrawState.drawnCard}
          resultMessage={gameState.treasuryDrawState.resultMessage}
          isInstantEffect={gameState.treasuryDrawState.isInstantEffect}
          onClose={onCloseTreasuryModal}
        />
      )}

      {showExplosionVideo && (
        <ExplosionVideoModal
          playerName={showExplosionVideo.playerName}
          lang={lang}
          onClose={() => setShowExplosionVideo(null)}
        />
      )}

    </div>
  );
};
