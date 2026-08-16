import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardCategory, CardType } from '../types/game';
import { Language, translations, getCardTranslation } from '../lib/i18n';
import { CardComponent } from './CardComponent';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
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
  last3PlayedCards = []
}) => {
  const t = translations[lang] || translations.EN;
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [playingCardType, setPlayingCardType] = useState<string | null>(null);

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

  // Sequential film-reel rolling animation through all intermediate cards
  const animateToTargetIndex = (targetIdx: number) => {
    if (rollTimerRef.current) {
      clearInterval(rollTimerRef.current);
      rollTimerRef.current = null;
    }

    const target = Math.max(0, Math.min(groupedCards.length - 1, targetIdx));
    
    if (target === selectedIndex) return;

    // Single step move: update immediately
    if (Math.abs(target - selectedIndex) <= 1) {
      setSelectedIndex(target);
      return;
    }

    // Multi-step film reel roll: step through every intermediate card sequentially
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
    }, 60); // 60ms interval per intermediate card for realistic film reel scrolling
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
    }, 650);
  };

  const centerGroup = groupedCards[selectedIndex];
  const isCenterPlayable = centerGroup && isCurrentTurn && !disabled && isCardPlayableDuringTurn(centerGroup.card, truceActive);

  return (
    <div className="w-full flex flex-col items-center gap-1 pb-2 px-2 z-30 relative overflow-visible select-none">
      
      {/* 3 Standalone Bubbles Stack Container */}
      <div className="w-full max-w-sm h-[88px] max-h-[88px] pt-1 pb-0.5 flex flex-col justify-end items-center gap-1 overflow-hidden relative z-20">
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
            </motion.div>
          ))}

          {/* Bottom Standalone Hint Text (Pure text & icon with no background or border) */}
          {isCurrentTurn && !disabled && (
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

      {/* Fan Cards Container with Sequential Reel Roll */}
      <div className="w-full max-w-md sm:max-w-xl h-60 relative flex items-center justify-center px-4">

        {groupedCards.length === 0 ? (
          <div className="w-full text-center py-6 text-slate-500 text-xs italic font-medium">
            {lang === 'ITA' ? 'La tua mano è vuota.' : 'Your hand is currently empty.'}
          </div>
        ) : (
          <motion.div
            onPanEnd={(_, info) => {
              const offsetX = info.offset.x;
              const velocityX = info.velocity.x;
              
              // Film reel momentum calculation
              const momentum = -offsetX * 0.85 - velocityX * 0.22;
              const step = Math.round(momentum / 40);

              if (step !== 0) {
                animateToTargetIndex(selectedIndex + step);
              }
            }}
            onClick={(e) => {
              // Tap left/right side of container to shift 1 position
              const rect = e.currentTarget.getBoundingClientRect();
              const clickX = e.clientX - rect.left;
              const containerWidth = rect.width;

              if (clickX < containerWidth * 0.38) {
                setSelectedIndex(prev => Math.max(0, prev - 1));
              } else if (clickX > containerWidth * 0.62) {
                setSelectedIndex(prev => Math.min(groupedCards.length - 1, prev + 1));
              }
            }}
            className="relative w-full h-full flex items-center justify-center touch-pan-x cursor-pointer"
          >
            {groupedCards.map((group, idx) => {
              const diff = idx - selectedIndex;
              const isCenter = diff === 0;
              const isPlaying = playingCardType === group.card.type;
              const canSwipeUp = isCenter && isCurrentTurn && !disabled && isCardPlayableDuringTurn(group.card, truceActive);

              // Fan geometry transforms
              const rotation = diff * 7.5; // Fan rotation angle (center card = 0deg vertical)
              const xTranslate = diff * 50; // Horizontal spacing overlap
              const yTranslate = Math.abs(diff) * 12; // Arch curve (center card = 0)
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
                  drag={canSwipeUp && !isPlaying ? "y" : false}
                  dragDirectionLock={true}
                  dragSnapToOrigin={true}
                  dragConstraints={{ top: -260, bottom: 0 }}
                  dragElastic={{ top: 0.04, bottom: 0 }}
                  dragMomentum={false}
                  onDragEnd={(_, info) => {
                    if (canSwipeUp && (info.offset.y < -22 || info.velocity.y < -120)) {
                      handleCardSwipeUp(group);
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (idx < selectedIndex) {
                      setSelectedIndex(prev => Math.max(0, prev - 1));
                    } else if (idx > selectedIndex) {
                      setSelectedIndex(prev => Math.min(groupedCards.length - 1, prev + 1));
                    }
                  }}
                  className={`absolute w-36 origin-bottom shrink-0 ${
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
                    size="md"
                  />
                </motion.div>
              );
            })}
          </motion.div>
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
