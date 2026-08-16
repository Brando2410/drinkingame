import React, { useState, useEffect } from 'react';
import { Card, NopeState, Player } from '../types/game';
import { CardComponent } from './CardComponent';
import { Language } from '../lib/i18n';
import { Ban, ShieldAlert, Check, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { playErrorSound } from '../lib/sound';

interface NopeWindowModalProps {
  lang: Language;
  nopeState: NopeState;
  localPlayer: Player;
  onPlayNope: (nopeCardId: string) => void;
  onPassNope: () => void;
}

export const NopeWindowModal: React.FC<NopeWindowModalProps> = ({
  lang,
  nopeState,
  localPlayer,
  onPlayNope,
  onPassNope
}) => {
  const [secondsLeft, setSecondsLeft] = useState(4.5);

  useEffect(() => {
    setSecondsLeft(4.5);
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 0.2) {
          clearInterval(interval);
          return 0;
        }
        return prev - 0.1;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [nopeState.expiresAt, nopeState.nopesCount]);

  const hasNopeCard = localPlayer.hand.some((c) => c.type === 'NOPE');
  const nopeCard = localPlayer.hand.find((c) => c.type === 'NOPE');

  const lastPlayedById = nopeState.nopeHistory.length > 0
    ? nopeState.nopeHistory[nopeState.nopeHistory.length - 1].playerId
    : nopeState.playedByPlayerId;

  const isYourCard = lastPlayedById === localPlayer.id;

  // Don't show pop up if you don't hold a Nope card or the played card is yours
  if (!hasNopeCard || isYourCard) {
    return null;
  }

  const isCurrentlyNoped = nopeState.nopesCount % 2 === 1;
  const progressPercent = Math.max(0, (secondsLeft / 4.5) * 100);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm bg-dark-900 border-2 border-red-500/80 rounded-3xl p-5 shadow-2xl flex flex-col items-center gap-4 text-center relative overflow-hidden"
      >
        {/* Top Countdown Bar */}
        <div className="w-full bg-slate-800/80 h-2 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400 transition-all duration-100 ease-linear"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-2">
          <div
            className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg ${
              isCurrentlyNoped
                ? 'bg-red-500/20 text-red-400 border border-red-500/50 animate-pulse'
                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50'
            }`}
          >
            {isCurrentlyNoped ? <Ban size={14} /> : <Check size={14} />}
            <span>
              {isCurrentlyNoped
                ? lang === 'ITA'
                  ? 'AZIONE NOPPATA! 🛑'
                  : 'ACTION NOPED! 🛑'
                : lang === 'ITA'
                ? 'AZIONE ATTIVA ⚡'
                : 'ACTION ACTIVE ⚡'}
            </span>
          </div>

          <span className="text-xs font-mono font-bold text-slate-400 flex items-center gap-1">
            <Clock size={12} /> {secondsLeft.toFixed(1)}s
          </span>
        </div>

        {/* Action Card Preview */}
        <div className="flex flex-col items-center gap-2">
          <span className="text-[11px] font-extrabold text-slate-300 uppercase tracking-wide">
            {lang === 'ITA' ? 'Carta Giocata:' : 'Target Played Card:'}
          </span>
          <div className="scale-90">
            <CardComponent card={nopeState.actionCard} lang={lang} size="md" disabled />
          </div>
        </div>

        {/* Nope Chain History */}
        {nopeState.nopeHistory.length > 0 && (
          <div className="w-full bg-dark-950/80 border border-slate-800 rounded-xl p-2 flex flex-col gap-1 max-h-24 overflow-y-auto no-scrollbar">
            {nopeState.nopeHistory.map((h, i) => (
              <div key={i} className="text-[10px] text-slate-300 font-mono flex items-center justify-between">
                <span className="font-bold text-red-400">NOPE #{i + 1}</span>
                <span>{h.playerName}</span>
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons (2 buttons in 1 row) */}
        <div className="w-full grid grid-cols-2 gap-2.5 mt-1">
          <button
            onClick={onPassNope}
            className="w-full py-3 bg-dark-950 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-bold rounded-xl transition-colors border border-slate-800 touch-btn"
          >
            {lang === 'ITA' ? 'Passa' : 'Pass'}
          </button>

          {nopeCard && (
            <button
              onClick={() => {
                playErrorSound();
                onPlayNope(nopeCard.id);
              }}
              className="w-full py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-red-500/30 touch-btn flex items-center justify-center gap-1.5 border border-red-400/40"
            >
              <Ban size={16} />
              <span>{lang === 'ITA' ? 'NOPE!' : 'NOPE!'}</span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
