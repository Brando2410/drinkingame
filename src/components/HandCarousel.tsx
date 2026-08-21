import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardCategory, CardType } from '../types/game';
import { Language, translations, getCardTranslation } from '../lib/i18n';
import { CardComponent } from './CardComponent';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUp, Clock } from 'lucide-react';
import { playCardPlaySound, playErrorSound } from '../lib/sound';

interface HandCarouselProps {
  hand: Card[];
  isCurrentTurn: boolean;
  onPlayCard: (cardIds: string[]) => void;
  turnsLeft: number;
  disabled?: boolean;
  truceActive?: boolean;
  lang?: Language;
  last3PlayedCards?: Card[];
  defusingInfo?: {
    isDefusing: boolean;
    defusingPlayerName?: string;
    isLocalPlayer: boolean;
    expiresAt?: number;
  };
}

interface CardGroup {
  card: Card;
  count: number;
  allIds: string[];
}

const playerTextColorMap: Record<string, string> = {
  rose: 'text-rose-400 font-extrabold',
  cyan: 'text-cyan-400 font-extrabold',
  amber: 'text-amber-400 font-extrabold',
  emerald: 'text-emerald-400 font-extrabold',
  purple: 'text-purple-400 font-extrabold',
  indigo: 'text-indigo-400 font-extrabold',
  blue: 'text-blue-400 font-extrabold',
};

const CATEGORY_ORDER: Record<CardCategory, number> = {
  special: 1,
  utility: 2,
  defense: 3,
  attack: 4
};

const UNPLAYABLE_CARD_TYPES: CardType[] = ['SOBRIETY_DEFUSE', 'NOPE', 'EXPLODING_KITTEN'];

const isCardPlayableDuringTurn = (card: Card, truceActive?: boolean) => {
  if (UNPLAYABLE_CARD_TYPES.includes(card.type)) return false;
  if (truceActive && (card.category === 'attack' || card.type === 'ATTACK' || card.type === 'TARGETED_ATTACK' || card.type === 'PERSONAL_ATTACK')) {
    return false;
  }
  return true;
};

export const HandCarousel: React.FC<HandCarouselProps> = ({
  hand,
  isCurrentTurn,
  onPlayCard,
  disabled,
  truceActive,
  lang = 'EN',
  last3PlayedCards = [],
  defusingInfo
}) => {
  const t = translations[lang] || translations.EN;
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [playingCardType, setPlayingCardType] = useState<string | null>(null);
  const [centerDragY, setCenterDragY] = useState(0);
  const [defuseTimerSeconds, setDefuseTimerSeconds] = useState<number>(10);

  useEffect(() => {
    if (!defusingInfo?.isDefusing) return;

    const updateSeconds = () => {
      if (defusingInfo.expiresAt) {
        setDefuseTimerSeconds(Math.max(0, Math.ceil((defusingInfo.expiresAt - Date.now()) / 1000)));
      } else {
        setDefuseTimerSeconds(10);
      }
    };

    updateSeconds();
    const interval = setInterval(updateSeconds, 500);
    return () => clearInterval(interval);
  }, [defusingInfo?.isDefusing, defusingInfo?.expiresAt]);

  const rollTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Group cards by type
  const groupedCards: CardGroup[] = useMemo(() => {
    const map = new Map<string, CardGroup>();

    hand.forEach(c => {
      if (map.has(c.type)) {
        const group = map.get(c.type)!;
        group.count += 1;
        group.allIds.push(c.id);
      } else {
        map.set(c.type, {
          card: c,
          count: 1,
          allIds: [c.id]
        });
      }
    });

    const groups = Array.from(map.values());

    // Sort by category order
    groups.sort((a, b) => {
      const orderA = CATEGORY_ORDER[a.card.category] || 99;
      const orderB = CATEGORY_ORDER[b.card.category] || 99;
      if (orderA !== orderB) return orderA - orderB;
      return a.card.title.localeCompare(b.card.title);
    });

    return groups;
  }, [hand]);

  const prevHandLengthRef = useRef(hand.length);

  // Keep selectedIndex clamped within valid bounds, and auto-select newly drawn card
  useEffect(() => {
    if (hand.length > prevHandLengthRef.current && hand.length > 0) {
      const newlyDrawnCard = hand[hand.length - 1];
      if (newlyDrawnCard) {
        const drawnGroupIdx = groupedCards.findIndex(g => g.card.type === newlyDrawnCard.type || g.allIds.includes(newlyDrawnCard.id));
        if (drawnGroupIdx !== -1) {
          setSelectedIndex(drawnGroupIdx);
        }
      }
    } else if (selectedIndex >= groupedCards.length) {
      setSelectedIndex(Math.max(0, groupedCards.length - 1));
    }
    prevHandLengthRef.current = hand.length;
  }, [hand, groupedCards, selectedIndex]);

  // Clean up roll timer on unmount
  useEffect(() => {
    return () => {
      if (rollTimerRef.current) {
        clearInterval(rollTimerRef.current);
      }
    };
  }, []);

  // Smooth sequential film-reel roll through intermediate cards
  const animateToTargetIndex = (targetIdx: number) => {
    if (rollTimerRef.current) {
      clearInterval(rollTimerRef.current);
      rollTimerRef.current = null;
    }

    const target = Math.max(0, Math.min(groupedCards.length - 1, targetIdx));
    
    if (target === selectedIndex) return;

    if (Math.abs(target - selectedIndex) <= 1) {
      setSelectedIndex(target);
      return;
    }

    const direction = target > selectedIndex ? 1 : -1;
    let current = selectedIndex;

    rollTimerRef.current = setInterval(() => {
      current += direction;
      setSelectedIndex(current);

      if (current === target) {
        if (rollTimerRef.current) {
          clearInterval(rollTimerRef.current);
          rollTimerRef.current = null;
        }
      }
    }, 50);
  };

  const handleCardSwipeUp = (group: CardGroup) => {
    if (disabled || !isCurrentTurn || !isCardPlayableDuringTurn(group.card, truceActive)) {
      playErrorSound();
      return;
    }

    setPlayingCardType(group.card.type);
    playCardPlaySound();

    setTimeout(() => {
      onPlayCard([group.allIds[0]]);
      setPlayingCardType(null);
      setCenterDragY(0);
    }, 650);
  };

  const centerGroup = groupedCards[selectedIndex];
  const isCenterPlayable = centerGroup && isCurrentTurn && !disabled && isCardPlayableDuringTurn(centerGroup.card, truceActive);

  // Native Pointer Event Gesture System for strict gesture routing (Horizontal Carousel vs Vertical Play)
  const isPointerDownRef = useRef(false);
  const pointerStartXRef = useRef(0);
  const pointerStartYRef = useRef(0);
  const pointerStartIdxRef = useRef(0);
  const gestureModeRef = useRef<'UNDECIDED' | 'HORIZONTAL' | 'VERTICAL'>('UNDECIDED');
  const lastStepTimeRef = useRef(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isPointerDownRef.current = true;
    pointerStartXRef.current = e.clientX;
    pointerStartYRef.current = e.clientY;
    pointerStartIdxRef.current = selectedIndex;
    gestureModeRef.current = 'UNDECIDED';
    lastStepTimeRef.current = Date.now();
    setCenterDragY(0);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current) return;

    const deltaX = e.clientX - pointerStartXRef.current;
    const deltaY = e.clientY - pointerStartYRef.current;
    const dist = Math.hypot(deltaX, deltaY);

    // Determine gesture direction once movement exceeds 8px
    if (gestureModeRef.current === 'UNDECIDED') {
      if (dist > 8) {
        if (Math.abs(deltaY) > Math.abs(deltaX) * 1.2 && deltaY < 0 && isCenterPlayable) {
          gestureModeRef.current = 'VERTICAL';
        } else {
          gestureModeRef.current = 'HORIZONTAL';
        }
      }
    }

    if (gestureModeRef.current === 'HORIZONTAL') {
      const now = Date.now();
      // Throttle step speed to a max of 1 card every 65ms
      if (now - lastStepTimeRef.current >= 65) {
        const STEP_PX = 45; // 45px displacement per card step
        const steps = Math.trunc(-deltaX / STEP_PX);

        if (steps !== 0) {
          const stepDir = Math.sign(steps);
          setSelectedIndex(prev => {
            const next = Math.max(0, Math.min(groupedCards.length - 1, prev + stepDir));
            return next;
          });
          pointerStartXRef.current -= stepDir * STEP_PX;
          lastStepTimeRef.current = now;
        }
      }
    } else if (gestureModeRef.current === 'VERTICAL') {
      // Live feedback visual drag for center card during vertical swipe up
      const clampedY = Math.min(0, Math.max(-180, deltaY));
      setCenterDragY(clampedY);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPointerDownRef.current) {
      const deltaY = e.clientY - pointerStartYRef.current;

      if (gestureModeRef.current === 'VERTICAL' && deltaY < -45 && centerGroup) {
        handleCardSwipeUp(centerGroup);
      } else {
        setCenterDragY(0);
      }

      isPointerDownRef.current = false;
      gestureModeRef.current = 'UNDECIDED';

      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  return (
    <div className="w-full flex flex-col items-center gap-1 pb-2 px-0 z-30 relative overflow-visible select-none shrink-0 min-h-[30vh]">
      
      {/* 3 Standalone Bubbles Stack Container */}
      <div className="w-full max-w-sm h-[88px] max-h-[88px] pt-1 pb-0.5 flex flex-col justify-end items-center gap-1 overflow-hidden relative z-20 px-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {/* Upper Action Log Bubbles */}
          {(isCurrentTurn && !disabled ? last3PlayedCards.slice(0, 2) : last3PlayedCards.slice(0, 3)).slice().reverse().map((card, idx, arr) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 14, scale: 0.95 }}
              animate={{
                opacity: (isCurrentTurn && !disabled) ? (idx === arr.length - 1 ? 0.85 : 0.55) : (idx === arr.length - 1 ? 1 : idx === 1 ? 0.75 : 0.5),
                y: 0,
                scale: 1
              }}
              exit={{ opacity: 0, y: -14, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 350, damping: 26 }}
              className="flex items-center justify-center gap-1 text-[11px] text-slate-200 tracking-wide truncate px-3 py-1 rounded-full bg-dark-900/90 border border-slate-800/90 shadow-md backdrop-blur-sm max-w-full shrink-0"
            >
              {card.customLogText === 'drew a card' || card.customLogText === 'draw' ? (
                <>
                  <span className={playerTextColorMap[card.playedByAvatarColor || 'rose'] || 'text-rose-400 font-extrabold'}>
                    {card.playedByPlayerName || 'Player'}
                  </span>
                  <span className="text-slate-400 text-[10px] mx-0.5">
                    {lang === 'ITA' ? 'ha pescato' : 'draw'}
                  </span>
                </>
              ) : card.type === 'NOPE' || card.customLogText === 'noped' || card.customLogText === 'noped_nope' ? (
                <>
                  <span className={playerTextColorMap[card.playedByAvatarColor || 'rose'] || 'text-rose-400 font-extrabold'}>
                    {card.playedByPlayerName || 'Player'}
                  </span>
                  <span className="text-rose-400 font-bold text-[10px] mx-0.5">
                    {lang === 'ITA' ? 'ha annullato' : 'noped'}
                  </span>
                  <span className="text-white font-black">
                    {card.targetPlayerName === 'NOPE'
                      ? (lang === 'ITA' ? 'il NOPE' : 'NOPE')
                      : (card.targetPlayerName || (getCardTranslation('NOPE', lang)?.title || 'Nope!'))}
                  </span>
                </>
              ) : card.type === 'FAVOR' && card.targetPlayerName ? (
                <>
                  <span className={playerTextColorMap[card.playedByAvatarColor || 'rose'] || 'text-rose-400 font-extrabold'}>
                    {card.playedByPlayerName || 'Player'}
                  </span>
                  <span className="text-slate-400 text-[10px] mx-0.5">
                    {lang === 'ITA' ? 'ha chiesto un favore a' : 'asked a favor to'}
                  </span>
                  <span className={playerTextColorMap[card.targetAvatarColor || 'cyan'] || 'text-cyan-400 font-extrabold'}>
                    {card.targetPlayerName}
                  </span>
                </>
              ) : (card.type === 'ATTACK' || card.type === 'TARGETED_ATTACK' || card.type === 'PERSONAL_ATTACK') && card.targetPlayerName ? (
                <>
                  <span className={playerTextColorMap[card.playedByAvatarColor || 'rose'] || 'text-rose-400 font-extrabold'}>
                    {card.playedByPlayerName || 'Player'}
                  </span>
                  <span className="text-rose-400 font-bold text-[10px] mx-0.5">
                    {lang === 'ITA' ? 'ha attaccato' : 'attacked'}
                  </span>
                  <span className={playerTextColorMap[card.targetAvatarColor || 'cyan'] || 'text-cyan-400 font-extrabold'}>
                    {card.targetPlayerName}
                  </span>
                </>
              ) : (
                <>
                  <span className={playerTextColorMap[card.playedByAvatarColor || 'rose'] || 'text-rose-400 font-extrabold'}>
                    {card.playedByPlayerName || 'Player'}
                  </span>
                  <span className="text-slate-400 text-[10px] mx-0.5">{lang === 'ITA' ? 'ha giocato' : 'played'}</span>
                  <span className="text-white font-black">
                    {getCardTranslation(card.type, lang)?.title || card.title}
                  </span>
                  {card.targetPlayerName && (
                    <span className="text-slate-400 text-[10px] ml-0.5">
                      ({lang === 'ITA' ? 'su' : 'targeting'}{' '}
                      <span className={playerTextColorMap[card.targetAvatarColor || 'cyan'] || 'text-cyan-400 font-extrabold'}>
                        {card.targetPlayerName}
                      </span>)
                    </span>
                  )}
                </>
              )}
            </motion.div>
          ))}
          {/* Bottom Standalone Hint Text (Pure text & icon with no background or border) */}
          {defusingInfo?.isDefusing ? (
            <motion.div
              key="defusing_hint_bubble"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              className="flex items-center justify-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-center text-rose-400 animate-pulse drop-shadow-md shrink-0"
            >
              <Clock size={14} className="text-rose-400 shrink-0 animate-spin" />
              <span>
                {defusingInfo.isLocalPlayer
                  ? (lang === 'ITA' 
                      ? `Stai reinserendo la Bomba nel mazzo (${defuseTimerSeconds}s)...` 
                      : `Re-inserting Bomb into deck (${defuseTimerSeconds}s)...`)
                  : (lang === 'ITA' 
                      ? `${defusingInfo.defusingPlayerName || 'Giocatore'} sta reinserendo la Bomba nel mazzo (${defuseTimerSeconds}s)...` 
                      : `${defusingInfo.defusingPlayerName || 'Player'} is re-inserting Bomb into deck (${defuseTimerSeconds}s)...`)}
              </span>
            </motion.div>
          ) : isCurrentTurn && !disabled && (
            <motion.div
              key="swipe_hint_bubble"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              className={`flex items-center justify-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-center drop-shadow-md shrink-0 transition-colors ${
                isCenterPlayable ? 'text-brand-400 animate-pulse' : 'text-slate-500'
              }`}
            >
              <ArrowUp size={14} className={isCenterPlayable ? 'text-brand-400 shrink-0' : 'text-slate-500 shrink-0'} />
              <span>
                {isCenterPlayable
                  ? (t.swipeUpToPlay || 'Trascina in alto per giocare')
                  : (lang === 'ITA' ? 'Carta non giocabile ora' : 'Card not playable now')}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Fan Cards Container with Pointer Gesture Capture */}
      <div className="w-full h-[300px] relative flex items-center justify-center px-0">

        {groupedCards.length === 0 ? (
          <div className="w-full text-center py-6 text-slate-500 text-xs italic font-medium">
            {lang === 'ITA' ? 'La tua mano è vuota.' : 'Your hand is currently empty.'}
          </div>
        ) : (
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative w-full h-full flex items-center justify-center touch-none select-none cursor-pointer"
          >
            {groupedCards.map((group, idx) => {
              const diff = idx - selectedIndex;
              const isCenter = diff === 0;
              const isPlaying = playingCardType === group.card.type;
              const canSwipeUp = isCenter && isCurrentTurn && !disabled && isCardPlayableDuringTurn(group.card, truceActive);

              // Fan geometry transforms (center card resting y = 0)
              const rotation = diff * 7.5; // Fan rotation angle (center card = 0deg vertical)
              const xTranslate = diff * 62.5; // Horizontal spacing overlap (scaled with the 25% larger hand cards)
              const yTranslate = isCenter ? centerDragY : Math.abs(diff) * 15; // Arch curve + live vertical drag offset for center
              const scale = isCenter ? 1.06 : Math.max(0.75, 0.9 - Math.abs(diff) * 0.05);
              const zIndex = 30 - Math.abs(diff);
              const opacity = Math.abs(diff) > 4 ? 0 : Math.abs(diff) > 2 ? 0.45 : 1;

              return (
                <motion.div
                  key={group.card.type}
                  initial={false}
                  animate={
                    isPlaying
                      ? { x: -160, y: -350, opacity: 0, scale: 0.7, rotate: -15 }
                      : { x: xTranslate, y: yTranslate, rotate: rotation, scale: scale, opacity: opacity }
                  }
                  transition={
                    isPlaying
                      ? { duration: 0.60, ease: [0.25, 0.1, 0.25, 1] }
                      : { duration: 0.16, ease: 'easeOut' }
                  }
                  className={`absolute w-[180px] origin-bottom shrink-0 ${
                    isCenter
                      ? (canSwipeUp ? 'cursor-grab active:cursor-grabbing z-30' : 'cursor-default z-30')
                      : 'cursor-pointer hover:brightness-110 z-20'
                  }`}
                  style={{ zIndex }}
                >
                  <CardComponent
                    card={group.card}
                    lang={lang}
                    countBadge={group.count}
                    disabled={!isCurrentTurn || disabled}
                    size="handMd"
                  />
                </motion.div>
              );
            })}
          </div>
        )}

      </div>

      {/* Hand Counter & Indicator Dots at Bottom */}
      {groupedCards.length > 1 && (
        <div className="flex items-center gap-1.5 mt-1 z-30">
          {groupedCards.map((g, idx) => (
            <button
              key={g.card.type}
              onClick={() => animateToTargetIndex(idx)}
              className={`w-2 h-2 rounded-full transition-all ${
                idx === selectedIndex
                  ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                  : 'bg-slate-700 hover:bg-slate-500'
              }`}
              title={g.card.title}
            />
          ))}
        </div>
      )}

    </div>
  );
};
