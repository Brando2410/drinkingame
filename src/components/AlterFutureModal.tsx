import React, { useState } from 'react';
import { Card } from '../types/game';
import { Language, translations } from '../lib/i18n';
import { CardComponent } from './CardComponent';
import { Sparkles, ArrowUp, ArrowDown, Check } from 'lucide-react';

interface AlterFutureModalProps {
  lang: Language;
  cards: Card[];
  onConfirmReorder: (reorderedCards: Card[]) => void;
}

export const AlterFutureModal: React.FC<AlterFutureModalProps> = ({
  lang,
  cards: initialCards,
  onConfirmReorder
}) => {
  const t = translations[lang];
  const [cards, setCards] = useState<Card[]>([...initialCards]);

  const moveCard = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= cards.length) return;

    const updated = [...cards];
    const temp = updated[index];
    updated[index] = updated[newIndex];
    updated[newIndex] = temp;
    setCards(updated);
  };

  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-dark-900 border border-purple-500/50 rounded-3xl p-6 shadow-2xl flex flex-col gap-5">
        
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
          <div className="p-2.5 rounded-2xl bg-purple-500/20 border border-purple-500/40 text-purple-400">
            <Sparkles size={24} />
          </div>
          <div>
            <h3 className="font-heading font-black text-base text-white uppercase tracking-wider">
              {lang === 'ITA' ? 'Altera il Futuro' : 'Alter The Future'}
            </h3>
            <p className="text-xs text-slate-400">
              {lang === 'ITA' ? 'Sposta le carte per riordinare la cima del mazzo' : 'Reorder the top 3 cards of the draw pile'}
            </p>
          </div>
        </div>

        {/* Cards List Reorder */}
        <div className="flex flex-col gap-3">
          {cards.map((card, idx) => (
            <div
              key={card.id}
              className="p-3 bg-dark-950 border border-slate-800 rounded-2xl flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-400 font-mono font-black text-xs flex items-center justify-center">
                  #{idx + 1}
                </span>

                {/* Card Mini Preview */}
                <div className="transform scale-90 origin-left">
                  <CardComponent card={card} lang={lang} size="sm" disabled />
                </div>
              </div>

              {/* Move Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => moveCard(idx, 'up')}
                  disabled={idx === 0}
                  className="p-2 rounded-xl bg-dark-800 border border-slate-700 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed touch-btn"
                  title="Move Up"
                >
                  <ArrowUp size={16} />
                </button>

                <button
                  type="button"
                  onClick={() => moveCard(idx, 'down')}
                  disabled={idx === cards.length - 1}
                  className="p-2 rounded-xl bg-dark-800 border border-slate-700 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed touch-btn"
                  title="Move Down"
                >
                  <ArrowDown size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Confirm Button */}
        <button
          onClick={() => onConfirmReorder(cards)}
          className="w-full py-3.5 bg-purple-600 hover:bg-purple-500 text-white font-heading font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-purple-500/30 touch-btn flex items-center justify-center gap-2"
        >
          <Check size={18} /> {lang === 'ITA' ? 'Conferma Nuovo Ordine' : 'Confirm New Order'}
        </button>

      </div>
    </div>
  );
};
