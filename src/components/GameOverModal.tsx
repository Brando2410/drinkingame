import React, { useEffect } from 'react';
import { Player } from '../types/game';
import { Language, translations } from '../lib/i18n';
import { Trophy, RefreshCw, Beer, GlassWater } from 'lucide-react';
import confetti from 'canvas-confetti';
import { playDrinkSound } from '../lib/sound';

interface GameOverModalProps {
  winner: Player | null;
  players: Player[];
  onPlayAgain: () => void;
  lang?: Language;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  winner,
  players,
  onPlayAgain,
  lang = 'EN'
}) => {
  const t = translations[lang] || translations.EN;

  useEffect(() => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.5 }
    });
    playDrinkSound();
  }, []);

  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-900 border-2 border-amber-500 rounded-2xl p-6 shadow-2xl text-center flex flex-col items-center gap-4">

        <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500 flex items-center justify-center text-amber-400">
          <Trophy size={32} />
        </div>

        <div className="space-y-1">
          <span className="text-xs font-black text-amber-400 tracking-widest uppercase block">
            {t.winner}
          </span>
          <h2 className="text-2xl font-black font-heading text-white">
            {winner ? winner.name : 'Survivor'}
          </h2>
        </div>

        <p className="text-xs text-slate-300 font-bold leading-relaxed px-2">
          {t.winnerSubtitle}
        </p>

        {/* Leaderboard */}
        <div className="w-full bg-dark-950 p-3 rounded-xl border border-slate-800 space-y-2">
          <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center justify-center gap-1.5">
            <Beer size={14} className="text-amber-400" />
            {lang === 'ITA' ? 'Classifica Bevute' : 'Drinks Leaderboard'}
          </h4>
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {players.map(p => (
              <div key={p.id} className="flex items-center justify-between text-xs px-3 py-1.5 bg-dark-900 rounded-lg border border-slate-800 gap-2">
                <span className="font-extrabold text-slate-200 truncate">
                  {p.name} {p.id === winner?.id && `(${t.winner})`}
                </span>
                <span className="flex items-center gap-2.5 shrink-0">
                  <span className="text-amber-400 font-black flex items-center gap-1">
                    <Beer size={12} /> {p.drinksTaken} {t.sips}
                  </span>
                  <span className="text-rose-400 font-black flex items-center gap-1">
                    <GlassWater size={12} /> {p.shotsTaken} {t.shots}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={onPlayAgain}
          className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold font-heading text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 touch-btn uppercase tracking-wider"
        >
          <RefreshCw size={16} /> {t.playAgain}
        </button>

      </div>
    </div>
  );
};
