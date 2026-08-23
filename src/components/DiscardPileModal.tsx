import React from 'react';
import { Card } from '../types/game';
import { CardComponent } from './CardComponent';
import { Language } from '../lib/i18n';
import { X, Layers, Flame } from 'lucide-react';
import { motion } from 'framer-motion';
import { AvatarFrame } from './AvatarFrame';

interface DiscardPileModalProps {
  lang: Language;
  discardPile: Card[];
  onClose: () => void;
}

export const DiscardPileModal: React.FC<DiscardPileModalProps> = ({
  lang,
  discardPile,
  onClose
}) => {
  // Draws only ever push a bookkeeping marker onto the pile so the bubble
  // feed can announce them (see handleDrawCard) — nobody actually played a
  // card, so this history of *played* cards must not include them.
  const playedCards = discardPile.filter(c => c.customLogText !== 'draw');

  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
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
                {playedCards.length} {lang === 'ITA' ? 'carte giocate' : 'cards played'}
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
          {playedCards.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500 text-center w-full">
              <Layers size={36} className="opacity-40" />
              <p className="text-xs font-bold uppercase tracking-wider">
                {lang === 'ITA' ? 'Nessuna carta ancora giocata' : 'No cards played yet'}
              </p>
            </div>
          ) : (
            <div className="flex flex-row items-center gap-4 min-w-max px-2">
              {playedCards.map((card, index) => {
                const playerName = card.playedByPlayerName || 'Player';

                return (
                  <div key={`${card.id}_${index}`} className="flex flex-col items-center gap-1.5 relative shrink-0">
                    
                    {/* Top Right Corner Player Avatar Badge */}
                    <div
                      title={`Played by ${playerName}`}
                      className="absolute -top-3 -right-3 z-30 pointer-events-none"
                    >
                      <AvatarFrame
                        avatarColor={card.playedByAvatarColor}
                        name={playerName}
                        size="sm"
                      />
                    </div>

                    <CardComponent card={card} lang={lang} size="md" disabled />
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
