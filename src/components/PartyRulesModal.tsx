import React from 'react';
import { CARD_TEMPLATES } from '../lib/cardDefinitions';
import { CardType } from '../types/game';
import { BookOpen, X, Beer, Shield, Zap } from 'lucide-react';

interface PartyRulesModalProps {
  onClose: () => void;
}

export const PartyRulesModal: React.FC<PartyRulesModalProps> = ({ onClose }) => {
  const cardTypes = Object.keys(CARD_TEMPLATES) as CardType[];

  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="font-heading font-extrabold text-base text-slate-100 uppercase tracking-wide flex items-center gap-2">
            <BookOpen size={18} className="text-brand-500" /> How to Play
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {/* Rules */}
        <div className="py-3 space-y-4 overflow-y-auto text-xs text-slate-300">
          
          {/* Objective */}
          <div className="p-3 bg-dark-950 rounded-xl border border-slate-800 space-y-1">
            <h4 className="font-extrabold text-brand-400 uppercase tracking-wider">Objective</h4>
            <p>
              Bombs never eliminate anyone — they only make you drink. The game ends when the deck runs dry:
              from then on, any player forced to draw is out. <strong>The last one left standing wins</strong>, and
              everyone else shots their glass.
            </p>
          </div>

          {/* Global Drink Rules System */}
          <div className="p-3 bg-dark-950 rounded-xl border border-amber-500/30 space-y-1.5">
            <h4 className="font-extrabold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Beer size={14} /> Drinking Rules
            </h4>
            <ul className="list-disc list-inside text-[11px] text-amber-300/90 space-y-0.5 font-bold">
              <li><strong>Bomb</strong>: whoever draws it takes 3 sips.</li>
              <li><strong>Super Bomb</strong>: whoever draws it downs the whole glass.</li>
              <li>+1 sip when targeted or hit by an Attack card.</li>
              <li>At the end of the match everyone except the winner shots.</li>
            </ul>
          </div>

          {/* Turn Structure */}
          <div className="p-3 bg-dark-950 rounded-xl border border-slate-800 space-y-1">
            <h4 className="font-extrabold text-cyan-400 uppercase tracking-wider">Turn Structure</h4>
            <p>
              Play action cards from your hand. When done, draw a card from the deck to end your turn.
              Once the deck is empty there is nothing left to draw — keep playing Skips, Attacks and
              Reverses for as long as you can, because a forced draw knocks you out.
            </p>
          </div>

          {/* Cards Guide */}
          <div className="space-y-2">
            <h4 className="font-extrabold text-slate-200 uppercase tracking-wider">Card Types & Effects</h4>
            <div className="space-y-2">
              {cardTypes.map(type => {
                const card = CARD_TEMPLATES[type];
                return (
                  <div key={type} className="p-2.5 bg-dark-950 rounded-xl border border-slate-800/80 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-100">{card.title}</span>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.2 rounded bg-dark-800 text-slate-400">
                        {card.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">{card.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-xs rounded-xl uppercase tracking-wider"
          >
            Close Rulebook
          </button>
        </div>

      </div>
    </div>
  );
};
