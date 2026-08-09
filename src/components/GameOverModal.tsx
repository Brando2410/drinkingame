import React, { useEffect } from 'react';
import { Player } from '../types/game';
import { Trophy, RefreshCw, Beer } from 'lucide-react';
import confetti from 'canvas-confetti';
import { playDrinkSound } from '../lib/sound';

interface GameOverModalProps {
  winner: Player | null;
  players: Player[];
  onPlayAgain: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  winner,
  players,
  onPlayAgain
}) => {
  useEffect(() => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.5 }
    });
    playDrinkSound();
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-900 border-2 border-amber-500 rounded-2xl p-6 shadow-2xl text-center flex flex-col items-center gap-4">
        
        <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500 flex items-center justify-center text-amber-400">
          <Trophy size={32} />
        </div>

        <div className="space-y-1">
          <span className="text-xs font-black text-amber-400 tracking-widest uppercase block">
            Victory Champion
          </span>
          <h2 className="text-2xl font-black font-heading text-white">
            {winner ? winner.name : 'Survivor'}
          </h2>
        </div>

        <p className="text-xs text-slate-300 font-medium">
          The ultimate survivor who avoided the Exploding Kittens.
        </p>

        {/* Leaderboard */}
        <div className="w-full bg-dark-950 p-3 rounded-xl border border-slate-800 space-y-2">
          <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center justify-center gap-1.5">
            <Beer size={14} className="text-amber-400" /> Drinks Leaderboard
          </h4>
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {players.map(p => (
              <div key={p.id} className="flex items-center justify-between text-xs px-3 py-1.5 bg-dark-900 rounded-lg border border-slate-800">
                <span className="font-extrabold text-slate-200 flex items-center gap-1.5">
                  {p.name} {p.id === winner?.id && '(Winner)'}
                </span>
                <span className="text-amber-400 font-black flex items-center gap-1">
                  <Beer size={12} /> {p.drinksTaken} drinks
                </span>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={onPlayAgain}
          className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold font-heading text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 touch-btn uppercase tracking-wider"
        >
          <RefreshCw size={16} /> Play Again / New Lobby
        </button>

      </div>
    </div>
  );
};
