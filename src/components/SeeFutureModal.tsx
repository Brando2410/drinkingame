import React from 'react';
import { Card } from '../types/game';
import { Language, translations } from '../lib/i18n';
import { CardComponent } from './CardComponent';
import { Eye, Check } from 'lucide-react';

interface SeeFutureModalProps {
  cards: Card[];
  onClose: () => void;
  lang?: Language;
}

export const SeeFutureModal: React.FC<SeeFutureModalProps> = ({ cards, onClose, lang = 'EN' }) => {
  const t = translations[lang];

  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-900 border border-slate-800 rounded-2xl p-6 shadow-2xl text-center flex flex-col items-center gap-4">
        
        <div className="flex items-center gap-2 text-brand-400 font-heading font-extrabold text-base tracking-wide uppercase">
          <Eye size={20} />
          <span>{t.seeFuture || 'See The Future'}</span>
        </div>

        <p className="text-xs text-slate-300 font-medium">
          {t.seeFutureDesc || 'Top 3 cards in the draw pile (Top to Bottom):'}
        </p>

        <div className="flex items-center justify-center gap-2 overflow-x-auto py-2 w-full">
          {cards.map((card, idx) => (
            <div key={card.id} className="flex flex-col items-center gap-1">
              <span className="text-[10px] font-extrabold text-brand-400">
                #{idx + 1} {idx === 0 ? '(TOP)' : ''}
              </span>
              <CardComponent card={card} lang={lang} size="sm" disabled />
            </div>
          ))}
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-xl shadow-lg touch-btn uppercase"
        >
          Confirm & Close
        </button>

      </div>
    </div>
  );
};
