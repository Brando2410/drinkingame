import React, { useState, useMemo } from 'react';
import { Card } from '../types/game';
import { Language, translations } from '../lib/i18n';
import { CardComponent } from './CardComponent';
import { Gift } from 'lucide-react';

interface FavorModalProps {
  requesterName: string;
  targetHand: Card[];
  onSelectCard: (cardId: string) => void;
  lang?: Language;
}

export const FavorModal: React.FC<FavorModalProps> = ({
  requesterName,
  targetHand,
  onSelectCard,
  lang = 'EN'
}) => {
  const t = translations[lang];
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Group duplicate cards by card type and calculate stack counts
  const groupedCards = useMemo(() => {
    const groups: { [key: string]: { card: Card; count: number } } = {};
    targetHand.forEach(card => {
      if (!groups[card.type]) {
        groups[card.type] = { card, count: 0 };
      }
      groups[card.type].count += 1;
    });
    return Object.values(groups);
  }, [targetHand]);

  const handleSubmit = () => {
    if (selectedId) {
      onSelectCard(selectedId);
    }
  };

  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-center flex flex-col items-center gap-4 relative overflow-hidden">
        
        {/* Glow */}
        <div className="absolute -top-20 -right-20 w-48 h-48 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />

        <div className="w-12 h-12 rounded-2xl bg-brand-500/20 border border-brand-500/40 flex items-center justify-center text-brand-400 shadow-lg">
          <Gift size={24} />
        </div>

        <div className="flex flex-col gap-1">
          <h3 className="font-heading font-black text-base text-slate-100 uppercase tracking-wide">
            {t.favor || 'Favor Request'}
          </h3>
          <p className="text-xs text-slate-300 font-medium leading-relaxed">
            {t.favorDesc || 'Select 1 card from your hand to give to'} <span className="font-black text-white">{requesterName}</span>:
          </p>
        </div>

        {/* Grouped Unique Cards with Stack Count Badges */}
        <div className="flex items-center gap-3 overflow-x-auto py-3 w-full no-scrollbar px-2 justify-center">
          {groupedCards.map(({ card, count }) => (
            <div key={card.type} className="shrink-0 relative">
              <CardComponent
                card={card}
                lang={lang}
                isSelected={selectedId === card.id}
                onClick={() => setSelectedId(card.id)}
                countBadge={count > 1 ? count : undefined}
                size="sm"
              />
            </div>
          ))}
        </div>

        <button
          onClick={handleSubmit}
          disabled={!selectedId}
          className={`w-full py-3 text-xs font-extrabold rounded-xl shadow-lg uppercase tracking-wider touch-btn transition-all ${
            selectedId
              ? 'bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white shadow-brand-500/30'
              : 'bg-slate-800 text-slate-600 cursor-not-allowed border border-slate-700'
          }`}
        >
          Give Card
        </button>

      </div>
    </div>
  );
};
