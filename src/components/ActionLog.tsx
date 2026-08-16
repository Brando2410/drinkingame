import React from 'react';
import { Card } from '../types/game';
import { Language, getCardTranslation } from '../lib/i18n';
import { ScrollText, X, Sparkles } from 'lucide-react';

const playerTextColorMap: Record<string, string> = {
  rose: 'text-rose-400 font-extrabold',
  cyan: 'text-cyan-400 font-extrabold',
  amber: 'text-amber-400 font-extrabold',
  emerald: 'text-emerald-400 font-extrabold',
  purple: 'text-purple-400 font-extrabold',
  indigo: 'text-indigo-400 font-extrabold',
  blue: 'text-blue-400 font-extrabold',
};

interface ActionLogProps {
  discardPile: Card[];
  isOpen: boolean;
  onClose: () => void;
  lang?: Language;
}

export const ActionLog: React.FC<ActionLogProps> = ({ discardPile, isOpen, onClose, lang = 'EN' }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-900 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col gap-3 max-h-[80vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-brand-400 font-heading font-extrabold text-sm uppercase tracking-wide">
            <ScrollText size={18} />
            <span>{lang === 'ITA' ? 'Registro Azioni' : 'Game Action Log'}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Full Complete History of Action Bubbles */}
        <div className="flex flex-col gap-2 overflow-y-auto pr-1 py-1 max-h-96">
          {discardPile.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs italic font-medium">
              {lang === 'ITA' ? 'Nessuna carta giocata finora.' : 'No cards played yet.'}
            </div>
          ) : (
            discardPile.map(card => (
              <div key={card.id} className="w-full flex items-center justify-center">
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-200 tracking-wide truncate px-3.5 py-1.5 rounded-full bg-dark-950 border border-slate-800/90 shadow-md max-w-full">
                  <Sparkles size={12} className="text-brand-400 shrink-0" />
                  {card.customLogText === 'drew a card' || card.customLogText === 'draw' ? (
                    <>
                      <span className={playerTextColorMap[card.playedByAvatarColor || 'rose'] || 'text-rose-400 font-extrabold'}>
                        {card.playedByPlayerName || 'Player'}
                      </span>
                      <span className="text-slate-400 text-[10px] mx-0.5">
                        {lang === 'ITA' ? 'ha pescato' : 'draw'}
                      </span>
                    </>
                  ) : card.type === 'NOPE' || card.customLogText === 'noped' || card.customLogText === 'noped_nope' ? (
                    <>
                      <span className={playerTextColorMap[card.playedByAvatarColor || 'rose'] || 'text-rose-400 font-extrabold'}>
                        {card.playedByPlayerName || 'Player'}
                      </span>
                      <span className="text-rose-400 font-bold text-[10px] mx-0.5">
                        {lang === 'ITA' ? 'ha annullato' : 'noped'}
                      </span>
                      <span className="text-white font-black">
                        {card.targetPlayerName === 'NOPE'
                          ? (lang === 'ITA' ? 'il NOPE' : 'NOPE')
                          : (card.targetPlayerName || (getCardTranslation('NOPE', lang)?.title || 'Nope!'))}
                      </span>
                    </>
                  ) : card.type === 'FAVOR' && card.targetPlayerName ? (
                    <>
                      <span className={playerTextColorMap[card.playedByAvatarColor || 'rose'] || 'text-rose-400 font-extrabold'}>
                        {card.playedByPlayerName || 'Player'}
                      </span>
                      <span className="text-slate-400 text-[10px] mx-0.5">
                        {lang === 'ITA' ? 'ha chiesto un favore a' : 'asked a favor to'}
                      </span>
                      <span className={playerTextColorMap[card.targetAvatarColor || 'cyan'] || 'text-cyan-400 font-extrabold'}>
                        {card.targetPlayerName}
                      </span>
                    </>
                  ) : (card.type === 'ATTACK' || card.type === 'TARGETED_ATTACK' || card.type === 'PERSONAL_ATTACK') && card.targetPlayerName ? (
                    <>
                      <span className={playerTextColorMap[card.playedByAvatarColor || 'rose'] || 'text-rose-400 font-extrabold'}>
                        {card.playedByPlayerName || 'Player'}
                      </span>
                      <span className="text-rose-400 font-bold text-[10px] mx-0.5">
                        {lang === 'ITA' ? 'ha attaccato' : 'attacked'}
                      </span>
                      <span className={playerTextColorMap[card.targetAvatarColor || 'cyan'] || 'text-cyan-400 font-extrabold'}>
                        {card.targetPlayerName}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className={playerTextColorMap[card.playedByAvatarColor || 'rose'] || 'text-rose-400 font-extrabold'}>
                        {card.playedByPlayerName || 'Player'}
                      </span>
                      <span className="text-slate-400 text-[10px] mx-0.5">{lang === 'ITA' ? 'ha giocato' : 'played'}</span>
                      <span className="text-white font-black">
                        {getCardTranslation(card.type, lang)?.title || card.title}
                      </span>
                      {card.targetPlayerName && (
                        <span className="text-slate-400 text-[10px] ml-0.5">
                          ({lang === 'ITA' ? 'su' : 'targeting'}{' '}
                          <span className={playerTextColorMap[card.targetAvatarColor || 'cyan'] || 'text-cyan-400 font-extrabold'}>
                            {card.targetPlayerName}
                          </span>)
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Close Button */}
        <button
          onClick={onClose}
          className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-extrabold rounded-xl transition-colors uppercase tracking-wider mt-1 cursor-pointer"
        >
          {lang === 'ITA' ? 'Chiudi Registro' : 'Close Log'}
        </button>

      </div>
    </div>
  );
};
