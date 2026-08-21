import React from 'react';
import { Card, CardColorScheme, CardType } from '../types/game';
import { Language, getCardTranslation } from '../lib/i18n';
import { CardAutoFitText } from './CardAutoFitText';
import cardBackImg from '../assets/cards/card_back.jpg';
import {
  Crosshair,
  Swords,
  Flame,
  SkipForward,
  FastForward,
  RefreshCw,
  ArrowUpFromLine,
  ArrowLeftRight,
  Eye,
  Wand2,
  Shuffle,
  Skull,
  ShieldCheck,
  HeartHandshake,
  Ban,
  Gift,
  Beer,
  Bomb,
  Handshake,
  type LucideIcon
} from 'lucide-react';

// Icon representing each card's effect, shown in the card header
const CARD_TYPE_ICONS: Record<CardType, LucideIcon> = {
  TARGETED_ATTACK: Crosshair,
  PERSONAL_ATTACK: Flame,
  ATTACK: Swords,
  SKIP: SkipForward,
  SUPER_SKIP: FastForward,
  REVERSE: RefreshCw,
  DRAW_FROM_BOTTOM: ArrowUpFromLine,
  SWAP_TOP_BOTTOM: ArrowLeftRight,
  SEE_FUTURE: Eye,
  ALTER_FUTURE: Wand2,
  SHUFFLE: Shuffle,
  EXPLODING_KITTEN: Skull,
  SOBRIETY_DEFUSE: ShieldCheck,
  FAVOR: HeartHandshake,
  NOPE: Ban,
  KITTEN_TREASURY: Gift,
  KAMPAI: Beer,
  NUKE_TOWN: Bomb,
  TRUCE: Handshake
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
  // Theme colors for card header/border per category color scheme
  const colorThemeConfig: Record<CardColorScheme, {
    border: string;
    glow: string;
    headerBg: string;
  }> = {
    yellow: {
      border: 'border-amber-400',
      glow: 'shadow-amber-500/40',
      headerBg: 'bg-amber-500'
    },
    blue: {
      border: 'border-cyan-400',
      glow: 'shadow-cyan-500/40',
      headerBg: 'bg-cyan-600'
    },
    purple: {
      border: 'border-purple-400',
      glow: 'shadow-purple-500/40',
      headerBg: 'bg-purple-600'
    },
    green: {
      border: 'border-emerald-400',
      glow: 'shadow-emerald-500/40',
      headerBg: 'bg-emerald-600'
    },
    black: {
      border: 'border-rose-500',
      glow: 'shadow-rose-500/40',
      headerBg: 'bg-slate-900'
    },
    red: {
      border: 'border-red-500',
      glow: 'shadow-red-500/40',
      headerBg: 'bg-red-600'
    },
    amber: {
      border: 'border-amber-300',
      glow: 'shadow-amber-400/40',
      headerBg: 'bg-yellow-600'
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

  const iconSize = { sm: 12, md: 14, lg: 20, handMd: 18 }[size];
  const headerTitleClass = { sm: 'text-[8px]', md: 'text-[9.5px]', lg: 'text-[13px]', handMd: 'text-[12px]' }[size];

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

  // Dynamic translation based on current language
  const translation = getCardTranslation(card.type, lang);
  const displayTitle = translation?.title || card.title;
  const displayDescription = translation?.description || card.description || card.ruleText;
  const TypeIcon = CARD_TYPE_ICONS[card.type];

  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`relative rounded-2xl border-2 ${theme.border} bg-black flex flex-col shadow-2xl transition-colors duration-200 overflow-hidden select-none ${
        isSelected ? 'ring-4 ring-white -translate-y-3 z-30 ' + theme.glow : ''
      } ${
        disabled ? 'brightness-[0.82] saturate-[0.75] cursor-not-allowed' : 'cursor-pointer'
      } ${sizeClasses}`}
    >
      {/* --- STACK QUANTITY COUNTER BADGE (e.g. x2, x3) --- */}
      {countBadge && countBadge > 1 && (
        <div className="absolute top-1.5 right-1.5 z-30 bg-rose-600 text-white font-comic font-black text-xs px-2 py-0.5 rounded-full border-2 border-white shadow-xl">
          x{countBadge}
        </div>
      )}

      {/* --- HEADER: representative icon + bold title --- */}
      <div className={`shrink-0 flex items-center gap-1.5 px-2 py-1.5 ${theme.headerBg}`}>
        <TypeIcon size={iconSize} className="text-white shrink-0" />
        <span className={`text-white font-heading font-black uppercase tracking-wide leading-tight truncate ${headerTitleClass}`}>
          {displayTitle}
        </span>
      </div>

      {/* --- BODY: card description --- */}
      <div className="flex-1 min-h-0 card-parchment-box flex items-center justify-center p-1.5">
        <CardAutoFitText
          description={displayDescription}
          cardSize={size}
        />
      </div>
    </div>
  );
};
