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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col max-h-[85vh]">
        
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
              Avoid drawing an <strong>Exploding Kitten</strong>. If you draw one and cannot play a <strong>Defuse card</strong>, you explode and are eliminated. Last player standing wins!
            </p>
          </div>

          {/* Global Drink Rules System */}
          <div className="p-3 bg-dark-950 rounded-xl border border-amber-500/30 space-y-1.5">
            <h4 className="font-extrabold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Beer size={14} /> Drinking Rules
            </h4>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Drink points are accumulated globally through game events:
            </p>
            <ul className="list-disc list-inside text-[11px] text-amber-300/90 space-y-0.5 font-bold">
              <li>+1 Drink Point when targeted or hit by an Attack card.</li>
              <li>+1 Drink Point when drawing an Exploding Kitten.</li>
              <li>Additional card effects may assign drink points.</li>
            </ul>
          </div>

          {/* Turn Structure */}
          <div className="p-3 bg-dark-950 rounded-xl border border-slate-800 space-y-1">
            <h4 className="font-extrabold text-cyan-400 uppercase tracking-wider">Turn Structure</h4>
            <p>
              Play action cards from your hand. When done, draw a card from the deck to end your turn.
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
