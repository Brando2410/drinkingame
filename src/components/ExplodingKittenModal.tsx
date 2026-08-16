import React, { useState, useEffect, useRef } from 'react';
import { Card } from '../types/game';
import { Beer, Skull, Clock } from 'lucide-react';
import { playDefuseSound, playExplosionSound } from '../lib/sound';

interface ExplodingKittenModalProps {
  kittenCard: Card;
  hasDefuseCard: boolean;
  deckCount: number;
  onDefuse: (insertPosition: number) => void;
  onAcknowledgeElimination: () => void;
  expiresAt?: number;
}

export const ExplodingKittenModal: React.FC<ExplodingKittenModalProps> = ({
  kittenCard,
  hasDefuseCard,
  deckCount,
  onDefuse,
  onAcknowledgeElimination,
  expiresAt
}) => {
  const [insertPos, setInsertPos] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(10);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (!hasDefuseCard) return;

    const calculateTimeLeft = () => {
      if (expiresAt) {
        return Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      }
      return 10;
    };

    setTimeLeft(calculateTimeLeft());

    const interval = setInterval(() => {
      const remaining = calculateTimeLeft();
      setTimeLeft(remaining);

      if (remaining <= 0 && !submittedRef.current) {
        submittedRef.current = true;
        clearInterval(interval);
        playDefuseSound();
        onDefuse(insertPos);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [hasDefuseCard, expiresAt, insertPos, onDefuse]);

  const handleDefuseSubmit = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    playDefuseSound();
    onDefuse(insertPos);
  };

  const handleEliminationSubmit = () => {
    playExplosionSound();
    onAcknowledgeElimination();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-900 border-2 border-rose-500 rounded-2xl p-6 shadow-2xl text-center flex flex-col items-center gap-4">
        
        {/* Skull Icon */}
        <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-500 flex items-center justify-center text-rose-500">
          <Skull size={32} />
        </div>

        <h2 className="text-2xl font-black font-heading text-rose-500 uppercase tracking-wider">
          Exploding Kitten Drawn!
        </h2>

        {/* Drink Penalty Pill */}
        <div className="w-full p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center gap-2 text-amber-400 font-extrabold text-xs">
          <Beer size={16} />
          <span>+1 Drink Point</span>
        </div>

        {hasDefuseCard ? (
          <div className="w-full flex flex-col items-center gap-4">
            
            {/* 10-second Countdown Timer Badge & Progress Bar */}
            <div className="w-full flex flex-col items-center gap-1.5 bg-dark-950 p-3 rounded-xl border border-rose-500/30">
              <div className="flex items-center justify-between w-full text-xs font-extrabold text-rose-400">
                <div className="flex items-center gap-1.5">
                  <Clock size={14} className="animate-spin text-rose-400" />
                  <span>Time to re-insert Bomb:</span>
                </div>
                <span className="font-mono text-sm font-black text-amber-400">{timeLeft}s</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 transition-all duration-300 ease-linear"
                  style={{ width: `${(timeLeft / 10) * 100}%` }}
                />
              </div>
            </div>

            <p className="text-xs text-slate-300 font-medium">
              You have a <strong className="text-emerald-400">Sobriety Defuse</strong>! Select insertion index back into the deck:
            </p>

            {/* Slider */}
            <div className="w-full p-3 bg-dark-950 rounded-xl border border-slate-800 flex flex-col items-center gap-2">
              <div className="flex items-center justify-between w-full text-xs font-bold text-slate-300">
                <span>Top of Deck</span>
                <span className="text-cyan-400 font-mono text-xs">Position #{insertPos + 1}</span>
                <span>Bottom</span>
              </div>
              <input
                type="range"
                min="0"
                max={deckCount}
                value={insertPos}
                onChange={(e) => setInsertPos(parseInt(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
              />
            </div>

            <button
              onClick={handleDefuseSubmit}
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg uppercase tracking-wider touch-btn cursor-pointer"
            >
              Defuse & Insert Kitten ({timeLeft}s)
            </button>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center gap-4">
            <p className="text-xs text-rose-400 font-bold">
              You do not have a Defuse card! You explode, drink your penalty, and are eliminated.
            </p>

            <button
              onClick={handleEliminationSubmit}
              className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs rounded-xl shadow-lg uppercase tracking-wider touch-btn cursor-pointer"
            >
              Take Drink & Exit
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
