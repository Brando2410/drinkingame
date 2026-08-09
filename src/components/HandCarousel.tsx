import React, { useState } from 'react';
import { Card, CardCategory, CardType } from '../types/game';
import { CardComponent } from './CardComponent';
import { motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { playCardPlaySound, playErrorSound } from '../lib/sound';

interface HandCarouselProps {
  hand: Card[];
  isCurrentTurn: boolean;
  onPlayCard: (cardIds: string[]) => void;
  turnsLeft: number;
  disabled?: boolean;
  truceActive?: boolean;
}

interface CardGroup {
  card: Card;
  count: number;
  allIds: string[];
}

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
  truceActive
}) => {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [draggingType, setDraggingType] = useState<string | null>(null);

  // Group cards by type
  const groupedCards: CardGroup[] = React.useMemo(() => {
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

    // Sort by category order: special -> utility -> defense -> attack
    groups.sort((a, b) => {
      const orderA = CATEGORY_ORDER[a.card.category] || 99;
      const orderB = CATEGORY_ORDER[b.card.category] || 99;
      if (orderA !== orderB) return orderA - orderB;
      return a.card.title.localeCompare(b.card.title);
    });

    return groups;
  }, [hand]);

  const handleCardSwipeUp = (group: CardGroup) => {
    if (disabled || !isCurrentTurn || !isCardPlayableDuringTurn(group.card, truceActive)) {
      playErrorSound();
      return;
    }

    playCardPlaySound();
    // Play 1 card from the stack
    onPlayCard([group.allIds[0]]);
    setSelectedCardId(null);
    setDraggingType(null);
  };

  const toggleSelectCard = (group: CardGroup) => {
    if (disabled || !isCurrentTurn || !isCardPlayableDuringTurn(group.card, truceActive)) {
      playErrorSound();
      return;
    }
    if (selectedCardId === group.card.id) {
      setSelectedCardId(null);
    } else {
      setSelectedCardId(group.card.id);
    }
  };

  return (
    <div className="w-full flex flex-col items-center gap-2 pb-4 px-2 z-30 relative overflow-visible">
      
      {/* Centered Swipe Up Hint (NO CONTAINER BOX, NO CARD COUNT) */}
      {isCurrentTurn && !disabled && (
        <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-brand-400 animate-pulse text-center">
          <ArrowUp size={15} />
          <span>Swipe up card to play</span>
        </div>
      )}

      {/* Pure Swipeable Hand Container (Overflow visible for swiping up over table) */}
      <div className="w-full max-w-md overflow-x-auto overflow-y-visible no-scrollbar touch-pan-x scroll-smooth pt-4 pb-3 px-4 flex items-center justify-start sm:justify-center gap-3 snap-x z-30 relative">
        {groupedCards.length === 0 ? (
          <div className="w-full text-center py-6 text-slate-500 text-xs italic font-medium">
            Your hand is currently empty.
          </div>
        ) : (
          groupedCards.map((group) => {
            const isDragging = draggingType === group.card.type;
            const canSwipe = isCurrentTurn && !disabled && isCardPlayableDuringTurn(group.card, truceActive);

            return (
              <motion.div
                key={group.card.type}
                drag={canSwipe ? "y" : false}
                dragDirectionLock={true}
                dragSnapToOrigin={true}
                dragConstraints={{ top: -180, bottom: 0 }}
                dragElastic={0.25}
                onDragStart={() => canSwipe && setDraggingType(group.card.type)}
                onDragEnd={(_, info) => {
                  setDraggingType(null);
                  if (canSwipe && info.offset.y < -45) {
                    handleCardSwipeUp(group);
                  }
                }}
                className={`snap-center shrink-0 ${canSwipe ? 'cursor-grab active:cursor-grabbing touch-pan-x' : 'cursor-default'} transition-all ${
                  isDragging ? 'z-50 scale-105 shadow-2xl relative' : 'z-10'
                }`}
              >
                <CardComponent
                  card={group.card}
                  countBadge={group.count}
                  isSelected={selectedCardId === group.card.id}
                  onClick={() => toggleSelectCard(group)}
                  disabled={!isCurrentTurn || disabled}
                  size="md"
                />
              </motion.div>
            );
          })
        )}
      </div>

    </div>
  );
};
