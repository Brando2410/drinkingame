import React from 'react';
import { Card } from '../types/game';
import { Language, translations } from '../lib/i18n';
import { CardComponent } from './CardComponent';
import { Coins, Sparkles, Check } from 'lucide-react';
import { motion } from 'framer-motion';

interface KittenTreasuryModalProps {
  lang: Language;
  drawnCard: Card;
  resultMessage: string;
  isInstantEffect: boolean;
  onClose: () => void;
}

export const KittenTreasuryModal: React.FC<KittenTreasuryModalProps> = ({
  lang,
  drawnCard,
  resultMessage,
  isInstantEffect,
  onClose
}) => {
  const t = translations[lang] || translations.EN;

  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.8, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.8, opacity: 0, y: 20 }}
        transition={{ type: 'spring', damping: 20, stiffness: 300 }}
        className="w-full max-w-sm bg-dark-900 border-2 border-amber-500/60 rounded-3xl p-6 shadow-[0_0_50px_rgba(245,158,11,0.3)] text-center flex flex-col items-center gap-4 relative overflow-hidden"
      >
        {/* Shimmering Ambient Glow Background */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-yellow-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center gap-2 text-amber-400 font-heading font-black text-lg tracking-wider uppercase z-10">
          <Coins className="w-6 h-6 animate-bounce text-amber-300" />
          <span>{t.treasuryCardDrawn || 'Kitten Treasury Opened!'}</span>
          <Sparkles className="w-5 h-5 text-yellow-300" />
        </div>

        {/* Drawn Card Presentation with Spring Scale */}
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 20 }}
          className="my-2 py-1 relative z-10"
        >
          <CardComponent card={drawnCard} lang={lang} size="lg" disabled />
        </motion.div>

        {/* Result Outcome Badge / Description */}
        <div className="w-full p-3 rounded-2xl bg-dark-950/80 border border-amber-500/30 text-amber-200 text-xs font-semibold leading-relaxed shadow-inner z-10">
          <p className="font-bold text-amber-400 uppercase tracking-wide mb-1 text-[11px]">
            {isInstantEffect 
              ? (t.instantEffect || 'Instant Effect Activated!') 
              : (t.addedToHand || 'Card Added to Hand!')}
          </p>
          <p className="text-slate-200 text-xs">{resultMessage}</p>
        </div>

        {/* Close Action Button */}
        <button
          onClick={onClose}
          className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-dark-950 font-black text-xs uppercase rounded-2xl shadow-xl hover:shadow-amber-500/30 transition-all flex items-center justify-center gap-2 z-10 cursor-pointer"
        >
          <Check size={16} className="stroke-[3]" />
          <span>{t.close || 'Close'}</span>
        </button>
      </motion.div>
    </div>
  );
};
