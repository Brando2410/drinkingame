import React from 'react';
import { Card, CardColorScheme, CardType } from '../types/game';
import { Language, getCardTranslation } from '../lib/i18n';
import { CardAutoFitText } from './CardAutoFitText';
import defaultCardImg from '../assets/cards/default_card.jpg';
import seeFutureImg from '../assets/cards/see_the_future.jpg';
import shuffleImg from '../assets/cards/shuffle.jpg';
import alterFutureImg from '../assets/cards/alter_the_future.jpg';
import superSkipImg from '../assets/cards/super_skip.jpg';
import skipImg from '../assets/cards/skip.jpg';
import cardBackImg from '../assets/cards/card_back.jpg';
import { Skull } from 'lucide-react';

// Specific artwork images per card type (defaults to defaultCardImg)
const CARD_TYPE_IMAGES: Partial<Record<CardType, string>> = {
  SEE_FUTURE: seeFutureImg,
  SHUFFLE: shuffleImg,
  ALTER_FUTURE: alterFutureImg,
  SUPER_SKIP: superSkipImg,
  SKIP: skipImg,
};

interface CardComponentProps {
  card: Card;
  lang?: Language;
  onClick?: () => void;
  isSelected?: boolean;
  isFaceDown?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'handMd';
  countBadge?: number;
  drawPileCount?: number;
  children?: React.ReactNode;
}

export const CardComponent: React.FC<CardComponentProps> = ({
  card,
  lang = 'EN',
  onClick,
  isSelected,
  isFaceDown,
  disabled,
  size = 'md',
  countBadge,
  drawPileCount,
  children
}) => {
  // Theme colors for card selection glow & borders
  const colorThemeConfig: Record<CardColorScheme, {
    border: string;
    glow: string;
  }> = {
    yellow: {
      border: 'border-amber-400',
      glow: 'shadow-amber-500/40'
    },
    blue: {
      border: 'border-cyan-400',
      glow: 'shadow-cyan-500/40'
    },
    purple: {
      border: 'border-purple-400',
      glow: 'shadow-purple-500/40'
    },
    green: {
      border: 'border-emerald-400',
      glow: 'shadow-emerald-500/40'
    },
    black: {
      border: 'border-rose-500',
      glow: 'shadow-rose-500/40'
    },
    red: {
      border: 'border-red-500',
      glow: 'shadow-red-500/40'
    },
    amber: {
      border: 'border-amber-300',
      glow: 'shadow-amber-400/40'
    }
  };

  const theme = colorThemeConfig[card.colorScheme || 'yellow'] || colorThemeConfig.yellow;

  // Dimension presets with aspect ratio ~ 3:4
  const sizeClasses = {
    sm: 'w-28 h-[148px]',
    md: 'w-36 h-[190px]',
    lg: 'w-52 h-[274px]',
    // Hand cards, sized 25% larger than "md" for readability
    handMd: 'w-[180px] h-[238px]'
  }[size];

  // Face down card back
  if (isFaceDown) {
    return (
      <div
        onClick={disabled ? undefined : onClick}
        className={`relative rounded-2xl border-2 border-amber-400/60 bg-black flex flex-col justify-between shadow-2xl transition-all overflow-hidden ${
          disabled ? 'brightness-90 cursor-not-allowed' : 'cursor-pointer hover:border-amber-300 hover:scale-105'
        } ${sizeClasses}`}
      >
        <img
          src={cardBackImg}
          alt="Card Back"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none z-0"
        />

        {drawPileCount !== undefined && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-sm border border-amber-400/40 shadow-lg">
            <span className="text-[10px] font-mono font-bold text-amber-300">
              {drawPileCount} CARDS
            </span>
          </div>
        )}

        {children && (
          <div className="absolute inset-0 z-20 flex items-end justify-center p-2 pb-3">
            {children}
          </div>
        )}
      </div>
    );
  }

  // Card background image source: specific imageUrl -> type artwork image -> fallback default card image
  const cardImageSrc = card.imageUrl || CARD_TYPE_IMAGES[card.type] || defaultCardImg;

  // Dynamic translation based on current language
  const translation = getCardTranslation(card.type, lang);
  const displayTitle = translation?.title || card.title;
  const displayDescription = translation?.description || card.description || card.ruleText;

  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`relative rounded-2xl border-2 ${theme.border} bg-black flex flex-col justify-between shadow-2xl transition-colors duration-200 overflow-hidden select-none ${
        isSelected ? 'ring-4 ring-white -translate-y-3 z-30 ' + theme.glow : ''
      } ${
        disabled ? 'brightness-[0.82] saturate-[0.75] cursor-not-allowed' : 'cursor-pointer'
      } ${sizeClasses}`}
    >
      {/* --- FULL CARD BACKDROP IMAGE --- */}
      <img
        src={cardImageSrc}
        alt={displayTitle}
        className="absolute inset-0 w-full h-full object-fill pointer-events-none z-0"
      />

      {/* --- STACK QUANTITY COUNTER BADGE (e.g. x2, x3) --- */}
      {countBadge && countBadge > 1 && (
        <div className="absolute top-1.5 right-1.5 z-30 bg-rose-600 text-white font-comic font-black text-xs px-2 py-0.5 rounded-full border-2 border-white shadow-xl">
          x{countBadge}
        </div>
      )}

      {/* --- OVERLAY PARCHMENT BOX: DYNAMIC TITLE AND DESCRIPTION INSIDE --- */}
      <div 
        className="absolute z-20 flex items-center justify-center overflow-hidden pointer-events-none"
        style={{
          bottom: '3.5%',
          left: '6.5%',
          width: '87%',
          height: '19.5%',
          padding: '2px 4px'
        }}
      >
        <CardAutoFitText 
          title={displayTitle}
          description={displayDescription} 
          cardSize={size}
        />
      </div>
    </div>
  );
};
