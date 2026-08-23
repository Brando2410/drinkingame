import React from 'react';
import { Card, CardColorScheme, CardType } from '../types/game';
import { Language, getCardTranslation } from '../lib/i18n';
import { CardAutoFitText, CardSize } from './CardAutoFitText';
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
  HeartHandshake,
  Gift,
  Beer,
  Bomb,
  Radiation,
  Handshake,
  Sparkles,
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
  EXPLODING_KITTEN: Bomb,
  SUPER_EXPLODING_KITTEN: Skull,
  FAVOR: HeartHandshake,
  KITTEN_TREASURY: Gift,
  KAMPAI: Beer,
  NUKE_TOWN: Radiation,
  TRUCE: Handshake,
  CUSTOM: Sparkles
};

/**
 * Per-category color. `accent` fills the icon badge (white icon on top, so it
 * needs to stay dark enough for contrast); `headerBg` is that same hue mixed
 * ~16% into the paper stock, pre-computed rather than using color-mix() so it
 * works on older mobile browsers too. Card text is never tinted — it stays
 * full-strength ink on paper, so legibility never depends on the hue.
 */
const CATEGORY_THEME: Record<CardColorScheme, { accent: string; headerBg: string }> = {
  yellow: { accent: '#c2410c', headerBg: '#f1d9c7' }, // attack
  blue: { accent: '#1d4ed8', headerBg: '#d7dbe7' },   // defense
  purple: { accent: '#7c3aed', headerBg: '#e6d8eb' }, // utility
  green: { accent: '#047857', headerBg: '#d3e2d3' },  // spare
  red: { accent: '#b91c1c', headerBg: '#f0d3c9' },    // super bomb
  amber: { accent: '#92400e', headerBg: '#e9d9c7' },  // treasury
  black: { accent: '#1f2937', headerBg: '#d7d5cd' },  // special / bomb
  custom: { accent: '#0e7490', headerBg: '#d0deda' }  // player-authored
};

/** Every pixel dimension that scales with card size, in one place. */
const SIZE_SPEC: Record<CardSize, {
  box: string;
  badge: number;
  icon: number;
  title: number;
  headerPadY: number;
  headerPadX: number;
  bodyPadY: number;
  bodyPadX: number;
  gap: number;
  radius: number;
  tag: number;
}> = {
  sm:     { box: 'w-28 h-[148px]',       badge: 28, icon: 16, title: 11,   headerPadY: 6,  headerPadX: 6,  bodyPadY: 5, bodyPadX: 7,  gap: 4, radius: 12, tag: 7 },
  md:     { box: 'w-36 h-[190px]',       badge: 36, icon: 20, title: 14,   headerPadY: 8,  headerPadX: 8,  bodyPadY: 6, bodyPadX: 9,  gap: 5, radius: 14, tag: 8 },
  handMd: { box: 'w-[180px] h-[238px]',  badge: 46, icon: 26, title: 18,   headerPadY: 10, headerPadX: 10, bodyPadY: 8, bodyPadX: 12, gap: 7, radius: 16, tag: 10 },
  lg:     { box: 'w-52 h-[274px]',       badge: 54, icon: 30, title: 21,   headerPadY: 12, headerPadX: 12, bodyPadY: 9, bodyPadX: 14, gap: 8, radius: 18, tag: 11 }
};

interface CardComponentProps {
  card: Card;
  lang?: Language;
  onClick?: () => void;
  isSelected?: boolean;
  isFaceDown?: boolean;
  disabled?: boolean;
  /**
   * Visually washes the card out. Separate from `disabled` on purpose:
   * `disabled` alone means "not interactive right now" (the discard pile's
   * face-up card, a See-The-Future preview, ...) and should still read at
   * full strength since there was never anything to click. Only pass this
   * when the card itself is meant to look unavailable, e.g. a dead player's
   * hand.
   */
  isFaded?: boolean;
  size?: CardSize;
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
  isFaded,
  size = 'md',
  countBadge,
  drawPileCount,
  children
}) => {
  const spec = SIZE_SPEC[size];
  const theme = CATEGORY_THEME[card.colorScheme || 'yellow'] || CATEGORY_THEME.yellow;

  // Face down card back
  if (isFaceDown) {
    return (
      <div
        onClick={disabled ? undefined : onClick}
        style={{ borderRadius: spec.radius, borderColor: 'var(--card-ink)' }}
        className={`relative border-[2.5px] bg-black flex flex-col justify-between shadow-2xl transition-all overflow-hidden ${
          disabled ? 'brightness-90 cursor-not-allowed' : 'cursor-pointer hover:brightness-110 hover:scale-105'
        } ${spec.box}`}
      >
        <img
          src={cardBackImg}
          alt="Card Back"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none z-0"
        />

        {drawPileCount !== undefined && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full bg-black/80 backdrop-blur-sm border border-white/30 shadow-lg">
            <span className="text-[11px] font-sans font-bold text-white tracking-wide">
              {drawPileCount}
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
      style={{
        borderRadius: spec.radius,
        borderColor: 'var(--card-ink)',
        background: 'var(--card-stock)'
      }}
      className={`relative border-[2.5px] flex flex-col shadow-xl transition-transform duration-150 overflow-hidden select-none ${
        isSelected ? 'ring-4 ring-brand-500 -translate-y-2.5 z-30 shadow-brand-500/40' : ''
      } ${isFaded ? 'opacity-60' : ''} ${
        disabled ? 'cursor-not-allowed' : 'cursor-pointer'
      } ${spec.box}`}
    >
      {/* Stack quantity counter (e.g. x2) — fully inside the border so the
          rounded corner can never clip it */}
      {countBadge && countBadge > 1 && (
        <div
          className="absolute top-1.5 right-1.5 z-20 flex items-center justify-center rounded-full font-sans font-extrabold shadow-md"
          style={{
            width: size === 'sm' ? 20 : 26,
            height: size === 'sm' ? 20 : 26,
            fontSize: size === 'sm' ? 10 : 12,
            background: 'var(--card-ink)',
            color: 'var(--card-stock)',
            border: '2px solid var(--card-stock)'
          }}
        >
          {countBadge}
        </div>
      )}

      {/* HEADER — category-tinted band that grows with the title, so a title
          wrapping onto a second line still sits inside the tinted area */}
      <div
        className="shrink-0 w-full flex flex-col items-center"
        style={{
          background: theme.headerBg,
          borderBottom: '2px solid var(--card-ink-faint)',
          padding: `${spec.headerPadY}px ${spec.headerPadX}px ${spec.headerPadY * 0.85}px`,
          gap: spec.gap
        }}
      >
        {/* CUSTOM tag — marks a card the players wrote themselves, so it reads
            as a house rule rather than a rule the engine enforces. It leads the
            header (instead of floating in a corner) so it can never collide
            with the icon badge or the stack counter at the smaller sizes. */}
        {card.type === 'CUSTOM' && (
          <span
            className="rounded-full font-sans font-extrabold uppercase leading-none shrink-0"
            style={{
              fontSize: spec.tag,
              letterSpacing: '0.09em',
              padding: `${Math.round(spec.tag * 0.4)}px ${Math.round(spec.tag * 0.75)}px`,
              background: theme.accent,
              color: 'var(--card-stock)'
            }}
          >
            Custom
          </span>
        )}

        <div
          className="rounded-full flex items-center justify-center shrink-0 shadow-md"
          style={{ width: spec.badge, height: spec.badge, background: theme.accent }}
        >
          <TypeIcon size={spec.icon} className="text-white" strokeWidth={2.1} />
        </div>

        <span
          className="card-title-text uppercase"
          style={{ fontSize: spec.title }}
        >
          {displayTitle}
        </span>
      </div>

      {/* BODY — the card's rule, in full-strength ink on paper */}
      <div
        className="flex-1 min-h-0 flex items-center justify-center"
        style={{ padding: `${spec.bodyPadY}px ${spec.bodyPadX}px` }}
      >
        <CardAutoFitText description={displayDescription} cardSize={size} />
      </div>
    </div>
  );
};
