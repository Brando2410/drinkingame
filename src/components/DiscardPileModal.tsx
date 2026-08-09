import React from 'react';
import { Card } from '../types/game';
import { CardComponent } from './CardComponent';
import { Language } from '../lib/i18n';
import { X, Layers, Flame } from 'lucide-react';
import { motion } from 'framer-motion';

interface DiscardPileModalProps {
  lang: Language;
  discardPile: Card[];
  onClose: () => void;
}

const avatarColorGradients: Record<string, string> = {
  rose: 'from-rose-500 to-pink-600 border-rose-300',
  cyan: 'from-cyan-500 to-blue-600 border-cyan-300',
  amber: 'from-amber-500 to-orange-600 border-amber-300',
  emerald: 'from-emerald-500 to-teal-600 border-emerald-300',
  purple: 'from-purple-500 to-indigo-600 border-purple-300',
  indigo: 'from-indigo-500 to-purple-600 border-indigo-300'
};

export const DiscardPileModal: React.FC<DiscardPileModalProps> = ({
  lang,
  discardPile,
  onClose
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="w-full max-w-xl bg-dark-900 border border-slate-800 rounded-3xl p-5 shadow-2xl flex flex-col relative overflow-hidden"
      >
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
              <Flame size={20} />
            </div>
            <div className="flex flex-col">
              <h3 className="font-heading font-black text-base text-slate-100 uppercase tracking-wide">
                {lang === 'ITA' ? 'Carte Scartate' : 'Discard History'}
              </h3>
              <span className="text-xs font-mono font-bold text-slate-400">
                {discardPile.length} {lang === 'ITA' ? 'carte giocate' : 'cards played'}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Horizontal Single-Row Played Cards Scrollable Carousel */}
        <div className="w-full overflow-x-auto overflow-y-hidden py-6 px-2 my-2 no-scrollbar">
          {discardPile.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500 text-center w-full">
              <Layers size={36} className="opacity-40" />
              <p className="text-xs font-bold uppercase tracking-wider">
                {lang === 'ITA' ? 'Nessuna carta ancora giocata' : 'No cards played yet'}
              </p>
            </div>
          ) : (
            <div className="flex flex-row items-center gap-4 min-w-max px-2">
              {discardPile.map((card, index) => {
                const playerName = card.playedByPlayerName || 'Player';
                const initial = playerName.charAt(0).toUpperCase();
                const colorGradient = avatarColorGradients[card.playedByAvatarColor || 'rose'] || avatarColorGradients.rose;

                return (
                  <div key={`${card.id}_${index}`} className="flex flex-col items-center gap-1.5 relative shrink-0">
                    
                    {/* Top Right Corner Player Avatar Badge */}
                    <div
                      title={`Played by ${playerName}`}
                      className={`absolute -top-2.5 -right-2.5 z-30 w-7 h-7 rounded-full bg-gradient-to-tr ${colorGradient} border-2 flex items-center justify-center text-white text-[10px] font-black shadow-lg uppercase`}
                    >
                      {initial}
                    </div>

                    <CardComponent card={card} size="md" disabled />
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </motion.div>
    </div>
  );
};
