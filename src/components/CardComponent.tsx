import React from 'react';
import { Card, CardColorScheme } from '../types/game';
import { 
  Flame, 
  ShieldCheck, 
  Target, 
  Zap, 
  Swords, 
  FastForward, 
  ShieldAlert, 
  RotateCcw, 
  ArrowDownToLine, 
  ArrowUpDown, 
  Eye, 
  Sparkles, 
  Shuffle, 
  Skull, 
  Gift,
  Ban,
  Coins,
  Beer,
  Radiation,
  Handshake
} from 'lucide-react';

interface CardComponentProps {
  card: Card;
  onClick?: () => void;
  isSelected?: boolean;
  isFaceDown?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  countBadge?: number;
  drawPileCount?: number;
  children?: React.ReactNode;
}

export const CardComponent: React.FC<CardComponentProps> = ({
  card,
  onClick,
  isSelected,
  isFaceDown,
  disabled,
  size = 'md',
  countBadge,
  drawPileCount,
  children
}) => {
  // Rich Harmonious Multi-tone Color Themes per Category
  const colorThemeConfig: Record<CardColorScheme, {
    border: string;
    headerText: string;
    bgGradient: string;
    ruleBg: string;
    cornerIconColor: string;
  }> = {
    yellow: { // ATTACK (Yellow / Warm Flame Gradient)
      border: 'border-amber-400',
      headerText: 'text-amber-300',
      bgGradient: 'from-amber-400 via-orange-500 to-rose-600',
      ruleBg: 'bg-dark-950/95 text-amber-300 border border-amber-400/50',
      cornerIconColor: 'text-amber-400'
    },
    blue: { // DEFENSE (Blue / Electric Azure Gradient)
      border: 'border-cyan-400',
      headerText: 'text-cyan-300',
      bgGradient: 'from-cyan-400 via-blue-600 to-indigo-700',
      ruleBg: 'bg-dark-950/95 text-cyan-300 border border-cyan-400/50',
      cornerIconColor: 'text-cyan-400'
    },
    purple: { // UTILITY (Purple / Vibrant Magenta Gradient)
      border: 'border-purple-400',
      headerText: 'text-purple-300',
      bgGradient: 'from-violet-500 via-purple-600 to-fuchsia-600',
      ruleBg: 'bg-dark-950/95 text-purple-200 border border-purple-400/50',
      cornerIconColor: 'text-purple-400'
    },
    green: { // DEFUSE (Green / Emerald Teal Gradient)
      border: 'border-emerald-400',
      headerText: 'text-emerald-300',
      bgGradient: 'from-emerald-400 via-teal-500 to-cyan-600',
      ruleBg: 'bg-dark-950/95 text-emerald-300 border border-emerald-400/50',
      cornerIconColor: 'text-emerald-400'
    },
    black: { // KITTEN & FAVOR (Black / Crimson Fiery Gradient)
      border: 'border-rose-500',
      headerText: 'text-rose-400',
      bgGradient: 'from-rose-600 via-red-700 to-neutral-950',
      ruleBg: 'bg-dark-950/95 text-rose-300 border border-rose-500/60',
      cornerIconColor: 'text-rose-500'
    },
    red: { // NOPE (Red / Neon Crimson Cancel Gradient)
      border: 'border-red-500',
      headerText: 'text-red-400',
      bgGradient: 'from-red-600 via-rose-700 to-red-950',
      ruleBg: 'bg-dark-950/95 text-red-300 border border-red-500/60',
      cornerIconColor: 'text-red-500'
    },
    amber: { // KITTEN TREASURY (Amber / Gold Shimmer Gradient)
      border: 'border-amber-300',
      headerText: 'text-amber-200',
      bgGradient: 'from-amber-400 via-yellow-500 to-amber-700',
      ruleBg: 'bg-dark-950/95 text-amber-300 border border-amber-300/60',
      cornerIconColor: 'text-amber-300'
    }
  };

  const theme = colorThemeConfig[card.colorScheme || 'yellow'] || colorThemeConfig.yellow;

  // Dynamic Title Font Resizing based on Character Length (Prevents Eclipsing / Truncation)
  const getTitleFontSize = (title: string) => {
    const len = title.length;
    if (len <= 8) return 'text-[11.5px]';
    if (len <= 14) return 'text-[10px]';
    return 'text-[8.5px]';
  };

  // Card Center Illustration Graphic Icon
  const getCardIcon = () => {
    switch (card.type) {
      case 'TARGETED_ATTACK': return Target;
      case 'PERSONAL_ATTACK': return Zap;
      case 'ATTACK': return Swords;
      case 'SKIP': return FastForward;
      case 'SUPER_SKIP': return ShieldAlert;
      case 'REVERSE': return RotateCcw;
      case 'DRAW_FROM_BOTTOM': return ArrowDownToLine;
      case 'SWAP_TOP_BOTTOM': return ArrowUpDown;
      case 'SEE_FUTURE': return Eye;
      case 'ALTER_FUTURE': return Sparkles;
      case 'SHUFFLE': return Shuffle;
      case 'EXPLODING_KITTEN': return Skull;
      case 'SOBRIETY_DEFUSE': return ShieldCheck;
      case 'FAVOR': return Gift;
      case 'NOPE': return Ban;
      case 'KITTEN_TREASURY': return Coins;
      case 'KAMPAI': return Beer;
      case 'NUKE_TOWN': return Radiation;
      case 'TRUCE': return Handshake;
      default: return Sparkles;
    }
  };

  const CardIcon = getCardIcon();

  const sizeClasses = {
    sm: 'w-24 h-36 text-xs p-1.5',
    md: 'w-32 h-48 text-sm p-2',
    lg: 'w-44 h-64 text-base p-3'
  }[size];

  if (isFaceDown) {
    return (
      <div
        onClick={disabled ? undefined : onClick}
        className={`relative rounded-2xl border-2 border-brand-500/50 bg-dark-950 flex flex-col justify-between shadow-2xl transition-all overflow-hidden ${
          disabled ? 'brightness-90 cursor-not-allowed' : 'cursor-pointer hover:border-brand-400 hover:scale-105'
        } ${sizeClasses}`}
      >
        {/* Top Header Bar with DRAW PILE (N) label */}
        <div className="w-full flex items-center justify-center border-b border-slate-800/80 pt-1 pb-1 shrink-0 min-h-[26px] bg-dark-900/60 z-10">
          <span className="text-[10px] font-heading font-black tracking-widest text-brand-400 uppercase">
            DECK
          </span>
        </div>

        {/* Absolutely Centered Content Area */}
        <div className="absolute inset-0 top-[28px] flex items-center justify-center p-2 z-20">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`relative rounded-2xl border-2 ${theme.border} bg-dark-950 flex flex-col justify-between shadow-2xl transition-all duration-200 ${
        isSelected ? 'ring-4 ring-white -translate-y-3 z-30 shadow-brand-500/40' : ''
      } ${
        disabled ? 'brightness-[0.82] saturate-[0.75] cursor-not-allowed' : 'cursor-pointer hover:-translate-y-1.5'
      } ${sizeClasses}`}
    >
      {/* Stack Quantity Badge Counter (e.g. x2, x3) */}
      {countBadge && countBadge > 1 && (
        <div className="absolute -top-2.5 -right-2.5 z-40 bg-brand-500 text-white font-mono font-black text-xs px-2 py-0.5 rounded-full border-2 border-white shadow-xl">
          x{countBadge}
        </div>
      )}

      {/* Outer Card Top Header Bar (Auto-resizing Title) */}
      <div className="flex items-center gap-1.5 border-b border-slate-800/80 pb-1 shrink-0 min-h-[26px]">
        <CardIcon size={14} className={`shrink-0 ${theme.cornerIconColor}`} />
        <h4 className={`font-heading font-black ${getTitleFontSize(card.title)} leading-snug uppercase tracking-tight ${theme.headerText} break-words`}>
          {card.title}
        </h4>
      </div>

      {/* Center Artwork / Rich Illustration Box with Expanded Rule Badge Area */}
      <div className={`my-1 flex-1 rounded-xl bg-gradient-to-br ${theme.bgGradient} p-2 flex flex-col items-center justify-between relative overflow-hidden shadow-inner`}>
        
        {/* Crisp Graphic Icon Illustration */}
        <div className="p-2 rounded-2xl bg-dark-950/90 border border-white/20 shadow-2xl flex items-center justify-center my-auto">
          <CardIcon size={size === 'sm' ? 20 : size === 'lg' ? 34 : 26} className={theme.cornerIconColor} />
        </div>

        {/* Expanded Rule Text Badge (Clearer, larger text font & padding) */}
        {size !== 'sm' && card.ruleText && (
          <div className={`w-full py-1.5 px-2 rounded-xl ${theme.ruleBg} text-center shadow-2xl shrink-0 my-0.5`}>
            <p className="text-[9px] font-black tracking-tight leading-tight uppercase">
              {`{ ${card.ruleText} }`}
            </p>
          </div>
        )}
      </div>

    </div>
  );
};
